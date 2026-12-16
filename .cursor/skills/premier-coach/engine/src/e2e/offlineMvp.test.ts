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

const config: AppConfig = {
  adoCollectionUrl: "https://dev.azure.com/JonasPremier",
  adoProject: "Core",
  adoRepoName: "Automation",
  adoBranch: "Staging",
  adoPat: undefined,
  premierCoachRepoRoot: "D:/PremierCoach/PremierCoach",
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
    await renderHtml(workflow, dir);
    process.env.PREMIER_COACH_REQUIRE_HTML = "1";
    const validation = await validateFeatureFolder(dir, config);
    expect(validation.ok).toBe(true);
    const html = await fs.readFile(path.join(dir, "index.html"), "utf8");
    expect(html).toContain("Vendor");
    expect(html).toContain("tooltip");
  });
});