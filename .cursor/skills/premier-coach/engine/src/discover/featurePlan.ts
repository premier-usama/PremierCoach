export interface FeatureTarget {
  featureName: string;
  defaultPath: string;
  creationMethod?: string;
  searchKeywords: string[];
  sanitizedFolder: string;
}

export function parseFeatureRequest(prompt: string, creationMethod?: string): FeatureTarget {
  const text = prompt.toLowerCase();
  let featureName = "Feature";
  let defaultPath = "Unknown screen";
  let searchKeywords: string[] = [];

  const apInvoice =
    text.includes("ap invoice") ||
    text.includes("apinvoice") ||
    (text.includes("invoice") && text.includes("ap")) ||
    text.includes("accounts payable");

  if (apInvoice) {
    featureName = "AP Invoice";
    const method = creationMethod?.trim();
    if (method) {
      defaultPath = method;
      searchKeywords = [
        method,
        "APInvoice",
        "ApInvoice",
        method.replace(/\s+/g, ""),
      ];
    } else {
      defaultPath = "New AP Invoice";
      searchKeywords = [
        "New AP Invoice",
        "NewAPInvoice",
        "APInvoiceNew",
        "APInvoice",
        "ApInvoice",
      ];
    }
  } else {
    featureName = prompt.trim().slice(0, 80) || featureName;
    defaultPath = creationMethod?.trim() || featureName;
    searchKeywords = [featureName, featureName.replace(/\s+/g, "")];
  }

  const sanitizedFolder =
    "FeatureDiscovery" +
    sanitizeSegment(featureName) +
    (creationMethod ? sanitizeSegment(creationMethod) : "Default");

  return {
    featureName,
    defaultPath,
    creationMethod: creationMethod?.trim(),
    searchKeywords,
    sanitizedFolder,
  };
}

function sanitizeSegment(value: string): string {
  return value.replace(/[^A-Za-z0-9]+/g, "");
}