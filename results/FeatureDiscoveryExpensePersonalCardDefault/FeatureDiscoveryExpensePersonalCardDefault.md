# Feature Discovery: Expense Personal Card

## Feature Overview
Expense Personal Card — primary path **Use personal card on expense**. This guide explains what accounts payable staff do on each screen and what they should see afterward. Content is derived from verified Automation Staging scenarios (not from application source code).

## How This Module Works
On **New AP Invoice** you enter vendor invoices, link subcontracts or purchase orders when needed, and post a batch. After posting, review the **audit report**, then confirm the invoice on **Posted AP Invoices**. You can pay from New AP Invoice or follow up on Posted AP Invoices for memos, revisions, and reversals.

## Business Purpose
Accounts payable staff record vendor invoices, post them so job and general-ledger entries are created, and then pay, revise, reverse, or adjust them. Invoices can be tied to subcontracts or purchase orders so line details flow from those documents.

## Customer Usage Scenarios
### The expense is successfully approved with Payment Card
- **Actor:** Accounts Payable user
- **Goal:** The expense is successfully approved with Payment Card
- **Steps:**
  1. Step 1: Log on to Expense PWA, Add GL based expense with single line and send for approval.
  2. Open Web App.
  3. Create a Payment Run and Post.
  4. Post Payment from Credit Card Screen and Verify audit report.
  5. Verify Invoice Status as Paid.
  6. Verify Expense Status is Marked as Approved.
- **Outcome:** You achieve the intended result: the expense is successfully approved with Payment Card.

### The Personal Card Multiline Job expense is successfully Sent for Appr…
- **Actor:** Accounts Payable user
- **Goal:** The Personal Card Multiline Job expense is successfully Sent for Approval and Rejected At AP
- **Steps:**
  1. Add Multiline Expense and Verify the Summary Section.
  2. Open Web App and Verify the AP Invoice on Approve AP screen and Reject the Invoice.
  3. Verify Expense Status as Rejected with verification of data and also verify the Closure of Expense.
- **Outcome:** You achieve the intended result: the Personal Card Multiline Job expense is successfully Sent for Approval and Rejected At AP.

### The Credit Card Single line Job expense is successfully Sent for Appr…
- **Actor:** Accounts Payable user
- **Goal:** The Credit Card Single line Job expense is successfully Sent for Approval for auto matched Bank Feed
- **Steps:**
  1. Add Job.
  2. Add Job Expense.
  3. Verify the Data of Saved Expense.
  4. Open Web App And Verify all the data and approve the invoice.
  5. Verify OK check box is already on Bank Rec Screen.
  6. Verify Expense is moved in  Approved list and Open with Readonly screen.
- **Outcome:** You achieve the intended result: the Credit Card Single line Job expense is successfully Sent for Approval for auto matched Bank Feed.

### The Credit Card Single line Job expense is successfully Sent for Appr…
- **Actor:** Accounts Payable user
- **Goal:** The Credit Card Single line Job expense is successfully Sent for Approval for auto matched Bank Feed
- **Steps:**
  1. GetVendor Created for duplicate Vendor.
  2. Get Configured Vendor Name on Bank Account.
  3. Push Duplicate Bank feed in the System and Create a Job Expense.
  4. Verify that Expense Opened in Pending Approval Screen is read only.
- **Outcome:** You achieve the intended result: the Credit Card Single line Job expense is successfully Sent for Approval for auto matched Bank Feed.

### The Error Messages appears on updating the Transaction Date and Total…
- **Actor:** Accounts Payable user
- **Goal:** The Error Messages appears on updating the Transaction Date and Total Amount of Job expense with auto matched Bank Feed
- **Steps:**
  1. Verify the Data of Saved Expense and Verification of error messages.
- **Outcome:** The system behaves as expected for this rule: the Error Messages appears on updating the Transaction Date and Total Amount of Job expense with auto matched Bank Feed.

### BankFeed is Unreported on Unmatching the bank feed of Job expense
- **Actor:** Accounts Payable user
- **Goal:** BankFeed is Unreported on Unmatching the bank feed of Job expense
- **Steps:**
  1. Open PWA and Create Job Expense with bank Feed.
  2. Verify the Data of Saved Expense and Unmatch the Bank Feed and Verify on Bank Feed Screen.
- **Outcome:** BankFeed is Unreported on Unmatching the bank feed of Job expense.

### User is able to Revise and Resubmit the Credit Card Single line Job e…
- **Actor:** Accounts Payable user
- **Goal:** User is able to Revise and Resubmit the Credit Card Single line Job expense with Matching Bank Feed
- **Steps:**
  1. Open PWA Expense APP and Add Job Expense with Amount greater than estimates.
  2. Change the date of the image to current date.
  3. Verify the Data of Saved Expense, Get Expense ID from database and Send it for approval.
  4. Open Web App And Verify all the data and Verify the Error message on Approval due to over budget.
  5. Verify Expense Status as Rejected with verification of Bankfeed is still attached.
  6. Revise the Total amount and un match the bank feed and send it for approval.
  7. Verification of Revision count from Database.
  8. Open Web App And Verify all the data and approve the invoice.
- **Outcome:** User is able to Revise and Resubmit the Credit Card Single line Job expense with Matching Bank Feed.

### The Matching Expense is appearing for Bank Feed and User is able to m…
- **Actor:** Accounts Payable user
- **Goal:** The Matching Expense is appearing for Bank Feed and User is able to match the expense from there
- **Steps:**
  1. Step 1: Log on to Expense PWA, Add GL based expense with single line.
  2. Step 2: Add Another GLExpense based expense with single line.
  3. Step 3: Create a Bank Feed in the System with same data.
- **Outcome:** The Matching Expense is appearing for Bank Feed and User is able to match the expense from there.

### Sytem Auto Populate the data when user creates the expense from Bank …
- **Actor:** Accounts Payable user
- **Goal:** Sytem Auto Populate the data when user creates the expense from Bank Feed Screen 
- **Steps:**
  1. Step 1: Log on to Expense PWA,Push Bank Feed in the System.
  2. Click on Bank Feed and Add Expense from there and Verify the fields are auto populated.
  3. Verify the data of Expense from Not Sent screen.
- **Outcome:** Sytem Auto Populate the data when user creates the expense from Bank Feed Screen .

### Multiline GL Expense is Approved
- **Actor:** Accounts Payable user
- **Goal:** Multiline GL Expense is Approved
- **Steps:**
  1. Step 1: Log on to Expense PWA, Add GL based expense with single line and send for approval.
  2. Change the date of the image to current date.
  3. Push Bank Feed with Current date.
  4. Open Web App with Default User.
  5. Verify Expense Status is Marked as Approved.
- **Outcome:** Multiline GL Expense is Approved.

### Multiline Job Expense is Approved
- **Actor:** Accounts Payable user
- **Goal:** Multiline Job Expense is Approved
- **Steps:**
  1. Step 1: Log on to Expense PWA, Push BankFeed in System.
  2. Step 2: Add Job based expense with single line and send for approval.
  3. Open Web App.
  4. Verify Expense Status is Marked as Approved.
- **Outcome:** Multiline Job Expense is Approved.

### Business rules for GL Expense
- **Actor:** Accounts Payable user
- **Goal:** Business rules for GL Expense
- **Steps:**
  1. Step 1: Log on to Expense PWA, Add GL based expense with single line and send for approval.
- **Outcome:** Business rules for GL Expense.

## Prerequisites (and where to fill them)
- AP Invoice test data — enter values on loads vendor, company, and batch fields from your test company data (staging).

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

## End-to-End Business Workflow (Use personal card on expense)
1. Complete prerequisites on related screens
2. Use personal card on expense
3. Post the batch
4. Confirm on audit report and Posted AP Invoices

## Business Rules and Validations
- **The expense is successfully approved with Payment Card:** Step 1: Log on to Expense PWA, Add GL based expense with single line and send for approval. Open Web App. Create a Payment Run and Post.
- **The Personal Card Multiline Job expense is successfully Sent for Appr…:** Add Multiline Expense and Verify the Summary Section. Open Web App and Verify the AP Invoice on Approve AP screen and Reject the Invoice. Verify Expense Status as Rejected with verification of data and also verify the Closure of Expense.
- **The Credit Card Single line Job expense is successfully Sent for Appr…:** Add Job. Add Job Expense. Verify the Data of Saved Expense.
- **The Credit Card Single line Job expense is successfully Sent for Appr…:** GetVendor Created for duplicate Vendor. Get Configured Vendor Name on Bank Account. Push Duplicate Bank feed in the System and Create a Job Expense.
- **The Error Messages appears on updating the Transaction Date and Total…:** Verify the Data of Saved Expense and Verification of error messages.
- **BankFeed is Unreported on Unmatching the bank feed of Job expense:** Open PWA and Create Job Expense with bank Feed. Verify the Data of Saved Expense and Unmatch the Bank Feed and Verify on Bank Feed Screen.
- **User is able to Revise and Resubmit the Credit Card Single line Job e…:** Open PWA Expense APP and Add Job Expense with Amount greater than estimates. Change the date of the image to current date. Verify the Data of Saved Expense, Get Expense ID from database and Send it for approval.
- **The Matching Expense is appearing for Bank Feed and User is able to m…:** Step 1: Log on to Expense PWA, Add GL based expense with single line. Step 2: Add Another GLExpense based expense with single line. Step 3: Create a Bank Feed in the System with same data.

## Alternative Scenarios
- Related screen: **Posted AP Invoice**
- Related screen: **Audit Report**

## Exception Handling
Unknown — not found in Automation Staging

## Module Dependencies
- **Subcontract** — linked invoices and retainage
- **Purchase Orders / PO Receipt** — PO-linked invoices
- **Posted AP Invoices** — status, pay follow-up, revise, reverse
- **Audit Report** — transactions after post or payment
- **Revise AP Invoice**, **Pending / Approve / Rejected AP Invoices** — approval and revise paths
- **Print Check**, **Manual Check**, **Direct Deposits** — payment posting
- **New / Pending Payment Proposal** — payment runs

## Evidence basis
This document was built from Automation Staging PoC test scenarios for Expense Personal Card. Technical traceability is stored in the companion workflow JSON only.

## Required Test Data / Required Fields
- **Vendor, company, and invoice lines on New AP Invoice** (required: true)

## Screens
Screens were not captured for this run (no live application URL and login were supplied). Re-run with URL, username, password, and client id to add images under `screens/` in this folder.

## Known Limitations
Staging scenarios confirm outcomes on key screens; they do not list every field label on every form. Live screenshots need a separate capture step. Policy “why” beyond what scenarios assert may still need product documentation.

## Frequently Asked Questions
**How do I start with New AP Invoice?** Work through **Customer Usage Scenarios** above, beginning with the default path on New AP Invoice: link prerequisites, enter the invoice, post, and confirm on the audit report and Posted AP Invoices.

**Where do payment methods differ?** Credit card, cheque, direct deposit, manual cheque, and online payment are each exercised from New AP Invoice in the scenarios summarized in the pay-invoice usage section.
