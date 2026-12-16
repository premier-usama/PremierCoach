(function (root) {
  "use strict";

  var api = (root.PremierWorkflow = root.PremierWorkflow || {});

  var CLASSIFICATIONS = {
    mandatory: "mandatory",
    required: "mandatory",
    optional: "optional",
    conditional: "conditional"
  };

  var NODE_TYPES = {
    start: "start",
    end: "end",
    decision: "decision",
    optional: "optional",
    action: "action",
    process: "action",
    task: "action",
    step: "action"
  };

  var EDGE_KINDS = {
    primary: "primary",
    success: "primary",
    main: "primary",
    alternate: "alternate",
    alternative: "alternate",
    branch: "alternate",
    loop: "loop",
    correction: "loop",
    back: "loop",
    optional: "optional"
  };

  function asText(value) {
    return api.asText(value);
  }

  function asStringList(value) {
    return api.asStringList(value);
  }

  function unique(list) {
    return api.unique(list);
  }

  function makeId(raw, prefix, index, used) {
    var base = asText(raw)
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_-]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 80);
    if (!base) base = prefix + "-" + (index + 1);
    var id = base;
    var n = 2;
    while (used.has(id)) {
      id = base + "-" + n;
      n += 1;
    }
    used.add(id);
    return id;
  }

  function unwrap(input) {
    var nested = input.workflowTemplate || input.documentation || input.featureDocumentation;
    var hasTopLevel =
      input.feature ||
      input.workflow ||
      input.prerequisites ||
      input.preRequisites ||
      input.scenarios ||
      input.usageScenarios;
    if (nested && typeof nested === "object" && !Array.isArray(nested) && !hasTopLevel) {
      var copy = Object.assign({}, nested);
      copy.meta = input.meta || nested.meta;
      return copy;
    }
    return input;
  }

  function classificationOf(item) {
    if (!item || typeof item !== "object") return "unspecified";
    if (item.conditional === true) return "conditional";
    if (item.mandatory === true || item.required === true) return "mandatory";
    if (item.required === false) return "optional";
    var raw = asText(item.classification || item.requirementType || item.priority).trim().toLowerCase();
    if (!raw && item.type) {
      var typed = asText(item.type).trim().toLowerCase();
      if (CLASSIFICATIONS[typed]) raw = typed;
    }
    return CLASSIFICATIONS[raw] || "unspecified";
  }

  function nodeTypeOf(item) {
    if (typeof item === "string") return "action";
    var raw = asText(item.nodeType || item.type).trim().toLowerCase();
    return NODE_TYPES[raw] || "action";
  }

  function kindOf(item) {
    var raw = asText(item.kind || item.type).trim().toLowerCase();
    return EDGE_KINDS[raw] || "primary";
  }

  function dataStatusOf(value) {
    var raw = asText(value).trim().toLowerCase();
    if (raw === "illustrative" || raw === "verified" || raw === "unknown") return raw;
    return "unknown";
  }

  function readFeature(input) {
    var block = input.feature || input.featureOverview || input.overview || {};
    if (typeof block === "string") {
      block = { featureName: block, description: block };
    }
    if (!block || typeof block !== "object" || Array.isArray(block)) block = {};
    if (!asText(block.featureName).trim() && typeof input.feature === "string") {
      block.featureName = input.feature;
    }
    var defaultPathHint = asText(input.defaultPath).trim();
    var description = asText(block.description || block.summary || block.overview || input.description).trim();
    if (!description && defaultPathHint) description = "Primary path: " + defaultPathHint;
    return {
      moduleName: asText(block.moduleName || block.module || input.moduleName || input.module).trim(),
      featureName: asText(
        block.featureName || block.name || block.title || input.featureName || input.title
      ).trim(),
      description: description,
      businessPurpose: asText(
        block.businessPurpose || block.purpose || input.businessPurpose || input.purpose
      ).trim(),
      relatedModules: asStringList(block.relatedModules || block.modules || input.relatedModules)
    };
  }

  function readPrerequisites(input, warn) {
    var raw =
      input.prerequisites ||
      input.preRequisites ||
      input.PreRequisites ||
      input.requirements ||
      [];
    if (raw == null || raw === "") return [];
    if (!Array.isArray(raw)) {
      warn("Prerequisites were not a list and were skipped.");
      return [];
    }
    var used = new Set();
    return raw.map(function (item, index) {
      if (typeof item === "string" || typeof item === "number") {
        var label = asText(item).trim() || "Untitled prerequisite";
        return {
          id: makeId("", "prereq", index, used),
          name: label,
          description: "",
          category: "General",
          classification: "unspecified",
          explanation: "",
          screen: "",
          module: "",
          dependsOn: [],
          unresolvedDependencies: [],
          sources: []
        };
      }
      var record = item && typeof item === "object" ? item : {};
      var description = asText(record.description || record.summary).trim();
      var explanation = asText(record.explanation || record.details || record.explanationText).trim();
      return {
        id: makeId(record.id, "prereq", index, used),
        name: asText(record.name || record.title || record.requirement).trim() || "Untitled prerequisite",
        description: description,
        category: asText(record.category).trim() || "General",
        classification: classificationOf(record),
        explanation: explanation,
        screen: asText(record.screen || record.premierScreen).trim(),
        module: asText(record.module || record.moduleName).trim(),
        dependsOn: asStringList(record.dependsOn || record.dependencies),
        unresolvedDependencies: [],
        sources: asStringList(record.sources)
      };
    });
  }

  function resolvePrerequisiteLinks(prereqs, warn) {
    var byId = new Map();
    var byName = new Map();
    prereqs.forEach(function (item) {
      byId.set(item.id, item.id);
      byName.set(item.name.toLowerCase(), item.id);
    });
    prereqs.forEach(function (item) {
      var resolved = [];
      var unresolved = [];
      item.dependsOn.forEach(function (token) {
        var id = byId.get(token) || byName.get(token.toLowerCase());
        if (id && id !== item.id) resolved.push(id);
        else unresolved.push(token);
      });
      item.dependsOn = unique(resolved);
      item.unresolvedDependencies = unresolved;
      unresolved.forEach(function (token) {
        warn('Prerequisite "' + item.name + '" references unknown dependency "' + token + '".');
      });
    });
  }

  function readSteps(rawSteps, warn) {
    var used = new Set();
    var anyTyped = rawSteps.some(function (item) {
      return item && typeof item === "object" && (item.nodeType || item.type);
    });
    var steps = rawSteps.map(function (item, index) {
      if (typeof item === "string" || typeof item === "number") {
        return {
          id: makeId("", "step", index, used),
          title: asText(item).trim() || "Untitled step",
          description: "",
          nodeType: "action",
          screen: "",
          expectedResult: "",
          sources: []
        };
      }
      if (!item || typeof item !== "object" || Array.isArray(item)) {
        warn("A workflow step was not an object and was skipped.");
        return null;
      }
      var record = item;
      return {
        id: makeId(record.id, "step", index, used),
        title: asText(record.title || record.name).trim() || "Untitled step",
        description: asText(record.description || record.summary).trim(),
        nodeType: nodeTypeOf(record),
        screen: asText(record.screen || record.premierScreen).trim(),
        expectedResult: asText(record.expectedResult || record.expected).trim(),
        sources: asStringList(record.sources)
      };
    }).filter(function (step) { return step && step.title; });

    if (!anyTyped && steps.length) {
      steps[0].nodeType = "start";
      if (steps.length > 1) steps[steps.length - 1].nodeType = "end";
    }
    return steps;
  }

  function lookupStep(token, steps) {
    var key = asText(token).trim();
    if (!key) return "";
    var lower = key.toLowerCase();
    var byId = steps.find(function (step) { return step.id === key; });
    if (byId) return byId.id;
    var byTitle = steps.find(function (step) { return step.title.toLowerCase() === lower; });
    return byTitle ? byTitle.id : "";
  }

  function readConnections(rawConnections, steps, warn) {
    if (rawConnections == null || rawConnections === "") rawConnections = [];
    if (!Array.isArray(rawConnections)) {
      warn("Workflow connections were not a list and were skipped.");
      rawConnections = [];
    }
    var used = new Set();
    var connections = [];
    rawConnections.forEach(function (item, index) {
      if (!item || typeof item !== "object") {
        warn("A workflow connection was not an object and was skipped.");
        return;
      }
      var from = lookupStep(item.from || item.source || item.fromId, steps);
      var to = lookupStep(item.to || item.target || item.toId, steps);
      if (!from || !to) {
        warn("A workflow connection referenced an unknown step and was skipped.");
        return;
      }
      if (from === to) {
        warn("A workflow connection that starts and ends on the same step was skipped.");
        return;
      }
      connections.push({
        id: makeId(item.id, "connection", index, used),
        from: from,
        to: to,
        condition: asText(item.condition || item.label || item.when).trim(),
        kind: kindOf(item)
      });
    });

    if (!connections.length && steps.length > 1) {
      for (var i = 0; i < steps.length - 1; i += 1) {
        connections.push({
          id: makeId("", "connection", i, used),
          from: steps[i].id,
          to: steps[i + 1].id,
          condition: "",
          kind: "primary"
        });
      }
      warn("Workflow connections were missing. Steps were connected in list order.");
    }
    return connections;
  }

  function reachableIds(steps, connections, startId) {
    var adj = new Map();
    steps.forEach(function (step) { adj.set(step.id, []); });
    connections.forEach(function (connection) {
      if (connection.kind === "loop") return;
      if (adj.has(connection.from)) adj.get(connection.from).push(connection.to);
    });
    var seen = new Set();
    var queue = startId ? [startId] : [];
    while (queue.length) {
      var id = queue.shift();
      if (!id || seen.has(id) || !adj.has(id)) continue;
      seen.add(id);
      adj.get(id).forEach(function (next) { queue.push(next); });
    }
    return seen;
  }

  function readScenarios(input, steps, warn) {
    var raw =
      input.scenarios ||
      input.usageScenarios ||
      input.customerUsageScenarios ||
      input.alternativeScenarios ||
      [];
    if (raw == null || raw === "") return [];
    if (!Array.isArray(raw)) {
      warn("Usage scenarios were not a list and were skipped.");
      return [];
    }
    var used = new Set();
    return raw.map(function (item, index) {
      var record = item;
      if (typeof item === "string") record = { title: item };
      if (!record || typeof record !== "object") record = {};
      var applicable = asStringList(
        record.applicableStepIds || record.applicableSteps || record.steps
      ).map(function (token) { return lookupStep(token, steps); });
      var dropped = asStringList(record.applicableStepIds || record.applicableSteps || record.steps)
        .filter(function (token) { return !lookupStep(token, steps); });
      dropped.forEach(function (token) {
        warn('A usage scenario referenced unknown step "' + token + '".');
      });
      return {
        id: makeId(record.id, "scenario", index, used),
        title: asText(record.title || record.name).trim() || "Untitled scenario",
        businessPurpose: asText(record.businessPurpose || record.purpose).trim(),
        description: asText(record.description || record.summary).trim(),
        outcome: asText(record.outcome).trim(),
        whenToUse: asText(record.whenToUse || record.when || record.appliesWhen).trim(),
        whyItApplies: asText(record.whyItApplies || record.why).trim(),
        relatedModules: asStringList(record.relatedModules || record.modules),
        applicableStepIds: unique(applicable.filter(Boolean)),
        conditions: asStringList(record.conditions || record.condition),
        workflowDifferences: asText(record.workflowDifferences || record.differences).trim(),
        supportNote: asText(record.supportNote || record.note).trim(),
        sources: asStringList(record.sources)
      };
    });
  }

  function readExplanations(input, steps, warn) {
    var raw = input.explanations || input.explanationMapping || [];
    if (typeof input.explanation === "string" && !raw.length) {
      raw = [{ content: input.explanation, sequence: 1, stepId: steps[0] ? steps[0].id : "" }];
    }
    if (raw == null || raw === "") return [];
    if (!Array.isArray(raw)) {
      warn("Explanation mapping was not a list and was skipped.");
      return [];
    }
    var used = new Set();
    var explanations = [];
    raw.forEach(function (item, index) {
      var record = typeof item === "string" ? { content: item } : item;
      if (!record || typeof record !== "object") {
        warn("An explanation entry was not an object and was skipped.");
        return;
      }
      var stepId = lookupStep(record.stepId || record.step || record.workflowStep, steps);
      if (!stepId && steps.length === 1) stepId = steps[0].id;
      if (!stepId) {
        warn("An explanation referenced an unknown workflow step and was skipped.");
        return;
      }
      var sequence = null;
      if (record.sequence != null && record.sequence !== "") {
        var numeric = Number(record.sequence);
        if (Number.isFinite(numeric)) sequence = numeric;
        else warn("An explanation had a sequence that was not a number. It was kept as detail only.");
      }
      explanations.push({
        id: makeId(record.id, "explanation", index, used),
        stepId: stepId,
        content: asText(record.content || record.text || record.explanation || record.description).trim(),
        sequence: sequence
      });
    });
    return explanations;
  }

  function adapt(input) {
    var warnings = [];
    function warn(message) {
      if (warnings.length < 40) warnings.push(message);
      else if (warnings.length === 40) warnings.push("Additional data notes were omitted.");
    }

    if (!input || typeof input !== "object" || Array.isArray(input)) {
      return {
        model: emptyModel(),
        warnings: ["Workflow JSON must be a single object."]
      };
    }

    input = unwrap(input);
    var feature = readFeature(input);
    if (!feature.featureName) warn("Feature name is missing.");
    if (!feature.moduleName) warn("Module name is missing.");

    var prerequisites = readPrerequisites(input, warn);
    if (!prerequisites.length) warn("No prerequisites were provided.");
    resolvePrerequisiteLinks(prerequisites, warn);

    var workflowInput = input.workflow || input.endToEndWorkflow || input.businessWorkflow || null;
    var rawSteps = [];
    var rawConnections = [];
    var startRaw = "";
    if (Array.isArray(workflowInput)) {
      rawSteps = workflowInput;
    } else if (workflowInput && typeof workflowInput === "object") {
      rawSteps = Array.isArray(workflowInput.steps) ? workflowInput.steps : [];
      rawConnections = Array.isArray(workflowInput.connections)
        ? workflowInput.connections
        : Array.isArray(workflowInput.edges)
          ? workflowInput.edges
          : [];
      startRaw = asText(workflowInput.startStepId || workflowInput.start).trim();
    } else if (Array.isArray(input.steps)) {
      rawSteps = input.steps;
      if (Array.isArray(input.connections)) rawConnections = input.connections;
    } else if (Array.isArray(input.nodes) && input.nodes.length) {
      rawSteps = input.nodes.map(function (node) {
        if (!node || typeof node !== "object") return node;
        return {
          id: node.id,
          title: node.label || node.title || node.name,
          type: node.type || node.nodeType,
          screen: node.screen || node.premierScreen,
          description: node.description
        };
      });
      if (Array.isArray(input.edges)) rawConnections = input.edges;
      else if (Array.isArray(input.connections)) rawConnections = input.connections;
      startRaw = asText(input.startStepId || "").trim();
    } else if (workflowInput != null) {
      warn("Workflow steps were not a list and were skipped.");
    }

    if (!rawSteps.length) warn("No workflow steps were provided.");
    var steps = readSteps(rawSteps, warn);
    var connections = readConnections(rawConnections, steps, warn);
    var startStepId = lookupStep(startRaw, steps) || (steps[0] ? steps[0].id : "");
    if (startRaw && !lookupStep(startRaw, steps)) {
      warn("The declared start step was not found. The first step is used instead.");
    }
    if (steps.length) {
      var seen = reachableIds(steps, connections, startStepId);
      steps.forEach(function (step) {
        if (!seen.has(step.id)) {
          warn('Workflow step "' + step.title + '" is not reachable from the start step.');
        }
      });
    }

    var scenarios = readScenarios(input, steps, warn);
    if (!scenarios.length) warn("No usage scenarios were provided.");
    var explanations = readExplanations(input, steps, warn);

    var metaInput = input.meta && typeof input.meta === "object" && !Array.isArray(input.meta) ? input.meta : {};
    var model = {
      schemaVersion: asText(input.schemaVersion).trim() || "1.0",
      meta: {
        dataStatus: dataStatusOf(metaInput.dataStatus || input.dataStatus),
        sourceNote: asText(metaInput.sourceNote || input.sourceNote).trim(),
        featureId: asText(metaInput.featureId || input.featureId).trim()
      },
      feature: feature,
      prerequisites: prerequisites,
      workflow: {
        startStepId: startStepId,
        steps: steps,
        connections: connections
      },
      scenarios: scenarios,
      explanations: explanations
    };
    return { model: model, warnings: warnings };
  }

  function emptyModel() {
    return {
      schemaVersion: "1.0",
      meta: { dataStatus: "unknown", sourceNote: "", featureId: "" },
      feature: {
        moduleName: "",
        featureName: "",
        description: "",
        businessPurpose: "",
        relatedModules: []
      },
      prerequisites: [],
      workflow: { startStepId: "", steps: [], connections: [] },
      scenarios: [],
      explanations: []
    };
  }

  api.adapt = adapt;
})(typeof window !== "undefined" ? window : globalThis);
