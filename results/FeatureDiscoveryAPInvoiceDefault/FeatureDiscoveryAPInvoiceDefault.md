# Feature Discovery: AP Invoice

## Feature Overview
AP Invoice on path **New AP Invoice**. Evidence branch: **Staging** @ `local`.

## Business Purpose
Derived from TFVC **Core/Phoenix/Staging** only. Gaps are labeled explicitly.

## Customer Usage Scenarios
### AP Invoice — default path (New AP Invoice)
- **Actor:** Unknown — not found in Core/Phoenix/Staging
- **Goal:** Exercise AP Invoice via New AP Invoice as covered by Automation tests.
- **Steps:**
  1. Open New AP Invoice (see test navigation in source).
  2. Complete required fields per automation steps.
  3. Submit/save per test assertions.
- **Outcome:** Expected state asserted in automation tests (see Sources).
- **Sources:** Core/Phoenix/Staging/aidlc-workspaces/29115/.review-bridge/Application/Premier.AI.Agents/APInvoiceAgent/APInvoiceAgent.cs, Core/Phoenix/Staging/aidlc-workspaces/29115/.review-bridge/Application/Premier.AI.Agents/APInvoiceAgent/APInvoiceAgentContext.cs, Core/Phoenix/Staging/aidlc-workspaces/29115/.review-bridge/Application/RIAServicesServer/AP/APInvoiceAutomationRun.cs

## Prerequisites
Unknown — not found in Core/Phoenix/Staging unless cited in excerpts. Search terms: New AP Invoice, NewAPInvoice, APInvoiceNew, APInvoice, ApInvoice, AP Invoice, AccountsPayable, VendorInvoice.

## User Roles and Permissions
Unknown — not found in Core/Phoenix/Staging unless stated in fixtures.

## Feature Configurations
Unknown — not found in Core/Phoenix/Staging unless referenced in fetched files.

## End-to-End Business Workflow (New AP Invoice)
1. Start
2. New AP Invoice
3. Complete (per test assertions)

## Business Rules and Validations
See related automation tests; rules not explicitly parsed are Unknown.

## Alternative Scenarios
- Core/Phoenix/Staging/Application/Launch.WebSite/App/Components/AP/APInvoiceCopyDialog.ts
- Core/Phoenix/Staging/Application/Launch.WebSite/App/Templates/Styles/APInvoiceBatchLookupStyle.ts
- Core/Phoenix/Staging/Application/Launch.WebSite/Controllers/AP/APInvoiceBatchController.cs
- Core/Phoenix/Staging/Application/Launch.WebSite/Controllers/AP/APInvoiceCopyDialogController.cs
- Core/Phoenix/Staging/Application/Launch.WebSite/Views/AP/APInvoiceCopyDialog.cshtml
- Core/Phoenix/Staging/Application/Premier.Eddie.MCP.Core/Tools/PostApInvoiceBatch.cs
- Core/Phoenix/Staging/Application/Premier.Eddie.MCP.Core/Tools/SendApInvoiceBatchForApproval.cs
- Core/Phoenix/Staging/Application/Premier.ExternalAPI/Models/Parameters/CreateAPInvoiceBatchParam.cs
- Core/Phoenix/Staging/Application/Premier.Login/App/Components/AP/APInvoiceCopyDialog.ts
- Core/Phoenix/Staging/Application/Premier.Login/App/Templates/Styles/APInvoiceBatchLookupStyle.ts
- Core/Phoenix/Staging/Application/Premier.Login/Controllers/AP/APInvoiceBatchController.cs
- Core/Phoenix/Staging/Application/Premier.Login/Controllers/AP/APInvoiceCopyDialogController.cs
- Core/Phoenix/Staging/Application/Premier.Login/Views/AP/APInvoiceCopyDialog.cshtml
- Core/Phoenix/Staging/Application/RIAServicesServer/AP/APInvoiceAutomationBatch.cs
- Core/Phoenix/Staging/Application/RIAServicesServer/AP/APInvoiceAutomationBatchStatus.cs
- Core/Phoenix/Staging/Application/RIAServicesServer/AP/APInvoiceBatch.cs
- Core/Phoenix/Staging/Database/Scripts/Hotfix/StoredProcedures/Interface.APInvoiceBatchValidate.sql
- Core/Phoenix/Staging/Database/Tiger/StoredProcedures/AP.Copy_APInvoicesFromTemplates.sql
- Core/Phoenix/Staging/Database/Tiger/StoredProcedures/Interface.APInvoiceBatchCommit.sql
- Core/Phoenix/Staging/Database/Tiger/StoredProcedures/Interface.APInvoiceBatchLoad.sql
- Core/Phoenix/Staging/Database/Tiger/StoredProcedures/Interface.APInvoiceBatchValidate.sql
- Core/Phoenix/Staging/Database/Tiger/Tables/Interface.APInvoiceBatchStaging.sql

## Exception Handling
See negative/exception tests in Related Automation Test Cases if present.

## Module Dependencies
Unknown — not found in Core/Phoenix/Staging unless navigation steps name other modules.

## Related Automation Test Cases
- Core/Phoenix/Staging/aidlc-workspaces/29115/.review-bridge/Application/Premier.AI.Agents/APInvoiceAgent/APInvoiceAgent.cs
- Core/Phoenix/Staging/aidlc-workspaces/29115/.review-bridge/Application/Premier.AI.Agents/APInvoiceAgent/APInvoiceAgentContext.cs
- Core/Phoenix/Staging/aidlc-workspaces/29115/.review-bridge/Application/RIAServicesServer/AP/APInvoiceAutomationRun.cs
- Core/Phoenix/Staging/Application/Launch.WebSite/AP/APInvoiceAutomationEditability.cs
- Core/Phoenix/Staging/Application/Launch.WebSite/App/Components/AP/APInvoice.ts
- Core/Phoenix/Staging/Application/Launch.WebSite/App/Components/AP/APInvoiceApprovalApproveDialog.ts
- Core/Phoenix/Staging/Application/Launch.WebSite/App/Components/AP/APInvoiceApprovalRejectDialog.ts
- Core/Phoenix/Staging/Application/Launch.WebSite/App/Components/AP/APInvoiceApprovalStatus.ts
- Core/Phoenix/Staging/Application/Launch.WebSite/App/Components/AP/APInvoiceApprovalStatusItem.ts
- Core/Phoenix/Staging/Application/Launch.WebSite/App/Components/AP/APInvoiceBudget.ts
- Core/Phoenix/Staging/Application/Launch.WebSite/App/Components/AP/APInvoiceBulkApprovalResultsDialog.ts
- Core/Phoenix/Staging/Application/Launch.WebSite/App/Components/AP/APInvoiceBulkApprovalValidationResult.ts
- Core/Phoenix/Staging/Application/Launch.WebSite/App/Components/AP/APInvoiceBulkApproveDialog.ts
- Core/Phoenix/Staging/Application/Launch.WebSite/App/Components/AP/APInvoiceChangeTransactionDateDialog.ts
- Core/Phoenix/Staging/Application/Launch.WebSite/App/Components/AP/APInvoiceCopyDialog.ts
- Core/Phoenix/Staging/Application/Launch.WebSite/App/Components/AP/APInvoiceLine.ts
- Core/Phoenix/Staging/Application/Launch.WebSite/App/Components/AP/APInvoiceLineBulkEditDialog.ts
- Core/Phoenix/Staging/Application/Launch.WebSite/App/Components/AP/APInvoiceLineMerge.ts
- Core/Phoenix/Staging/Application/Launch.WebSite/App/Components/AP/APInvoiceLineMergePreviewDialog.ts
- Core/Phoenix/Staging/Application/Launch.WebSite/App/Components/AP/APInvoiceLineNoteDialog.ts
- Core/Phoenix/Staging/Application/Launch.WebSite/App/Components/AP/APInvoicePayInvoicesDialog.ts
- Core/Phoenix/Staging/Application/Launch.WebSite/App/Components/AP/APInvoicePayment.ts
- Core/Phoenix/Staging/Application/Launch.WebSite/App/Components/AP/APInvoicePurchaseOrder.ts
- Core/Phoenix/Staging/Application/Launch.WebSite/App/Components/AP/APInvoicePurchaseOrderLine.ts
- Core/Phoenix/Staging/Application/Launch.WebSite/App/Components/AP/APInvoiceReverseInvoiceDialog.ts
- Core/Phoenix/Staging/Application/Launch.WebSite/App/Components/Common/Dashboard/APInvoiceByStatusPlugIn.ts
- Core/Phoenix/Staging/Application/Launch.WebSite/App/Components/Dashboards/Counts/APInvoicesForApprovalCount.ts
- Core/Phoenix/Staging/Application/Launch.WebSite/App/Models/Extensions/APInvoice.ts
- Core/Phoenix/Staging/Application/Launch.WebSite/App/Models/Extensions/APInvoiceBudget.ts
- Core/Phoenix/Staging/Application/Launch.WebSite/App/Models/Extensions/APInvoiceLine.ts
- Core/Phoenix/Staging/Application/Launch.WebSite/App/Templates/Styles/APInvoiceBatchLookupStyle.ts
- Core/Phoenix/Staging/Application/Launch.WebSite/Controllers/AP/APInvoiceApprovalApproveDialogController.cs
- Core/Phoenix/Staging/Application/Launch.WebSite/Controllers/AP/APInvoiceApprovalRejectDialogController.cs
- Core/Phoenix/Staging/Application/Launch.WebSite/Controllers/AP/APInvoiceApprovalStatusController.cs
- Core/Phoenix/Staging/Application/Launch.WebSite/Controllers/AP/APInvoiceApprovalStatusItemController.cs
- Core/Phoenix/Staging/Application/Launch.WebSite/Controllers/AP/APInvoiceBatchController.cs
- Core/Phoenix/Staging/Application/Launch.WebSite/Controllers/AP/APInvoiceBudgetController.cs
- Core/Phoenix/Staging/Application/Launch.WebSite/Controllers/AP/APInvoiceBulkApprovalResultsDialogController.cs
- Core/Phoenix/Staging/Application/Launch.WebSite/Controllers/AP/APInvoiceBulkApprovalValidationResultController.cs
- Core/Phoenix/Staging/Application/Launch.WebSite/Controllers/AP/APInvoiceBulkApproveDialogController.cs

## Required Test Data / Required Fields
- vendor (required: true) — Core/Phoenix/Staging/aidlc-workspaces/29115/.review-bridge/Application/Premier.AI.Agents/APInvoiceAgent/APInvoiceAgent.cs
- Vendor (required: true) — Core/Phoenix/Staging/aidlc-workspaces/29115/.review-bridge/Application/Premier.AI.Agents/APInvoiceAgent/APInvoiceAgent.cs
- VENDOR (required: true) — Core/Phoenix/Staging/aidlc-workspaces/29115/.review-bridge/Application/Premier.AI.Agents/APInvoiceAgent/APInvoiceAgent.cs
- Company (required: true) — Core/Phoenix/Staging/aidlc-workspaces/29115/.review-bridge/Application/Premier.AI.Agents/APInvoiceAgent/APInvoiceAgent.cs
- company (required: true) — Core/Phoenix/Staging/aidlc-workspaces/29115/.review-bridge/Application/Premier.AI.Agents/APInvoiceAgent/APInvoiceAgent.cs

## Known Limitations
Automation tests may omit business "why", UI layout, and roles. Mockups are wireframes from field hints only.

## Frequently Asked Questions
**How do I create AP Invoice?** Default teaching path: New AP Invoice when no creation method is specified.
