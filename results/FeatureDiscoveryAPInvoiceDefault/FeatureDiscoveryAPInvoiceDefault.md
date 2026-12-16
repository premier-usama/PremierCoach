# Feature Discovery: AP Invoice

## Feature Overview
AP Invoice — primary path **New AP Invoice**. This guide explains what accounts payable staff do on each screen and what they should see afterward. Content is derived from verified Automation Staging scenarios (not from application source code).

## How This Module Works
On New AP Invoice you enter vendor invoices, link subcontracts or purchase orders when needed, and post a batch. After posting, review the audit report, then confirm the invoice on Posted AP Invoices. You can pay from New AP Invoice or follow up on Posted AP Invoices for memos, revisions, and reversals.

## Business Purpose
Accounts payable staff record vendor invoices, post them so job and general-ledger entries are created, and then pay, revise, reverse, or adjust them. Invoices can be tied to subcontracts or purchase orders so line details flow from those documents.

## Customer Usage Scenarios
### Create and post an AP invoice linked to a subcontract
- **Actor:** Accounts Payable user
- **Goal:** Record a vendor invoice that pulls line detail from an approved subcontract.
- **Steps:**
  1. Create and approve the subcontract on the Subcontract screen.
  2. Enter the vendor invoice on the New AP Invoice screen and add it to the batch.
  3. Open the audit report and confirm job and general-ledger transactions look correct.
  4. Confirm the invoice on Posted AP Invoices shows as posted.
- **Outcome:** The invoice is posted; the audit report and Posted AP Invoices reflect the subcontract-linked invoice.

### Create and post an AP invoice linked to a purchase order
- **Actor:** Accounts Payable user
- **Goal:** Record a vendor invoice after the purchase order is received.
- **Steps:**
  1. Create the purchase order on the Purchase Orders screen.
  2. Add Purchase Order.
  3. Open the audit report and confirm job and general-ledger transactions look correct.
  4. Record the PO receipt on the PO Receipt screen.
  5. Verify PO receipt Status.
  6. Enter the vendor invoice on the New AP Invoice screen and add it to the batch.
  7. Confirm the invoice on Posted AP Invoices shows as posted.
- **Outcome:** The PO-linked invoice is posted and appears on Posted AP Invoices with amounts consistent with the PO and receipt.

### Pay vendor invoices from New AP Invoice
- **Actor:** Accounts Payable user
- **Goal:** Pay one or more posted invoices using the payment method your company configured.
- **Steps:**
  1. Enter the vendor invoice on the New AP Invoice screen and post the batch.
  2. Open the audit report and confirm job and general-ledger transactions look correct.
  3. From New AP Invoice, open Pay Invoices and select the invoices to pay.
  4. Choose a payment method: credit card, cheque, direct deposit, manual cheque, or online payment.
  5. For cheque payments, print cheques on the Print Check screen and post the payment.
  6. For direct deposit, post the deposit, then generate and validate the bank file your company uses.
  7. For manual cheque, post manual cheques after recording the payment.
  8. Confirm on Posted AP Invoices that each invoice shows as paid.
- **Outcome:** Invoices show as paid on Posted AP Invoices, and the audit report reflects payment transactions where scenarios verify them.

### Work with posted invoices: memos, dates, revise, reverse
- **Actor:** Accounts Payable user
- **Goal:** Correct or void posted invoices using the screens Premier provides after posting.
- **Steps:**
  1. Create and post an AP invoice linked to a subcontract.
  2. To add a credit or debit memo, create the memo from Posted AP Invoices and confirm the new invoice on the audit report.
  3. To change the accounting date, update the transaction date on the posted invoice.
  4. To change cost distribution, use Revise AP Invoice and update the invoice, then confirm results on the audit report.
  5. To remove the invoice effect entirely, reverse the invoice from Posted AP Invoices.
  6. Paid invoices can be revised when scenarios allow increased amounts; decreasing below the paid amount may show an error.
- **Outcome:** Posted invoices reflect memos, revised distributions, new dates, reversals, or void status as exercised in staging scenarios.

### Pay many invoices or use payment runs
- **Actor:** Accounts Payable user
- **Goal:** Pay a large set of invoices in one session or through a payment run workflow.
- **Steps:**
  1. Post multiple vendor invoices on New AP Invoice.
  2. Use Pay Invoices to pay several invoices for one vendor or many vendors in one action.
  3. Alternatively, process a batch through a new or pending payment run when your company uses that workflow.
  4. Confirm paid status on Posted AP Invoices.
- **Outcome:** Staging scenarios confirm that large pay sets and payment runs complete without errors.

### Tax, discount, and cost distribution behavior
- **Actor:** Accounts Payable user
- **Goal:** Enter invoices where tax, discount terms, or department and location distribution affect amounts.
- **Steps:**
  1. Enter one or more invoices on New AP Invoice, including multiple lines on the main grid when needed.
  2. Confirm tax amounts stay correct when switching between invoices on the grid.
  3. Use discount terms configured as expense or revenue and confirm discount posting behavior on the audit report.
  4. Create invoices with location only, department only, or combined department and location distribution.
- **Outcome:** Tax, discount, and distribution amounts match what staging scenarios assert on the invoice and audit report.

### Copy invoices and refresh subcontract lines
- **Actor:** Accounts Payable user
- **Goal:** Reuse an existing invoice or refresh lines after subcontract changes.
- **Steps:**
  1. Use copy from New AP Invoice to start from an existing invoice when your company allows it.
  2. When a subcontract or change order changes after you linked it, use refresh lines on New AP Invoice to pull updated subcontract lines.
- **Outcome:** Copied invoices and refreshed lines match subcontract data per staging scenarios.

## Prerequisites (and where to fill them)
- Subcontract must exist — create on Subcontract screen before linking to AP Invoice (see scenario precondition steps).
- Subcontract — create and approve on Subcontract screens, then reference on New AP Invoice.
- AP Invoice test data — Use vendor, company, and batch values from loads vendor, company, and batch fields from your test company setup (staging).
- Purchase Order (and often PO Receipt) must exist — filled on PO / PO Receipt screens before AP Invoice.
- Purchase Order and PO Receipt — created/posted before linking to New AP Invoice.

| Prerequisite | Where to fill |
| --- | --- |
| Vendor, company, invoice lines | **New AP Invoice** |
| Subcontract link | **Subcontract** first, then link on New AP Invoice |
| Purchase order link | **Purchase Orders** and **PO Receipt**, then link on New AP Invoice |
| Posted invoice follow-up | **Posted AP Invoices** |

## User Roles and Permissions
Accounts payable users work in the Accounts Payable module. Some actions (for example adding a vendor from the invoice without posting) assume the user is authorized for that task. Specific security roles or asset names: Unknown — not found in Automation Staging. Search terms: role, permission, security group.

## Feature Configurations
Company payment methods, discount terms, tax groups, and approval settings appear in the scenarios where they affect outcomes. Full company setup beyond that: Unknown — not found in Automation Staging. Search terms: company option, payment method setup, approval.

## End-to-End Business Workflow (New AP Invoice)
1. Complete prerequisites on related screens
2. New AP Invoice
3. Post the batch
4. Confirm on audit report and Posted AP Invoices

## Business Rules and Validations
- **Post and confirm:** After you post a batch from New AP Invoice, staging scenarios expect you to review the audit report and confirm the invoice on Posted AP Invoices before pay or follow-up steps.
- **Subcontract and PO links:** Invoices linked to a subcontract or purchase order require those documents (and PO receipt when applicable) to be in place before you enter the invoice.
- **Payment methods:** Credit card, cheque, direct deposit, manual cheque, and online payment each follow distinct steps from Pay Invoices; cheque payments use Print Check where scenarios verify printing.
- **Memos and revise:** Credit or debit memos, transaction date changes, and distribution changes use Posted AP Invoices or Revise AP Invoice; distribution changes use revise rather than legacy change-distribution where scenarios note the switch.
- **Reverse and void:** Reversing from Posted AP Invoices removes the invoice effect; scenarios also check that reversing in invalid states shows a message.
- **Paid invoice revise:** You can revise a fully paid invoice when increasing amounts; revising to less than the paid amount may show an error on the audit report.
- **Duplicate invoice number:** Entering a duplicate invoice number can show a Duplicate Invoice Number message (including when checking Pending AP Invoices in staging).
- **Tax and required fields:** Missing unit of measure or tax setup mismatches (for example tax code not linked to the selected tax group) can surface errors on the audit report when scenarios assert them.

## Alternative Scenarios
- **Standalone invoice** — enter on New AP Invoice without a subcontract or PO link when your company does not require a commitment.
- **Subcontract-linked invoice** — create and approve the subcontract first, then link on New AP Invoice.
- **PO-linked invoice** — create the PO, receive on PO Receipt, then link on New AP Invoice.
- **Pay now from New AP Invoice** — post, then use Pay Invoices with the payment method your company uses.
- **Payment run** — pay many invoices or process a pending payment run when your workflow uses payment proposals.
- **Posted follow-up** — memos, date change, revise distribution, or reverse from Posted AP Invoices.
- **Copy or refresh lines** — copy an existing invoice or refresh lines after subcontract changes on New AP Invoice.

## Exception Handling
- **Duplicate invoice number:** Premier may block or warn when the same invoice number is used; staging checks messages on New AP Invoice or Pending AP Invoices.
- **Revise paid invoice below paid amount:** Reducing a fully paid invoice below the paid total can show an error on the audit report.
- **Invalid reverse:** Reversing when the scenario does not allow it can display an error when you reverse the invoice.
- **Tax group linkage:** If a tax code is not linked to the tax group you selected, the audit report may show an error after post.
- **Missing required line data:** Missing unit of measure or other required fields on entry can trigger validation messages when scenarios cover them.

## Module Dependencies
- **Subcontract** — linked invoices and retainage
- **Purchase Orders / PO Receipt** — PO-linked invoices
- **Posted AP Invoices** — status, pay follow-up, revise, reverse
- **Audit Report** — transactions after post or payment
- **Revise AP Invoice**, **Pending / Approve / Rejected AP Invoices** — approval and revise paths
- **Print Check**, **Manual Check**, **Direct Deposits** — payment posting
- **New / Pending Payment Proposal** — payment runs

## Evidence basis
This document was built from Automation Staging PoC test scenarios for AP Invoice. Technical traceability is stored in the companion workflow JSON only.

## Required Test Data / Required Fields
- **Vendor, invoice number, invoice date, and line amounts on New AP Invoice** (required: true)
- **Subcontract or purchase order link when the invoice is not standalone** (required: false)

## Screens
Screens were not captured for this run (no live application URL and login were supplied). Re-run with URL, username, password, and client id to add images under `screens/` in this folder.

## Known Limitations
Staging scenarios confirm outcomes on key screens; they do not list every field label on every form. Live screenshots need a separate capture step. Policy “why” beyond what scenarios assert may still need product documentation.

## Frequently Asked Questions
**How do I start with New AP Invoice?** Work through **Customer Usage Scenarios** above, beginning with the default path on New AP Invoice: link prerequisites, enter the invoice, post, and confirm on the audit report and Posted AP Invoices.

**Where do payment methods differ?** Credit card, cheque, direct deposit, manual cheque, and online payment are each exercised from New AP Invoice in the scenarios summarized in the pay-invoice usage section.
