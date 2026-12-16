(function (root) {
  "use strict";

  var api = (root.PremierWorkflow = root.PremierWorkflow || {});
  var mountCounter = 0;

  function element(tag, className) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    return node;
  }

  function destroyMount(el) {
    if (typeof el._pcwAbort === "function") {
      var abort = el._pcwAbort;
      el._pcwAbort = null;
      abort();
    }
    if (typeof el._pcwCleanup === "function") {
      var cleanup = el._pcwCleanup;
      el._pcwCleanup = null;
      cleanup();
    }
    el.textContent = "";
  }

  function renderNotice(el, state, title, message) {
    el.textContent = "";
    var shell = element("div", "pcw pcw-error");
    shell.setAttribute("data-state", state);
    var heading = element("h1", "pcw-title");
    heading.textContent = title;
    var copy = element("p");
    copy.textContent = message;
    shell.appendChild(heading);
    shell.appendChild(copy);
    el.appendChild(shell);
  }

  function dispatch(el, model, state) {
    var step = null;
    model.workflow.steps.forEach(function (item) {
      if (item.id === state.activeStepId) step = item;
    });
    var explanation = step ? api.explanationFor(model, step.id) : null;
    var detail = {
      source: "premier-workflow",
      type: "step-changed",
      mountId: el.dataset.pcwMount || "",
      featureId: model.meta.featureId || "",
      stepId: state.activeStepId,
      explanationId: explanation ? explanation.id : null,
      sequence: explanation && typeof explanation.sequence === "number" ? explanation.sequence : null,
      scenarioId: state.scenarioId,
      mode: state.mode,
      index: state.index,
      total: state.total
    };
    el.dispatchEvent(new CustomEvent("premier-workflow:step-changed", { detail: detail }));
    if (window.parent && window.parent !== window) {
      var origin = window.location && window.location.origin;
      window.parent.postMessage(detail, origin && origin !== "null" ? origin : "*");
    }
  }

  function applyCommand(session, detail) {
    if (!detail || typeof detail !== "object") return;
    if (detail.type === "set-step" && typeof detail.stepId === "string") {
      session.goToStep(detail.stepId.slice(0, 200));
    } else if (detail.type === "set-sequence" && typeof detail.sequence === "number" && Number.isFinite(detail.sequence)) {
      session.goToSequence(detail.sequence);
    } else if (detail.type === "set-explanation" && typeof detail.explanationId === "string") {
      session.goToExplanation(detail.explanationId.slice(0, 200));
    }
  }

  function publicHandle(el, view) {
    var session = view.session;
    return {
      destroy: function () { destroyMount(el); },
      getState: function () { return session.getState(); },
      getModel: function () { return view.model || null; },
      next: function () { return session.next(); },
      previous: function () { return session.previous(); },
      restart: function () { return session.restart(); },
      viewFull: function () { return session.viewFull(); },
      resume: function () { return session.resume(); },
      goToStep: function (stepId) { return session.goToStep(stepId); },
      goToSequence: function (sequence) { return session.goToSequence(sequence); },
      goToExplanation: function (explanationId) { return session.goToExplanation(explanationId); },
      selectScenario: function (scenarioId) { return session.enterScenario(scenarioId); },
      clearScenario: function () { return session.exitScenario(); }
    };
  }

  function finish(el, parsed, token) {
    if (el.dataset.pcwMount !== token) return null;
    if (typeof el._pcwCleanup === "function") {
      el._pcwCleanup();
      el._pcwCleanup = null;
    }
    el.textContent = "";
    if (!parsed || !parsed.ok) {
      renderNotice(
        el,
        "error",
        "Workflow data could not be displayed",
        (parsed && parsed.error) || "The workflow data could not be read."
      );
      el._pcwDestroy = function () { destroyMount(el); };
      return {
        destroy: function () { destroyMount(el); },
        getState: function () { return null; }
      };
    }

    var view = api.renderWorkflow(el, parsed.model, parsed.warnings || []);
    view.model = parsed.model;

    function onCommand(event) {
      applyCommand(view.session, event.detail);
    }
    function onMessage(event) {
      var data = event.data;
      if (!data || data.source !== "premier-workflow" || data.type === "step-changed") return;
      if (data.mountId && data.mountId !== el.dataset.pcwMount) return;
      applyCommand(view.session, data);
    }

    el.addEventListener("premier-workflow:command", onCommand);
    window.addEventListener("message", onMessage);
    var unsubscribe = view.session.subscribe(function (state) {
      dispatch(el, parsed.model, state);
    });
    dispatch(el, parsed.model, view.session.getState());

    el._pcwCleanup = function () {
      el.removeEventListener("premier-workflow:command", onCommand);
      window.removeEventListener("message", onMessage);
      unsubscribe();
      view.destroy();
    };
    el._pcwDestroy = function () { destroyMount(el); };
    return publicHandle(el, view);
  }

  function mountUrl(el, url, token) {
    renderNotice(el, "loading", "Loading workflow", "The workflow data is loading.");
    var controller = typeof AbortController === "function" ? new AbortController() : null;
    if (controller) {
      el._pcwAbort = function () { controller.abort(); };
    }
    return fetch(url, controller ? { signal: controller.signal } : undefined).then(function (response) {
      if (!response.ok) throw new Error("The workflow file could not be loaded.");
      return response.text();
    }).then(function (body) {
      if (el.dataset.pcwMount !== token) return null;
      el._pcwAbort = null;
      return finish(el, api.parse(body), token);
    }).catch(function (err) {
      if (err && err.name === "AbortError") return null;
      if (el.dataset.pcwMount !== token) return null;
      return finish(el, { ok: false, error: "The workflow file could not be loaded." }, token);
    });
  }

  function mount(target, source) {
    var el = typeof target === "string" ? document.querySelector(target) : target;
    if (!el) throw new Error("Workflow mount target was not found.");
    destroyMount(el);
    var token = "m" + (mountCounter += 1);
    el.dataset.pcwMount = token;

    if (source == null) {
      var embedded = document.getElementById("pc-workflow-json");
      var url = el.getAttribute("data-workflow-url");
      if (embedded && embedded.textContent.trim()) return finish(el, api.parse(embedded.textContent), token);
      if (url) return mountUrl(el, url, token);
      return finish(el, { ok: false, error: "No workflow JSON was found for this page." }, token);
    }
    if (typeof source === "string") {
      var trimmed = source.trim();
      if (!trimmed) return finish(el, { ok: false, error: "Workflow JSON is empty." }, token);
      if (trimmed.charAt(0) === "{" || trimmed.charAt(0) === "[") return finish(el, api.parse(trimmed), token);
      return mountUrl(el, trimmed, token);
    }
    return finish(el, api.parseObject(source), token);
  }

  api.mount = mount;
})(typeof window !== "undefined" ? window : globalThis);
