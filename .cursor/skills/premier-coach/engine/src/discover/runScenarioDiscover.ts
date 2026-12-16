import type { AutomationSourceClient } from "../ado/types.js";
import type { ConnectResult } from "../ado/types.js";
import {
  writeEvidencePack,
  type EvidencePack,
  type EvidenceFile,
} from "./evidencePack.js";
import type { ModuleTarget } from "./moduleResolver.js";
import { parseScenarioCSharp, inferPrerequisitesFromMethods } from "./parseScenarioCs.js";

const MAX_SCENARIO_FILES = 8;
const MAX_HELPER_FILES = 20;
const FULL_CONTENT_MAX = 500_000;

function normalizePath(p: string): string {
  return p.replace(/\\/g, "/");
}

function scenarioAreaPrefix(target: ModuleTarget, connect: ConnectResult): string {
  const folder = target.scenarioAreaFolder;
  if (connect.sourceType === "tfvc") {
    const scope = connect.scopePath ?? "$/Automation/Staging";
    return `${scope}/${folder}`.replace(/\/+/g, "/");
  }
  return folder;
}

function matchesScenarioFile(path: string, area: string): boolean {
  const n = normalizePath(path).toLowerCase();
  return (
    n.includes(`/testscenarios/${area.toLowerCase()}/`) &&
    /scenario\.cs$/i.test(n)
  );
}

function rankScenarioFile(path: string, primaryName: string): number {
  const base = path.split("/").pop() ?? "";
  if (base.toLowerCase() === primaryName.toLowerCase()) {
    return 1000;
  }
  if (/newapinvoice/i.test(base)) {
    return 900;
  }
  if (/expensespwa/i.test(base)) {
    return 900;
  }
  if (/scenario\.cs$/i.test(base)) {
    return 100;
  }
  return 0;
}

function extractHelperHints(content: string): string[] {
  const hints = new Set<string>();
  const patterns = [
    /this\.(\w+)\./g,
    /PhoenixAutomation\.[\w.]+/g,
    /using\s+PhoenixAutomation\.([^;]+);/g,
  ];
  for (const re of patterns) {
    let m: RegExpExecArray | null;
    while ((m = re.exec(content)) !== null) {
      hints.add(m[1] ?? m[0]);
    }
  }
  return [...hints];
}

function pickHelperPaths(
  allPaths: string[],
  hints: string[],
  already: Set<string>
): string[] {
  const picked: { path: string; score: number }[] = [];
  for (const p of allPaths) {
    if (already.has(p)) {
      continue;
    }
    if (!/\.cs$/i.test(p)) {
      continue;
    }
    const lower = normalizePath(p).toLowerCase();
    if (!lower.includes("phoenixautomation")) {
      continue;
    }
    let score = 0;
    for (const h of hints) {
      const token = h.split(".").pop()?.toLowerCase() ?? h.toLowerCase();
      if (token.length < 3) {
        continue;
      }
      if (lower.includes(token.toLowerCase())) {
        score += 15;
      }
    }
    if (/newapinvoice/i.test(lower) && !/scenario/i.test(lower)) {
      score += 40;
    }
    if (/premiertestscenariobase/i.test(lower)) {
      score += 10;
    }
    if (score > 0) {
      picked.push({ path: p, score });
    }
  }
  return picked
    .sort((a, b) => b.score - a.score)
    .slice(0, MAX_HELPER_FILES)
    .map((x) => x.path);
}

export async function runScenarioDiscover(
  client: AutomationSourceClient,
  connect: ConnectResult,
  target: ModuleTarget,
  runId: string
): Promise<{ packPath: string; pack: EvidencePack }> {
  const areaScope = scenarioAreaPrefix(target, connect);
  const automationScope =
    connect.sourceType === "tfvc"
      ? `${connect.scopePath ?? "$/Automation/Staging"}/PhoenixAutomation`
      : "PhoenixAutomation";
  const areaPaths = await client.listScopedPaths(areaScope);
  const automationPaths = await client.listScopedPaths(automationScope);
  const allPaths = [...new Set([...areaPaths, ...automationPaths])];
  const area = target.scenarioAreaFolder.split("/").pop() ?? "AP";
  let scenarioPaths = allPaths
    .filter((p) => matchesScenarioFile(p, area))
    .sort(
      (a, b) =>
        rankScenarioFile(b, target.primaryScenarioFileName) -
        rankScenarioFile(a, target.primaryScenarioFileName)
    );

  const primaryLower = target.primaryScenarioFileName.toLowerCase();
  if (primaryLower && !primaryLower.includes("*")) {
    const listedPrimary = scenarioPaths.find((p) =>
      normalizePath(p).toLowerCase().endsWith(`/${primaryLower}`)
    );
    if (!listedPrimary) {
      const constructed = `${areaScope}/${target.primaryScenarioFileName}`.replace(/\/+/g, "/");
      const probe = await client.fetchFilesBatch([constructed]);
      if ((probe.get(constructed) ?? "").length > 0) {
        scenarioPaths = [constructed, ...scenarioPaths.filter((p) => p !== constructed)];
        allPaths.push(constructed);
      }
    }
  }

  scenarioPaths = scenarioPaths.slice(0, MAX_SCENARIO_FILES);

  if (scenarioPaths.length === 0) {
    const prefix = scenarioAreaPrefix(target, connect).toLowerCase();
    const fallback = allPaths.filter((p) =>
      normalizePath(p).toLowerCase().startsWith(prefix.toLowerCase())
    );
    throw new Error(
      `No *Scenario.cs files under ${target.scenarioAreaFolder}. Found ${fallback.length} paths under area prefix.`
    );
  }

  const scenarioContents = await client.fetchFilesBatch(scenarioPaths);
  const helperHints = new Set<string>();
  for (const content of scenarioContents.values()) {
    for (const h of extractHelperHints(content)) {
      helperHints.add(h);
    }
  }

  const fetched = new Set(scenarioPaths);
  const helperPaths = pickHelperPaths(allPaths, [...helperHints], fetched);

  const helperContents =
    helperPaths.length > 0
      ? await client.fetchFilesBatch(helperPaths)
      : new Map<string, string>();

  const files: EvidenceFile[] = [];
  const parsedScenarios = [];

  for (const p of scenarioPaths) {
    const raw = scenarioContents.get(p) ?? "";
    const content =
      raw.length > FULL_CONTENT_MAX
        ? `${raw.slice(0, FULL_CONTENT_MAX)}\n...[truncated]`
        : raw;
    files.push({
      path: p,
      excerpt: content,
      branch: connect.branch,
      commitId: connect.commitId,
      fullContent: true,
    });
    if (
      normalizePath(p).toLowerCase().endsWith(`/${target.primaryScenarioFileName.toLowerCase()}`)
    ) {
      parsedScenarios.push(parseScenarioCSharp(content, p));
    }
  }

  for (const p of helperPaths) {
    const raw = helperContents.get(p) ?? "";
    const excerpt =
      raw.length > 40_000 ? `${raw.slice(0, 40_000)}\n...[truncated]` : raw;
    files.push({
      path: p,
      excerpt,
      branch: connect.branch,
      commitId: connect.commitId,
      fullContent: false,
    });
  }

  const primaryParse = parsedScenarios[0];
  const prerequisites = primaryParse
    ? inferPrerequisitesFromMethods(primaryParse.methods)
    : [];

  const pack: EvidencePack = {
    feature: target.featureName,
    defaultPath: target.defaultPath,
    connect,
    searchTerms: target.searchKeywords,
    matchedPaths: [...scenarioPaths, ...helperPaths],
    files,
    alternatePathHints: scenarioPaths.filter(
      (p) => !p.toLowerCase().endsWith(target.primaryScenarioFileName.toLowerCase())
    ),
    evidenceSource: "automation-poc-scenarios",
    scenarioAreaPath: target.scenarioAreaFolder,
    primaryScenarioPath: scenarioPaths[0],
    parsedScenarios: parsedScenarios.length ? parsedScenarios : undefined,
    prerequisites,
  };

  const packPath = await writeEvidencePack(pack, runId);
  return { packPath, pack };
}