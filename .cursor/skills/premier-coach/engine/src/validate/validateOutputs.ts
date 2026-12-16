import fs from "node:fs/promises";
import path from "node:path";
import { WorkflowSchema } from "./workflowModel.js";
import { redactSecrets, looksLikePat } from "../utils/redact.js";
import type { AppConfig } from "../config.js";

export interface ValidateResult {
  ok: boolean;
  errors: string[];
}

export async function validateFeatureFolder(
  featureDir: string,
  config: AppConfig
): Promise<ValidateResult> {
  const errors: string[] = [];
  const entries = await fs.readdir(featureDir);
  const jsonFile = entries.find((e) => e.endsWith(".workflow.json"));
  const mdFile = entries.find((e) => e.endsWith(".md") && e.startsWith("FeatureDiscovery"));
  if (!jsonFile) {
    errors.push("Missing FeatureDiscovery *.workflow.json");
  }
  if (!mdFile) {
    errors.push("Missing FeatureDiscovery *.md");
  }
  const requireHtml = process.env.PREMIER_COACH_REQUIRE_HTML === "1";
  if (requireHtml && !entries.includes("index.html")) {
    errors.push("Missing index.html");
  }

  if (!jsonFile) {
    return { ok: false, errors };
  }

  const rawJson = await fs.readFile(path.join(featureDir, jsonFile), "utf8");
  const secrets = config.adoPat ? [config.adoPat] : [];
  if (config.adoPat && rawJson.includes(config.adoPat)) {
    errors.push("Workflow JSON contains PAT-like secret");
  }

  let workflow;
  try {
    workflow = WorkflowSchema.parse(JSON.parse(rawJson));
  } catch (e) {
    errors.push(`Workflow JSON schema: ${e instanceof Error ? e.message : String(e)}`);
    return { ok: false, errors };
  }

  if (workflow.customerUsageScenarios.length === 0) {
    errors.push("customerUsageScenarios must have at least one entry");
  }

  if (mdFile) {
    const md = await fs.readFile(path.join(featureDir, mdFile), "utf8");
    const redacted = redactSecrets(md, secrets);
    if (config.adoPat && md !== redacted) {
      errors.push("Markdown contains PAT");
    }
    if (!md.includes("## Customer Usage Scenarios")) {
      errors.push("Markdown missing Customer Usage Scenarios section");
    }
    for (const scenario of workflow.customerUsageScenarios) {
      if (!md.includes(scenario.title)) {
        errors.push(`Markdown missing scenario title: ${scenario.title}`);
      }
    }
  }

  if (workflow.mockupScreens.length === 0) {
    errors.push("mockupScreens must have at least one screen");
  }

  return { ok: errors.length === 0, errors };
}