import fs from "node:fs";
import path from "node:path";
import { engineRoot, loadConfig, resolvePremierCoachRepoRoot } from "../config.js";

export interface SetupStatus {
  ok: boolean;
  repoRoot: string;
  patPresent: boolean;
  engineReady: boolean;
  messages: string[];
}

export function checkSetup(): SetupStatus {
  const messages: string[] = [];
  const repoRoot = resolvePremierCoachRepoRoot();
  const patPath = path.join(repoRoot, "Agent", "local-pat.txt");
  let patPresent = Boolean(process.env.ADO_PAT?.trim());
  if (!patPresent) {
    try {
      patPresent = fs.statSync(patPath).size > 0;
    } catch {
      patPresent = false;
    }
  }
  if (!patPresent) {
    messages.push(
      "Put an Azure DevOps PAT (Code Read) on one line in Agent/local-pat.txt or set ADO_PAT."
    );
  }

  const nodeModules = path.join(engineRoot, "node_modules");
  const engineReady = fs.existsSync(nodeModules);
  if (!engineReady) {
    messages.push(`Run npm install once in ${engineRoot}`);
  }

  const ok = patPresent && engineReady;
  return { ok, repoRoot, patPresent, engineReady, messages };
}