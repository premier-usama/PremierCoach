# Feature Discovery: AP Invoice

## Feature Overview
AP Invoice on path **New AP Invoice**. Evidence branch: **Staging** @ `aaaaaaaa`.

## Business Purpose
Derived from Automation Staging test coverage only. Gaps are labeled explicitly.

## Customer Usage Scenarios
### AP Invoice — default path (New AP Invoice)
- **Actor:** Unknown — not found in Automation Staging
- **Goal:** Exercise AP Invoice via New AP Invoice as covered by Automation tests.
- **Steps:**
  1. Open New AP Invoice (see test navigation in source).
  2. Complete required fields per automation steps.
  3. Submit/save per test assertions.
- **Outcome:** Expected state asserted in automation tests (see Sources).
- **Sources:** Tests/AP/NewAPInvoiceTests.cs

## Prerequisites
Unknown — not found in Automation Staging unless cited in test excerpts. Search terms: New AP Invoice, APInvoice, ApInvoice.

## User Roles and Permissions
Unknown — not found in Automation Staging unless stated in test fixtures.

## Feature Configurations
Unknown — not found in Automation Staging unless referenced in fetched tests.

## End-to-End Business Workflow (New AP Invoice)
1. Start
2. New AP Invoice
3. Complete (per test assertions)

## Business Rules and Validations
See related automation tests; rules not explicitly parsed are Unknown.

## Alternative Scenarios
- Tests/AP/CopyAPInvoice.cs

## Exception Handling
See negative/exception tests in Related Automation Test Cases if present.

## Module Dependencies
Unknown — not found in Automation Staging unless navigation steps name other modules.

## Related Automation Test Cases
- Tests/AP/NewAPInvoiceTests.cs

## Required Test Data / Required Fields
- InvoiceNumber (required: true) — Tests/AP/NewAPInvoiceTests.cs
- Vendor (required: true) — Tests/AP/NewAPInvoiceTests.cs
- Invoice (required: true) — Tests/AP/NewAPInvoiceTests.cs
- invoice (required: true) — Tests/AP/NewAPInvoiceTests.cs

## Known Limitations
Automation tests may omit business "why", UI layout, and roles. Mockups are wireframes from field hints only.

## Frequently Asked Questions
**How do I create AP Invoice?** Default teaching path: New AP Invoice when no creation method is specified.
