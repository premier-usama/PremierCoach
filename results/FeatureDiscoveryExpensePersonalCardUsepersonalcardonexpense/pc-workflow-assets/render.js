(function (root) {
  "use strict";

  var api = (root.PremierWorkflow = root.PremierWorkflow || {});
  var SVG_NS = "http://www.w3.org/2000/svg";
  var NODE_TYPES = { start: true, end: true, decision: true, optional: true, action: true };
  var EDGE_KINDS = { primary: true, alternate: true, loop: true, optional: true };
  var CLASSIFICATIONS = { mandatory: true, optional: true, conditional: true, unspecified: true };
  var instanceSeq = 0;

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

  function svgEl(name, attrs) {
    var node = document.createElementNS(SVG_NS, name);
    if (attrs) {
      Object.keys(attrs).forEach(function (key) {
        if (attrs[key] != null) node.setAttribute(key, String(attrs[key]));
      });
    }
    return node;
  }

  function safeToken(value, allowed, fallback) {
    return allowed[value] ? value : fallback;
  }

  function prefersReducedMotion() {
    return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  function wrapLines(value, maxChars, maxLines) {
    var words = api.asText(value).trim().split(/\s+/).filter(Boolean);
    if (!words.length) return [];
    var lines = [];
    var line = "";
    words.forEach(function (word) {
      if (word.length > maxChars) {
        if (line) lines.push(line);
        lines.push(word.slice(0, Math.max(1, maxChars - 1)) + "…");
        line = "";
        return;
      }
      var next = line ? line + " " + word : word;
      if (next.length > maxChars && line) {
        lines.push(line);
        line = word;
      } else {
        line = next;
      }
    });
    if (line) lines.push(line);
    if (lines.length > maxLines) {
      var last = lines[maxLines - 1];
      if (last.slice(-1) !== "…") last = last.slice(0, Math.max(1, maxChars - 1)) + "…";
      lines = lines.slice(0, maxLines - 1).concat(last);
    }
    return lines;
  }

  function addLines(parent, lines, x, y, className, lineHeight, anchor) {
    lines.forEach(function (line, index) {
      var node = svgEl("text", {
        x: x,
        y: y + index * lineHeight,
        class: className,
        "text-anchor": anchor || "middle"
      });
      node.textContent = line;
      parent.appendChild(node);
    });
  }

  function stepById(model, stepId) {
    return model.workflow.steps.find(function (step) { return step.id === stepId; }) || null;
  }

  function scenarioById(model, scenarioId) {
    return model.scenarios.find(function (scenario) { return scenario.id === scenarioId; }) || null;
  }

  function prereqById(model, prereqId) {
    return model.prerequisites.find(function (item) { return item.id === prereqId; }) || null;
  }

  function statusFor(stepId, state) {
    if (stepId === state.activeStepId) return "active";
    var index = state.order.indexOf(stepId);
    if (index === -1) return "extra";
    if (state.focusId) return index <= state.index ? "complete" : "upcoming";
    if (index < state.index) return "complete";
    if (index > state.index) return "upcoming";
    return "active";
  }

  function statusWord(status) {
    if (status === "active") return "Now";
    if (status === "complete") return "Done";
    if (status === "upcoming") return "Next";
    if (status === "extra") return "Branch";
    return "";
  }

  function renderWorkflow(host, model, warnings) {
    var instance = instanceSeq += 1;
    var session = api.createSession(model);
    var reduced = prefersReducedMotion();
    var shell = el("div", "pcw");
    shell._pcwSession = session;
    shell.setAttribute("data-state", "ready");
    if (model.meta.featureId) shell.setAttribute("data-feature-id", model.meta.featureId);
    host.appendChild(shell);

    shell.appendChild(buildHeader(model));
    if (model.meta.dataStatus === "illustrative") shell.appendChild(buildBanner(model));
    if (warnings && warnings.length) shell.appendChild(buildWarnings(warnings));
    shell.appendChild(buildNav());

    var prereqSection = buildPrerequisites(model, reduced, instance);
    var workflowUi = buildWorkflow(model, session, reduced, instance);
    var scenarioUi = buildScenariosSection(model, session, workflowUi.section, reduced, instance);
    shell.appendChild(prereqSection.section);
    shell.appendChild(workflowUi.section);
    shell.appendChild(scenarioUi.section);

    var zoom = createZoom(workflowUi.viewport, workflowUi.canvas);
    bindToolbar(workflowUi, session, zoom);
    var highlightTimer = 0;

    function paint() {
      var state = session.getState();
      paintWorkflow(workflowUi, model, state);
      if (scenarioUi.paint) scenarioUi.paint(state);
      else paintScenarios(scenarioUi, state);
      if (zoom.mode === "follow") zoom.follow(workflowUi.lastLayout, state);
      else if (zoom.mode === "fit") zoom.fit(workflowUi.lastLayout);
      else zoom.reveal(workflowUi.lastLayout, state);
    }

    var unsubscribe = session.subscribe(paint);
    paint();

    function destroy() {
      unsubscribe();
      zoom.destroy();
      window.clearTimeout(highlightTimer);
      if (shell.parentNode) shell.parentNode.removeChild(shell);
    }

    prereqSection.onHighlight = function (card) {
      window.clearTimeout(highlightTimer);
      card.classList.add("is-linked");
      highlightTimer = window.setTimeout(function () { card.classList.remove("is-linked"); }, 1400);
    };

    return { destroy: destroy, session: session, paint: paint, shell: shell };
  }

  function buildHeader(model) {
    var header = el("header", "pcw-header");
    header.appendChild(text("p", "pcw-eyebrow", model.feature.moduleName || "Premier Construction"));
    header.appendChild(text("h1", "pcw-title", model.feature.featureName || "Untitled feature"));
    header.appendChild(text("p", "pcw-description", model.feature.description || "No description was provided."));
    if (model.feature.businessPurpose) {
      var purpose = el("div", "pcw-purpose");
      purpose.appendChild(text("p", "pcw-purpose-label", "Business purpose"));
      purpose.appendChild(text("p", null, model.feature.businessPurpose));
      header.appendChild(purpose);
    }
    if (model.feature.relatedModules.length) {
      var modules = el("ul", "pcw-modules");
      var caption = text("li", "pcw-modules-label", "Related modules");
      modules.appendChild(caption);
      model.feature.relatedModules.forEach(function (name) {
        modules.appendChild(text("li", "pcw-chip", name));
      });
      header.appendChild(modules);
    }
    if (model.meta.dataStatus === "illustrative") {
      header.appendChild(text("p", "pcw-status", "Illustrative sample"));
    }
    return header;
  }

  function buildBanner(model) {
    var banner = el("div", "pcw-banner");
    banner.setAttribute("role", "note");
    banner.textContent = model.meta.sourceNote ||
      "Illustrative sample. This content is not verified product documentation.";
    return banner;
  }

  function buildWarnings(warnings) {
    var details = el("details", "pcw-warnings");
    details.appendChild(text("summary", null, "Data notes (" + warnings.length + ")"));
    var list = el("ul");
    warnings.forEach(function (warning) {
      list.appendChild(text("li", null, warning));
    });
    details.appendChild(list);
    return details;
  }

  function buildNav() {
    var nav = el("nav", "pcw-nav");
    nav.setAttribute("aria-label", "Feature sections");
    [
      ["prerequisites", "Pre-Requisites"],
      ["workflow", "Workflow Execution"],
      ["scenarios", "Usage Scenarios"]
    ].forEach(function (item) {
      var control = button("pcw-nav-btn", item[1]);
      control.addEventListener("click", function () {
        var section = nav.parentNode.querySelector('[data-section="' + item[0] + '"]');
        if (section) section.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "start" });
      });
      nav.appendChild(control);
    });
    return nav;
  }

  function buildPrerequisites(model, reduced, instance) {
    var section = el("section", "pcw-section");
    section.id = "pcw" + instance + "-prerequisites";
    section.setAttribute("data-section", "prerequisites");
    section.tabIndex = -1;
    section.appendChild(text("p", "pcw-kicker", "01"));
    section.appendChild(text("h2", null, "Pre-Requisites"));
    section.appendChild(text("p", "pcw-lead", "What needs to be in place before this workflow is run."));

    if (!model.prerequisites.length) {
      section.setAttribute("data-empty", "prerequisites");
      section.appendChild(text("p", "pcw-empty", "No prerequisites were provided in the workflow data."));
      return { section: section };
    }

    var counts = { mandatory: 0, optional: 0, conditional: 0, unspecified: 0 };
    model.prerequisites.forEach(function (item) {
      var key = safeToken(item.classification, CLASSIFICATIONS, "unspecified");
      counts[key] += 1;
    });
    section.appendChild(text(
      "p",
      "pcw-summary",
      model.prerequisites.length + " requirements · " +
        counts.mandatory + " mandatory · " +
        counts.optional + " optional · " +
        counts.conditional + " conditional"
    ));

    var filters = el("div", "pcw-filters");
    filters.setAttribute("role", "group");
    filters.setAttribute("aria-label", "Filter prerequisites");
    var filterButtons = [];
    [
      ["all", "All (" + model.prerequisites.length + ")"],
      ["mandatory", "Mandatory (" + counts.mandatory + ")"],
      ["optional", "Optional (" + counts.optional + ")"],
      ["conditional", "Conditional (" + counts.conditional + ")"]
    ].forEach(function (item, index) {
      if (item[0] !== "all" && !counts[item[0]]) return;
      var control = button("pcw-filter", item[1]);
      control.setAttribute("aria-pressed", index === 0 ? "true" : "false");
      control.dataset.filter = item[0];
      filterButtons.push(control);
      filters.appendChild(control);
    });
    section.appendChild(filters);

    var cardsById = new Map();
    var groups = new Map();
    model.prerequisites.forEach(function (item) {
      var category = item.category || "General";
      if (!groups.has(category)) groups.set(category, []);
      groups.get(category).push(item);
    });

    var groupWrap = el("div", "pcw-groups");
    groups.forEach(function (items, category) {
      var group = el("div", "pcw-group");
      group.appendChild(text("h3", "pcw-group-title", category));
      var grid = el("div", "pcw-cards");
      items.forEach(function (item) {
        var card = buildPrereqCard(model, item);
        cardsById.set(item.id, card);
        grid.appendChild(card);
      });
      group.appendChild(grid);
      groupWrap.appendChild(group);
    });
    section.appendChild(groupWrap);

    function applyFilter(name) {
      filterButtons.forEach(function (control) {
        control.setAttribute("aria-pressed", control.dataset.filter === name ? "true" : "false");
      });
      cardsById.forEach(function (card) {
        var show = name === "all" || card.dataset.classification === name;
        card.hidden = !show;
      });
      groupWrap.querySelectorAll(".pcw-group").forEach(function (group) {
        group.hidden = !group.querySelector(".pcw-card:not([hidden])");
      });
    }
    filterButtons.forEach(function (control) {
      control.addEventListener("click", function () { applyFilter(control.dataset.filter); });
    });

    cardsById.forEach(function (card) {
      card.querySelectorAll("[data-depends-on]").forEach(function (chip) {
        chip.addEventListener("click", function () {
          var target = cardsById.get(chip.getAttribute("data-depends-on"));
          if (!target) return;
          applyFilter("all");
          target.hidden = false;
          target.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "center" });
          if (section.parentNode && prereqController.onHighlight) prereqController.onHighlight(target);
        });
      });
    });

    section.appendChild(buildDependencyMap(model));
    var prereqController = { section: section, onHighlight: null };
    return prereqController;
  }

  function buildPrereqCard(model, item) {
    var classification = safeToken(item.classification, CLASSIFICATIONS, "unspecified");
    var card = el("article", "pcw-card");
    card.dataset.classification = classification;
    card.dataset.prereqId = item.id;
    var top = el("div", "pcw-card-top");
    top.appendChild(text("span", "pcw-badge pcw-badge-" + classification, classification));
    card.appendChild(top);
    card.appendChild(text("h3", "pcw-card-title", item.name));
    if (item.description) card.appendChild(text("p", "pcw-card-copy", item.description));

    var location = [item.module, item.screen].filter(Boolean).join(" · ");
    if (location) {
      var meta = el("p", "pcw-meta");
      meta.appendChild(text("span", "pcw-meta-label", "Screen"));
      meta.appendChild(document.createTextNode(" " + location));
      card.appendChild(meta);
    }

    if (item.dependsOn.length || item.unresolvedDependencies.length) {
      var deps = el("div", "pcw-deps");
      deps.appendChild(text("span", "pcw-meta-label", "Depends on"));
      item.dependsOn.forEach(function (id) {
        var target = prereqById(model, id);
        var chip = button("pcw-dep", target ? target.name : id);
        chip.setAttribute("data-depends-on", id);
        deps.appendChild(chip);
      });
      item.unresolvedDependencies.forEach(function (token) {
        deps.appendChild(text("span", "pcw-unresolved", "Unresolved: " + token));
      });
      card.appendChild(deps);
    }

    var extra = explanationExtras(item);
    if (extra.length || (item.explanation && item.explanation !== item.description)) {
      var more = el("div", "pcw-card-more");
      more.hidden = true;
      if (item.explanation && item.explanation !== item.description) {
        more.appendChild(text("p", null, item.explanation));
      }
      extra.forEach(function (line) { more.appendChild(line); });
      var toggle = button("pcw-text-btn", "More detail");
      toggle.setAttribute("aria-expanded", "false");
      toggle.addEventListener("click", function () {
        more.hidden = !more.hidden;
        var open = !more.hidden;
        toggle.setAttribute("aria-expanded", open ? "true" : "false");
        toggle.textContent = open ? "Hide detail" : "More detail";
      });
      card.appendChild(toggle);
      card.appendChild(more);
    }
    return card;
  }

  function explanationExtras(item) {
    var lines = [];
    if (item.sources && item.sources.length) {
      var sources = el("p", "pcw-sources");
      sources.appendChild(text("span", "pcw-meta-label", "Sources"));
      sources.appendChild(document.createTextNode(" " + item.sources.join("; ")));
      lines.push(sources);
    }
    return lines;
  }

  function buildDependencyMap(model) {
    var wrap = el("div", "pcw-map");
    wrap.appendChild(text("h3", "pcw-group-title", "Dependencies"));
    var layout = api.layoutDependencies(model.prerequisites);
    if (!layout.nodes.length) {
      wrap.appendChild(text("p", "pcw-empty", "No dependencies were declared between prerequisites."));
      return wrap;
    }
    wrap.appendChild(text("p", "pcw-lead", "Each arrow points from a requirement to the item that depends on it."));
    var scroller = el("div", "pcw-map-scroll");
    var svg = svgEl("svg", {
      class: "pcw-svg",
      width: layout.width,
      height: layout.height,
      role: "img",
      "aria-label": "Prerequisite dependency map"
    });
    var defs = svgEl("defs");
    var markerId = "pcw-dep-arrow-" + Math.round(Math.random() * 1000000);
    var marker = svgEl("marker", {
      id: markerId,
      viewBox: "0 0 10 10",
      refX: "9",
      refY: "5",
      markerWidth: "6",
      markerHeight: "6",
      orient: "auto"
    });
    marker.appendChild(svgEl("path", { d: "M 0 0 L 10 5 L 0 10 z", fill: "#5d7388" }));
    defs.appendChild(marker);
    svg.appendChild(defs);
    layout.edges.forEach(function (edge) {
      svg.appendChild(svgEl("path", { class: "pcw-edge pcw-edge-primary", d: edge.d, "marker-end": "url(#" + markerId + ")" }));
    });
    layout.nodes.forEach(function (node) {
      var group = svgEl("g", { class: "pcw-dep-node" });
      group.appendChild(svgEl("rect", { class: "pcw-shape", x: node.x, y: node.y, width: node.w, height: node.h, rx: "10" }));
      addLines(group, wrapLines(node.name, 24, 2), node.x + 12, node.y + 24, "pcw-node-title", 16, "start");
      svg.appendChild(group);
    });
    scroller.appendChild(svg);
    wrap.appendChild(scroller);
    return wrap;
  }

  function buildWorkflow(model, session, reduced, instance) {
    var section = el("section", "pcw-section pcw-section-workflow");
    section.id = "pcw" + instance + "-workflow";
    section.setAttribute("data-section", "workflow");
    section.tabIndex = -1;
    if (!model.workflow.steps.length) section.setAttribute("data-empty", "workflow");
    section.appendChild(text("p", "pcw-kicker", "02"));
    section.appendChild(text("h2", null, "Workflow Execution"));
    section.appendChild(text("p", "pcw-lead", "Follow the path one step at a time, or open the full diagram to see branches and correction loops."));

    var toolbar = el("div", "pcw-toolbar");
    toolbar.setAttribute("role", "toolbar");
    toolbar.setAttribute("aria-label", "Workflow playback");
    var prev = button("pcw-btn", "Previous");
    var next = button("pcw-btn pcw-btn-primary", "Next");
    var restart = button("pcw-btn", "Restart");
    var full = button("pcw-btn", "View full workflow");
    prev.dataset.action = "prev";
    next.dataset.action = "next";
    restart.dataset.action = "restart";
    full.dataset.action = "full";
    var count = text("p", "pcw-step-count", "");
    count.dataset.stepCount = "true";
    toolbar.appendChild(prev);
    toolbar.appendChild(next);
    toolbar.appendChild(restart);
    toolbar.appendChild(full);
    toolbar.appendChild(count);
    var zoomOut = button("pcw-btn pcw-icon-btn", "Zoom out");
    var zoomIn = button("pcw-btn pcw-icon-btn", "Zoom in");
    var fitWidth = button("pcw-btn", "Fit width");
    var fitDiagram = button("pcw-btn", "Fit diagram");
    zoomOut.setAttribute("aria-label", "Zoom out");
    zoomIn.setAttribute("aria-label", "Zoom in");
    fitWidth.setAttribute("aria-label", "Fit diagram width and follow the active step");
    fitDiagram.setAttribute("aria-label", "Fit the entire diagram");
    toolbar.appendChild(zoomOut);
    toolbar.appendChild(zoomIn);
    toolbar.appendChild(fitWidth);
    toolbar.appendChild(fitDiagram);
    section.appendChild(toolbar);
    section.appendChild(text("p", "pcw-hint", "Scroll the diagram to move through it, or drag to pan. Ctrl + scroll wheel zooms. Arrow keys move between steps while this section is focused."));

    var banner = el("div", "pcw-scenario-banner");
    banner.hidden = true;
    section.appendChild(banner);

    var work = el("div", "pcw-work");
    var stage = el("div", "pcw-stage");
    var viewport = el("div", "pcw-viewport");
    var canvas = el("div", "pcw-canvas");
    var svg = svgEl("svg", { class: "pcw-svg", role: "group", "aria-label": "Workflow diagram" });
    canvas.appendChild(svg);
    viewport.appendChild(canvas);
    stage.appendChild(viewport);
    stage.appendChild(buildLegend());
    work.appendChild(stage);

    var aside = el("aside", "pcw-explain");
    aside.setAttribute("aria-live", "off");
    var live = el("div", "pcw-live");
    live.setAttribute("aria-live", "polite");
    var explanation = el("div", "pcw-explain-body");
    var stepList = el("div", "pcw-step-list");
    aside.appendChild(live);
    aside.appendChild(explanation);
    aside.appendChild(stepList);
    work.appendChild(aside);
    section.appendChild(work);

    section.addEventListener("keydown", function (event) {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.target && event.target.closest && event.target.closest("input, textarea, select")) return;
      if (event.key === "ArrowRight") {
        event.preventDefault();
        session.next();
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        session.previous();
      }
    });

    return {
      section: section,
      prev: prev,
      next: next,
      restart: restart,
      full: full,
      count: count,
      zoomOut: zoomOut,
      zoomIn: zoomIn,
      fitWidth: fitWidth,
      fitDiagram: fitDiagram,
      banner: banner,
      viewport: viewport,
      canvas: canvas,
      svg: svg,
      live: live,
      explanation: explanation,
      stepList: stepList,
      lastLayout: null,
      reduced: reduced
    };
  }

  function buildLegend() {
    var legend = el("ul", "pcw-legend");
    [
      ["start", "Start / end"],
      ["action", "Action"],
      ["decision", "Decision"],
      ["optional", "Optional"],
      ["alternate", "Alternate path"],
      ["loop", "Correction loop"]
    ].forEach(function (item) {
      var row = el("li", "pcw-legend-item pcw-legend-" + item[0]);
      row.appendChild(el("span", "pcw-swatch"));
      row.appendChild(document.createTextNode(item[1]));
      legend.appendChild(row);
    });
    return legend;
  }

  function bindToolbar(ui, session, zoom) {
    ui.prev.addEventListener("click", function () { session.previous(); });
    ui.next.addEventListener("click", function () { session.next(); });
    ui.restart.addEventListener("click", function () { session.restart(); });
    ui.full.addEventListener("click", function () {
      var state = session.getState();
      if (state.scenarioId) session.exitScenario();
      else if (state.mode === "full") session.resume();
      else session.viewFull();
    });
    ui.zoomIn.addEventListener("click", function () { zoom.zoomBy(1.12); });
    ui.zoomOut.addEventListener("click", function () { zoom.zoomBy(1 / 1.12); });
    ui.fitWidth.addEventListener("click", function () {
      zoom.mode = "follow";
      zoom.follow(ui.lastLayout, session.getState());
    });
    ui.fitDiagram.addEventListener("click", function () {
      zoom.mode = "fit";
      zoom.fit(ui.lastLayout);
    });
  }

  function paintWorkflow(ui, model, state) {
    var total = state.total;
    var position = total ? state.index + 1 : 0;
    ui.prev.disabled = !total || state.index <= 0;
    ui.next.disabled = !total || state.index >= total - 1;
    ui.restart.disabled = !total;
    ui.full.disabled = !model.workflow.steps.length;
    if (state.scenarioId) ui.full.textContent = "Exit scenario";
    else if (state.mode === "full") ui.full.textContent = "Resume step-by-step";
    else ui.full.textContent = "View full workflow";
    if (!total) ui.count.textContent = "No steps";
    else if (state.scenarioId) ui.count.textContent = "Scenario step " + position + " of " + total;
    else ui.count.textContent = "Step " + position + " of " + total;

    paintBanner(ui.banner, model, state);
    ui.lastLayout = drawDiagram(ui.svg, model, state);
    paintExplanation(ui.explanation, model, state);
    paintStepList(ui.stepList, model, state);
    var active = stepById(model, state.activeStepId);
    ui.live.textContent = active
      ? ui.count.textContent + ". " + active.title + "."
      : "No workflow step is active.";
  }

  function paintBanner(banner, model, state) {
    banner.textContent = "";
    var scenario = scenarioById(model, state.scenarioId);
    if (!scenario) {
      banner.hidden = true;
      return;
    }
    banner.hidden = false;
    banner.appendChild(text("p", "pcw-meta-label", "Scenario in this diagram"));
    banner.appendChild(text("p", "pcw-banner-title", scenario.title));
    if (scenario.workflowDifferences) banner.appendChild(text("p", null, scenario.workflowDifferences));
    if (!scenario.applicableStepIds.length) {
      banner.appendChild(text("p", null, "This scenario does not list distinct workflow steps."));
    }
  }

  function drawDiagram(svg, model, state) {
    var mountId = "d" + Math.round(Math.random() * 100000);
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    if (!model.workflow.steps.length) {
      svg.setAttribute("width", "360");
      svg.setAttribute("height", "120");
      svg.setAttribute("aria-label", "No workflow steps were provided");
      return { nodes: [], edges: [], width: 360, height: 120 };
    }
    var layout = api.layoutWorkflow(model, state.visibleStepIds);
    svg.setAttribute("width", String(layout.width));
    svg.setAttribute("height", String(layout.height));
    var active = stepById(model, state.activeStepId);
    svg.setAttribute("aria-label", "Workflow diagram. " + layout.nodes.length + " of " + model.workflow.steps.length + " steps shown." + (active ? " Current step: " + active.title + "." : ""));

    var defs = svgEl("defs");
    var markers = { primary: "#5d7388", alternate: "#b8612e", loop: "#8f2d2d", optional: "#1e5a8a" };
    Object.keys(markers).forEach(function (kind) {
      var id = mountId + "-" + kind;
      var marker = svgEl("marker", {
        id: id,
        viewBox: "0 0 10 10",
        refX: "9",
        refY: "5",
        markerWidth: "6",
        markerHeight: "6",
        orient: "auto"
      });
      marker.appendChild(svgEl("path", { d: "M 0 0 L 10 5 L 0 10 z", fill: markers[kind] }));
      defs.appendChild(marker);
    });
    svg.appendChild(defs);

    var scenario = scenarioById(model, state.scenarioId);
    var applicable = scenario && scenario.applicableStepIds.length ? scenario.applicableStepIds : null;

    layout.edges.forEach(function (edge) {
      var kind = safeToken(edge.kind, EDGE_KINDS, "primary");
      var path = svgEl("path", {
        class: "pcw-edge pcw-edge-" + kind,
        d: edge.d,
        "marker-end": "url(#" + mountId + "-" + kind + ")"
      });
      svg.appendChild(path);
      if (edge.label) {
        var shown = edge.label.length > 42 ? edge.label.slice(0, 41) + "…" : edge.label;
        var width = Math.max(48, shown.length * 6.4 + 14);
        var anchor = edge.labelAnchor === "start" ? "start" : "middle";
        var rectX = anchor === "start" ? edge.labelX - 6 : edge.labelX - width / 2;
        svg.appendChild(svgEl("rect", {
          class: "pcw-edge-label-bg",
          x: rectX,
          y: edge.labelY - 11,
          width: width,
          height: 18,
          rx: "8"
        }));
        var label = svgEl("text", {
          class: "pcw-edge-label",
          x: edge.labelX,
          y: edge.labelY + 2,
          "text-anchor": anchor
        });
        label.textContent = shown;
        var title = svgEl("title");
        title.textContent = edge.label;
        label.appendChild(title);
        svg.appendChild(label);
      }
    });

    layout.nodes.forEach(function (node) {
      var step = stepById(model, node.id);
      if (!step) return;
      var status = statusFor(step.id, state);
      var type = safeToken(step.nodeType, NODE_TYPES, "action");
      var classes = ["pcw-node", "pcw-node-" + type, "is-" + status];
      if (applicable && applicable.indexOf(step.id) >= 0) classes.push("is-emphasized");
      if (applicable && applicable.indexOf(step.id) === -1) classes.push("is-dimmed");
      var group = svgEl("g", {
        class: classes.join(" "),
        tabindex: "0",
        role: "button",
        "data-step-id": step.id,
        "aria-label": step.title + ". " + statusWord(status) + "."
      });
      if (step.id === state.activeStepId) group.setAttribute("aria-current", "step");
      var titleNode = svgEl("title");
      titleNode.textContent = step.title + (step.description ? ". " + step.description : "");
      group.appendChild(titleNode);
      drawNodeShape(group, node, type);
      drawNodeText(group, node, step, status);
      group.addEventListener("click", function () { uiFocus(svg, step.id); });
      group.addEventListener("keydown", function (event) {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          uiFocus(svg, step.id);
        }
      });
      svg.appendChild(group);
    });

    if (!layout.nodes.length) {
      var empty = svgEl("text", { x: "24", y: "48", class: "pcw-node-title", "text-anchor": "start" });
      empty.textContent = "No workflow steps were provided.";
      svg.appendChild(empty);
    }
    svg._focusStep = function (stepId) {
      var host = svg.closest(".pcw");
      if (!host || !host._pcwSession) return;
      host._pcwSession.focus(stepId);
    };
    return layout;
  }

  function uiFocus(svg, stepId) {
    if (typeof svg._focusStep === "function") svg._focusStep(stepId);
  }

  function drawNodeShape(group, node, type) {
    if (type === "decision") {
      var cx = node.x + node.w / 2;
      var cy = node.y + node.diamondR;
      var radius = node.diamondR;
      var points = [
        [cx, cy - radius],
        [cx + radius, cy],
        [cx, cy + radius],
        [cx - radius, cy]
      ].map(function (point) { return point.join(","); }).join(" ");
      group.appendChild(svgEl("polygon", { class: "pcw-shape", points: points }));
      return;
    }
    var radius = type === "start" || type === "end" ? 28 : 12;
    group.appendChild(svgEl("rect", {
      class: "pcw-shape",
      x: node.x,
      y: node.y,
      width: node.w,
      height: node.h,
      rx: radius
    }));
  }

  function drawNodeText(group, node, step, status) {
    var word = statusWord(status);
    if (node.shape === "diamond") {
      addLines(group, wrapLines(step.title, 24, 2), node.x + node.w / 2, node.y + node.diamondR * 2 + 20, "pcw-node-title", 16, "middle");
      return;
    }
    if (word) {
      var label = svgEl("text", {
        class: "pcw-node-status",
        x: node.x + 14,
        y: node.y + 18,
        "text-anchor": "start"
      });
      label.textContent = word;
      group.appendChild(label);
    }
    var lines = wrapLines(step.title, node.shape === "pill" ? 26 : 28, 2);
    var titleY = node.shape === "pill" ? node.y + 38 : node.y + 40;
    addLines(group, lines, node.x + node.w / 2, titleY, "pcw-node-title", 16, "middle");
    if (step.screen && node.shape !== "pill") {
      var screen = wrapLines(step.screen, 32, 1)[0] || "";
      var meta = svgEl("text", {
        class: "pcw-node-meta",
        x: node.x + node.w / 2,
        y: node.y + node.h - 14,
        "text-anchor": "middle"
      });
      meta.textContent = screen;
      group.appendChild(meta);
    }
  }

  function paintExplanation(container, model, state) {
    container.textContent = "";
    var step = stepById(model, state.activeStepId);
    container.appendChild(text("p", "pcw-kicker", "Current step"));
    if (!step) {
      container.appendChild(text("p", "pcw-empty", "No workflow steps were provided in the workflow data."));
      return;
    }
    container.appendChild(text("h3", "pcw-card-title", step.title));
    container.appendChild(text("p", "pcw-node-kind", labelForType(step.nodeType)));
    var explanation = api.explanationFor(model, step.id);
    var body = (explanation && explanation.content) || step.description || "No further detail was provided for this step.";
    container.appendChild(text("p", "pcw-prose", body));
    if (step.screen) appendMeta(container, "Premier screen", step.screen);
    if (step.expectedResult) appendMeta(container, "Expected result", step.expectedResult);
    if (step.sources && step.sources.length) appendMeta(container, "Sources", step.sources.join("; "));
  }

  function appendMeta(container, label, value) {
    var row = el("p", "pcw-meta");
    row.appendChild(text("span", "pcw-meta-label", label));
    row.appendChild(document.createTextNode(" " + value));
    container.appendChild(row);
  }

  function labelForType(nodeType) {
    if (nodeType === "start") return "Start";
    if (nodeType === "end") return "End";
    if (nodeType === "decision") return "Decision";
    if (nodeType === "optional") return "Optional step";
    return "Action";
  }

  function paintStepList(container, model, state) {
    container.textContent = "";
    if (!state.order.length) return;
    container.appendChild(text("p", "pcw-meta-label", state.mode === "progressive" ? "Revealed steps" : "Steps in this view"));
    var list = el("ol");
    var ids = state.mode === "progressive" ? state.order.slice(0, state.index + 1) : state.order;
    ids.forEach(function (stepId) {
      var step = stepById(model, stepId);
      if (!step) return;
      var item = el("li");
      var control = button("pcw-step-btn", step.title);
      var status = statusFor(stepId, state);
      if (status === "active") control.setAttribute("aria-current", "step");
      if (status === "complete") control.classList.add("is-complete");
      control.addEventListener("click", function () {
        var host = container.closest(".pcw");
        if (host && host._pcwSession) host._pcwSession.focus(stepId);
      });
      item.appendChild(control);
      list.appendChild(item);
    });
    container.appendChild(list);
  }

  function buildScenariosSection(model, session, workflowSection, reduced, instance) {
    if (typeof api.buildUsageScenariosSection === "function") {
      return api.buildUsageScenariosSection(model, session, workflowSection, reduced, instance);
    }
    return buildScenariosLegacy(model, session, workflowSection, reduced, instance);
  }

  function buildScenariosLegacy(model, session, workflowSection, reduced, instance) {
    var section = el("section", "pcw-section");
    section.id = "pcw" + instance + "-scenarios";
    section.setAttribute("data-section", "scenarios");
    section.tabIndex = -1;
    section.appendChild(text("p", "pcw-kicker", "03"));
    section.appendChild(text("h2", null, "Usage Scenarios"));
    section.appendChild(text("p", "pcw-lead", "Business situations for this feature. Opening a scenario highlights its steps on the workflow diagram above."));
    var buttons = [];
    if (!model.scenarios.length) {
      section.setAttribute("data-empty", "scenarios");
      section.appendChild(text("p", "pcw-empty", "No usage scenarios were provided in the workflow data."));
      return { section: section, buttons: buttons };
    }
    var grid = el("div", "pcw-cards pcw-scenario-grid");
    model.scenarios.forEach(function (scenario) {
      var card = el("article", "pcw-card pcw-scenario");
      card.dataset.scenarioId = scenario.id;
      card.appendChild(text("h3", "pcw-card-title", scenario.title));
      if (scenario.businessPurpose) card.appendChild(text("p", "pcw-card-copy", scenario.businessPurpose));
      if (scenario.description) card.appendChild(text("p", null, scenario.description));
      if (scenario.supportNote) card.appendChild(text("p", "pcw-note", scenario.supportNote));
      var show = button("pcw-btn pcw-btn-primary", "Show in workflow");
      show.dataset.scenarioId = scenario.id;
      show.addEventListener("click", function () {
        var current = session.getState();
        if (current.scenarioId === scenario.id) session.exitScenario();
        else {
          session.enterScenario(scenario.id);
          if (workflowSection) {
            workflowSection.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
          }
        }
      });
      buttons.push(show);
      card.appendChild(show);

      var more = el("div", "pcw-card-more");
      more.hidden = true;
      if (scenario.whenToUse) appendMeta(more, "When", scenario.whenToUse);
      if (scenario.whyItApplies) appendMeta(more, "Why", scenario.whyItApplies);
      if (scenario.workflowDifferences) appendMeta(more, "Workflow difference", scenario.workflowDifferences);
      if (scenario.conditions.length) appendMeta(more, "Conditions", scenario.conditions.join("; "));
      if (scenario.relatedModules.length) appendMeta(more, "Related modules", scenario.relatedModules.join(", "));
      if (scenario.applicableStepIds.length) {
        var names = scenario.applicableStepIds.map(function (id) {
          var step = stepById(model, id);
          return step ? step.title : id;
        });
        appendMeta(more, "Workflow steps", names.join(", "));
      }
      if (scenario.sources && scenario.sources.length) appendMeta(more, "Sources", scenario.sources.join("; "));
      var toggle = button("pcw-text-btn", "More detail");
      toggle.setAttribute("aria-expanded", "false");
      toggle.addEventListener("click", function () {
        more.hidden = !more.hidden;
        var open = !more.hidden;
        toggle.setAttribute("aria-expanded", open ? "true" : "false");
        toggle.textContent = open ? "Hide detail" : "More detail";
      });
      card.appendChild(toggle);
      card.appendChild(more);
      grid.appendChild(card);
    });
    section.appendChild(grid);
    return { section: section, buttons: buttons };
  }

  function paintScenarios(ui, state) {
    ui.buttons.forEach(function (control) {
      var selected = control.dataset.scenarioId === state.scenarioId;
      control.setAttribute("aria-pressed", selected ? "true" : "false");
      control.textContent = selected ? "Showing in workflow" : "Show in workflow";
      var card = control.closest(".pcw-scenario");
      if (card) card.classList.toggle("is-selected", selected);
    });
  }

  function createZoom(viewport, canvas) {
    var zoom = { mode: "follow", scale: 1 };
    function apply() {
      canvas.style.zoom = String(zoom.scale);
    }
    function clamp(value, min, max) {
      return Math.min(max, Math.max(min, value));
    }
    function size(layout) {
      return {
        vw: viewport.clientWidth || 640,
        vh: viewport.clientHeight || 480,
        cw: layout && layout.width ? layout.width : 360,
        ch: layout && layout.height ? layout.height : 180
      };
    }
    function scrollToNode(layout, state) {
      if (!layout || !state) return;
      var node = null;
      layout.nodes.forEach(function (item) {
        if (item.id === state.activeStepId) node = item;
      });
      if (!node) return;
      var top = node.y * zoom.scale - (viewport.clientHeight - node.h * zoom.scale) / 2;
      var left = node.x * zoom.scale - (viewport.clientWidth - node.w * zoom.scale) / 2;
      viewport.scrollTop = Math.max(0, top);
      viewport.scrollLeft = Math.max(0, left);
    }
    zoom.follow = function (layout, state) {
      if (!layout) return;
      var box = size(layout);
      zoom.scale = clamp(Math.min((box.vw - 24) / box.cw, 1), 0.45, 1);
      apply();
      requestAnimationFrame(function () { scrollToNode(layout, state); });
    };
    zoom.reveal = function (layout, state) {
      requestAnimationFrame(function () { scrollToNode(layout, state); });
    };
    zoom.fit = function (layout) {
      if (!layout) return;
      var box = size(layout);
      zoom.scale = clamp(Math.min((box.vw - 24) / box.cw, (box.vh - 24) / box.ch, 1), 0.25, 1);
      apply();
      requestAnimationFrame(function () {
        viewport.scrollTop = 0;
        viewport.scrollLeft = 0;
      });
    };
    zoom.zoomBy = function (factor) {
      zoom.scale = clamp(zoom.scale * factor, 0.35, 2.4);
      zoom.mode = "manual";
      apply();
    };

    var drag = null;
    function onPointerDown(event) {
      if (event.target.closest && event.target.closest(".pcw-node")) return;
      drag = {
        x: event.clientX,
        y: event.clientY,
        left: viewport.scrollLeft,
        top: viewport.scrollTop
      };
      viewport.classList.add("is-grabbing");
    }
    function onPointerMove(event) {
      if (!drag) return;
      viewport.scrollLeft = drag.left - (event.clientX - drag.x);
      viewport.scrollTop = drag.top - (event.clientY - drag.y);
    }
    function onPointerUp() {
      drag = null;
      viewport.classList.remove("is-grabbing");
    }
    function onWheel(event) {
      if (!event.ctrlKey && !event.metaKey) return;
      event.preventDefault();
      zoom.zoomBy(event.deltaY > 0 ? 0.92 : 1.08);
    }
    viewport.addEventListener("pointerdown", onPointerDown);
    viewport.addEventListener("pointermove", onPointerMove);
    viewport.addEventListener("pointerup", onPointerUp);
    viewport.addEventListener("pointerleave", onPointerUp);
    viewport.addEventListener("wheel", onWheel, { passive: false });
    var observer = null;
    if (window.ResizeObserver) {
      observer = new ResizeObserver(function () {
        if (zoom.mode === "follow" && viewport._layout) zoom.follow(viewport._layout, viewport._state);
        else if (zoom.mode === "fit" && viewport._layout) zoom.fit(viewport._layout);
      });
      observer.observe(viewport);
    }
    var originalFollow = zoom.follow;
    zoom.follow = function (layout, state) {
      viewport._layout = layout;
      viewport._state = state;
      originalFollow(layout, state);
    };
    zoom.destroy = function () {
      viewport.removeEventListener("pointerdown", onPointerDown);
      viewport.removeEventListener("pointermove", onPointerMove);
      viewport.removeEventListener("pointerup", onPointerUp);
      viewport.removeEventListener("pointerleave", onPointerUp);
      viewport.removeEventListener("wheel", onWheel);
      if (observer) observer.disconnect();
    };
    return zoom;
  }

  api.renderWorkflow = renderWorkflow;
})(typeof window !== "undefined" ? window : globalThis);
