import { describe, expect, it } from "vitest";
import fs from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import type { EvidencePack } from "../discover/evidencePack.js";
import { synthesizeWorkflowFromEvidence } from "../extract/synthesize.js";
import { renderFeatureDiscoveryMarkdown } from "../extract/writeMarkdown.js";
import { renderHtml } from "../render/renderHtml.js";
import { validateFeatureFolder } from "../validate/validateOutputs.js";
import type { AppConfig } from "../config.js";
import { resolvePremierCoachRepoRoot } from "../config.js";

const repoRoot = resolvePremierCoachRepoRoot();

const config: AppConfig = {
  adoCollectionUrl: "https://dev.azure.com/JonasPremier",
  adoProject: "Core",
  adoSource: "tfvc",
  tfvcScopePath: "$/Automation/Staging",
  adoRepoName: "Automation",
  adoBranch: "Staging",
  adoPat: undefined,
  premierCoachRepoRoot: repoRoot,
  httpRetryCount: 0,
};

const pack: EvidencePack = {
  feature: "AP Invoice",
  defaultPath: "New AP Invoice",
  connect: {
    sourceType: "local",
    repositoryId: "D:/Core/Phoenix/Staging",
    repositoryName: "Automation",
    branch: "Staging",
    commitId: "12345",
    commitShort: "12345",
    scopePath: "Core/Phoenix/Staging",
    changesetVersion: 12345,
  },
  searchTerms: ["New AP Invoice", "APInvoice"],
  matchedPaths: ["Tests/AP/NewAPInvoiceTests.cs"],
  files: [
    {
      path: "Tests/AP/NewAPInvoiceTests.cs",
      excerpt: 'Enter "Vendor" on New AP Invoice screen\nSetText("InvoiceNumber", "1001")',
      branch: "Staging",
      commitId: "a".repeat(40),
    },
  ],
  alternatePathHints: ["Tests/AP/CopyAPInvoice.cs"],
  evidenceSource: "automation-poc-scenarios",
  scenarioAreaPath: "PhoenixAutomation/PoC/TestScenarios/AP",
  primaryScenarioPath:
    "$/Automation/Staging/PhoenixAutomation/PoC/TestScenarios/AP/NewAPInvoicesScenario.cs",
  parsedScenarios: [
    {
      className: "NewAPInvoicesTestScenario",
      filePath:
        "$/Automation/Staging/PhoenixAutomation/PoC/TestScenarios/AP/NewAPInvoicesScenario.cs",
      methods: [
        {
          methodName: "CreateNewAPInvoiceLinkedWtihSubcontract",
          testName: "Smoke_0017_Subcontract_AP_Create_an_APInvoice_Linked_to_Subcontract",
          description: "Verify that the NewAPInvoice is created successfully.",
          category: "Smoke",
          steps: ["Create Subcontract", "Create NewAPInvoices", "Verify Audit Report"],
          moduleRefs: ["Subcontract", "NewAPInvoice", "AuditReport"],
        },
      ],
      helperTypeRefs: ["NewAPInvoice"],
    },
  ],
  prerequisites: ["Subcontract must exist"],
};

describe("offline MVP pipeline", () => {
  it("produces md, json, and html that validate", async () => {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), "pc-mvp-"));
    const workflow = synthesizeWorkflowFromEvidence(pack);
    const base = "FeatureDiscoveryAPInvoiceDefault";
    const jsonPath = path.join(dir, `${base}.workflow.json`);
    const mdPath = path.join(dir, `${base}.md`);
    await fs.writeFile(jsonPath, JSON.stringify(workflow, null, 2));
    await fs.writeFile(mdPath, renderFeatureDiscoveryMarkdown(workflow, pack));
    await renderHtml(workflow, dir, { repoRoot });
    process.env.PREMIER_COACH_REQUIRE_HTML = "1";
    const validation = await validateFeatureFolder(dir, config);
    expect(validation.ok).toBe(true);
    const html = await fs.readFile(path.join(dir, "index.html"), "utf8");
    expect(html).toContain("pc-workflow-root");
    expect(html).toContain("workflow-template.css");
    expect(html).toContain("PremierWorkflow.mount");
    expect(html).toContain("pc-screen-guide");
    expect(html).toContain("Create and approve the subcontract");
    expect(html).not.toContain("Smoke_0017_AP_APInvoice");
    expect(html).not.toContain("TestScenarios");
    await fs.access(path.join(dir, "pc-workflow-assets", "workflow-template.js"));
    await fs.access(path.join(dir, "pc-workflow-assets", "scenario-walkthrough.js"));
    expect(html).toContain("scenario-walkthrough.js");
  });
});