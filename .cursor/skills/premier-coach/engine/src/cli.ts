import fs from "node:fs/promises";
import path from "node:path";
import { createAutomationClient } from "./ado/createClient.js";
import {
  AdoAuthError,
  PatMissingError,
  RepositoryNotFoundError,
} from "./ado/gitClient.js";
import { TfvcClient, TfvcScopeMissingError } from "./ado/tfvcClient.js";
import { LocalStagingMissingError } from "./ado/localStagingClient.js";
import { loadConfig, resultsRoot } from "./config.js";
import { parseFeatureRequest } from "./discover/featurePlan.js";
import { runDiscover } from "./discover/runDiscover.js";
import type { EvidencePack } from "./discover/evidencePack.js";
import { synthesizeWorkflowFromEvidence } from "./extract/synthesize.js";
import { renderFeatureDiscoveryMarkdown } from "./extract/writeMarkdown.js";
import { renderHtml } from "./render/renderHtml.js";
import { checkSetup } from "./setup/checkSetup.js";
import { redactSecrets } from "./utils/redact.js";
import { validateFeatureFolder } from "./validate/validateOutputs.js";
import { WorkflowSchema } from "./validate/workflowModel.js";

function arg(name: string): string | undefined {
  const index = process.argv.indexOf(name);
  if (index < 0 || index + 1 >= process.argv.length) {
    return undefined;
  }
  return process.argv[index + 1];
}

function required(name: string): string {
  const value = arg(name);
  if (!value) {
    throw new Error(`Missing ${name}`);
  }
  return value;
}

async function readEvidencePack(filePath: string): Promise<EvidencePack> {
  const raw = await fs.readFile(filePath, "utf8");
  return JSON.parse(raw) as EvidencePack;
}

function printJson(obj: unknown): void {
  const config = loadConfig();
  const text = JSON.stringify(obj, null, 2);
  const redacted = redactSecrets(text, config.adoPat ? [config.adoPat] : []);
  process.stdout.write(`${redacted}\n`);
}

async function main(): Promise<void> {
  const mode = process.argv[2];
  if (!mode) {
    throw new Error(
      "Usage: cli.ts setup-check | connect | list-repos | probe-tfvc | discover --prompt <text> [--method <method>] | synthesize --pack <evidence.json> | validate --dir <folder> | render-html --dir <folder> | mvp --prompt <text>"
    );
  }

  if (mode === "setup-check") {
    const status = checkSetup();
    const config = loadConfig();
    const needsPat = config.adoSource !== "local";
    const setup = needsPat ? status : { ...status, ok: status.engineReady, patPresent: true };
    printJson({ ...setup, adoSource: config.adoSource, localStagingRoot: config.localStagingRoot });
    if (!setup.ok) {
      process.exit(1);
    }
    return;
  }

  if (mode === "connect") {
    const config = loadConfig();
    const client = createAutomationClient(config);
    const result = await client.connect();
    printJson({
      status: "connected",
      project: client.getActiveProject(),
      source: config.adoSource,
      scopePath: config.tfvcScopePath,
      ...result,
    });
    return;
  }

  if (mode === "probe-tfvc") {
    const config = loadConfig();
    const candidates = [
      config.tfvcScopePath,
      "$/Core/Phoenix/Staging",
      "$/core/phoenix/staging",
      "$/Phoenix/Staging",
      "$/Core/Phoenix",
      "$/Automation/Staging",
      "$/Automation/Staging/PhoenixAutomation",
    ];
    const unique = [...new Set(candidates)];
    const tfvc = new TfvcClient(config);
    const results: { path: string; ok: boolean; version?: number }[] = [];
    for (const p of unique) {
      results.push({ path: p, ...(await tfvc.probePath(p)) });
    }
    printJson({ status: "probed", project: config.adoProject, results });
    return;
  }

  if (mode === "list-repos") {
    const config = loadConfig();
    if (config.adoSource === "tfvc") {
      const tfvc = new TfvcClient(config);
      const branches = await tfvc.listBranches();
      printJson({
        status: "listed",
        source: "tfvc",
        scopePath: config.tfvcScopePath,
        branch: config.adoBranch,
        branches,
      });
      return;
    }
    const { AdoGitClient } = await import("./ado/gitClient.js");
    const client = createAutomationClient(config);
    const scopes = await client.listRepositoriesInScope();
    printJson({ status: "listed", source: "git", scopes });
    return;
  }

  if (mode === "discover") {
    const prompt = required("--prompt");
    const method = arg("--method");
    const config = loadConfig();
    const client = createAutomationClient(config);
    const connect = await client.connect();
    const target = parseFeatureRequest(prompt, method);
    const runId = `discover-${Date.now()}`;
    const { packPath, pack } = await runDiscover(client, connect, target, runId);
    printJson({
      status: "discovered",
      evidencePackPath: packPath,
      matchedCount: pack.matchedPaths.length,
      fetchedCount: pack.files.length,
      target,
    });
    return;
  }

  if (mode === "synthesize") {
    const packPath = required("--pack");
    const pack = await readEvidencePack(packPath);
    const workflow = synthesizeWorkflowFromEvidence(pack);
    const config = loadConfig();
    const outDir = path.join(resultsRoot(config), pack.feature.replace(/\s+/g, "") || "Feature");
    const folderName = parseFeatureRequest(pack.feature).sanitizedFolder;
    const featureDir = path.join(resultsRoot(config), folderName);
    await fs.mkdir(featureDir, { recursive: true });
    const base = `FeatureDiscovery${folderName.replace(/^FeatureDiscovery/, "")}`;
    const jsonPath = path.join(featureDir, `${base}.workflow.json`);
    const mdPath = path.join(featureDir, `${base}.md`);
    await fs.writeFile(jsonPath, JSON.stringify(workflow, null, 2), "utf8");
    await fs.writeFile(mdPath, renderFeatureDiscoveryMarkdown(workflow, pack), "utf8");
    printJson({ status: "synthesized", featureDir, jsonPath, mdPath, unusedOutDir: outDir });
    return;
  }

  if (mode === "validate") {
    const dir = required("--dir");
    const config = loadConfig();
    const result = await validateFeatureFolder(dir, config);
    printJson(result);
    if (!result.ok) {
      process.exit(1);
    }
    return;
  }

  if (mode === "render-html") {
    const dir = required("--dir");
    const entries = await fs.readdir(dir);
    const jsonFile = entries.find((e) => e.endsWith(".workflow.json"));
    if (!jsonFile) {
      throw new Error("No workflow JSON in directory");
    }
    const workflow = WorkflowSchema.parse(
      JSON.parse(await fs.readFile(path.join(dir, jsonFile), "utf8"))
    );
    const htmlPath = await renderHtml(workflow, dir);
    printJson({ status: "rendered", htmlPath });
    return;
  }

  if (mode === "mvp") {
    const prompt = required("--prompt");
    const method = arg("--method");
    const config = loadConfig();
    const client = createAutomationClient(config);
    const connect = await client.connect();
    const target = parseFeatureRequest(prompt, method);
    const runId = `mvp-${Date.now()}`;
    const { packPath, pack } = await runDiscover(client, connect, target, runId);
    const workflow = synthesizeWorkflowFromEvidence(pack);
    const featureDir = path.join(resultsRoot(config), target.sanitizedFolder);
    await fs.mkdir(featureDir, { recursive: true });
    const base = target.sanitizedFolder;
    const jsonPath = path.join(featureDir, `${base}.workflow.json`);
    const mdPath = path.join(featureDir, `${base}.md`);
    await fs.writeFile(jsonPath, JSON.stringify(workflow, null, 2), "utf8");
    await fs.writeFile(mdPath, renderFeatureDiscoveryMarkdown(workflow, pack), "utf8");
    await renderHtml(workflow, featureDir);
    process.env.PREMIER_COACH_REQUIRE_HTML = "1";
    const validation = await validateFeatureFolder(featureDir, config);
    printJson({
      status: validation.ok ? "complete" : "complete-with-validation-errors",
      featureDir,
      evidencePackPath: packPath,
      validation,
      connect: { commitShort: connect.commitShort, branch: connect.branch },
    });
    if (!validation.ok) {
      process.exit(1);
    }
    return;
  }

  throw new Error(`Unknown mode: ${mode}`);
}

main().catch((error: unknown) => {
  if (
    error instanceof PatMissingError ||
    error instanceof AdoAuthError ||
    error instanceof RepositoryNotFoundError ||
    error instanceof TfvcScopeMissingError ||
    error instanceof LocalStagingMissingError
  ) {
    process.stderr.write(`${error.message}\n`);
    process.exit(1);
  }
  const message = error instanceof Error ? error.message : String(error);
  const config = (() => {
    try {
      return loadConfig();
    } catch {
      return undefined;
    }
  })();
  const redacted = redactSecrets(message, config?.adoPat ? [config.adoPat] : []);
  process.stderr.write(`${redacted}\n`);
  process.exit(1);
});