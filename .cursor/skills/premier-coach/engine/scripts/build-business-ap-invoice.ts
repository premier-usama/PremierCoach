import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { renderFeatureDiscoveryMarkdown } from "../src/extract/writeMarkdown.js";
import type { WorkflowDocument } from "../src/validate/workflowModel.js";

const scenarioPath =
  "$/Automation/Staging/PhoenixAutomation/PoC/TestScenarios/AP/NewAPInvoicesScenario.cs";
const branch = "Staging";
const commit = "35305";

function src(method: string) {
  return { path: `${scenarioPath}#${method}`, branch, commit };
}

const outDir = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../../../../results/FeatureDiscoveryAPInvoiceDefault"
);

const workflow: WorkflowDocument = {
  feature: "AP Invoice",
  defaultPath: "New AP Invoice",
  screens: [
    "New AP Invoice",
    "Posted AP Invoices",
    "Audit Report",
    "Revise AP Invoice",
    "Pending AP Invoices",
    "Approve AP Invoices",
    "PO Receipt",
    "Purchase Orders",
    "Subcontract",
    "Print Check",
    "Direct Deposits",
  ],
  nodes: [
    { id: "start", label: "Start", type: "start" },
    { id: "prep", label: "Complete prerequisites (subcontract, PO, or job as needed)", type: "action" },
    { id: "new-ap", label: "New AP Invoice — enter and link the invoice", type: "screen" },
    { id: "post", label: "Post the batch", type: "action" },
    { id: "audit", label: "Review the audit report", type: "action" },
    { id: "posted", label: "Confirm on Posted AP Invoices", type: "screen" },
    { id: "end", label: "Done", type: "end" },
  ],
  edges: [
    { from: "start", to: "prep" },
    { from: "prep", to: "new-ap" },
    { from: "new-ap", to: "post" },
    { from: "post", to: "audit" },
    { from: "audit", to: "posted" },
    { from: "posted", to: "end" },
  ],
  requiredData: [
    { field: "Vendor", required: true, sources: [src("ValidatePaymentTabOnNewAndPendingAPScreens")] },
    { field: "Invoice number (unique per vendor, not case-sensitive)", required: true, sources: [src("DuplicateInvoiceNumber")] },
    { field: "Cost item on distribution lines", required: true, sources: [src("RegTC0018")] },
    { field: "Subcontract (when invoice is subcontract-linked)", required: false, sources: [src("CreateNewAPInvoiceLinkedWtihSubcontract")] },
    { field: "Purchase order and posted PO receipt (when PO-linked)", required: false, sources: [src("CreateNewAPInvoiceLinkedWtihPurchaseOrder")] },
    { field: "Job (when costs go to a job)", required: false, sources: [src("ReviseInvoiceRemainingBudget")] },
    { field: "Invoice date and payment terms (due date is calculated)", required: true, sources: [src("VerifyInvoiceDueDateAutoPopulated")] },
  ],
  customerUsageScenarios: [
    {
      id: "create-post-subcontract",
      title: "Create and post an invoice linked to a subcontract",
      actor: "Accounts Payable user",
      goal: "Record a vendor invoice tied to an approved subcontract and post it.",
      steps: [
        "On Subcontract, create the subcontract and confirm it is approved.",
        "On New AP Invoice, select that subcontract, enter the invoice, and add it to the batch.",
        "Post the batch.",
        "Review the audit report for job and general-ledger transactions.",
        "On Posted AP Invoices, confirm the invoice shows as posted.",
      ],
      outcome: "The invoice is posted with subcontract lines and matching audit entries.",
      sources: [src("CreateNewAPInvoiceLinkedWtihSubcontract")],
    },
    {
      id: "create-post-po",
      title: "Create and post an invoice linked to a purchase order",
      actor: "Accounts Payable user",
      goal: "Invoice against a purchase order after the material or service has been received.",
      steps: [
        "Create the purchase order on Purchase Orders.",
        "On PO Receipt, receive against that order and post the receipt.",
        "On New AP Invoice, link the purchase order, enter the invoice, and post the batch.",
        "Review the audit report, then confirm the invoice on Posted AP Invoices.",
      ],
      outcome: "The invoice is posted against the PO with receipt status already confirmed.",
      sources: [src("CreateNewAPInvoiceLinkedWtihPurchaseOrder")],
    },
    {
      id: "pay-invoice",
      title: "Pay a posted invoice from New AP Invoice",
      actor: "Accounts Payable user",
      goal: "Pay vendor invoices using the payment method your company uses.",
      steps: [
        "Create and post the invoice on New AP Invoice if it is not already posted.",
        "From New AP Invoice, open Pay Invoices and choose a method: credit card, cheque, direct deposit, manual cheque, or online payment.",
        "For cheque payments, print and post cheques on Print Check when prompted.",
        "For direct deposit, complete the direct deposit screen and, where your bank requires it, generate and validate the payment file (CPA, NACHA, ABA, or ANZ formats are exercised in staging).",
        "Confirm the audit report for the payment, then verify the invoice shows as paid on Posted AP Invoices.",
      ],
      outcome: "The invoice status becomes paid and payment transactions appear on the audit report.",
      sources: [
        src("PayInvoiceWithCreditCardUsingNewAPInvoice"),
        src("PayInvoiceWithChequeUsingNewAPInvoice"),
        src("PayInvoiceWithDirectDepositUsingNewAPInvoice"),
        src("PayInvoiceWithManualPayMethodUsingNewAPInvoice"),
        src("PayInvoiceWithOnlinePaymentUsingNewAPInvoice"),
      ],
    },
    {
      id: "pay-many-invoices",
      title: "Pay many invoices in one batch or payment run",
      actor: "Accounts Payable user",
      goal: "Settle large volumes without paying invoices one at a time.",
      steps: [
        "Enter multiple invoices in one or more batches on New AP Invoice (staging covers batches of 25 to 50 invoices).",
        "Either use Pay Invoices from New AP Invoice, or create a payment run on New Payment Proposal and post it (or post through Pending Payment Proposal).",
        "Print and post cheques when paying by cheque.",
        "Review the audit report and spot-check paid status on Posted AP Invoices.",
      ],
      outcome: "High-volume batches and payment runs complete without errors in staging.",
      sources: [
        src("Process25InvoicesusingPayInvoiceFeature"),
        src("Process50InvoicesusingNewPaymentRun"),
        src("Process50InvoicesusingPendingPaymentRun"),
        src("PayTenInvoicesLinkedToOneVendor"),
        src("PayTenInvoicesLinkedToTenVendors"),
      ],
    },
    {
      id: "adjust-posted",
      title: "Adjust a posted invoice (memo, date, revise, reverse)",
      actor: "Accounts Payable user",
      goal: "Correct or undo posted invoices after the fact.",
      steps: [
        "Start from a posted subcontract-linked invoice.",
        "Credit or debit memo: on Posted AP Invoices, add a memo, adjust the line amount on New AP Invoice, and post.",
        "Transaction date: change the date on the posted invoice when your process allows.",
        "Revise: open Revise AP Invoice to change distribution or amounts; post the revision and confirm the original invoice is voided or reversed as expected.",
        "Reverse: reverse the invoice from Posted AP Invoices when no blocking payment run exists.",
      ],
      outcome: "Memos post, dates update, revisions replace or adjust the original, or the invoice reverses when allowed.",
      sources: [
        src("CreateCRDRMemo"),
        src("ChangeTransactionDate"),
        src("ChangeDistribution"),
        src("ReverseInvoice"),
        src("ReviseFullyPaidAPInvoice"),
        src("UndoReviseAPInvoice"),
      ],
    },
    {
      id: "refresh-linked-lines",
      title: "Refresh invoice lines when the subcontract, change order, or PO changes",
      actor: "Accounts Payable user",
      goal: "Pick up new prices or quantities from the linked document before posting.",
      steps: [
        "Create the invoice linked to a subcontract, subcontract change order, or purchase order.",
        "After the linked document is revised and posted, return to New AP Invoice.",
        "Use Refresh Lines so the grid matches the updated subcontract, change order, or PO.",
        "Post when the lines and budget control look correct.",
      ],
      outcome: "Line amounts and retainage reflect the latest linked document.",
      sources: [src("RefreshLinesTestCase"), src("RefreshLinesTestCase4"), src("RefreshLinesTestCase7")],
    },
    {
      id: "copy-and-add-from",
      title: "Copy an existing invoice with Add From",
      actor: "Accounts Payable user",
      goal: "Start a new invoice from one that was already posted.",
      steps: [
        "Post an invoice on New AP Invoice.",
        "Open a new invoice on New AP Invoice and use Add From to copy the prior invoice.",
        "Confirm vendor, amounts, and distributions copied correctly before posting.",
      ],
      outcome: "The new invoice carries over the expected values from the source invoice.",
      sources: [src("CopyFromNewAPInvoice")],
    },
    {
      id: "vendor-job-po-rules",
      title: "Vendor, job, purchase order, and duplicate-number rules",
      actor: "Accounts Payable user",
      goal: "Avoid data-entry mistakes the system is designed to catch.",
      steps: [
        "Changing the vendor clears subcontract and purchase order selections on New AP Invoice and Pending AP Invoices.",
        "Job and purchase order are not filled in for you until you choose them.",
        "Posting stops if a required cost item is missing on a line.",
        "The same invoice number for the same vendor is rejected even if the letters differ only by case; duplicates are also caught on pending, approval, and revise screens.",
        "Due date follows the invoice date and payment terms you select.",
      ],
      outcome: "Users get clear validation instead of silent wrong links or duplicate vendor invoices.",
      sources: [
        src("RegTC0014"),
        src("RegTC0033"),
        src("RegTC0018"),
        src("InvoiceCaseSensitivity1669"),
        src("DuplicateInvoiceNumber"),
        src("VerifyInvoiceDueDateAutoPopulated"),
      ],
    },
    {
      id: "retainage-tax-discount",
      title: "Retainage, tax, and discount on the invoice",
      actor: "Accounts Payable user",
      goal: "Understand calculated amounts on linked subcontracts and discounted lines.",
      steps: [
        "When the subcontract uses retainage, retainage amount, percent, and invoice total should calculate before you post.",
        "Tax on multiple lines on the main grid should recalculate when you add or edit lines.",
        "When a discount term credits expense or revenue, the expense column should reflect the discount and the discount should not post as a separate general-ledger account.",
        "Tax should apply to the discounted amount, not the pre-discount total.",
        "A discounted purchase order line can default unit cost on the first and later AP invoices, including while an earlier invoice is still pending.",
      ],
      outcome: "Totals, retainage, tax, and PO unit costs match what staging scenarios expect before and after post.",
      sources: [
        src("RegTC006"),
        src("VerifyTaxIsCalculatedDefect4114"),
        src("Reg0062"),
        src("APDiscountIncludedInTax"),
        src("VerifyDiscountedPOUnitCostOnFirstAndLaterInvoice"),
        src("VerifyDiscountedPOUnitCostWhenEarlierInvoiceIsPending"),
      ],
    },
    {
      id: "approval-and-subcontract-on-later-screens",
      title: "Approvals and changing the subcontract on later screens",
      actor: "Accounts Payable user",
      goal: "Move invoices through pending and approval and know when subcontract can change.",
      steps: [
        "Save batches to Pending AP Invoices; send for approval and post from Pending or Approve AP Invoices as your process requires.",
        "On a normal invoice you can update the subcontract on Pending, Approve, Rejected, and Revise screens.",
        "Invoices created from Sub Pay App keep the subcontract locked on those screens.",
        "If a pending payment run is deleted, invoices that were marked ready to pay should return to outstanding; invoices already paid stay paid.",
        "You cannot reverse an invoice when its payment run has already posted.",
      ],
      outcome: "Approval paths and subcontract edits behave consistently; payment and reversal guards protect posted payments.",
      sources: [
        src("ValidateSubcontractUpdateIsAllowedOnApScreens"),
        src("ValidateSubcontractUpdateIsNotAllowedForSubPayAppInvoicesOnApScreens"),
        src("Defect4132"),
        src("VerifySystemChecksInvoiceStatusBeforeInvoiceReversal"),
      ],
    },
    {
      id: "quick-add-vendor",
      title: "Add a new vendor from the invoice without posting",
      actor: "Accounts Payable user",
      goal: "Create a vendor in the moment and keep working on an unposted batch.",
      steps: [
        "On New AP Invoice, open the vendor lookup and choose Add Vendor.",
        "Enter vendor code, name, purchase category, and address, then save.",
        "Add the invoice line but leave the batch unposted; close and save.",
        "Confirm the vendor appears on the pending batch and in the Vendors list.",
      ],
      outcome: "The new vendor is available immediately without posting the invoice first.",
      sources: [src("VerifyAuthorizedUserCanAddVendorFromAnAPInvoiceWithoutPosting")],
    },
    {
      id: "budget-warnings-calculations",
      title: "Budget control, warnings, and grid calculations",
      actor: "Accounts Payable user",
      goal: "Use budget control and catch labour-line warnings before post.",
      steps: [
        "On subcontract-linked invoices, open Budget Control on New AP Invoice and Pending AP Invoices to compare lines to the budget.",
        "For cost-plus jobs, missing occupation, pay code, quantity, or unit of measure can show a warning on New, Pending, and Revise AP Invoice; you can still post when staging allows.",
        "Grid cells can recalculate numeric expressions; the same checks run on pending, approve, rejected, and revise screens after post.",
        "Remaining budget on a job should stay correct when you revise an invoice within budget.",
      ],
      outcome: "Budget and warning messages align with job setup; calculations stay consistent across screens.",
      sources: [
        src("VerifyInvoiceBudgetControl"),
        src("ValidateWarningMessageOnNewAPAndReviseAPScreens"),
        src("ValidateWarningMessageOnPendingAPScreens"),
        src("ValidatNumricCalculations"),
        src("ReviseInvoiceRemainingBudget"),
      ],
    },
  ],
  scenarios: [
    {
      name: "Vendor change clears subcontract and PO",
      kind: "exception",
      steps: [
        "Change vendor on New AP Invoice or Pending AP Invoices after linking subcontract or PO.",
      ],
      sources: [src("RegTC0014")],
    },
    {
      name: "Paid invoice revise — increase allowed, decrease blocked",
      kind: "alternate",
      steps: [
        "Pay the invoice, then revise to a higher amount and post.",
        "Attempt revise to a lower amount and read the error on the audit report.",
      ],
      sources: [src("ReviseFullyPaidAPInvoice"), src("ReviseFullyPaidAPInvoiceWithLessAmount")],
    },
    {
      name: "Tax code must match tax group",
      kind: "exception",
      steps: ["Post when the selected tax code is not in the tax group; audit report shows an error."],
      sources: [src("RegTC0123")],
    },
  ],
  mockupScreens: [
    {
      id: "new-ap-invoice",
      title: "New AP Invoice",
      order: 1,
      narrative:
        "Enter vendor invoices in a batch. Link a subcontract or purchase order when the invoice should pull lines from those documents. Post when ready, or pay from here after posting.",
      prerequisites: [
        {
          text: "Approved subcontract on the Subcontract screen, or PO plus posted receipt, when you are linking.",
          sources: [src("CreateNewAPInvoiceLinkedWtihSubcontract")],
        },
        {
          text: "Vendor and invoice details your company requires before post.",
          sources: [src("RegTC0018")],
        },
      ],
      controls: [
        {
          id: "vendor",
          label: "Vendor",
          controlType: "lookup",
          dataSource: "Choose the payee. You can add a vendor from the lookup without posting the batch.",
          prerequisites: ["Use Vendors or Add Vendor on the lookup."],
          sources: [src("VerifyAuthorizedUserCanAddVendorFromAnAPInvoiceWithoutPosting")],
        },
        {
          id: "subcontract",
          label: "Subcontract",
          controlType: "lookup",
          dataSource: "Link to an approved subcontract so lines and retainage can flow from it.",
          prerequisites: ["Create the subcontract first."],
          sources: [src("CreateNewAPInvoiceLinkedWtihSubcontract")],
        },
        {
          id: "po",
          label: "Purchase order",
          controlType: "lookup",
          dataSource: "Link to a PO after the PO receipt is posted.",
          prerequisites: ["Purchase order and PO receipt."],
          sources: [src("CreateNewAPInvoiceLinkedWtihPurchaseOrder")],
        },
        {
          id: "invoice-number",
          label: "Invoice number",
          controlType: "text",
          dataSource: "Must be unique per vendor; the system treats different letter casing as the same number.",
          prerequisites: [],
          sources: [src("InvoiceCaseSensitivity1669")],
        },
      ],
    },
    {
      id: "posted-ap",
      title: "Posted AP Invoices",
      order: 2,
      narrative:
        "Confirm posted or paid status, add credit or debit memos, change transaction dates, start a revise, or reverse when your process and payment status allow.",
      prerequisites: [
        {
          text: "Invoice must already be posted from New AP Invoice or approval path.",
          sources: [src("CreateNewAPInvoiceLinkedWtihSubcontract")],
        },
      ],
      controls: [],
    },
    {
      id: "audit",
      title: "Audit report",
      order: 3,
      narrative:
        "After post or payment, review job and general-ledger transactions. Errors such as missing cost items or tax group mismatches appear here.",
      prerequisites: [{ text: "Batch or payment was just posted.", sources: [src("CreateNewAPInvoiceLinkedWtihSubcontract")] }],
      controls: [],
    },
  ],
  sources: [{ path: scenarioPath, branch, commit }],
};

async function main() {
  const packPath =
    "D:/PremierAIHackathon/PremierCoach/.cursor/skills/premier-coach/engine/.runs/discover-1797420730766/evidence-pack.json";
  const pack = JSON.parse(fs.readFileSync(packPath, "utf8"));
  fs.mkdirSync(outDir, { recursive: true });
  const base = "FeatureDiscoveryAPInvoiceDefault";
  const jsonPath = path.join(outDir, `${base}.workflow.json`);
  const mdPath = path.join(outDir, `${base}.md`);
  fs.writeFileSync(jsonPath, JSON.stringify(workflow, null, 2));
  fs.writeFileSync(mdPath, renderFeatureDiscoveryMarkdown(workflow, pack));
  console.log("Wrote", jsonPath, mdPath);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});