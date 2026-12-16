# Feature Discovery: Expense Personal Card

## Feature Overview

Expense Personal Card — primary path **Use personal card on expense**. This guide explains how an employee uses the **Expense PWA** (Expense app) to submit expenses paid with a **Personal Card** payment card option, and what happens when accounts payable approves or rejects the related invoice. Content is derived from verified Automation Staging scenarios (not from application source code).

This guide covers **selecting Personal Card on an expense**. Registering or adding a new card inside the Expense app UI is **Unknown — not found in Automation Staging**; scenarios assume a Personal Card is already available in the **Payment Card** list for your user and company.

## How This Module Works

You sign in to the **Expense PWA**, choose your company, and create an expense. On **Add Expense** you set **Payment Card** to **Personal Card**, complete vendor, date, category, amounts, and lines, then **send for approval**. Premier creates an AP invoice that AP staff approve or reject on **Approve AP Invoices**. When approved, payment steps in staging include a payment run and posting from **Credit Cards**, after which the expense shows as **approved** in the Expense app.

## Business Purpose

Employees record out-of-pocket purchases on a personal card so the company can reimburse them through the normal AP and payment process. Personal Card ties the expense to the correct card master data and routes the claim for approval and payment.

## Customer Usage Scenarios

### Submit a general-ledger expense paid with Personal Card

- **Actor:** Employee using the Expense app
- **Goal:** Record a single-line GL expense charged to your personal payment card and move it through approval to a paid, approved state.
- **Steps:**
  1. Open the Expense PWA and select your company if prompted on the inbox.
  2. Start a new expense and choose **Payment Card** **Personal Card**.
  3. Enter vendor, date, category, amount, and any receipt your company requires, then save.
  4. Review the line and **send for approval**.
  5. When accounts payable processes the invoice, they approve it in **Approve AP Invoices**, create and post a payment run if needed, and post from **Credit Cards** when that step applies.
  6. Return to the Expense PWA and confirm the expense is **approved**; AP staff confirm the invoice is **paid** on **Posted AP Invoices** where scenarios verify it.
- **Outcome:** The personal-card GL expense is approved in the Expense app and the related AP invoice reaches a paid status in the full happy-path scenario.

### Submit a multiline job expense with Personal Card

- **Actor:** Employee using the Expense app
- **Goal:** Send a job-based expense with multiple lines using Personal Card and see how AP rejection flows back to the Expense app.
- **Steps:**
  1. Complete job setup your company requires before job expenses (staging references job and original estimates preparation).
  2. Open the Expense PWA, add a **multiline job expense**, and set **Payment Card** to **Personal Card**.
  3. Verify the summary section reflects all lines, then **send for approval**.
  4. An AP user opens **Approve AP Invoices** in Premier and **rejects** the invoice.
  5. In the Expense PWA, confirm the expense shows **rejected**, data matches expectations, and the expense is **closed**.
- **Outcome:** The multiline job expense with Personal Card is rejected at AP and the Expense app shows the rejected, closed status.

## Prerequisites (and where to fill them)

- **Personal Card on Payment Card** — must already be assigned to your Expense user for the company (maintained in Premier **Credit Cards** / card setup; not documented as an in-app registration flow in staging).
- **Company** — select on the Expense PWA inbox or Add Expense header.
- **Job and estimates** — for multiline job expenses, staging prepares job and original estimates before the expense (Premier **Job** and related PM screens).

| Prerequisite | Where to fill |
| --- | --- |
| Company | **Expense PWA** inbox or **Add Expense** |
| Payment Card (Personal Card) | **Add Expense** |
| Vendor, date, category, total, lines | **Add Expense** |
| AP approval or rejection | **Approve AP Invoices** (Premier) |
| Payment and card post (happy path) | Payment run and **Credit Cards** (Premier) |

## User Roles and Permissions

Expense app users submit expenses; accounts payable users approve or reject invoices on **Approve AP Invoices**. Specific security roles or asset names: **Unknown — not found in Automation Staging**. Search terms: Expense PWA user, AP approver, credit card security.

## Feature Configurations

Company, vendor, purchase category, and card assignment drive what appears on Add Expense. Self-service card enrollment in the Expense app: **Unknown — not found in Automation Staging**. Search terms: credit card master, expense user card assignment.

## End-to-End Business Workflow (Use personal card on expense)

1. Personal card available for your user and company
2. Expense PWA — open inbox and start expense
3. Add Expense — set Payment Card to Personal Card and complete lines
4. Send for approval
5. AP approves or rejects on Approve AP Invoices
6. If approved: payment run and Credit Cards post (where scenarios exercise payment)
7. Expense shows approved or rejected/closed in the Expense PWA

## Business Rules and Validations

- **Payment Card:** Staging uses a Personal Card option on the expense header; only cards assigned to the user for the company should appear.
- **Send for approval:** Scenarios expect the expense to leave the draft state and create AP workflow for approval.
- **Rejection:** When AP rejects the invoice, the expense status becomes rejected and the expense can close with verified data.
- **Approval and pay:** The GL personal-card happy path verifies approved expense status and paid AP invoice status after payment steps.

## Alternative Scenarios

- Multiline **job** expense with Personal Card that AP **rejects** (see usage scenario above).

## Exception Handling

Rejection at AP updates the Expense app to a rejected, closed state. Other error messages and bank-feed flows exist in the same scenario file but are outside this Personal Card focus.

## Module Dependencies

- **Expense PWA** (submit expense)
- **Approve AP Invoices**, **Posted AP Invoices**, **Audit Report**
- **New Payment Proposal** / payment run and **Credit Cards** (happy-path pay flow)
- **Job** and **Original Estimates** (multiline job expense prerequisite comments)

## Evidence basis

Functional behavior is derived from Automation Staging PoC expense PWA scenarios and related test components. Traceability is stored in the companion workflow JSON only.

## Required Test Data / Required Fields

| Field | Screen | Required |
| --- | --- | --- |
| Company | Expense PWA / Add Expense | Yes |
| Payment Card (Personal Card) | Add Expense | Yes |
| Vendor | Add Expense | Yes |
| Transaction date | Add Expense | Yes |
| Purchase category | Add Expense | Per scenario |
| Total and line amounts | Add Expense | Yes |
| Memo | Add Expense | Optional |
| Receipt / images | Add Expense | When company requires |
| Job | Add Expense (job expense) | For job multiline scenario |

## Screens

Live screen capture was **skipped** — no application URL, username, password, or client id were provided for this run.

Interactive field guide for **Expense PWA inbox** and **Add Expense** is available in `index.html` (Payment Card, Company, Vendor, and related controls).

## Known Limitations

- Does not document registering a new personal card inside the Expense app unless future scenarios are added.
- Credit card company feeds, bank-feed auto-match, and registry report flows in the same automation file are not part of this Personal Card guide.