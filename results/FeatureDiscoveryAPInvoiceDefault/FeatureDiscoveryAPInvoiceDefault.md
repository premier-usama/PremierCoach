# Feature Discovery: AP Invoice

## Feature Overview
AP Invoice — primary path **New AP Invoice**. This guide explains what accounts payable staff do on each screen and what they should see afterward. Content is derived from verified Automation Staging scenarios (not from application source code).

## How This Module Works
Enter vendor invoices in a batch. Link a subcontract or purchase order when the invoice should pull lines from those documents. Post when ready, or pay from here after posting.

## Business Purpose
Accounts payable staff record vendor invoices, post them so job and general-ledger entries are created, and then pay, revise, reverse, or adjust them. Invoices can be tied to subcontracts or purchase orders so line details flow from those documents.

## Customer Usage Scenarios
### Create and post an invoice linked to a subcontract
- **Actor:** Accounts Payable user
- **Goal:** Record a vendor invoice tied to an approved subcontract and post it.
- **Steps:**
  1. On Subcontract, create the subcontract and confirm it is approved.
  2. On New AP Invoice, select that subcontract, enter the invoice, and add it to the batch.
  3. Post the batch.
  4. Review the audit report for job and general-ledger transactions.
  5. On Posted AP Invoices, confirm the invoice shows as posted.
- **Outcome:** The invoice is posted with subcontract lines and matching audit entries.

### Create and post an invoice linked to a purchase order
- **Actor:** Accounts Payable user
- **Goal:** Invoice against a purchase order after the material or service has been received.
- **Steps:**
  1. Create the purchase order on Purchase Orders.
  2. On PO Receipt, receive against that order and post the receipt.
  3. On New AP Invoice, link the purchase order, enter the invoice, and post the batch.
  4. Review the audit report, then confirm the invoice on Posted AP Invoices.
- **Outcome:** The invoice is posted against the PO with receipt status already confirmed.

### Pay a posted invoice from New AP Invoice
- **Actor:** Accounts Payable user
- **Goal:** Pay vendor invoices using the payment method your company uses.
- **Steps:**
  1. Create and post the invoice on New AP Invoice if it is not already posted.
  2. From New AP Invoice, open Pay Invoices and choose a method: credit card, cheque, direct deposit, manual cheque, or online payment.
  3. For cheque payments, print and post cheques on Print Check when prompted.
  4. For direct deposit, complete the direct deposit screen and, where your bank requires it, generate and validate the payment file (CPA, NACHA, ABA, or ANZ formats are exercised in staging).
  5. Confirm the audit report for the payment, then verify the invoice shows as paid on Posted AP Invoices.
- **Outcome:** The invoice status becomes paid and payment transactions appear on the audit report.

### Pay many invoices in one batch or payment run
- **Actor:** Accounts Payable user
- **Goal:** Settle large volumes without paying invoices one at a time.
- **Steps:**
  1. Enter multiple invoices in one or more batches on New AP Invoice (staging covers batches of 25 to 50 invoices).
  2. Either use Pay Invoices from New AP Invoice, or create a payment run on New Payment Proposal and post it (or post through Pending Payment Proposal).
  3. Print and post cheques when paying by cheque.
  4. Review the audit report and spot-check paid status on Posted AP Invoices.
- **Outcome:** High-volume batches and payment runs complete without errors in staging.

### Adjust a posted invoice (memo, date, revise, reverse)
- **Actor:** Accounts Payable user
- **Goal:** Correct or undo posted invoices after the fact.
- **Steps:**
  1. Start from a posted subcontract-linked invoice.
  2. Credit or debit memo: on Posted AP Invoices, add a memo, adjust the line amount on New AP Invoice, and post.
  3. Transaction date: change the date on the posted invoice when your process allows.
  4. Revise: open Revise AP Invoice to change distribution or amounts; post the revision and confirm the original invoice is voided or reversed as expected.
  5. Reverse: reverse the invoice from Posted AP Invoices when no blocking payment run exists.
- **Outcome:** Memos post, dates update, revisions replace or adjust the original, or the invoice reverses when allowed.

### Refresh invoice lines when the subcontract, change order, or PO changes
- **Actor:** Accounts Payable user
- **Goal:** Pick up new prices or quantities from the linked document before posting.
- **Steps:**
  1. Create the invoice linked to a subcontract, subcontract change order, or purchase order.
  2. After the linked document is revised and posted, return to New AP Invoice.
  3. Use Refresh Lines so the grid matches the updated subcontract, change order, or PO.
  4. Post when the lines and budget control look correct.
- **Outcome:** Line amounts and retainage reflect the latest linked document.

### Copy an existing invoice with Add From
- **Actor:** Accounts Payable user
- **Goal:** Start a new invoice from one that was already posted.
- **Steps:**
  1. Post an invoice on New AP Invoice.
  2. Open a new invoice on New AP Invoice and use Add From to copy the prior invoice.
  3. Confirm vendor, amounts, and distributions copied correctly before posting.
- **Outcome:** The new invoice carries over the expected values from the source invoice.

### Vendor, job, purchase order, and duplicate-number rules
- **Actor:** Accounts Payable user
- **Goal:** Avoid data-entry mistakes the system is designed to catch.
- **Steps:**
  1. Changing the vendor clears subcontract and purchase order selections on New AP Invoice and Pending AP Invoices.
  2. Job and purchase order are not filled in for you until you choose them.
  3. Posting stops if a required cost item is missing on a line.
  4. The same invoice number for the same vendor is rejected even if the letters differ only by case; duplicates are also caught on pending, approval, and revise screens.
  5. Due date follows the invoice date and payment terms you select.
- **Outcome:** Users get clear validation instead of silent wrong links or duplicate vendor invoices.

### Retainage, tax, and discount on the invoice
- **Actor:** Accounts Payable user
- **Goal:** Understand calculated amounts on linked subcontracts and discounted lines.
- **Steps:**
  1. When the subcontract uses retainage, retainage amount, percent, and invoice total should calculate before you post.
  2. Tax on multiple lines on the main grid should recalculate when you add or edit lines.
  3. When a discount term credits expense or revenue, the expense column should reflect the discount and the discount should not post as a separate general-ledger account.
  4. Tax should apply to the discounted amount, not the pre-discount total.
  5. A discounted purchase order line can default unit cost on the first and later AP invoices, including while an earlier invoice is still pending.
- **Outcome:** Totals, retainage, tax, and PO unit costs match what staging scenarios expect before and after post.

### Approvals and changing the subcontract on later screens
- **Actor:** Accounts Payable user
- **Goal:** Move invoices through pending and approval and know when subcontract can change.
- **Steps:**
  1. Save batches to Pending AP Invoices; send for approval and post from Pending or Approve AP Invoices as your process requires.
  2. On a normal invoice you can update the subcontract on Pending, Approve, Rejected, and Revise screens.
  3. Invoices created from Sub Pay App keep the subcontract locked on those screens.
  4. If a pending payment run is deleted, invoices that were marked ready to pay should return to outstanding; invoices already paid stay paid.
  5. You cannot reverse an invoice when its payment run has already posted.
- **Outcome:** Approval paths and subcontract edits behave consistently; payment and reversal guards protect posted payments.

### Add a new vendor from the invoice without posting
- **Actor:** Accounts Payable user
- **Goal:** Create a vendor in the moment and keep working on an unposted batch.
- **Steps:**
  1. On New AP Invoice, open the vendor lookup and choose Add Vendor.
  2. Enter vendor code, name, purchase category, and address, then save.
  3. Add the invoice line but leave the batch unposted; close and save.
  4. Confirm the vendor appears on the pending batch and in the Vendors list.
- **Outcome:** The new vendor is available immediately without posting the invoice first.

### Budget control, warnings, and grid calculations
- **Actor:** Accounts Payable user
- **Goal:** Use budget control and catch labour-line warnings before post.
- **Steps:**
  1. On subcontract-linked invoices, open Budget Control on New AP Invoice and Pending AP Invoices to compare lines to the budget.
  2. For cost-plus jobs, missing occupation, pay code, quantity, or unit of measure can show a warning on New, Pending, and Revise AP Invoice; you can still post when staging allows.
  3. Grid cells can recalculate numeric expressions; the same checks run on pending, approve, rejected, and revise screens after post.
  4. Remaining budget on a job should stay correct when you revise an invoice within budget.
- **Outcome:** Budget and warning messages align with job setup; calculations stay consistent across screens.

## Prerequisites (and where to fill them)
- Subcontract must exist — create on Subcontract screen before linking to AP Invoice (see scenario precondition steps).
- Subcontract — create and approve on Subcontract screens, then reference on New AP Invoice.
- AP Invoice test data — enter values on loads vendor, company, and batch fields from your test company data (staging).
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
1. Complete prerequisites (subcontract, PO, or job as needed)
2. New AP Invoice — enter and link the invoice
3. Post the batch
4. Review the audit report
5. Confirm on Posted AP Invoices

## Business Rules and Validations
- **Paid invoice revise — increase allowed, decrease blocked:** Pay the invoice, then revise to a higher amount and post. Attempt revise to a lower amount and read the error on the audit report.

## Alternative Scenarios
- Related screen: **Posted AP Invoices**
- Related screen: **Audit Report**
- Related screen: **Revise AP Invoice**
- Related screen: **Pending AP Invoices**
- Related screen: **Approve AP Invoices**
- Related screen: **PO Receipt**
- Related screen: **Purchase Orders**
- Related screen: **Subcontract**
- Related screen: **Print Check**
- Related screen: **Direct Deposits**

## Exception Handling
- **Vendor change clears subcontract and PO:** Change vendor on New AP Invoice or Pending AP Invoices after linking subcontract or PO.
- **Tax code must match tax group:** Post when the selected tax code is not in the tax group; audit report shows an error.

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
- **Vendor** (required: true)
- **Invoice number (unique per vendor, not case-sensitive)** (required: true)
- **Cost item on distribution lines** (required: true)
- **Subcontract (when invoice is subcontract-linked)** (required: false)
- **Purchase order and posted PO receipt (when PO-linked)** (required: false)
- **Job (when costs go to a job)** (required: false)
- **Invoice date and payment terms (due date is calculated)** (required: true)

## Screens
Screens were not captured for this run (no live application URL and login were supplied). Re-run with URL, username, password, and client id to add images under `screens/` in this folder.

## Known Limitations
Staging scenarios confirm outcomes on key screens; they do not list every field label on every form. Live screenshots need a separate capture step. Policy “why” beyond what scenarios assert may still need product documentation.

## Frequently Asked Questions
**How do I start with New AP Invoice?** Work through **Customer Usage Scenarios** above, beginning with the default path on New AP Invoice: link prerequisites, enter the invoice, post, and confirm on the audit report and Posted AP Invoices.

**Where do payment methods differ?** Credit card, cheque, direct deposit, manual cheque, and online payment are each exercised from New AP Invoice in the scenarios summarized in the pay-invoice usage section.
