"use strict";

var fs = require("fs");
var path = require("path");
var vm = require("vm");

var root = path.join(__dirname, "..");
global.window = global;

["sanitize.js", "adapter.js", "engine.js", "self-test.js"].forEach(function (file) {
  var code = fs.readFileSync(path.join(__dirname, file), "utf8");
  vm.runInThisContext(code, { filename: file });
});

function readJson(name) {
  return JSON.parse(fs.readFileSync(path.join(root, "samples", name), "utf8"));
}

var fixtures = {
  "ap-invoice": readJson("ap-invoice.json"),
  "purchase-order": readJson("purchase-order.json"),
  "change-order": readJson("change-order.json"),
  incomplete: readJson("incomplete.json"),
  empty: readJson("empty.json"),
  invalid: fs.readFileSync(path.join(root, "samples", "invalid.txt"), "utf8")
};

var results = global.PremierWorkflow.runSelfTest(fixtures);

var source = ["sanitize.js", "adapter.js", "engine.js", "render.js", "workflow-template.js"]
  .map(function (file) { return fs.readFileSync(path.join(__dirname, file), "utf8"); })
  .join("\n");
var banned = ["AP Invoice", "Accounts Payable", "Purchase Order", "SubPay", "Create an AP Invoice"];
banned.forEach(function (phrase) {
  results.push({
    name: "template source has no hardcoded " + phrase,
    pass: source.indexOf(phrase) === -1,
    detail: ""
  });
});
results.push({
  name: "renderer does not assign innerHTML",
  pass: !/\.innerHTML\s*=/.test(source) && !/insertAdjacentHTML/.test(source),
  detail: ""
});

var failed = results.filter(function (result) { return !result.pass; });
results.forEach(function (result) {
  console.log((result.pass ? "PASS" : "FAIL") + "  " + result.name + (result.detail ? " — " + result.detail : ""));
});
console.log(results.length - failed.length + " passed, " + failed.length + " failed");
process.exit(failed.length ? 1 : 0);
