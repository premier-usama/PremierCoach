(function (root) {
  "use strict";

  var api = (root.PremierWorkflow = root.PremierWorkflow || {});

  var ROW_GAP = 68;
  var COL_GAP = 56;
  var PAD = 36;

  function primaryPath(steps, connections, startId) {
    var known = new Set(steps.map(function (step) { return step.id; }));
    var path = [];
    var seen = new Set();
    var current = startId;
    while (current && known.has(current) && !seen.has(current)) {
      seen.add(current);
      path.push(current);
      var outgoing = connections.filter(function (connection) {
        return connection.from === current && connection.kind !== "loop";
      });
      if (!outgoing.length) break;
      var chosen = outgoing.find(function (connection) { return connection.kind === "primary"; }) || outgoing[0];
      current = chosen.to;
    }
    return path;
  }

  function assignRanks(ids, edges) {
    var adj = new Map();
    var incoming = new Map();
    ids.forEach(function (id) {
      adj.set(id, []);
      incoming.set(id, 0);
    });
    edges.forEach(function (edge) {
      if (!adj.has(edge.from) || !incoming.has(edge.to)) return;
      adj.get(edge.from).push(edge.to);
      incoming.set(edge.to, incoming.get(edge.to) + 1);
    });
    var rank = new Map();
    var stack = new Set();
    function walk(id, depth) {
      if (stack.has(id)) return;
      if (depth <= (rank.has(id) ? rank.get(id) : -1)) return;
      rank.set(id, depth);
      stack.add(id);
      (adj.get(id) || []).forEach(function (next) { walk(next, depth + 1); });
      stack.delete(id);
    }
    var starts = ids.filter(function (id) { return incoming.get(id) === 0; });
    if (!starts.length && ids.length) starts = [ids[0]];
    starts.forEach(function (id) { walk(id, 0); });
    ids.forEach(function (id) {
      if (!rank.has(id)) rank.set(id, 0);
    });
    return rank;
  }

  function prepare(model, warnings) {
    warnings = warnings || [];
    if (!model.workflow.startStepId && model.workflow.steps[0]) {
      model.workflow.startStepId = model.workflow.steps[0].id;
    }
    var rankEdges = model.workflow.connections.filter(function (connection) {
      return connection.kind !== "loop";
    });
    var ranks = assignRanks(
      model.workflow.steps.map(function (step) { return step.id; }),
      rankEdges
    );
    model.ranks = {};
    ranks.forEach(function (value, id) { model.ranks[id] = value; });

    var sequenced = model.explanations
      .filter(function (item) { return typeof item.sequence === "number"; })
      .slice()
      .sort(function (a, b) { return a.sequence - b.sequence; });
    var playback = [];
    sequenced.forEach(function (item) {
      if (model.ranks[item.stepId] == null) return;
      if (playback.indexOf(item.stepId) === -1) playback.push(item.stepId);
    });
    if (!playback.length && model.workflow.steps.length) {
      playback = primaryPath(model.workflow.steps, model.workflow.connections, model.workflow.startStepId);
      if (!sequenced.length) {
        warnings.push("No explanation sequence was provided. Playback follows the primary workflow path.");
      }
    }
    model.playback = playback;
    return model;
  }

  function nodeSize(step) {
    if (step.nodeType === "decision") return { w: 208, h: 132, shape: "diamond", diamondR: 38 };
    if (step.nodeType === "start" || step.nodeType === "end") return { w: 220, h: 64, shape: "pill" };
    return { w: 236, h: 86, shape: "rect" };
  }

  function layoutWorkflow(model, visibleIds) {
    var visible = new Set(visibleIds || []);
    var steps = model.workflow.steps.filter(function (step) { return visible.has(step.id); });
    if (!steps.length) {
      return { nodes: [], edges: [], width: 360, height: 180 };
    }
    var connections = model.workflow.connections.filter(function (connection) {
      return visible.has(connection.from) && visible.has(connection.to);
    });
    var rankEdges = connections.filter(function (connection) { return connection.kind !== "loop"; });
    var ranks = assignRanks(
      steps.map(function (step) { return step.id; }),
      rankEdges
    );
    var order = new Map();
    model.workflow.steps.forEach(function (step, index) { order.set(step.id, index); });

    var columns = [];
    steps.forEach(function (step) {
      var rank = ranks.get(step.id) || 0;
      while (columns.length <= rank) columns.push([]);
      columns[rank].push(step);
    });
    columns.forEach(function (column) {
      column.sort(function (a, b) { return order.get(a.id) - order.get(b.id); });
    });

    var rowHeights = columns.map(function (column) {
      return column.reduce(function (max, step) { return Math.max(max, nodeSize(step).h); }, 0);
    });
    var rowWidths = columns.map(function (column) {
      return column.reduce(function (sum, step, index) {
        return sum + nodeSize(step).w + (index ? COL_GAP : 0);
      }, 0);
    });
    var maxRowWidth = rowWidths.reduce(function (max, width) { return Math.max(max, width); }, 0);

    var nodes = [];
    var y = PAD;
    columns.forEach(function (column, rank) {
      var x = PAD + (maxRowWidth - rowWidths[rank]) / 2;
      column.forEach(function (step) {
        var size = nodeSize(step);
        nodes.push({
          id: step.id,
          x: x,
          y: y + (rowHeights[rank] - size.h) / 2,
          w: size.w,
          h: size.h,
          shape: size.shape,
          diamondR: size.diamondR || 0,
          rank: rank
        });
        x += size.w + COL_GAP;
      });
      y += rowHeights[rank] + ROW_GAP;
    });

    var nodeById = new Map();
    nodes.forEach(function (node) { nodeById.set(node.id, node); });
    var spanCount = connections.filter(function (connection) {
      if (connection.kind === "loop") return false;
      var source = nodeById.get(connection.from);
      var target = nodeById.get(connection.to);
      return target.rank > source.rank + 1;
    }).length;
    var shift = spanCount ? 16 + spanCount * 18 : 0;
    if (shift) nodes.forEach(function (node) { node.x += shift; });
    var maxX = nodes.reduce(function (max, node) { return Math.max(max, node.x + node.w); }, PAD);
    var maxY = nodes.reduce(function (max, node) { return Math.max(max, node.y + node.h); }, PAD);
    var rowTop = {};
    var rowBottom = {};
    nodes.forEach(function (node) {
      if (rowTop[node.rank] == null || node.y < rowTop[node.rank]) rowTop[node.rank] = node.y;
      var bottom = node.y + node.h;
      if (rowBottom[node.rank] == null || bottom > rowBottom[node.rank]) rowBottom[node.rank] = bottom;
    });

    function centerX(node) { return node.x + node.w / 2; }
    function topAnchor(node) {
      if (node.shape === "diamond") return { x: centerX(node), y: node.y };
      return { x: centerX(node), y: node.y };
    }
    function bottomAnchor(node) {
      return { x: centerX(node), y: node.y + node.h };
    }
    function rightAnchor(node) {
      if (node.shape === "diamond") return { x: centerX(node) + node.diamondR, y: node.y + node.diamondR };
      return { x: node.x + node.w, y: node.y + node.h / 2 };
    }

    var loopIndex = 0;
    var spanIndex = 0;
    var placedLabels = [];
    function placeLabel(x, y) {
      var nextY = y;
      var guard = 0;
      while (guard < 8 && placedLabels.some(function (label) {
        return Math.abs(label.x - x) < 96 && Math.abs(label.y - nextY) < 18;
      })) {
        nextY += 18;
        guard += 1;
      }
      placedLabels.push({ x: x, y: nextY });
      return { x: x, y: nextY };
    }
    var edges = connections.map(function (connection) {
      var source = nodeById.get(connection.from);
      var target = nodeById.get(connection.to);
      var backward = connection.kind === "loop" || target.rank < source.rank;
      if (backward) {
        var lane = maxX + 36 + loopIndex * 168;
        loopIndex += 1;
        var from = rightAnchor(source);
        var to = rightAnchor(target);
        var loopLabel = placeLabel(lane + 14, (from.y + to.y) / 2);
        return {
          id: connection.id,
          kind: "loop",
          label: connection.condition,
          labelAnchor: "start",
          d: "M " + from.x + " " + from.y +
            " L " + lane + " " + from.y +
            " L " + lane + " " + to.y +
            " L " + to.x + " " + to.y,
          labelX: loopLabel.x,
          labelY: loopLabel.y
        };
      }
      var start = bottomAnchor(source);
      var end = topAnchor(target);
      if (target.rank > source.rank + 1) {
        var gutter = 14 + spanIndex * 18;
        spanIndex += 1;
        var y1 = rowBottom[source.rank] + 18;
        var y2 = rowTop[target.rank] - 18;
        var spanLabel = placeLabel(gutter + 12, (y1 + y2) / 2);
        return {
          id: connection.id,
          kind: connection.kind,
          label: connection.condition,
          labelAnchor: "start",
          d: "M " + start.x + " " + start.y +
            " L " + start.x + " " + y1 +
            " L " + gutter + " " + y1 +
            " L " + gutter + " " + y2 +
            " L " + end.x + " " + y2 +
            " L " + end.x + " " + end.y,
          labelX: spanLabel.x,
          labelY: spanLabel.y
        };
      }
      var dy = Math.max(28, (end.y - start.y) / 2);
      var forwardLabel = placeLabel((start.x + end.x) / 2, (start.y + end.y) / 2 - 8);
      return {
        id: connection.id,
        kind: connection.kind,
        label: connection.condition,
        labelAnchor: "middle",
        d: "M " + start.x + " " + start.y +
          " C " + start.x + " " + (start.y + dy) +
          ", " + end.x + " " + (end.y - dy) +
          ", " + end.x + " " + end.y,
        labelX: forwardLabel.x,
        labelY: forwardLabel.y
      };
    });

    return {
      nodes: nodes,
      edges: edges,
      width: maxX + PAD + loopIndex * 168,
      height: maxY + PAD
    };
  }

  function layoutDependencies(prerequisites) {
    var linked = new Set();
    var edges = [];
    prerequisites.forEach(function (item) {
      item.dependsOn.forEach(function (dependencyId) {
        linked.add(item.id);
        linked.add(dependencyId);
        edges.push({ from: dependencyId, to: item.id });
      });
    });
    var nodesIn = prerequisites.filter(function (item) { return linked.has(item.id); });
    if (!nodesIn.length) {
      return { nodes: [], edges: [], width: 0, height: 0 };
    }
    var ranks = assignRanks(
      nodesIn.map(function (item) { return item.id; }),
      edges
    );
    var columns = [];
    nodesIn.forEach(function (item) {
      var rank = ranks.get(item.id) || 0;
      while (columns.length <= rank) columns.push([]);
      columns[rank].push(item);
    });
    var width = 190;
    var height = 58;
    var gapX = 56;
    var gapY = 16;
    var nodes = [];
    columns.forEach(function (column, rank) {
      column.forEach(function (item, index) {
        nodes.push({
          id: item.id,
          name: item.name,
          x: PAD + rank * (width + gapX),
          y: PAD + index * (height + gapY),
          w: width,
          h: height
        });
      });
    });
    var byId = new Map();
    nodes.forEach(function (node) { byId.set(node.id, node); });
    var drawn = edges.map(function (edge, index) {
      var source = byId.get(edge.from);
      var target = byId.get(edge.to);
      if (!source || !target) return null;
      var x1 = source.x + source.w;
      var y1 = source.y + source.h / 2;
      var x2 = target.x;
      var y2 = target.y + target.h / 2;
      var mid = (x1 + x2) / 2;
      return {
        id: "dep-" + index,
        d: "M " + x1 + " " + y1 + " C " + mid + " " + y1 + ", " + mid + " " + y2 + ", " + x2 + " " + y2
      };
    }).filter(Boolean);
    var maxX = nodes.reduce(function (max, node) { return Math.max(max, node.x + node.w); }, 0) + PAD;
    var maxY = nodes.reduce(function (max, node) { return Math.max(max, node.y + node.h); }, 0) + PAD;
    return { nodes: nodes, edges: drawn, width: maxX, height: maxY };
  }

  function explanationFor(model, stepId) {
    var matches = model.explanations.filter(function (item) { return item.stepId === stepId; });
    if (!matches.length) return null;
    var sequenced = matches.filter(function (item) { return typeof item.sequence === "number"; });
    if (sequenced.length) {
      return sequenced.slice().sort(function (a, b) { return a.sequence - b.sequence; })[0];
    }
    return matches[0];
  }

  function stepExists(model, stepId) {
    return model.workflow.steps.some(function (step) { return step.id === stepId; });
  }

  function createSession(model) {
    if (!model.playback) prepare(model, []);
    var state = {
      mode: model.playback.length ? "progressive" : "full",
      order: model.playback.slice(),
      index: 0,
      scenarioId: null,
      focusId: null,
      snapshot: null
    };
    var listeners = [];

    function activeId() {
      if (state.focusId && stepExists(model, state.focusId)) return state.focusId;
      if (!state.order.length) return model.workflow.steps[0] ? model.workflow.steps[0].id : null;
      var index = state.index;
      if (index < 0) index = 0;
      if (index > state.order.length - 1) index = state.order.length - 1;
      return state.order[index] || null;
    }

    function visibleIds() {
      if (!model.workflow.steps.length) return [];
      if (state.mode === "full" || state.scenarioId) {
        return model.workflow.steps.map(function (step) { return step.id; });
      }
      var count = Math.min(state.order.length, state.index + 1);
      var ids = state.order.slice(0, Math.max(count, 0));
      if (state.focusId && ids.indexOf(state.focusId) === -1) ids.push(state.focusId);
      return ids;
    }

    function getState() {
      return {
        mode: state.mode,
        index: state.order.length ? state.index : 0,
        order: state.order.slice(),
        scenarioId: state.scenarioId,
        focusId: state.focusId,
        activeStepId: activeId(),
        visibleStepIds: visibleIds(),
        total: state.order.length
      };
    }

    function emit() {
      var snapshot = getState();
      listeners.slice().forEach(function (listener) { listener(snapshot); });
      return snapshot;
    }

    function clampIndex() {
      if (!state.order.length) {
        state.index = 0;
        return;
      }
      if (state.index < 0) state.index = 0;
      if (state.index > state.order.length - 1) state.index = state.order.length - 1;
    }

    function sortByRank(ids) {
      return ids.slice().sort(function (a, b) {
        var rankA = model.ranks[a] || 0;
        var rankB = model.ranks[b] || 0;
        if (rankA !== rankB) return rankA - rankB;
        var indexA = model.workflow.steps.findIndex(function (step) { return step.id === a; });
        var indexB = model.workflow.steps.findIndex(function (step) { return step.id === b; });
        return indexA - indexB;
      });
    }

    return {
      getState: getState,
      subscribe: function (listener) {
        listeners.push(listener);
        return function () {
          var index = listeners.indexOf(listener);
          if (index >= 0) listeners.splice(index, 1);
        };
      },
      next: function () {
        if (!state.order.length || state.index >= state.order.length - 1) return getState();
        state.focusId = null;
        state.index += 1;
        return emit();
      },
      previous: function () {
        if (state.index <= 0) return getState();
        state.focusId = null;
        state.index -= 1;
        return emit();
      },
      restart: function () {
        state.index = 0;
        state.focusId = null;
        if (!state.scenarioId) state.mode = model.playback.length ? "progressive" : "full";
        return emit();
      },
      viewFull: function () {
        state.mode = "full";
        state.focusId = null;
        return emit();
      },
      resume: function () {
        if (state.scenarioId) return this.exitScenario();
        state.mode = model.playback.length ? "progressive" : "full";
        state.focusId = null;
        clampIndex();
        return emit();
      },
      enterScenario: function (scenarioId) {
        var scenario = model.scenarios.find(function (item) { return item.id === scenarioId; });
        if (!scenario) return getState();
        if (!state.snapshot) {
          state.snapshot = {
            mode: state.mode,
            order: state.order.slice(),
            index: state.index
          };
        }
        state.scenarioId = scenarioId;
        state.focusId = null;
        var applicable = scenario.applicableStepIds.filter(function (id) { return stepExists(model, id); });
        if (applicable.length) {
          state.order = sortByRank(applicable);
          state.index = 0;
        }
        state.mode = "full";
        return emit();
      },
      exitScenario: function () {
        if (!state.scenarioId && !state.snapshot) return getState();
        if (state.snapshot) {
          state.mode = state.snapshot.mode;
          state.order = state.snapshot.order.slice();
          state.index = state.snapshot.index;
          state.snapshot = null;
        }
        state.scenarioId = null;
        state.focusId = null;
        clampIndex();
        return emit();
      },
      focus: function (stepId) {
        if (!stepExists(model, stepId)) return getState();
        var index = state.order.indexOf(stepId);
        if (index >= 0) {
          state.index = index;
          state.focusId = null;
        } else {
          state.focusId = stepId;
        }
        return emit();
      },
      goToStep: function (stepId) {
        if (typeof stepId !== "string" || !stepExists(model, stepId)) return false;
        var index = state.order.indexOf(stepId);
        if (index >= 0) {
          state.focusId = null;
          state.index = index;
        } else {
          state.mode = "full";
          state.focusId = stepId;
        }
        emit();
        return true;
      },
      goToSequence: function (sequence) {
        if (typeof sequence !== "number" || !Number.isFinite(sequence)) return false;
        var match = model.explanations
          .filter(function (item) { return item.sequence === sequence; })
          .sort(function (a, b) { return a.sequence - b.sequence; })[0];
        if (!match) return false;
        return this.goToStep(match.stepId);
      },
      goToExplanation: function (explanationId) {
        if (typeof explanationId !== "string") return false;
        var match = model.explanations.find(function (item) { return item.id === explanationId; });
        if (!match) return false;
        return this.goToStep(match.stepId);
      }
    };
  }

  function parseObject(value) {
    if (value == null || typeof value !== "object" || Array.isArray(value)) {
      return { ok: false, error: "Workflow JSON must be a single object." };
    }
    var adapted = api.adapt(value);
    prepare(adapted.model, adapted.warnings);
    return { ok: true, model: adapted.model, warnings: adapted.warnings };
  }

  function parse(text) {
    if (typeof text !== "string" || !text.trim()) {
      return { ok: false, error: "Workflow JSON is empty." };
    }
    try {
      return parseObject(JSON.parse(text));
    } catch (err) {
      return { ok: false, error: "Workflow JSON is not valid JSON." };
    }
  }

  api.primaryPath = primaryPath;
  api.prepare = prepare;
  api.layoutWorkflow = layoutWorkflow;
  api.layoutDependencies = layoutDependencies;
  api.explanationFor = explanationFor;
  api.createSession = createSession;
  api.parseObject = parseObject;
  api.parse = parse;
})(typeof window !== "undefined" ? window : globalThis);
