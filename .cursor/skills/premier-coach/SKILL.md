---
name: premier-coach
description: >-
  Teach Premier business modules from Automation Staging PoC test scenarios
  (PhoenixAutomation/PoC/TestScenarios). Produces functional FeatureDiscovery
  markdown, workflow JSON, and interactive HTML. Use when the user asks how a
  module works (e.g. "Teach me AP Invoice", module name + optional app URL/login).
disable-model-invocation: true
---

# PremierCoach

Teach a Premier module using evidence from **Automation Staging** only: TFVC `$/Automation/Staging` (default), Git repo `Automation` branch `Staging` when `ADO_SOURCE=git`, or a local checkout via `ADO_SOURCE=local-automation` and `AUTOMATION_STAGING_ROOT`. Primary source: `PhoenixAutomation/PoC/TestScenarios/{Module}/*Scenario.cs` (for AP Invoice, start with `NewAPInvoicesScenario.cs`). Do not use Phoenix application source trees as teaching evidence. Do not guess flows, fields, or prerequisites when scenarios do not support them.

The skill folder is the folder that contains this `SKILL.md`. The engine is `<skill folder>/engine`. Developer setup is `<skill folder>/docs/README.md`. PAT is `Agent/local-pat.txt` under the PremierCoach repo.

## Ground rules

Follow every step below in order. Do not skip or merge steps. Do not invent flags, paths, or output formats. If a step condition fails, do what the step says, then **stop**.

Never do any of these:

- Print, echo, or log the PAT, password, or credential file contents.
- Clone or edit Automation or Phoenix source repositories.
- Dump full scenario files, the full FeatureDiscovery markdown, or HTML body in chat.

Chat output after each step (2–3 lines):

- `Step N of 8: <name>. Done.`
- One sentence with real values (module name, changeset or commit short id, scenario method count).
- One sentence for what happens next.

Write deliverables only under `PremierCoach/results/FeatureDiscovery{FeatureOrScreen}/`. Allowed engine writes: `engine/.runs/`.

When the user names **AP Invoice** or **New AP Invoice** with no other creation method, default to **New AP Invoice** and `NewAPInvoicesScenario.cs`.

Optional live app: if the user supplies application URL, username, password, and client id, use them only in Step 6. Never persist the password in markdown, JSON, HTML, logs, or chat.

## Step 1. Decide the module

Extract module or feature name and optional creation method from the user message.

- AP Invoice / how to create AP Invoice → module **AP**, default path **New AP Invoice**.
- If the module cannot be identified, ask once and stop.
- Record optional URL, username, password, client id for Step 6 when provided.

## Step 2. Check setup

From the engine folder:

```
npx tsx src/cli.ts setup-check
```

Require `engineReady` and `patPresent` when `ADO_SOURCE` is `tfvc` or `git` (default `tfvc`). For `local-automation`, PAT is optional. If `node_modules` is missing, tell the developer to run `npm install` once in the engine folder. Never read PAT contents. If setup fails, stop.

## Step 3. Connect to Automation Staging

```
npx tsx src/cli.ts connect
```

Default: `ADO_SOURCE=tfvc`, `TFVC_SCOPE_PATH=$/Automation/Staging`. STOP on missing PAT, empty PAT, 401, or missing scope. On success, note `commitShort` or changeset version in chat.

## Step 4. Fetch PoC scenarios

```
npx tsx src/cli.ts discover --prompt "<user prompt>" [--method "<creation method>"]
```

Module discover is the default (no `--legacy-discover`). Use the returned `evidencePackPath`. Do not continue if discovery fails or `parsedMethodCount` is 0 without reviewing the pack.

## Step 5. Write the functional document

Read `evidence-pack.json` from `.runs/`. Read full scenario file content and parsed methods. Write:

- `FeatureDiscovery{FeatureOrScreen}.md` using [templates/FeatureDiscovery.md](templates/FeatureDiscovery.md)
- `FeatureDiscovery{FeatureOrScreen}.workflow.json` per [templates/workflow.schema.json](templates/workflow.schema.json)

**Business-user voice (required):** Markdown, workflow `steps`, `goal`, `outcome`, screen narratives, control tooltips, and HTML-facing text must read like a walkthrough for a non-technical user: who acts, which Premier screen, what to enter or choose, and what they should see afterward. **Do not** put C# methods, facade calls, test-data class names, `TestName` values, repository paths, or changeset ids in that user-facing text.

**Traceability:** Every scenario, rule, and field mapping must still be grounded in Automation Staging. Attach `sources` (`path`, `branch`, `commit`, optional method fragment) on workflow JSON objects only. The interactive HTML must not render those sources.

**Grouping:** Organize **Customer Usage Scenarios** by business task (for example one “Pay the invoice” section covering payment methods the scenarios exercise), not one section per test method.

Use `synthesize` only as a bootstrap, then **replace** draft text with scenario-derived business narrative:

```
npx tsx src/cli.ts synthesize --pack <evidencePackPath>
```

Gaps: `Unknown — not found in Automation Staging` plus plain-language search terms. Do not invent screens, fields, or rules absent from scenarios.

## Step 6. Capture screens (optional)

Only when URL, username, password, and client id were provided in Step 1:

```
npx tsx src/cli.ts capture-screens --dir <feature results folder> --url "<url>" --user "<user>" --password "<password>" --client-id "<clientId>"
```

Or set `PREMIER_COACH_APP_URL`, `PREMIER_COACH_APP_USER`, `PREMIER_COACH_APP_PASSWORD`, `PREMIER_COACH_CLIENT_ID`. Update markdown **Screens** section with image paths or capture notes. If capture fails, keep the document and note failure without the password.

If credentials were not provided, state in **Screens** that capture was skipped.

## Step 7. Validate and render HTML

```
npx tsx src/cli.ts validate --dir <feature results folder>
PREMIER_COACH_REQUIRE_HTML=1 npx tsx src/cli.ts validate --dir <folder>
npx tsx src/cli.ts render-html --dir <folder>
```

`render-html` builds `index.html` using the shared workflow viewer from repo `Templates/` (same pattern as `Templates/demo/ap-invoice.html`): prerequisites, interactive workflow diagram, and collapsible **Usage Scenarios** with a guided step-by-step UI built from existing scenario `steps[]` (works on `file://` without a web server). Each results folder also gets `pc-workflow-assets/` (copied CSS/JS, including `scenario-walkthrough.js`). Below the viewer, a **Screen guide** section renders `mockupScreens` (fields, tooltips, optional screenshots). Traceability `sources` stay in `.workflow.json` only; they are not embedded in HTML.

Optional Step 5 enrichment: add `explanations[]` to workflow JSON (`stepId`, `content`, `sequence`) for a richer step tour; the engine auto-generates explanations when omitted. Fix validation errors before finishing.

## Step 8. Finish

Print only:

```
Complete: <module or feature name>
Results: [FeatureDiscovery*.md](<absolute path to markdown>)
Interactive: [index.html](<absolute path to index.html>)
```

Open `index.html` when possible. Do not paste the full documentation in chat.

## Bootstrap command (not a substitute for Step 5)

```
npx tsx src/cli.ts mvp --prompt "Teach me AP Invoice" --bootstrap-only
```

Writes draft md/json/html from the engine; the agent must still refine Step 5 quality before calling the run complete.

## Reference

- Templates: `templates/FeatureDiscovery.md`, `mockup.html.template`, `workflow.schema.json`; interactive shell: repo `Templates/demo/ap-invoice.html`, `Templates/INTEGRATION.md`
- Default scenario path: `$/Automation/Staging/PhoenixAutomation/PoC/TestScenarios/AP/NewAPInvoicesScenario.cs`