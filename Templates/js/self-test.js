(function (root) {
  "use strict";

  var api = (root.PremierWorkflow = root.PremierWorkflow || {});

  function boxesOverlap(a, b) {
    return a.x < b.x + b.w - 0.5 &&
      a.x + a.w > b.x + 0.5 &&
      a.y < b.y + b.h - 0.5 &&
      a.y + a.h > b.y + 0.5;
  }

  function runSelfTest(fixtures) {
    fixtures = fixtures || {};
    var results = [];
    function check(name, pass, detail) {
      results.push({ name: name, pass: !!pass, detail: detail || "" });
    }

    var ap = api.parseObject(fixtures["ap-invoice"]);
    check("valid AP invoice parses", ap.ok === true, ap.error || "");
    if (ap.ok) {
      var model = ap.model;
      check("AP module comes from JSON", model.feature.moduleName === "Accounts Payable");
      check("AP feature comes from JSON", model.feature.featureName === "Create an AP Invoice");
      check("AP has prerequisites", model.prerequisites.length >= 8);
      check(
        "AP classifications vary",
        model.prerequisites.some(function (item) { return item.classification === "mandatory"; }) &&
          model.prerequisites.some(function (item) { return item.classification === "optional"; }) &&
          model.prerequisites.some(function (item) { return item.classification === "conditional"; })
      );
      check("AP prerequisite dependency resolved", model.prerequisites.some(function (item) {
        return item.id === "gl-accounts" && item.dependsOn.indexOf("company-setup") >= 0;
      }));
      check("AP has a decision", model.workflow.steps.some(function (step) { return step.nodeType === "decision"; }));
      check("AP has an alternate path", model.workflow.connections.some(function (edge) { return edge.kind === "alternate"; }));
      check("AP has a correction loop", model.workflow.connections.some(function (edge) { return edge.kind === "loop"; }));
      check("AP primary path skips the purchase order branch", model.playback.indexOf("po-reference") === -1);
      check("AP primary path includes the header", model.playback.indexOf("header") >= 0);
      check("AP has five scenarios", model.scenarios.length === 5);
      check("AP playback starts at the first explanation", model.playback[0] === "open");

      var session = api.createSession(model);
      var state = session.getState();
      check("progressive mode starts on one step", state.mode === "progressive" && state.visibleStepIds.length === 1 && state.activeStepId === "open");
      state = session.next();
      check("next reveals the second step", state.activeStepId === "create" && state.visibleStepIds.length === 2);
      state = session.previous();
      check("previous returns to the first step", state.activeStepId === "open" && state.visibleStepIds.length === 1);
      session.next();
      state = session.restart();
      check("restart returns to the first step", state.activeStepId === "open" && state.index === 0 && state.mode === "progressive");
      state = session.viewFull();
      check("full workflow shows every step", state.mode === "full" && state.visibleStepIds.length === model.workflow.steps.length);
      state = session.resume();
      check("resume returns to progressive mode", state.mode === "progressive");
      check("sequence command selects the header", session.goToSequence(5) === true && session.getState().activeStepId === "header");
      check("unknown step command is ignored", session.goToStep("missing-step") === false && session.getState().activeStepId === "header");
      check("explanation command selects the vendor", session.goToExplanation("e-vendor") === true && session.getState().activeStepId === "vendor");

      session.restart();
      session.next();
      session.next();
      state = session.enterScenario("sc-po");
      check(
        "scenario reuses the workflow and includes the purchase order step",
        state.scenarioId === "sc-po" &&
          state.mode === "full" &&
          state.order.indexOf("po-reference") >= 0 &&
          state.visibleStepIds.length === model.workflow.steps.length
      );
      state = session.exitScenario();
      check("leaving a scenario restores the earlier step", state.scenarioId === null && state.mode === "progressive" && state.activeStepId === "vendor");

      var layout = api.layoutWorkflow(model, model.workflow.steps.map(function (step) { return step.id; }));
      var overlap = false;
      layout.nodes.forEach(function (node, index) {
        layout.nodes.slice(index + 1).forEach(function (other) {
          if (boxesOverlap(node, other)) overlap = true;
        });
      });
      check("full diagram lays out every step", layout.nodes.length === model.workflow.steps.length);
      check("diagram nodes do not overlap", overlap === false);
      check("diagram draws the correction loop", layout.edges.some(function (edge) { return edge.kind === "loop"; }));
      var partial = api.layoutWorkflow(model, ["open"]);
      check("partial diagram draws only the revealed step", partial.nodes.length === 1 && partial.edges.length === 0);
      var deps = api.layoutDependencies(model.prerequisites);
      check("dependency map has linked prerequisites", deps.nodes.length >= 2 && deps.edges.length >= 1);
    }

    var purchaseOrder = api.parseObject(fixtures["purchase-order"]);
    check("purchase order parses on the same engine", purchaseOrder.ok === true);
    if (ap.ok && purchaseOrder.ok) {
      check(
        "purchase order is a different feature",
        purchaseOrder.model.feature.featureName === "Create a purchase order" &&
          purchaseOrder.model.feature.featureName !== ap.model.feature.featureName
      );
      check("purchase order has all three sections", purchaseOrder.model.prerequisites.length > 0 && purchaseOrder.model.workflow.steps.length > 0 && purchaseOrder.model.scenarios.length > 1);
      check("purchase order has a decision and a loop", purchaseOrder.model.workflow.steps.some(function (step) { return step.nodeType === "decision"; }) && purchaseOrder.model.workflow.connections.some(function (edge) { return edge.kind === "loop"; }));
    }

    var changeOrder = api.parseObject(fixtures["change-order"]);
    check("change order parses on the same engine", changeOrder.ok === true && changeOrder.model.feature.moduleName === "Change Orders");

    var incomplete = api.parseObject(fixtures.incomplete);
    check("incomplete JSON still parses", incomplete.ok === true);
    if (incomplete.ok) {
      check("incomplete JSON keeps the provided feature name", incomplete.model.feature.featureName === "Progress billing");
      check("incomplete JSON synthesizes a connection", incomplete.model.workflow.connections.length === 1);
      check("incomplete JSON reports the missing dependency", incomplete.warnings.some(function (warning) { return warning.indexOf("customer-missing") >= 0; }));
      check("incomplete JSON reports missing scenarios", incomplete.warnings.some(function (warning) { return warning.indexOf("usage scenarios") >= 0; }));
      check("incomplete JSON has an empty scenario list", incomplete.model.scenarios.length === 0);
    }

    var empty = api.parseObject(fixtures.empty);
    check("empty object parses without throwing", empty.ok === true && empty.model.workflow.steps.length === 0 && empty.model.prerequisites.length === 0);
    check("empty object reports what is missing", empty.ok && empty.warnings.length >= 3);

    var invalid = api.parse(fixtures.invalid);
    check("invalid JSON is rejected", invalid.ok === false && /valid JSON/i.test(invalid.error || ""));
    check("array JSON is rejected", api.parseObject([]).ok === false);
    check("null JSON is rejected", api.parseObject(null).ok === false);
    check("non-object workflow does not throw", api.parseObject({ workflow: "nope" }).ok === true);

    var agentShaped = api.parseObject({
      documentation: {
        featureOverview: {
          module: "Requests for Information",
          title: "Create an RFI",
          summary: "Illustrative RFI request.",
          purpose: "Record a question that needs a formal answer.",
          relatedModules: "Submittals"
        },
        prerequisites: [
          "Project access",
          { name: "RFI numbering", required: true, dependsOn: "Project access" }
        ],
        endToEndWorkflow: [
          "Open the RFI register",
          { title: "Is a drawing reference required?", type: "decision" },
          "Send the RFI"
        ],
        customerUsageScenarios: [
          { name: "Design clarification", summary: "Ask the designer a question.", modules: ["RFIs"] }
        ]
      }
    });
    check("agent-shaped documentation is adapted", agentShaped.ok === true);
    if (agentShaped.ok) {
      var rfi = agentShaped.model;
      check("adapter reads the module and feature", rfi.feature.moduleName === "Requests for Information" && rfi.feature.featureName === "Create an RFI");
      check("adapter links a prerequisite by name", rfi.prerequisites.some(function (item) {
        return item.name === "RFI numbering" && item.classification === "mandatory" && item.dependsOn.length === 1;
      }));
      check("adapter builds a decision from the loose workflow", rfi.workflow.steps.some(function (step) { return step.nodeType === "decision"; }) && rfi.workflow.connections.length === 2);
      check("adapter reads a usage scenario", rfi.scenarios.length === 1 && rfi.scenarios[0].relatedModules.indexOf("RFIs") >= 0);
      check("adapter stores a related module", rfi.feature.relatedModules.indexOf("Submittals") >= 0);
    }

    var hostile = api.parseObject({
      feature: {
        moduleName: "<img src=x onerror=alert(1)>",
        featureName: "<script>alert(1)</script>",
        description: "Safe text"
      },
      workflow: {
        steps: [{ id: "only", title: "<script>alert(1)</script>", nodeType: "action" }]
      }
    });
    check("hostile strings remain data", hostile.ok === true && hostile.model.feature.featureName.indexOf("<script>") === 0);

    if (typeof document !== "undefined" && document.body) {
      runDomChecks(check, fixtures, hostile);
    }

    return results;
  }

  function runDomChecks(check, fixtures, hostile) {
    var sandbox = document.createElement("div");
    sandbox.hidden = true;
    document.body.appendChild(sandbox);
    try {
      api.mount(sandbox, hostile.model ? {
        feature: {
          moduleName: "<img src=x onerror=alert(1)>",
          featureName: "<script>alert(1)</script>",
          description: "Safe text"
        },
        prerequisites: [{ name: "<img src=x onerror=alert(1)>" }],
        workflow: { steps: [{ title: "<script>alert(1)</script>" }] },
        scenarios: [{ title: "<img src=x onerror=alert(1)>", summary: "noop" }]
      } : hostile);
      check("renderer does not create an image from JSON", sandbox.querySelector("img") === null);
      check("renderer does not create a script from JSON", sandbox.querySelector("script") === null);
      check("renderer shows hostile text as text", sandbox.textContent.indexOf("<script>alert(1)</script>") >= 0 && sandbox.textContent.indexOf("<img src=x onerror=alert(1)>") >= 0);

      api.mount(sandbox, fixtures["purchase-order"]);
      check("same template renders purchase order prerequisites", sandbox.querySelector('[data-section="prerequisites"]') !== null);
      check("same template renders purchase order workflow", sandbox.querySelector('[data-section="workflow"]') !== null);
      check("same template renders purchase order scenarios", sandbox.querySelector('[data-section="scenarios"]') !== null);
      check("purchase order heading is data-driven", sandbox.textContent.indexOf("Create a purchase order") >= 0 && sandbox.textContent.indexOf("Create an AP Invoice") === -1);

      api.mount(sandbox, fixtures["ap-invoice"]);
      var next = sandbox.querySelector('[data-action="next"]');
      var count = sandbox.querySelector("[data-step-count]");
      check("AP invoice renders the first step only", count && /Step 1 of/.test(count.textContent));
      if (next) next.click();
      check("next control reveals the following step", count && /Step 2 of/.test(count.textContent));
      var full = sandbox.querySelector('[data-action="full"]');
      if (full) full.click();
      check("full workflow control is available", sandbox.querySelectorAll(".pcw-node").length === fixtures["ap-invoice"].workflow.steps.length);

      api.mount(sandbox, fixtures.empty);
      check("empty JSON shows empty sections", sandbox.querySelector('[data-empty="prerequisites"]') !== null && sandbox.querySelector('[data-empty="workflow"]') !== null && sandbox.querySelector('[data-empty="scenarios"]') !== null);

      api.mount(sandbox, fixtures.invalid);
      check("invalid JSON shows a safe error", sandbox.querySelector("[data-state='error']") !== null && sandbox.textContent.indexOf("not valid JSON") >= 0);

      api.mount(sandbox, fixtures.incomplete);
      check("incomplete JSON still renders a feature", sandbox.textContent.indexOf("Progress billing") >= 0 && sandbox.querySelector("[data-state='error']") === null);
    } catch (err) {
      check("DOM checks run", false, err && err.message ? err.message : "DOM check failed");
    } finally {
      if (typeof sandbox._pcwDestroy === "function") sandbox._pcwDestroy();
      sandbox.remove();
    }
  }

  api.runSelfTest = runSelfTest;
})(typeof window !== "undefined" ? window : globalThis);
