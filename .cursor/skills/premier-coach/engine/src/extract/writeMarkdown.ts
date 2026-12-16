import type { WorkflowDocument } from "../validate/workflowModel.js";
import type { EvidencePack } from "../discover/evidencePack.js";

export function renderFeatureDiscoveryMarkdown(
  workflow: WorkflowDocument,
  pack: EvidencePack
): string {
  const unknown = "Unknown — not found in Automation Staging";

  const scenarios = workflow.customerUsageScenarios
    .map((s) => {
      return `### ${s.title}
- **Actor:** ${s.actor}
- **Goal:** ${s.goal}
- **Steps:**
${s.steps.map((st, i) => `  ${i + 1}. ${st}`).join("\n")}
- **Outcome:** ${s.outcome}`;
    })
    .join("\n\n");

  const prereqBlock =
    pack.prerequisites && pack.prerequisites.length > 0
      ? pack.prerequisites
          .map((p) =>
            p
              .replace(/PrepareTestData/gi, "enter values on")
              .replace(/PoC TestData/gi, "your test company data")
              .replace(/Automation Staging/gi, "staging")
          )
          .map((p) => `- ${p}`)
          .join("\n")
      : unknown;

  const howItWorks =
    workflow.mockupScreens[0]?.narrative ??
    `End-to-end behavior for **${workflow.defaultPath}** is described in the usage scenarios below.`;

  const rules = workflow.scenarios
    .filter((s) => s.kind === "happy" || s.kind === "alternate")
    .slice(0, 8)
    .map((s) => `- **${s.name}:** ${s.steps.slice(0, 3).join(" ")}`)
    .join("\n");

  const exceptions = workflow.scenarios
    .filter((s) => s.kind === "exception")
    .map((s) => `- **${s.name}:** ${s.steps.slice(0, 2).join(" ")}`)
    .join("\n");

  const alternates =
    workflow.screens.length > 1
      ? workflow.screens
          .filter((s) => s !== workflow.defaultPath)
          .map((s) => `- Related screen: **${s}**`)
          .join("\n")
      : "See Alternative Scenarios in the usage sections above.";

  return `# Feature Discovery: ${workflow.feature}

## Feature Overview
${workflow.feature} — primary path **${workflow.defaultPath}**. This guide explains what accounts payable staff do on each screen and what they should see afterward. Content is derived from verified Automation Staging scenarios (not from application source code).

## How This Module Works
${howItWorks}

## Business Purpose
Accounts payable staff record vendor invoices, post them so job and general-ledger entries are created, and then pay, revise, reverse, or adjust them. Invoices can be tied to subcontracts or purchase orders so line details flow from those documents.

## Customer Usage Scenarios
${scenarios}

## Prerequisites (and where to fill them)
${prereqBlock}

| Prerequisite | Where to fill |
| --- | --- |
| Vendor, company, invoice lines | **New AP Invoice** |
| Subcontract link | **Subcontract** first, then link on New AP Invoice |
| Purchase order link | **Purchase Orders** and **PO Receipt**, then link on New AP Invoice |
| Posted invoice follow-up | **Posted AP Invoices** |

## User Roles and Permissions
Accounts payable users work in the Accounts Payable module. Some actions (for example adding a vendor from the invoice without posting) assume the user is authorized for that task. Specific security roles or asset names: ${unknown}. Search terms: role, permission, security group.

## Feature Configurations
Company payment methods, discount terms, tax groups, and approval settings appear in the scenarios where they affect outcomes. Full company setup beyond that: ${unknown}. Search terms: company option, payment method setup, approval.

## End-to-End Business Workflow (${workflow.defaultPath})
${workflow.nodes
  .filter((n) => n.type !== "start" && n.type !== "end")
  .map((n, i) => `${i + 1}. ${n.label}`)
  .join("\n")}

## Business Rules and Validations
${rules || "See Customer Usage Scenarios for rules enforced in staging."}

## Alternative Scenarios
${alternates}

## Exception Handling
${exceptions || unknown}

## Module Dependencies
- **Subcontract** — linked invoices and retainage
- **Purchase Orders / PO Receipt** — PO-linked invoices
- **Posted AP Invoices** — status, pay follow-up, revise, reverse
- **Audit Report** — transactions after post or payment
- **Revise AP Invoice**, **Pending / Approve / Rejected AP Invoices** — approval and revise paths
- **Print Check**, **Manual Check**, **Direct Deposits** — payment posting
- **New / Pending Payment Proposal** — payment runs

## Evidence basis
This document was built from Automation Staging PoC test scenarios for ${workflow.feature}. Technical traceability is stored in the companion workflow JSON only.

## Required Test Data / Required Fields
${workflow.requiredData.map((r) => `- **${r.field}** (required: ${r.required})`).join("\n")}

## Screens
Screens were not captured for this run (no live application URL and login were supplied). Re-run with URL, username, password, and client id to add images under \`screens/\` in this folder.

## Known Limitations
Staging scenarios confirm outcomes on key screens; they do not list every field label on every form. Live screenshots need a separate capture step. Policy “why” beyond what scenarios assert may still need product documentation.

## Frequently Asked Questions
**How do I start with New AP Invoice?** Work through **Customer Usage Scenarios** above, beginning with the default path on New AP Invoice: link prerequisites, enter the invoice, post, and confirm on the audit report and Posted AP Invoices.

**Where do payment methods differ?** Credit card, cheque, direct deposit, manual cheque, and online payment are each exercised from New AP Invoice in the scenarios summarized in the pay-invoice usage section.
`;
}