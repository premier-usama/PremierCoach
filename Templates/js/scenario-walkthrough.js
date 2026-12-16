(function (root) {
  "use strict";

  var api = (root.PremierWorkflow = root.PremierWorkflow || {});

  function el(tag, className) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    return node;
  }

  function text(tag, className, value) {
    var node = el(tag, className);
    node.textContent = value == null ? "" : String(value);
    return node;
  }

  function button(className, label) {
    var node = el("button", className);
    node.type = "button";
    node.textContent = label;
    return node;
  }

  function prefersReducedMotion() {
    return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  function stepById(model, stepId) {
    return model.workflow.steps.find(function (step) { return step.id === stepId; }) || null;
  }

  function shortTitle(instruction) {
    var clause = instruction.split(/[.;]/)[0] || instruction;
    var words = clause.trim().split(/\s+/).filter(Boolean);
    if (words.length <= 8) return clause.trim();
    return words.slice(0, 8).join(" ");
  }

  function guessScreen(instruction, model) {
    var lower = instruction.toLowerCase();
    var names = (model.feature && model.feature.relatedModules) || [];
    var best = "";
    names.forEach(function (name) {
      var n = String(name).trim();
      if (!n) return;
      if (lower.indexOf(n.toLowerCase()) >= 0 && n.length > best.length) best = n;
    });
    if (best) return best;
    var onMatch = instruction.match(/\bOn\s+([^,]+),/i);
    return onMatch ? onMatch[1].trim() : "";
  }

  function deriveWalkthrough(scenario, model) {
    var desc = (scenario.description || "").trim();
    if (desc) {
      return desc.split(/\n+/).map(function (line) {
        var instruction = line.replace(/^\d+\.\s*/, "").trim();
        if (!instruction) return null;
        return {
          title: shortTitle(instruction),
          instruction: instruction,
          screen: guessScreen(instruction, model),
          whatYouSee: "",
          tip: ""
        };
      }).filter(Boolean);
    }
    return [];
  }

  function storageKey(featureId) {
    return "pcw-scenario-progress-" + (featureId || "feature");
  }

  function readProgress(featureId) {
    try {
      var raw = localStorage.getItem(storageKey(featureId));
      if (!raw) return {};
      var parsed = JSON.parse(raw);
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch (e) {
      return {};
    }
  }

  function writeProgress(featureId, data) {
    try {
      localStorage.setItem(storageKey(featureId), JSON.stringify(data));
    } catch (e) { /* file:// or private mode */ }
  }

  function buildUsageScenariosSection(model, session, workflowSection, reduced, instance) {
    var section = el("section", "pcw-section pcw-section-scenarios");
    section.id = "pcw" + instance + "-scenarios";
    section.setAttribute("data-section", "scenarios");
    section.tabIndex = -1;
    section.appendChild(text("p", "pcw-kicker", "03"));
    section.appendChild(text("h2", null, "Usage Scenarios"));
    section.appendChild(text(
      "p",
      "pcw-lead",
      "Pick a business situation and walk through it one step at a time. Your progress is saved on this device."
    ));

    var diagramButtons = [];
    if (!model.scenarios.length) {
      section.setAttribute("data-empty", "scenarios");
      section.appendChild(text("p", "pcw-empty", "No usage scenarios were provided in the workflow data."));
      return { section: section, buttons: diagramButtons };
    }

    var tools = el("div", "pcw-scenario-tools");
    var expandAll = button("pcw-btn", "Expand all");
    var collapseAll = button("pcw-btn", "Collapse all");
    tools.appendChild(expandAll);
    tools.appendChild(collapseAll);
    section.appendChild(tools);

    var accordion = el("div", "pcw-scenario-accordion");
    var featureId = model.meta.featureId || "";
    var saved = readProgress(featureId);
    var items = [];

    model.scenarios.forEach(function (scenario, scenarioIndex) {
      var item = buildAccordionItem(
        model,
        session,
        workflowSection,
        reduced,
        scenario,
        scenarioIndex,
        featureId,
        saved[scenario.id],
        diagramButtons,
        model.scenarios.length
      );
      items.push(item);
      accordion.appendChild(item.root);
    });

    section.appendChild(accordion);

    expandAll.addEventListener("click", function () {
      items.forEach(function (item) { item.setOpen(true); });
    });
    collapseAll.addEventListener("click", function () {
      items.forEach(function (item) { item.setOpen(false); });
    });

    return {
      section: section,
      buttons: diagramButtons,
      paint: function (state) {
        diagramButtons.forEach(function (control) {
          var selected = control.dataset.scenarioId === state.scenarioId;
          control.setAttribute("aria-pressed", selected ? "true" : "false");
          control.textContent = selected ? "Showing in workflow" : "See this in the diagram";
          var card = control.closest(".pcw-scenario-accordion-item");
          if (card) card.classList.toggle("is-diagram-linked", selected);
        });
      }
    };
  }

  function buildAccordionItem(
    model,
    session,
    workflowSection,
    reduced,
    scenario,
    scenarioIndex,
    featureId,
    savedState,
    diagramButtons,
    scenarioCount
  ) {
    var steps = deriveWalkthrough(scenario, model);
    var root = el("article", "pcw-scenario-accordion-item");
    root.dataset.scenarioId = scenario.id;

    var header = button("pcw-scenario-accordion-header", "");
    header.setAttribute("aria-expanded", "false");
    var headerId = "pcw-scn-h-" + scenario.id;
    var panelId = "pcw-scn-p-" + scenario.id;
    header.id = headerId;
    header.setAttribute("aria-controls", panelId);

    var headerMain = el("div", "pcw-scenario-header-main");
    headerMain.appendChild(text("h3", "pcw-card-title", scenario.title));
    if (scenario.businessPurpose) {
      headerMain.appendChild(text("p", "pcw-scenario-goal", scenario.businessPurpose));
    }
    var meta = el("div", "pcw-scenario-header-meta");
    meta.appendChild(text("span", "pcw-scenario-step-count", steps.length ? steps.length + " steps" : "No steps"));
    var role = scenario.whenToUse || "";
    if (role.indexOf("Actor:") === 0) role = role.slice(6).trim();
    if (role) meta.appendChild(text("span", "pcw-scenario-role", role));
    headerMain.appendChild(meta);
    header.appendChild(headerMain);
    header.appendChild(el("span", "pcw-scenario-chevron"));

    var panel = el("div", "pcw-scenario-panel");
    panel.id = panelId;
    panel.setAttribute("role", "region");
    panel.setAttribute("aria-labelledby", headerId);
    panel.hidden = true;

    var state = {
      index: 0,
      maxVisited: 0,
      showRecap: false
    };
    if (savedState && typeof savedState.maxVisited === "number") {
      state.maxVisited = Math.min(savedState.maxVisited, Math.max(0, steps.length - 1));
      state.index = Math.min(savedState.index || 0, state.maxVisited);
    }

    var walk = el("div", "pcw-scenario-walk");
    walk.tabIndex = 0;
    if (!steps.length) {
      walk.appendChild(text("p", "pcw-empty", "This scenario has no walkthrough steps yet."));
    } else {
      var progress = el("div", "pcw-walk-progress");
      var progressBar = el("div", "pcw-walk-progress-bar");
      var progressFill = el("div", "pcw-walk-progress-fill");
      progressBar.appendChild(progressFill);
      progress.appendChild(progressBar);
      var progressLabel = text("p", "pcw-walk-progress-label", "");
      progress.appendChild(progressLabel);
      walk.appendChild(progress);

      var stepper = el("ol", "pcw-walk-stepper");
      var stepButtons = [];
      steps.forEach(function (_, i) {
        var li = el("li");
        var sb = button("pcw-walk-stepper-btn", String(i + 1));
        sb.dataset.stepIndex = String(i);
        li.appendChild(sb);
        stepper.appendChild(li);
        stepButtons.push(sb);
      });
      walk.appendChild(stepper);

      var stage = el("div", "pcw-walk-stage");
      var stageInner = el("div", "pcw-walk-stage-inner");
      stage.appendChild(stageInner);
      walk.appendChild(stage);

      var recap = el("div", "pcw-walk-recap");
      recap.hidden = true;
      recap.appendChild(text("h4", null, "You finished this scenario"));
      if (scenario.outcome) recap.appendChild(text("p", "pcw-walk-outcome", scenario.outcome));
      var checklist = el("ul", "pcw-walk-checklist");
      steps.forEach(function (st) {
        var li = el("li");
        li.textContent = st.title || st.instruction;
        checklist.appendChild(li);
      });
      recap.appendChild(checklist);
      var recapActions = el("div", "pcw-walk-recap-actions");
      var replay = button("pcw-btn", "Replay");
      var nextScenario = button("pcw-btn pcw-btn-primary", "Next scenario");
      recapActions.appendChild(replay);
      recapActions.appendChild(nextScenario);
      recap.appendChild(recapActions);
      walk.appendChild(recap);

      var nav = el("div", "pcw-walk-nav");
      var prev = button("pcw-btn", "Previous");
      var next = button("pcw-btn pcw-btn-primary", "Got it, next");
      var restart = button("pcw-btn", "Restart");
      var diagram = button("pcw-btn", "See this in the diagram");
      diagram.dataset.scenarioId = scenario.id;
      diagramButtons.push(diagram);
      nav.appendChild(prev);
      nav.appendChild(next);
      nav.appendChild(restart);
      nav.appendChild(diagram);
      walk.appendChild(nav);

      diagram.addEventListener("click", function () {
        var current = session.getState();
        if (current.scenarioId === scenario.id) session.exitScenario();
        else {
          session.enterScenario(scenario.id);
          if (workflowSection) {
            workflowSection.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
          }
        }
      });

      function persist() {
        var all = readProgress(featureId);
        all[scenario.id] = { index: state.index, maxVisited: state.maxVisited };
        writeProgress(featureId, all);
        var pct = steps.length ? Math.round(((state.showRecap ? steps.length : state.index + 1) / steps.length) * 100) : 0;
        progressFill.style.width = pct + "%";
        progressLabel.textContent = state.showRecap
          ? "Complete"
          : "Step " + (state.index + 1) + " of " + steps.length;
        header.querySelector(".pcw-scenario-step-count").textContent =
          state.showRecap ? steps.length + " steps, done" : (state.index + 1) + " of " + steps.length + " visited";
      }

      function paintStepper() {
        stepButtons.forEach(function (sb, i) {
          var locked = i > state.maxVisited;
          var active = i === state.index && !state.showRecap;
          var done = i < state.index || state.showRecap;
          sb.disabled = locked;
          sb.classList.toggle("is-active", active);
          sb.classList.toggle("is-done", done && !active);
          sb.classList.toggle("is-locked", locked);
          sb.setAttribute("aria-current", active ? "step" : "false");
        });
      }

      function paintStage() {
        stage.hidden = state.showRecap;
        recap.hidden = !state.showRecap;
        nav.hidden = state.showRecap;
        if (state.showRecap) {
          persist();
          paintStepper();
          return;
        }
        var step = steps[state.index];
        stageInner.textContent = "";
        stageInner.classList.remove("pcw-walk-animate");
        void stageInner.offsetWidth;
        if (!reduced) stageInner.classList.add("pcw-walk-animate");

        stageInner.appendChild(text("p", "pcw-kicker", "Step " + (state.index + 1)));
        stageInner.appendChild(text("h4", "pcw-walk-step-title", step.title || "Continue"));
        if (step.screen) {
          stageInner.appendChild(text("p", "pcw-scenario-screen-chip", step.screen));
        }
        stageInner.appendChild(text("p", "pcw-walk-instruction", step.instruction));
        if (step.whatYouSee) {
          var see = el("div", "pcw-walk-see");
          see.appendChild(text("p", "pcw-meta-label", "What you should see"));
          see.appendChild(text("p", null, step.whatYouSee));
          stageInner.appendChild(see);
        }
        if (step.tip) {
          var tip = el("div", "pcw-walk-tip");
          tip.appendChild(text("p", "pcw-meta-label", "Helpful tip"));
          tip.appendChild(text("p", null, step.tip));
          stageInner.appendChild(tip);
        }

        prev.disabled = state.index <= 0;
        next.textContent = state.index >= steps.length - 1 ? "Finish" : "Got it, next";
        paintStepper();
        persist();
      }

      stepButtons.forEach(function (sb) {
        sb.addEventListener("click", function () {
          var i = Number(sb.dataset.stepIndex);
          if (i > state.maxVisited) return;
          state.index = i;
          state.showRecap = false;
          paintStage();
        });
      });

      prev.addEventListener("click", function () {
        if (state.showRecap) {
          state.showRecap = false;
          state.index = steps.length - 1;
          paintStage();
          return;
        }
        if (state.index > 0) {
          state.index -= 1;
          paintStage();
        }
      });

      next.addEventListener("click", function () {
        if (state.index >= steps.length - 1) {
          state.showRecap = true;
          paintStage();
          return;
        }
        state.index += 1;
        if (state.index > state.maxVisited) state.maxVisited = state.index;
        paintStage();
      });

      restart.addEventListener("click", function () {
        state.index = 0;
        state.maxVisited = 0;
        state.showRecap = false;
        paintStage();
      });

      replay.addEventListener("click", function () {
        state.index = 0;
        state.maxVisited = 0;
        state.showRecap = false;
        paintStage();
      });

      nextScenario.addEventListener("click", function () {
        var nextItem = root.parentNode && root.parentNode.children[scenarioIndex + 1];
        if (nextItem && nextItem.querySelector) {
          var btn = nextItem.querySelector(".pcw-scenario-accordion-header");
          if (btn) btn.click();
          nextItem.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
        }
      });

      walk.addEventListener("keydown", function (event) {
        if (event.target && event.target.closest && event.target.closest("input, textarea, select")) return;
        if (event.key === "ArrowRight") {
          event.preventDefault();
          if (!next.disabled) next.click();
        } else if (event.key === "ArrowLeft") {
          event.preventDefault();
          if (!prev.disabled) prev.click();
        }
      });

      paintStage();
    }

    panel.appendChild(walk);
    root.appendChild(header);
    root.appendChild(panel);

    function setOpen(open) {
      panel.hidden = !open;
      header.setAttribute("aria-expanded", open ? "true" : "false");
      root.classList.toggle("is-open", open);
    }

    header.addEventListener("click", function () {
      setOpen(panel.hidden);
    });

    return { root: root, setOpen: setOpen };
  }

  api.buildUsageScenariosSection = buildUsageScenariosSection;
})(typeof window !== "undefined" ? window : globalThis);