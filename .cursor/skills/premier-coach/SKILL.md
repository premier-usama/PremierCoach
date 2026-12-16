---
name: premier-coach
description: >-
  Feature Discovery and business-flow teaching for Premier applications from
  Core/Phoenix/Staging on disk (default) or TFVC via ADO_SOURCE. Produces interactive HTML mockups,
  FeatureDiscovery markdown, and workflow JSON. Use when the user asks to teach
  or explain a feature (e.g. "Teach me AP Invoice", "How to create an AP Invoice").
disable-model-invocation: true
---

# PremierCoach

Teach a Premier feature end-to-end using evidence from **`Core/Phoenix/Staging`** (local branch root, default `D:\Core\Phoenix\Staging`, same as review-lens). Read files from that folder only; do not edit them. Optional: `ADO_SOURCE=tfvc` with `TFVC_SCOPE_PATH=$/Core/Phoenix/Staging` when TFVC access exists. Do not guess flows, screens, fields, or data when evidence does not support them.

The skill folder is the folder that contains this `SKILL.md`. The engine is `<skill folder>/engine`. Developer setup is `<skill folder>/docs/README.md`. PAT is `Agent/local-pat.txt` under the PremierCoach repo (`PremierCoach/Agent/local-pat.txt` when the workspace is the parent folder).

## Ground rules

Follow every step below in order. Do not skip or merge steps. Do not invent flags, paths, or output formats. If a step condition fails, do what the step says, then **stop**.

Never do any of these:

- Print, echo, or log the PAT or `local-pat.txt` contents.
- Clone, fetch, or checkout TFVC locally (`$/Core/Phoenix/Staging` or other paths).
- Edit Phoenix application source in TFVC or on disk.
- Dump full test files, the full FeatureDiscovery markdown, or HTML body in chat.

Chat output after each step (2–3 lines):

- `Step N of 10: <name>. Done.`
- One sentence with real values (feature name, commit short id, file counts).
- One sentence for what happens next.

Write deliverables only under `PremierCoach/results/FeatureDiscovery{FeatureOrScreen}/` (or `results/...` when the PremierCoach repo root is the workspace). Allowed engine writes: `engine/.runs/`.

Default creation path: when the user does not specify how to create the feature, deep-dive **New AP Invoice** for AP Invoice requests. List other creation methods only when found on Staging with source paths.

## Step 1. Decide the target

Extract feature name, screen, and optional creation method from the user message.

- AP Invoice / how to create an AP Invoice with no method → default path **New AP Invoice**.
- If the feature cannot be identified, ask once and stop.

## Step 2. Check setup

From the engine folder:

```
npx tsx src/cli.ts setup-check
```

Require `engineReady`. For `ADO_SOURCE=tfvc` or `git`, also require `patPresent`. If `node_modules` is missing, tell the developer to run `npm install` once in the engine folder. Never read the PAT file contents. If setup fails, stop.

## Step 3. Connect to Automation Staging

```
npx tsx src/cli.ts connect
```

STOP on missing PAT, empty PAT, 401, or missing `Staging` branch. On success, note `commitShort` in chat.

## Step 4. Search and fetch tests

```
npx tsx src/cli.ts discover --prompt "<user prompt>" [--method "<creation method>"]
```

Use the returned `evidencePackPath`. Do not continue if discovery fails.

## Step 5. Extract verified facts

Read `evidence-pack.json` from `.runs/`. Extract screens, fields, rules, prerequisites, and alternates with Automation Staging paths. Label gaps: `Unknown — not found in Core/Phoenix/Staging` plus search terms used.

## Step 6. Customer usage scenarios

Derive scenarios from tests only (actor, goal, steps, outcome, sources). At least one scenario for the default path when tests exist. Never invent personas.

## Step 7. Write workflow JSON

Write `FeatureDiscovery{FeatureOrScreen}.workflow.json` with `customerUsageScenarios[]`, `mockupScreens[]`, `nodes`, `edges`, `scenarios[]`, and `sources[]`. Use [templates/workflow.schema.json](templates/workflow.schema.json).

You may run the engine bootstrap when appropriate:

```
npx tsx src/cli.ts synthesize --pack <evidencePackPath>
```

Then refine JSON and markdown from evidence; do not leave generic placeholders where tests provide facts.

## Step 8. Write FeatureDiscovery markdown

Use [templates/FeatureDiscovery.md](templates/FeatureDiscovery.md). Customer Usage Scenarios must mirror `customerUsageScenarios[]` in JSON.

## Step 9. Validate and render HTML

```
npx tsx src/cli.ts validate --dir <feature results folder>
PREMIER_COACH_REQUIRE_HTML=1 npx tsx src/cli.ts validate --dir <folder>
npx tsx src/cli.ts render-html --dir <folder>
```

HTML is generated only from workflow JSON (engine). Fix validation errors before finishing.

## Step 10. Finish

Print only:

```
Complete: <feature name>
Results: [index.html](<absolute path to index.html>)
```

Open `index.html` for the user when possible. Do not paste the full documentation in chat.

## One-shot MVP command (optional)

For a full pipeline after connect:

```
npx tsx src/cli.ts mvp --prompt "Teach me AP Invoice"
```

Refine outputs when teaching quality requires human-readable synthesis beyond bootstrap heuristics.

## Reference

- Templates: `templates/FeatureDiscovery.md`, `mockup.html.template`, `workflow.schema.json`
- Results layout: `results/FeatureDiscovery{FeatureOrScreen}/index.html`, `.md`, `.workflow.json`