"use strict";

var fs = require("fs");
var path = require("path");

var samplesDir = path.join(__dirname, "..", "samples");
var files = {
  "ap-invoice": "ap-invoice.json",
  "purchase-order": "purchase-order.json",
  "change-order": "change-order.json",
  incomplete: "incomplete.json",
  empty: "empty.json"
};

var catalog = {};
Object.keys(files).forEach(function (key) {
  catalog[key] = JSON.parse(fs.readFileSync(path.join(samplesDir, files[key]), "utf8"));
});
catalog.invalid = fs.readFileSync(path.join(samplesDir, "invalid.txt"), "utf8");

var body = "window.PC_WORKFLOW_CATALOG = " + JSON.stringify(catalog).replace(/</g, "\\u003c") + ";\n";
fs.writeFileSync(path.join(samplesDir, "catalog.js"), body);
console.log("Wrote samples/catalog.js");
