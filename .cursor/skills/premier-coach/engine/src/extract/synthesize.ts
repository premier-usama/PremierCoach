import type { EvidencePack } from "../discover/evidencePack.js";
import type { WorkflowDocument } from "../validate/workflowModel.js";

function unknownLabel(scopePath?: string): string {
  return `Unknown — not found in ${scopePath ?? "Core/Phoenix/Staging"}`;
}

function slug(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 48);
}

function inferFieldsFromExcerpt(excerpt: string): string[] {
  const fields = new Set<string>();
  const patterns = [
    /"(?:Field|Label|Caption)":\s*"([^"]+)"/gi,
    /Set(?:Text|Value)?\s*\(\s*"([^"]+)"/gi,
    /Enter\s+([A-Za-z][A-Za-z0-9\s]{1,40})/gi,
    /vendor/gi,
    /company/gi,
    /invoice/gi,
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
  const UNKNOWN = unknownLabel(pack.connect.scopePath);
  const branch = pack.connect.branch;
  const commit = pack.connect.commitId;
  const topPaths = pack.files.slice(0, 5).map((f) => f.path);
  const primarySource = pack.files[0];
  const sourceRef = primarySource
    ? [{ path: primarySource.path, branch, commit }]
    : pack.matchedPaths.slice(0, 1).map((p) => ({ path: p, branch, commit }));

  const allExcerpt = pack.files.map((f) => f.excerpt).join("\n");
  const fields = inferFieldsFromExcerpt(allExcerpt);
  const screenTitle = pack.defaultPath;
  const screenId = slug(screenTitle) || "primary-screen";

  const scenarioSteps = primarySource
    ? [
        `Open ${screenTitle} (see test navigation in source).`,
        "Complete required fields per automation steps.",
        "Submit/save per test assertions.",
      ]
    : [UNKNOWN];

  const controls =
    fields.length > 0
      ? fields.map((label, i) => ({
          id: `${screenId}-field-${i}`,
          label,
          dataSource: UNKNOWN,
          prerequisites: [] as string[],
          sources: sourceRef.length ? sourceRef : [{ path: "(no file fetched)", branch, commit }],
        }))
      : [
          {
            id: `${screenId}-placeholder`,
            label: "(fields not parsed from excerpts)",
            dataSource: UNKNOWN,
            prerequisites: [] as string[],
            sources: sourceRef.length ? sourceRef : [{ path: "(no file fetched)", branch, commit }],
          },
        ];

  const customerUsageScenarios = [
    {
      id: slug(`${pack.feature}-default`),
      title: `${pack.feature} — default path (${pack.defaultPath})`,
      actor: UNKNOWN,
      goal: `Exercise ${pack.feature} via ${pack.defaultPath} as covered by Automation tests.`,
      steps: scenarioSteps,
      outcome: primarySource
        ? "Expected state asserted in automation tests (see Sources)."
        : UNKNOWN,
      sources:
        pack.files.length > 0
          ? pack.files.slice(0, 3).map((f) => ({ path: f.path, branch: f.branch, commit: f.commitId }))
          : sourceRef,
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