import { describe, expect, it } from "vitest";
import { parseFeatureRequest } from "./featurePlan.js";
import { searchPaths } from "./search.js";

describe("searchPaths", () => {
  it("ranks AP invoice paths higher", () => {
    const paths = [
      "tests/Other/Login.cs",
      "Tests/AP/NewAPInvoiceFeature.cs",
      "tests/ap/apinvoice_create.cs",
    ];
    const result = searchPaths(paths, { keywords: ["APInvoice", "New AP Invoice"] });
    expect(result[0]).toMatch(/ap/i);
  });
});

describe("parseFeatureRequest", () => {
  it("defaults AP Invoice to New AP Invoice", () => {
    const t = parseFeatureRequest("Teach me AP Invoice");
    expect(t.featureName).toBe("AP Invoice");
    expect(t.defaultPath).toBe("New AP Invoice");
  });

  it("uses creation method when provided", () => {
    const t = parseFeatureRequest("Teach me AP Invoice", "Copy from existing");
    expect(t.defaultPath).toBe("Copy from existing");
  });
});