import type { WorkflowDocument } from "../validate/workflowModel.js";

export interface PremierWorkflowPayload {
  schemaVersion: string;
  meta: {
    dataStatus: "illustrative" | "verified" | "unknown";
    sourceNote: string;
    featureId: string;
  };
  feature: {
    moduleName: string;
    featureName: string;
    description: string;
    businessPurpose: string;
    relatedModules: string[];
  };
  prerequisites: Array<{
    id: string;
    name: string;
    category: string;
    classification: string;
    description: string;
    explanation: string;
    screen: string;
    module: string;
    dependsOn: string[];
  }>;
  workflow: {
    startStepId: string;
    steps: Array<{
      id: string;
      title: string;
      description: string;
      nodeType: string;
      screen: string;
      expectedResult: string;
    }>;
    connections: Array<{
      id: string;
      from: string;
      to: string;
      condition: string;
      kind: string;
    }>;
  };
  scenarios: Array<{
    id: string;
    title: string;
    businessPurpose: string;
    description: string;
    whenToUse: string;
    outcome: string;
    applicableStepIds: string[];
  }>;
  explanations: Array<{
    id: string;
    stepId: string;
    content: string;
    sequence: number | null;
  }>;
}

const MODULE_NAMES: Record<string, string> = {
  ap: "Accounts Payable",
  ar: "Accounts Receivable",
  po: "Purchase Orders",
  gl: "General Ledger",
};

function slug(value: string, max = 48): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, max);
}

function moduleNameFor(feature: string): string {
  const key = feature.trim().toLowerCase().replace(/\s+/g, " ");
  if (key.includes("ap") || key === "ap invoice") return MODULE_NAMES.ap ?? feature;
  return MODULE_NAMES[key] ?? feature;
}

function nodeTypeToTemplate(type: WorkflowDocument["nodes"][0]["type"]): string {
  switch (type) {
    case "start":
      return "start";
    case "end":
      return "end";
    case "decision":
      return "decision";
    case "screen":
      return "action";
    case "action":
    default:
      return "action";
  }
}

function screenTitleFromNode(node: WorkflowDocument["nodes"][0], workflow: WorkflowDocument): string {
  if (node.type !== "screen") return "";
  const label = node.label.trim();
  for (const s of workflow.screens) {
    if (label.toLowerCase().includes(s.toLowerCase()) || s.toLowerCase().includes(label.split("—")[0]!.trim().toLowerCase())) {
      return s;
    }
  }
  const parts = label.split("—");
  return parts[0]!.trim() || label;
}

function inferApplicableStepIds(
  scenarioSteps: string[],
  steps: PremierWorkflowPayload["workflow"]["steps"],
  screenNames: string[]
): string[] {
  const ids = new Set<string>();
  const haystack = scenarioSteps.join(" ").toLowerCase();

  for (const step of steps) {
    const titleLower = step.title.toLowerCase();
    if (haystack.includes(titleLower) || titleLower.split(" ").some((w) => w.length > 4 && haystack.includes(w))) {
      ids.add(step.id);
    }
    if (step.screen && haystack.includes(step.screen.toLowerCase())) {
      ids.add(step.id);
    }
  }

  for (const name of screenNames) {
    const n = name.toLowerCase();
    if (!haystack.includes(n)) continue;
    const match = steps.find(
      (st) =>
        st.screen.toLowerCase() === n ||
        st.title.toLowerCase().includes(n) ||
        n.includes(st.title.toLowerCase().slice(0, 12))
    );
    if (match) ids.add(match.id);
  }

  if (ids.size === 0 && steps.length > 1) {
    const middle = steps.filter((s) => s.nodeType !== "start" && s.nodeType !== "end");
    middle.slice(0, 3).forEach((s) => ids.add(s.id));
  }

  return [...ids];
}

export function toPremierWorkflowPayload(workflow: WorkflowDocument): PremierWorkflowPayload {
  const primaryNarrative =
    [...workflow.mockupScreens].sort((a, b) => a.order - b.order)[0]?.narrative?.trim() ?? "";

  const featureName = workflow.feature;
  const relatedModules = uniqueStrings(workflow.screens);

  const steps = workflow.nodes.map((node) => ({
    id: node.id,
    title: node.label,
    description: "",
    nodeType: nodeTypeToTemplate(node.type),
    screen: screenTitleFromNode(node, workflow),
    expectedResult: "",
  }));

  const startStep = steps.find((s) => s.nodeType === "start") ?? steps[0];
  const startStepId = startStep?.id ?? "";

  const connections = workflow.edges.map((edge, index) => ({
    id: `connection-${index + 1}`,
    from: edge.from,
    to: edge.to,
    condition: edge.label?.trim() ?? "",
    kind: "primary",
  }));

  const prereqSeen = new Set<string>();
  const prerequisites: PremierWorkflowPayload["prerequisites"] = [];

  for (const item of workflow.requiredData) {
    const text = item.field.trim();
    const key = text.toLowerCase();
    if (!text || prereqSeen.has(key)) continue;
    prereqSeen.add(key);
    prerequisites.push({
      id: slug(`req-${text}`) || `req-${prerequisites.length + 1}`,
      name: text,
      category: "Data entry",
      classification: item.required ? "mandatory" : "conditional",
      description: item.required ? "Required before you can complete this workflow." : "Needed only for certain paths.",
      explanation: "",
      screen: workflow.defaultPath,
      module: moduleNameFor(featureName),
      dependsOn: [],
    });
  }

  for (const screen of workflow.mockupScreens) {
    for (const p of screen.prerequisites) {
      const text = p.text.trim();
      const key = text.toLowerCase();
      if (!text || prereqSeen.has(key)) continue;
      prereqSeen.add(key);
      prerequisites.push({
        id: slug(`pr-${text}`) || `pr-${prerequisites.length + 1}`,
        name: text.length > 80 ? `${text.slice(0, 77)}…` : text,
        category: "Prerequisite",
        classification: "unspecified",
        description: text,
        explanation: "",
        screen: screen.title,
        module: "",
        dependsOn: [],
      });
    }
  }

  const scenarios = workflow.customerUsageScenarios.map((s) => ({
    id: s.id,
    title: s.title,
    businessPurpose: s.goal,
    description: s.steps.map((st, i) => `${i + 1}. ${st}`).join("\n"),
    whenToUse: s.actor ? `Actor: ${s.actor}` : "",
    outcome: s.outcome,
    applicableStepIds: inferApplicableStepIds(s.steps, steps, workflow.screens),
  }));

  let sequence = 1;
  const explanations: PremierWorkflowPayload["explanations"] = [];
  for (const step of steps) {
    if (step.nodeType === "start" || step.nodeType === "end") continue;
    let content = step.title;
    if (step.screen) {
      const mock = workflow.mockupScreens.find(
        (m) => m.title.toLowerCase() === step.screen.toLowerCase() || m.id === step.id
      );
      if (mock?.narrative) {
        content = `${step.title}\n\n${mock.narrative}`;
      }
    }
    explanations.push({
      id: `e-${step.id}`,
      stepId: step.id,
      content,
      sequence: sequence++,
    });
  }

  const verified =
    workflow.sources.length > 0 &&
    workflow.sources.some(
      (s) =>
        s.path.includes("Automation") ||
        s.path.includes("PhoenixAutomation") ||
        s.path.includes("TestScenarios")
    );

  return {
    schemaVersion: "1.0",
    meta: {
      dataStatus: verified ? "verified" : "unknown",
      sourceNote: verified
        ? "Content is based on Automation Staging PoC scenarios. Confirm field rules with your company procedures."
        : "Some details could not be verified against Automation Staging.",
      featureId: slug(featureName) || "feature",
    },
    feature: {
      moduleName: moduleNameFor(featureName),
      featureName,
      description: primaryNarrative
        ? `Primary path: ${workflow.defaultPath}. ${primaryNarrative}`
        : `Primary path: ${workflow.defaultPath}.`,
      businessPurpose: primaryNarrative || `Complete ${workflow.defaultPath} using the steps in this guide.`,
      relatedModules,
    },
    prerequisites,
    workflow: {
      startStepId,
      steps,
      connections,
    },
    scenarios,
    explanations,
  };
}

function uniqueStrings(items: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of items) {
    const t = item.trim();
    if (!t) continue;
    const k = t.toLowerCase();
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(t);
  }
  return out;
}

/** Safe JSON for embedding in HTML script tags. */
export function embedWorkflowJson(payload: PremierWorkflowPayload): string {
  return JSON.stringify(payload).replace(/</g, "\\u003c");
}