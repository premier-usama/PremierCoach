import type { ParsedScenarioMethod } from "../discover/parseScenarioCs.js";

const STEP_PHRASES: [RegExp, string][] = [
  [/^create subcontract$/i, "Create and approve the subcontract on the Subcontract screen."],
  [/^create newapinvoices?$/i, "Enter the vendor invoice on the New AP Invoice screen and add it to the batch."],
  [/^verify audit report$/i, "Open the audit report and confirm job and general-ledger transactions look correct."],
  [/^verify newapinvoices?$/i, "Confirm the invoice on Posted AP Invoices shows as posted."],
  [/^verify newapinvoice paid$/i, "Confirm the invoice on Posted AP Invoices shows as paid."],
  [/^payinvoice using credit card/i, "Pay the invoice from New AP Invoice using a credit card."],
  [/^payinvoice using cheque/i, "Pay the invoice from New AP Invoice by cheque."],
  [/^print cheques?$/i, "Print cheques on the Print Check screen and post the payment."],
  [/^create a po$/i, "Create the purchase order on the Purchase Orders screen."],
  [/^add po receipt$/i, "Record the PO receipt on the PO Receipt screen."],
  [/^create an ap invoice with subcontract$/i, "Create and post an AP invoice linked to the subcontract."],
  [/^reverse invoice$/i, "Reverse the invoice from Posted AP Invoices."],
  [/^change transaction date$/i, "Change the transaction date on the posted invoice."],
  [/^change distribution/i, "Revise the invoice to change how costs are distributed."],
];

function isTechnicalStep(line: string): boolean {
  const t = line.trim();
  if (t.length < 2) return true;
  if (/^this\./i.test(t)) return true;
  if (/WebDriver/i.test(t)) return true;
  if (/^\/\//.test(t)) return true;
  if (/^Updated by Ranger/i.test(t)) return true;
  if (/^Part \d+:/i.test(t)) return true;
  if (/^Address browser/i.test(t)) return true;
  if (/^GIVEN$|^WHEN$|^THEN$/i.test(t)) return true;
  if (/^Created by Ranger/i.test(t)) return true;
  return false;
}

export function humanizeScenarioStep(comment: string): string {
  const raw = comment.trim().replace(/^Mandatory Step:\s*/i, "");
  for (const [re, replacement] of STEP_PHRASES) {
    if (re.test(raw)) {
      return replacement;
    }
  }
  let text = raw
    .replace(/^Create NewAPInvoices$/i, "Enter the invoice on New AP Invoice and add it to the batch.")
    .replace(/NewAPInvoice/gi, "New AP Invoice")
    .replace(/PO Receipt/gi, "PO receipt")
    .replace(/Audit Report/gi, "audit report");
  if (text.endsWith(".")) {
    return text;
  }
  if (text.length > 0 && /^[A-Z]/.test(text)) {
    return `${text}.`;
  }
  return raw;
}

export function businessStepsFromMethod(method: ParsedScenarioMethod): string[] {
  const fromComments = method.steps
    .filter((s) => !isTechnicalStep(s))
    .map(humanizeScenarioStep)
    .filter((s, i, arr) => s.length > 2 && arr.indexOf(s) === i);
  if (fromComments.length > 0) {
    return fromComments.slice(0, 8);
  }
  if (method.description) {
    return [humanizeGoal(method.description)];
  }
  return [`Complete the ${method.moduleRefs[0] ?? "module"} workflow on the screens used in staging scenarios.`];
}

export function humanizeGoal(description: string): string {
  let d = description.trim();
  d = d.replace(/^Verify that\s+/i, "");
  d = d.replace(/^Verify\s+/i, "");
  d = d.replace(/\.$/, "");
  if (d.length > 0) {
    d = d.charAt(0).toUpperCase() + d.slice(1);
  }
  return d;
}

export function businessTitleFromMethod(method: ParsedScenarioMethod): string {
  const desc = method.description?.trim();
  if (desc && desc.length > 8 && !/^verify that the pay invoices functionality/i.test(desc)) {
    const goal = humanizeGoal(desc);
    if (goal.length < 72) {
      return goal;
    }
    return goal.slice(0, 69) + "…";
  }
  const steps = businessStepsFromMethod(method);
  if (steps[0]) {
    const short = steps[0].replace(/\.$/, "");
    if (short.length <= 70) {
      return short;
    }
  }
  return humanizeGoal(method.testName.replace(/_/g, " ").replace(/^(Smoke|Reg)\s+\d+\s*/i, ""));
}

export function businessOutcomeFromMethod(method: ParsedScenarioMethod): string {
  const desc = method.description?.trim();
  if (desc) {
    const g = humanizeGoal(desc);
    if (/successfully/i.test(desc) || /working/i.test(desc)) {
      return `You achieve the intended result: ${g.charAt(0).toLowerCase() + g.slice(1)}.`;
    }
    if (/error|not|cannot|blocked|duplicate/i.test(desc)) {
      return `The system behaves as expected for this rule: ${g.charAt(0).toLowerCase() + g.slice(1)}.`;
    }
    return g.endsWith(".") ? g : `${g}.`;
  }
  return "The staging scenario confirms the expected business outcome on the relevant screens.";
}

export function businessActorForAp(): string {
  return "Accounts Payable user";
}