# Workflow template integration

The Feature Discoverability Agent can keep generating feature explanations. This template is the shared viewer for the structured workflow that goes with each explanation. One layout covers prerequisites, workflow execution, and usage scenarios. A different Premier module is a different JSON document, not a different template.

## Files

- `Templates/css/workflow-template.css` — layout and theme
- `Templates/js/sanitize.js` — plain-text coercion
- `Templates/js/adapter.js` — maps agent JSON onto the normalized document
- `Templates/js/engine.js` — playback, branching, and diagram layout
- `Templates/js/scenario-walkthrough.js` — collapsible usage scenarios and guided walkthrough
- `Templates/js/render.js` — cards, diagram, and section shell
- `Templates/js/workflow-template.js` — `PremierWorkflow.mount`
- `Templates/schema/workflow.schema.json` — canonical document
- `Templates/samples/` — evaluation data
- `Templates/demo/ap-invoice.html` — one generated-page example
- `Templates/demo/index.html` — sample switcher and validation

Load the scripts in the order above. They attach to `window.PremierWorkflow` and do not require a framework.

## How a generated HTML page should include it

Point the mount element at the JSON file the agent wrote next to the HTML:

```html
<link rel="stylesheet" href="../Templates/css/workflow-template.css">
<div id="pc-workflow-root" data-workflow-url="./ap-invoice.json"></div>
<script src="../Templates/js/sanitize.js"></script>
<script src="../Templates/js/adapter.js"></script>
<script src="../Templates/js/engine.js"></script>
<script src="../Templates/js/scenario-walkthrough.js"></script>
<script src="../Templates/js/render.js"></script>
<script src="../Templates/js/workflow-template.js"></script>
<script>
  PremierWorkflow.mount("#pc-workflow-root");
</script>
```

`mount` with no data argument reads, in order:

1. `<script type="application/json" id="pc-workflow-json">` on the same page
2. `data-workflow-url` on the mount element

You can also pass a parsed object or a JSON string:

```js
PremierWorkflow.mount("#pc-workflow-root", workflowObject);
```

If the JSON is embedded in HTML, serialize it with `JSON.stringify` and replace `<` with `\u003c` so a value cannot close the script tag.

Opening the files directly from disk (`file://`) blocks `fetch`. The demo pages fall back to `Templates/samples/catalog.js`. Regenerate that mirror after editing samples:

```bash
node Templates/js/build-catalog.js
```

Serving the folder over HTTP uses the JSON files themselves. From the repository root:

```bash
python -m http.server 8765
```

Then open `http://localhost:8765/Templates/demo/index.html`.

## JSON the template expects

Author the canonical shape in `Templates/schema/workflow.schema.json`:

- `feature` — module, feature name, description, business purpose, related modules
- `prerequisites[]` — id, name, classification (`mandatory`, `optional`, `conditional`), dependencies
- `workflow.steps[]` and `workflow.connections[]` — node type (`start`, `action`, `decision`, `optional`, `end`) and connection kind (`primary`, `alternate`, `loop`, `optional`)
- `scenarios[]` — business context, `description` (numbered steps as plain text), optional `outcome`, plus `applicableStepIds` for the steps that scenario uses. The Usage Scenarios UI splits `description` into a guided walkthrough without changing the underlying data.
- `explanations[]` — `sequence` controls the step-by-step tour; omit `sequence` for branch detail that appears when that step is selected

`meta.dataStatus` may be `illustrative`, `verified`, or `unknown`. Illustrative data shows a banner. Use `meta.sourceNote` for the wording. Do not put product rules in the template.

The adapter also accepts the documentation-shaped payload already sketched for the agent, without changing that payload's producer:

- `featureOverview` or a `documentation` wrapper
- prerequisite strings, or objects with `required` / `dependsOn`
- `endToEndWorkflow` as a list of step titles, with `type: "decision"` where needed
- `customerUsageScenarios`

Branches need explicit `connections`. A bare list is connected in order along one path.

## Playback and agent sync

The diagram starts on the first sequenced explanation and reveals the next primary step on Next. View full workflow shows decisions, alternate paths, and correction loops. A scenario's **Show in workflow** action reuses that same diagram and highlights `applicableStepIds`.

Nothing in the template advances on a timer. The host drives the current step with a command, and the template reports the step the user reached.

Command, dispatched on the mount element:

```js
mountElement.dispatchEvent(new CustomEvent("premier-workflow:command", {
  detail: { type: "set-sequence", sequence: 3 }
}));
```

Also accepted: `{ type: "set-step", stepId: "header" }` and `{ type: "set-explanation", explanationId: "e-header" }`.

From a parent frame:

```js
iframe.contentWindow.postMessage({
  source: "premier-workflow",
  type: "set-step",
  stepId: "header",
  mountId: "m1"
}, window.location.origin);
```

The template emits `premier-workflow:step-changed` on the mount element, and posts the same detail to the parent frame when it is embedded. The detail includes `stepId`, `explanationId`, `sequence`, `scenarioId`, and `mode`. Ignore messages whose `source` is not `premier-workflow`.

## Safety

All JSON strings are written with `textContent`. The renderer does not assign `innerHTML`. Step and prerequisite ids are normalized before they are used as attributes. Invalid JSON, an empty object, and incomplete documents render a controlled message or the sections that are present, plus data notes for unresolved references.

## Check the samples

`node Templates/js/run-self-test.js` checks the engine with valid, incomplete, empty, and invalid JSON, conditional branches, and a second module. The evaluation page repeats those checks in the browser, including a render check that hostile markup stays text.
