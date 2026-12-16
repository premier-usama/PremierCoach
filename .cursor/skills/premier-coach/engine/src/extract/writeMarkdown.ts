import type { WorkflowDocument } from "../validate/workflowModel.js";
import type { EvidencePack } from "../discover/evidencePack.js";

export function renderFeatureDiscoveryMarkdown(
  workflow: WorkflowDocument,
  pack: EvidencePack
): string {
  const scope = pack.connect.scopePath ?? "Core/Phoenix/Staging";
  const unknown = `Unknown — not found in ${scope}`;
  const scenarios = workflow.customerUsageScenarios
    .map((s) => {
      const sources = s.sources.map((x) => x.path).join(", ");
      return `### ${s.title}
- **Actor:** ${s.actor}
- **Goal:** ${s.goal}
- **Steps:**
${s.steps.map((st, i) => `  ${i + 1}. ${st}`).join("\n")}
- **Outcome:** ${s.outcome}
- **Sources:** ${sources}`;
    })
    .join("\n\n");

  const alternates =
    pack.alternatePathHints.length > 0
      ? pack.alternatePathHints.map((p) => `- ${p}`).join("\n")
      : unknown;

  const tests = pack.matchedPaths
    .slice(0, 40)
    .map((p) => `- ${p}`)
    .join("\n");

  return `# Feature Discovery: ${workflow.feature}

## Feature Overview
${workflow.feature} on path **${workflow.defaultPath}**. Evidence branch: **${pack.connect.branch}** @ \`${pack.connect.commitShort}\`.

## Business Purpose
Derived from TFVC **${scope}** only. Gaps are labeled explicitly.

## Customer Usage Scenarios
${scenarios}

## Prerequisites
${unknown} unless cited in excerpts. Search terms: ${pack.searchTerms.join(", ")}.

## User Roles and Permissions
${unknown} unless stated in fixtures.

## Feature Configurations
${unknown} unless referenced in fetched files.

## End-to-End Business Workflow (${workflow.defaultPath})
1. Start
2. ${workflow.defaultPath}
3. Complete (per test assertions)

## Business Rules and Validations
See related automation tests; rules not explicitly parsed are Unknown.

## Alternative Scenarios
${alternates}

## Exception Handling
See negative/exception tests in Related Automation Test Cases if present.

## Module Dependencies
${unknown} unless navigation steps name other modules.

## Related Automation Test Cases
${tests}

## Required Test Data / Required Fields
${workflow.requiredData.map((r) => `- ${r.field} (required: ${r.required}) — ${r.sources[0]?.path ?? ""}`).join("\n")}

## Known Limitations
Automation tests may omit business "why", UI layout, and roles. Mockups are wireframes from field hints only.

## Frequently Asked Questions
**How do I create ${workflow.feature}?** Default teaching path: ${workflow.defaultPath} when no creation method is specified.
`;
}