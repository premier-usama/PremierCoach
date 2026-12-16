import { config as loadEnv } from "dotenv";
import { z } from "zod";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

loadEnv();

const ConfigSchema = z.object({
  adoCollectionUrl: z.string().url(),
  adoProject: z.string().min(1),
  adoSource: z
    .enum(["local", "local-automation", "tfvc", "git"])
    .default("tfvc"),
  localStagingRoot: z.string().optional(),
  automationStagingRoot: z.string().optional(),
  tfvcScopePath: z.string().min(1).default("$/Automation/Staging"),
  adoRepoName: z.string().min(1).default("Automation"),
  adoBranch: z.string().min(1),
  adoPat: z.string().optional(),
  premierCoachRepoRoot: z.string(),
  httpRetryCount: z.number().int().min(0).default(3),
});

export type AppConfig = z.infer<typeof ConfigSchema>;

const moduleDir = path.dirname(fileURLToPath(import.meta.url));
export const engineRoot = path.resolve(moduleDir, "..");
export const skillRoot = path.resolve(engineRoot, "..");

export function resolvePremierCoachRepoRoot(startDir: string = skillRoot): string {
  let current = path.resolve(startDir);
  for (let i = 0; i < 8; i++) {
    const nested = path.join(current, "PremierCoach", "Agent", "local-pat.txt");
    const direct = path.join(current, "Agent", "local-pat.txt");
    if (fs.existsSync(direct)) {
      return current;
    }
    if (fs.existsSync(nested)) {
      return path.join(current, "PremierCoach");
    }
    const parent = path.dirname(current);
    if (parent === current) {
      break;
    }
    current = parent;
  }
  return path.resolve(skillRoot, "..", "PremierCoach");
}

function readPat(repoRoot: string): string | undefined {
  const patPath = path.join(repoRoot, "Agent", "local-pat.txt");
  try {
    const stat = fs.statSync(patPath);
    if (stat.size === 0) {
      return undefined;
    }
    const text = fs.readFileSync(patPath, "utf8").trim();
    return text || undefined;
  } catch {
    return undefined;
  }
}

export function loadConfig(): AppConfig {
  const repoRoot = resolvePremierCoachRepoRoot();
  const raw = {
    adoCollectionUrl: process.env.ADO_COLLECTION_URL ?? "https://dev.azure.com/JonasPremier",
    adoProject: process.env.ADO_PROJECT ?? "Core",
    adoSource: (process.env.ADO_SOURCE ?? "tfvc") as
      | "local"
      | "local-automation"
      | "tfvc"
      | "git",
    localStagingRoot: process.env.PHOENIX_STAGING_ROOT || undefined,
    automationStagingRoot: process.env.AUTOMATION_STAGING_ROOT || undefined,
    tfvcScopePath: process.env.TFVC_SCOPE_PATH ?? "$/Automation/Staging",
    adoRepoName: process.env.ADO_REPO_NAME ?? "Automation",
    adoBranch: process.env.ADO_BRANCH ?? "Staging",
    adoPat: process.env.ADO_PAT || readPat(repoRoot),
    premierCoachRepoRoot: repoRoot,
    httpRetryCount: Number.parseInt(process.env.HTTP_RETRY_COUNT ?? "3", 10) || 3,
  };
  return ConfigSchema.parse(raw);
}

export function resultsRoot(config: AppConfig): string {
  return path.join(config.premierCoachRepoRoot, "results");
}

export function runsDir(): string {
  return path.join(engineRoot, ".runs");
}