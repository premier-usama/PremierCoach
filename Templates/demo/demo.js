(function () {
  "use strict";

  var samples = [
    { id: "ap-invoice", label: "AP Invoice", file: "ap-invoice.json" },
    { id: "purchase-order", label: "Purchase Order", file: "purchase-order.json" },
    { id: "change-order", label: "Change Order", file: "change-order.json" },
    { id: "incomplete", label: "Incomplete", file: "incomplete.json" },
    { id: "empty", label: "Empty", file: "empty.json" },
    { id: "invalid", label: "Invalid", file: "invalid.txt", text: true }
  ];

  var switcher = document.getElementById("sample-switch");
  var mountEl = document.getElementById("mount");
  var syncList = document.getElementById("sync-list");
  var summary = document.getElementById("validation-summary");
  var list = document.getElementById("validation-list");
  var activeId = "ap-invoice";

  samples.forEach(function (sample) {
    var control = document.createElement("button");
    control.type = "button";
    control.textContent = sample.label;
    control.dataset.sample = sample.id;
    control.addEventListener("click", function () { show(sample.id); });
    switcher.appendChild(control);
  });

  function sampleById(id) {
    return samples.find(function (sample) { return sample.id === id; }) || samples[0];
  }

  function loadSample(sample) {
    var catalog = window.PC_WORKFLOW_CATALOG || {};
    if (location.protocol === "file:" && Object.prototype.hasOwnProperty.call(catalog, sample.id)) {
      return Promise.resolve(catalog[sample.id]);
    }
    return fetch("../samples/" + sample.file).then(function (response) {
      if (!response.ok) throw new Error("missing");
      return response.text();
    }).then(function (body) {
      return sample.text ? body : JSON.parse(body);
    }).catch(function () {
      if (Object.prototype.hasOwnProperty.call(catalog, sample.id)) return catalog[sample.id];
      throw new Error("Sample could not be loaded.");
    });
  }

  function renderSync(model) {
    syncList.textContent = "";
    if (!model || !model.explanations || !model.explanations.length) {
      syncList.textContent = "This sample has no explanation sequence to sync.";
      return;
    }
    var titles = {};
    model.workflow.steps.forEach(function (step) { titles[step.id] = step.title; });
    var sequenced = model.explanations.filter(function (item) { return typeof item.sequence === "number"; });
    if (!sequenced.length) {
      syncList.textContent = "This sample has step detail, but no ordered explanation sequence.";
      return;
    }
    sequenced.sort(function (a, b) { return a.sequence - b.sequence; }).forEach(function (item) {
      var control = document.createElement("button");
      control.type = "button";
      control.className = "sync-btn";
      control.dataset.sequence = String(item.sequence);
      control.textContent = item.sequence + ". " + (titles[item.stepId] || item.stepId);
      syncList.appendChild(control);
    });
  }

  function markSample(id) {
    switcher.querySelectorAll("button").forEach(function (control) {
      control.setAttribute("aria-pressed", control.dataset.sample === id ? "true" : "false");
    });
  }

  function show(id) {
    var sample = sampleById(id);
    activeId = sample.id;
    markSample(sample.id);
    return loadSample(sample).then(function (data) {
      var handle = PremierWorkflow.mount(mountEl, data);
      var model = handle && typeof handle.getModel === "function" ? handle.getModel() : null;
      renderSync(model);
      if (window.history && window.history.replaceState) {
        var url = new URL(window.location.href);
        url.searchParams.set("sample", sample.id);
        window.history.replaceState(null, "", url);
      }
    }).catch(function () {
      PremierWorkflow.mount(mountEl, "{");
      renderSync(null);
    });
  }

  syncList.addEventListener("click", function (event) {
    var control = event.target.closest("button");
    if (!control) return;
    mountEl.dispatchEvent(new CustomEvent("premier-workflow:command", {
      detail: { type: "set-sequence", sequence: Number(control.dataset.sequence) }
    }));
  });

  mountEl.addEventListener("premier-workflow:step-changed", function (event) {
    var sequence = event.detail ? event.detail.sequence : null;
    syncList.querySelectorAll(".sync-btn").forEach(function (control) {
      var selected = Number(control.dataset.sequence) === sequence;
      if (selected) control.setAttribute("aria-current", "true");
      else control.removeAttribute("aria-current");
    });
  });

  function validate() {
    return Promise.all(samples.map(loadSample)).then(function (loaded) {
      var fixtures = {};
      samples.forEach(function (sample, index) { fixtures[sample.id] = loaded[index]; });
      var results = PremierWorkflow.runSelfTest(fixtures);
      var failed = results.filter(function (result) { return !result.pass; });
      summary.textContent = (results.length - failed.length) + " passed, " + failed.length + " failed";
      summary.className = failed.length ? "fail" : "pass";
      list.textContent = "";
      results.forEach(function (result) {
        var item = document.createElement("li");
        item.className = result.pass ? "pass" : "fail";
        item.textContent = (result.pass ? "Pass" : "Fail") + " — " + result.name + (result.detail ? " (" + result.detail + ")" : "");
        list.appendChild(item);
      });
      document.documentElement.dataset.validation = failed.length ? "fail" : "pass";
      document.documentElement.dataset.validationFailed = String(failed.length);
      document.documentElement.dataset.validationPassed = String(results.length - failed.length);
    });
  }

  document.getElementById("rerun").addEventListener("click", function () { validate(); });

  var requested = "ap-invoice";
  try {
    requested = new URL(window.location.href).searchParams.get("sample") || requested;
  } catch (err) {
    requested = "ap-invoice";
  }
  show(requested).then(validate).catch(function () { validate(); });
})();
