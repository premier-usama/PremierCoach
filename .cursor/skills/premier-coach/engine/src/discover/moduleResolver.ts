import type { FeatureTarget } from "./featurePlan.js";

const SCENARIO_SUBPATH = "PhoenixAutomation/PoC/TestScenarios";

export interface ModuleTarget extends FeatureTarget {
  scenarioAreaFolder: string;
  primaryScenarioFileName: string;
  scenarioAreaTfvcPath: string;
}

const AREA_ALIASES: Record<string, string> = {
  ap: "AP",
  "accounts payable": "AP",
  "ap invoice": "AP",
  "new ap invoice": "AP",
  pm: "PM",
  po: "PO",
  gl: "GL",
  te: "TE",
  subcontract: "Subcontract",
  pwa: "PWA",
  expense: "PWA",
  expenses: "PWA",
  "expense app": "PWA",
};

const PRIMARY_SCENARIO: Record<string, string> = {
  AP: "NewAPInvoicesScenario.cs",
  PWA: "ExpensesPWAScenarios.cs",
};

export function parseModuleRequest(prompt: string, creationMethod?: string): ModuleTarget {
  const base = parseFeatureRequestFromPrompt(prompt, creationMethod);
  const area = resolveArea(prompt, creationMethod);
  const primary = PRIMARY_SCENARIO[area] ?? `*Scenario.cs`;
  const scenarioAreaFolder = `${SCENARIO_SUBPATH}/${area}`;
  return {
    ...base,
    scenarioAreaFolder,
    primaryScenarioFileName: primary.includes("*") ? `${area}Scenario.cs` : primary,
    scenarioAreaTfvcPath: `$/Automation/Staging/${scenarioAreaFolder}`.replace(/\/+/g, "/"),
  };
}

function resolveArea(prompt: string, creationMethod?: string): string {
  const text = `${prompt} ${creationMethod ?? ""}`.toLowerCase();
  for (const [key, area] of Object.entries(AREA_ALIASES)) {
    if (text.includes(key)) {
      return area;
    }
  }
  const token = prompt.trim().split(/[\s/]+/)[0];
  if (token && /^[A-Za-z]{2,24}$/.test(token)) {
    return token.charAt(0).toUpperCase() + token.slice(1).toLowerCase();
  }
  return "AP";
}

function parseFeatureRequestFromPrompt(
  prompt: string,
  creationMethod?: string
): FeatureTarget {
  const text = prompt.toLowerCase();
  let featureName = prompt.trim().slice(0, 80) || "Module";
  let defaultPath = creationMethod?.trim() || featureName;
  let searchKeywords: string[] = [featureName];

  const apInvoice =
    text.includes("ap invoice") ||
    text.includes("apinvoice") ||
    (text.includes("invoice") && text.includes("ap")) ||
    text.includes("accounts payable");

  if (apInvoice) {
    featureName = "AP Invoice";
    defaultPath = creationMethod?.trim() || "New AP Invoice";
    searchKeywords = [
      "NewAPInvoice",
      "New AP Invoice",
      "NewAPInvoicesScenario",
      "AccountsPayable",
    ];
  }

  const expensePwa =
    text.includes("expense") &&
    (text.includes("pwa") || text.includes("personal card") || text.includes("payment card"));

  if (expensePwa) {
    featureName = "Expense Personal Card";
    defaultPath = creationMethod?.trim() || "Use personal card on expense";
    searchKeywords = [
      "ExpensesPWAScenarios",
      "PersonalCard",
      "ExpensePWA",
      "PaymentCard",
    ];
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

/** Re-export for tests — featurePlan compatibility */
export { parseFeatureRequestFromPrompt as parseFeatureRequestLegacy };