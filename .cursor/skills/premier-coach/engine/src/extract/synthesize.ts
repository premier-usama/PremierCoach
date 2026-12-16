import type { EvidencePack } from "../discover/evidencePack.js";
import type { ParsedScenarioMethod } from "../discover/parseScenarioCs.js";
import {
  businessActorForAp,
  businessOutcomeFromMethod,
  businessStepsFromMethod,
  businessTitleFromMethod,
  humanizeGoal,
} from "./businessVoice.js";
import type { WorkflowDocument } from "../validate/workflowModel.js";

const EVIDENCE_LABEL = "Automation Staging (PhoenixAutomation PoC scenarios)";

function unknownLabel(pack: EvidencePack): string {
  const scope = pack.connect.scopePath ?? EVIDENCE_LABEL;
  return `Unknown — not found in ${scope}`;
}

function slug(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 48);
}

function sourceRef(path: string, branch: string, commit: string) {
  return { path, branch, commit };
}

function methodToCustomerScenario(
  method: ParsedScenarioMethod,
  filePath: string,
  branch: string,
  commit: string,
  feature: string
) {
  const title = businessTitleFromMethod(method);
  const steps = businessStepsFromMethod(method);
  const goal =
    method.description?.trim() ?
      humanizeGoal(method.description)
    : `Use ${feature} on the screens covered by staging scenarios.`;
  return {
    id: slug(method.methodName || title),
    title,
    actor: businessActorForAp(),
    goal,
    steps,
    outcome: businessOutcomeFromMethod(method),
    sources: [sourceRef(`${filePath}#${method.methodName}`, branch, commit)],
  };
}

function methodToTechnicalScenario(
  method: ParsedScenarioMethod,
  filePath: string,
  branch: string,
  commit: string
) {
  const kind =
    method.category.toLowerCase().includes("exception") ||
    method.testName.toLowerCase().includes("negative")
      ? ("exception" as const)
      : method.category.toLowerCase().includes("alternate")
        ? ("alternate" as const)
        : ("happy" as const);
  return {
    name: businessTitleFromMethod(method),
    kind,
    steps: businessStepsFromMethod(method),
    sources: [sourceRef(filePath, branch, commit)],
  };
}

function buildFromParsedScenarios(pack: EvidencePack): WorkflowDocument {
  const branch = pack.connect.branch;
  const commit = pack.connect.commitId;
  const primary = pack.parsedScenarios![0];
  const methods = primary.methods.slice(0, 12);
  const primaryPath = primary.filePath;

  const customerUsageScenarios = methods.map((m) =>
    methodToCustomerScenario(m, primaryPath, branch, commit, pack.feature)
  );

  const scenarios = methods.map((m) =>
    methodToTechnicalScenario(m, primaryPath, branch, commit)
  );

  const prereqTexts =
    pack.prerequisites && pack.prerequisites.length > 0
      ? pack.prerequisites
      : [unknownLabel(pack)];

  const prerequisiteSources = [sourceRef(primaryPath, branch, commit)];

  const howItWorks = [
    "On **New AP Invoice** you enter vendor invoices, link subcontracts or purchase orders when needed, and post a batch.",
    "After posting, review the **audit report**, then confirm the invoice on **Posted AP Invoices**.",
    "You can pay from New AP Invoice or follow up on Posted AP Invoices for memos, revisions, and reversals.",
  ].join(" ");

  const screenId = slug(pack.defaultPath) || "new-ap-invoice";
  const topPaths = pack.matchedPaths.slice(0, 15);

  return {
    feature: pack.feature,
    defaultPath: pack.defaultPath,
    screens: [pack.defaultPath, "Posted AP Invoice", "Audit Report"],
    nodes: [
      { id: "start", label: "Start", type: "start" },
      { id: "prep", label: "Complete prerequisites on related screens", type: "action" },
      { id: screenId, label: pack.defaultPath, type: "screen" },
      { id: "post", label: "Post the batch", type: "action" },
      { id: "verify", label: "Confirm on audit report and Posted AP Invoices", type: "action" },
      { id: "end", label: "Complete", type: "end" },
    ],
    edges: [
      { from: "start", to: "prep" },
      { from: "prep", to: screenId },
      { from: screenId, to: "post" },
      { from: "post", to: "verify" },
      { from: "verify", to: "end" },
    ],
    requiredData: [
      {
        field: "Vendor, company, and invoice lines on New AP Invoice",
        required: true,
        sources: [sourceRef(primaryPath, branch, commit)],
      },
    ],
    scenarios,
    customerUsageScenarios,
    mockupScreens: [
      {
        id: screenId,
        title: pack.defaultPath,
        order: 1,
        narrative: howItWorks,
        prerequisites: prereqTexts.map((text) => ({
          text,
          sources: prerequisiteSources,
        })),
        controls: [],
      },
    ],
    sources: topPaths.map((p) => ({ path: p, branch, commit })),
  };
}

function inferFieldsFromExcerpt(excerpt: string): string[] {
  const fields = new Set<string>();
  const patterns = [
    /"(?:Field|Label|Caption)":\s*"([^"]+)"/gi,
    /Set(?:Text|Value)?\s*\(\s*"([^"]+)"/gi,
  ];
  for (const re of patterns) {
    let m: RegExpExecArray | null;
    while ((m = re.exec(excerpt)) !== null) {
      const label = m[1] ?? m[0];
      if (label && label.length < 50) {
        fields.add(label.trim());
      }
    }
  }
  return [...fields].slice(0, 12);
}

export function synthesizeWorkflowFromEvidence(pack: EvidencePack): WorkflowDocument {
  if (pack.parsedScenarios?.length && pack.evidenceSource === "automation-poc-scenarios") {
    return buildFromParsedScenarios(pack);
  }

  const UNKNOWN = unknownLabel(pack);
  const branch = pack.connect.branch;
  const commit = pack.connect.commitId;
  const topPaths = pack.files.slice(0, 5).map((f) => f.path);
  const primarySource = pack.files[0];
  const sourceRefList = primarySource
    ? [{ path: primarySource.path, branch, commit }]
    : pack.matchedPaths.slice(0, 1).map((p) => ({ path: p, branch, commit }));

  const allExcerpt = pack.files.map((f) => f.excerpt).join("\n");
  const fields = inferFieldsFromExcerpt(allExcerpt);
  const screenTitle = pack.defaultPath;
  const screenId = slug(screenTitle) || "primary-screen";

  const scenarioSteps = primarySource
    ? [
        `Open ${screenTitle} (see test navigation in source).`,
        "Complete the required fields on this screen.",
        "Save or post according to your company process.",
      ]
    : [UNKNOWN];

  const controls =
    fields.length > 0
      ? fields.map((label, i) => ({
          id: `${screenId}-field-${i}`,
          label,
          dataSource: UNKNOWN,
          prerequisites: [] as string[],
          sources: sourceRefList.length
            ? sourceRefList
            : [{ path: "(no file fetched)", branch, commit }],
        }))
      : [];

  const customerUsageScenarios = [
    {
      id: slug(`${pack.feature}-default`),
      title: `${pack.feature} — default path (${pack.defaultPath})`,
      actor: UNKNOWN,
      goal: `Exercise ${pack.feature} via ${pack.defaultPath} as covered by automation scenarios.`,
      steps: scenarioSteps,
      outcome: primarySource
        ? "The screens show the expected posted or paid state described in the staging scenarios."
        : UNKNOWN,
      sources:
        pack.files.length > 0
          ? pack.files.slice(0, 3).map((f) => ({ path: f.path, branch, commit: f.commitId }))
          : sourceRefList,
    },
  ];

  return {
    feature: pack.feature,
    defaultPath: pack.defaultPath,
    screens: [screenTitle],
    nodes: [
      { id: "start", label: "Start", type: "start" },
      { id: screenId, label: screenTitle, type: "screen" },
      { id: "end", label: "Complete", type: "end" },
    ],
    edges: [
      { from: "start", to: screenId },
      { from: screenId, to: "end" },
    ],
    requiredData: controls.slice(0, 5).map((c) => ({
      field: c.label,
      required: true,
      sources: c.sources,
    })),
    scenarios: [
      {
        name: "happy-path-from-staging",
        kind: "happy" as const,
        steps: scenarioSteps,
        sources: customerUsageScenarios[0].sources,
      },
    ],
    customerUsageScenarios,
    mockupScreens: [
      {
        id: screenId,
        title: screenTitle,
        order: 1,
        prerequisites: [
          {
            text: UNKNOWN,
            sources: customerUsageScenarios[0].sources,
          },
        ],
        controls,
      },
    ],
    sources: topPaths.map((p) => ({ path: p, branch, commit })),
  };
}