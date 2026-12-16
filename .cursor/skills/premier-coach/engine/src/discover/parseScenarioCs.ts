export interface ParsedScenarioMethod {
  methodName: string;
  testName: string;
  description: string;
  category: string;
  steps: string[];
  moduleRefs: string[];
}

export interface ParsedScenarioFile {
  className: string;
  filePath: string;
  methods: ParsedScenarioMethod[];
  helperTypeRefs: string[];
}

const RETRY_ATTR_START = /\[RetryCustom/g;

const THIS_REF = /this\.(\w+)\./g;

const COMMENT_STEP = /^\s*\/\/\s*(.+)$/gm;

function readAttr(block: string, name: string): string {
  const m = new RegExp(`${name}\\s*=\\s*"([^"]+)"`).exec(block);
  return m?.[1] ?? "";
}

export function parseScenarioCSharp(content: string, filePath: string): ParsedScenarioFile {
  const classMatch = /class\s+(\w+)\s*:/.exec(content);
  const className = classMatch?.[1] ?? "(unknown class)";

  const methods: ParsedScenarioMethod[] = [];
  const starts = [...content.matchAll(RETRY_ATTR_START)].map((m) => m.index ?? 0);

  for (let i = 0; i < starts.length; i++) {
    const attrStart = starts[i];
    const attrEnd = content.indexOf("]", attrStart);
    if (attrEnd < 0) {
      continue;
    }
    const attrBlock = content.slice(attrStart, attrEnd + 1);
    const after = content.slice(attrEnd + 1, attrEnd + 600);
    const methodMatch = /public\s+void\s+(\w+)\s*\(/.exec(after);
    if (!methodMatch) {
      continue;
    }
    const methodName = methodMatch[1];
    const blockStart = attrEnd + 1;
    const nextStart = starts[i + 1] ?? content.length;
    const block = content.slice(blockStart, nextStart);

    const steps: string[] = [];
    let m: RegExpExecArray | null;
    const commentRe = new RegExp(COMMENT_STEP.source, "gm");
    while ((m = commentRe.exec(block)) !== null) {
      const line = m[1].trim();
      if (line.length > 2) {
        steps.push(line);
      }
    }

    const moduleRefs = [...new Set([...block.matchAll(THIS_REF)].map((x) => x[1]))];

    methods.push({
      methodName,
      testName: readAttr(attrBlock, "TestName"),
      description: readAttr(attrBlock, "Description"),
      category: readAttr(attrBlock, "Category"),
      steps,
      moduleRefs,
    });
  }

  const helperTypeRefs = [...new Set([...content.matchAll(THIS_REF)].map((x) => x[1]))];

  return { className, filePath, methods, helperTypeRefs };
}

export function inferPrerequisitesFromMethods(methods: ParsedScenarioMethod[]): string[] {
  const prereqs: string[] = [];
  for (const method of methods) {
    for (const step of method.steps) {
      const lower = step.toLowerCase();
      if (lower.includes("subcontract")) {
        prereqs.push(
          "Subcontract must exist — create on Subcontract screen before linking to AP Invoice (see scenario precondition steps)."
        );
      }
      if (lower.includes("purchase order") || /\bpo\b/.test(lower)) {
        prereqs.push(
          "Purchase Order (and often PO Receipt) must exist — filled on PO / PO Receipt screens before AP Invoice."
        );
      }
    }
    if (method.moduleRefs.includes("Subcontract")) {
      prereqs.push(
        "Subcontract — create and approve on Subcontract screens, then reference on New AP Invoice."
      );
    }
    if (method.moduleRefs.includes("PurchaseOrders") || method.moduleRefs.includes("POReceipts")) {
      prereqs.push(
        "Purchase Order and PO Receipt — created/posted before linking to New AP Invoice."
      );
    }
    if (method.moduleRefs.includes("NewAPInvoice")) {
      prereqs.push(
        "AP Invoice test data — PrepareTestData loads vendor, company, and batch fields from PoC TestData (Automation Staging)."
      );
    }
  }
  return [...new Set(prereqs)];
}