import { describe, expect, it } from "vitest";
import type { WorkflowDocument } from "../validate/workflowModel.js";
import { embedWorkflowJson, toPremierWorkflowPayload } from "./toPremierWorkflowPayload.js";

const minimal: WorkflowDocument = {
  feature: "AP Invoice",
  defaultPath: "New AP Invoice",
  screens: ["New AP Invoice", "Posted AP Invoices"],
  nodes: [
    { id: "start", label: "Start", type: "start" },
    { id: "new-ap", label: "New AP Invoice — enter", type: "screen" },
    { id: "end", label: "Done", type: "end" },
  ],
  edges: [
    { from: "start", to: "new-ap" },
    { from: "new-ap", to: "end" },
  ],
  requiredData: [
    { field: "Vendor", required: true, sources: [{ path: "$/Automation/Staging/x.cs", branch: "Staging" }] },
  ],
  scenarios: [],
  customerUsageScenarios: [
    {
      id: "s1",
      title: "Create invoice on New AP Invoice",
      actor: "AP clerk",
      goal: "Record a vendor bill",
      steps: ["On New AP Invoice, enter vendor and post."],
      outcome: "Invoice is posted.",
      sources: [{ path: "$/Automation/Staging/x.cs#m", branch: "Staging", commit: "1" }],
    },
  ],
  mockupScreens: [
    {
      id: "new-ap",
      title: "New AP Invoice",
      order: 1,
      narrative: "Enter vendor invoices in a batch.",
      prerequisites: [{ text: "Vendor on file", sources: [{ path: "p", branch: "Staging" }] }],
      controls: [],
    },
  ],
  sources: [{ path: "$/Automation/Staging/PhoenixAutomation/PoC/TestScenarios/AP/x.cs", branch: "Staging" }],
};

describe("toPremierWorkflowPayload", () => {
  it("maps nodes and edges and strips traceability sources from HTML payload", () => {
    const payload = toPremierWorkflowPayload(minimal);
    expect(payload.feature.featureName).toBe("AP Invoice");
    expect(payload.feature.moduleName).toBe("Accounts Payable");
    expect(payload.workflow.steps).toHaveLength(3);
    expect(payload.workflow.connections).toHaveLength(2);
    expect(payload.meta.dataStatus).toBe("verified");
    expect(payload.prerequisites.some((p) => p.name === "Vendor")).toBe(true);

    const scenarios = payload.scenarios[0]!;
    expect(scenarios.businessPurpose).toBe("Record a vendor bill");
    expect(scenarios.description).toContain("1. On New AP Invoice");
    expect(scenarios.outcome).toBe("Invoice is posted.");
    expect(scenarios.applicableStepIds.length).toBeGreaterThan(0);

    const raw = JSON.stringify(payload);
    expect(raw).not.toContain("TestScenarios");
    expect(raw).not.toContain("$/Automation");
  });

  it("embeds JSON safely for script tags", () => {
    const payload = toPremierWorkflowPayload(minimal);
    payload.feature.description = "<script>alert(1)</script>";
    const embedded = embedWorkflowJson(payload);
    expect(embedded).not.toContain("<script");
    expect(embedded).toContain("\\u003c");
  });
});