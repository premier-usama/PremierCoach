import fs from "node:fs/promises";
import path from "node:path";
import type { ConnectResult } from "../ado/types.js";
import { runsDir } from "../config.js";
import type { ParsedScenarioFile } from "./parseScenarioCs.js";

export interface EvidenceFile {
  path: string;
  excerpt: string;
  branch: string;
  commitId: string;
  fullContent?: boolean;
}

export interface EvidencePack {
  feature: string;
  defaultPath: string;
  connect: ConnectResult;
  searchTerms: string[];
  matchedPaths: string[];
  files: EvidenceFile[];
  alternatePathHints: string[];
  evidenceSource?: "automation-poc-scenarios" | "legacy-keyword-search";
  scenarioAreaPath?: string;
  primaryScenarioPath?: string;
  parsedScenarios?: ParsedScenarioFile[];
  prerequisites?: string[];
}

const EXCERPT_MAX = 4000;

export async function writeEvidencePack(pack: EvidencePack, runId: string): Promise<string> {
  const dir = path.join(runsDir(), runId);
  await fs.mkdir(dir, { recursive: true });
  const outPath = path.join(dir, "evidence-pack.json");
  await fs.writeFile(outPath, JSON.stringify(pack, null, 2), "utf8");
  return outPath;
}

export function trimExcerpt(content: string): string {
  if (content.length <= EXCERPT_MAX) {
    return content;
  }
  return `${content.slice(0, EXCERPT_MAX)}\n...[truncated]`;
}

export function findAlternatePathHints(allPaths: string[], featureKeywords: string[]): string[] {
  const patterns = [/copy/i, /import/i, /ingest/i, /batch/i, /upload/i];
  return allPaths
    .filter((p) => featureKeywords.some((k) => p.toLowerCase().includes(k.toLowerCase())))
    .filter((p) => patterns.some((re) => re.test(p)))
    .slice(0, 30);
}