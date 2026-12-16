(function (root) {
  "use strict";

  var api = (root.PremierWorkflow = root.PremierWorkflow || {});

  function asText(value) {
    if (typeof value === "string") return value;
    if (typeof value === "number" && Number.isFinite(value)) return String(value);
    if (typeof value === "boolean") return value ? "true" : "false";
    return "";
  }

  function asStringList(value) {
    if (Array.isArray(value)) {
      return value
        .map(asText)
        .map(function (item) { return item.trim(); })
        .filter(Boolean);
    }
    if (typeof value === "string") {
      return value
        .split(",")
        .map(function (item) { return item.trim(); })
        .filter(Boolean);
    }
    var single = asText(value).trim();
    return single ? [single] : [];
  }

  function unique(list) {
    var seen = new Set();
    var out = [];
    list.forEach(function (item) {
      if (!seen.has(item)) {
        seen.add(item);
        out.push(item);
      }
    });
    return out;
  }

  api.asText = asText;
  api.asStringList = asStringList;
  api.unique = unique;
})(typeof window !== "undefined" ? window : globalThis);
