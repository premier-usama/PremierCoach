import { describe, expect, it } from "vitest";
import fs from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import { validateFeatureFolder } from "./validateOutputs.js";
import type { AppConfig } from "../config.js";

const config: AppConfig = {
  adoCollectionUrl: "https://dev.azure.com/JonasPremier",
  adoProject: "Core",
  adoSource: "local",
  tfvcScopePath: "$/Core/Phoenix/Staging",
  adoRepoName: "Automation",
  adoBranch: "Staging",
  adoPat: undefined,
  premierCoachRepoRoot: "D:/PremierCoach/PremierCoach",
  httpRetryCount: 0,
};

const sampleWorkflow = {
  feature: "AP Invoice",
  defaultPath: "New AP Invoice",
  screens: ["New AP Invoice"],
  nodes: [
    { id: "start", label: "Start", type: "start" },
    { id: "screen", label: "New AP Invoice", type: "screen" },
    { id: "end", label: "End", type: "end" },
  ],
  edges: [
    { from: "start", to: "screen" },
    { from: "screen", to: "end" },
  ],
  requiredData: [{ field: "Vendor", required: true, sources: [{ path: "tests/a.cs", branch: "Staging" }] }],
  scenarios: [
    {
      name: "happy",
      kind: "happy",
      steps: ["step"],
      sources: [{ path: "tests/a.cs", branch: "Staging" }],
    },
  ],
  customerUsageScenarios: [
    {
      id: "default",
      title: "AP Invoice — default path (New AP Invoice)",
      actor: "Unknown — not found in Automation Staging",
      goal: "Create invoice",
      steps: ["Navigate"],
      outcome: "Saved",
      sources: [{ path: "tests/a.cs", branch: "Staging" }],
    },
  ],
  mockupScreens: [
    {
      id: "screen",
      title: "New AP Invoice",
      order: 1,
      prerequisites: [{ text: "Unknown", sources: [{ path: "tests/a.cs", branch: "Staging" }] }],
      controls: [
        {
          id: "vendor",
          label: "Vendor",
          dataSource: "Unknown",
          prerequisites: [],
          sources: [{ path: "tests/a.cs", branch: "Staging" }],
        },
      ],
    },
  ],
  sources: [{ path: "tests/a.cs", branch: "Staging" }],
};

describe("validateFeatureFolder", () => {
  it("passes for matching md and json", async () => {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), "pc-"));
    await fs.writeFile(path.join(dir, "FeatureDiscoveryAPInvoice.workflow.json"), JSON.stringify(sampleWorkflow));
    await fs.writeFile(
      path.join(dir, "FeatureDiscoveryAPInvoice.md"),
      "## Customer Usage Scenarios\n\nAP Invoice — default path (New AP Invoice)"
    );
    const prev = process.env.PREMIER_COACH_REQUIRE_HTML;
    delete process.env.PREMIER_COACH_REQUIRE_HTML;
    const result = await validateFeatureFolder(dir, config);
    if (prev) process.env.PREMIER_COACH_REQUIRE_HTML = prev;
    expect(result.ok).toBe(true);
  });

});