import fs from "node:fs";
import path from "node:path";
import type { AppConfig } from "../config.js";
import type { AutomationSourceClient, ConnectResult } from "./types.js";

export class LocalAutomationMissingError extends Error {
  constructor(resolved: string) {
    super(
      `Local Automation Staging folder was not found at ${resolved}. Set AUTOMATION_STAGING_ROOT to the PhoenixAutomation root parent (Automation/Staging checkout).`
    );
    this.name = "LocalAutomationMissingError";
  }
}

const TEXT_EXTENSIONS = new Set([
  ".cs",
  ".ts",
  ".js",
  ".json",
  ".xml",
  ".md",
  ".config",
  ".txt",
]);

export function resolveAutomationStagingRoot(config: AppConfig): string {
  if (process.env.AUTOMATION_STAGING_ROOT?.trim()) {
    return path.resolve(process.env.AUTOMATION_STAGING_ROOT.trim());
  }
  if (config.localStagingRoot) {
    return path.resolve(config.localStagingRoot);
  }
  const candidates = [
    path.join("D:", "Automation", "Staging"),
    path.join("D:", "DevOps", "Automation", "Staging"),
  ];
  for (const c of candidates) {
    if (fs.existsSync(c) && fs.statSync(c).isDirectory()) {
      return path.resolve(c);
    }
  }
  return candidates[0];
}

export class LocalAutomationClient implements AutomationSourceClient {
  private root: string | undefined;

  constructor(private readonly config: AppConfig) {}

  getActiveProject(): string {
    return "$/Automation/Staging";
  }

  private ensureRoot(): string {
    if (!this.root) {
      this.root = resolveAutomationStagingRoot(this.config);
    }
    if (!fs.existsSync(this.root) || !fs.statSync(this.root).isDirectory()) {
      throw new LocalAutomationMissingError(this.root);
    }
    return this.root;
  }

  async connect(): Promise<ConnectResult> {
    const root = this.ensureRoot();
    return {
      sourceType: "local",
      repositoryId: root,
      repositoryName: "Automation/Staging",
      branch: "Staging",
      commitId: "local",
      commitShort: "local",
      scopePath: "$/Automation/Staging",
    };
  }

  async listAllPaths(): Promise<string[]> {
    return this.listScopedPaths("$/Automation/Staging");
  }

  async listScopedPaths(scopePath: string): Promise<string[]> {
    const root = this.ensureRoot();
    const relative = scopePath
      .replace(/^\$\/Automation\/Staging\/?/i, "")
      .replace(/^\//, "");
    const targetDir = relative
      ? path.join(root, relative.replace(/\//g, path.sep))
      : root;
    const out: string[] = [];
    const skipDirs = new Set(["node_modules", "bin", "obj", ".git", "packages"]);
    const walk = (dir: string): void => {
      let entries: fs.Dirent[];
      try {
        entries = fs.readdirSync(dir, { withFileTypes: true });
      } catch {
        return;
      }
      for (const entry of entries) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          if (!skipDirs.has(entry.name)) {
            walk(full);
          }
        } else if (entry.isFile()) {
          const ext = path.extname(entry.name).toLowerCase();
          if (TEXT_EXTENSIONS.has(ext) || !ext) {
            const rel = path.relative(root, full).replace(/\\/g, "/");
            out.push(`$/Automation/Staging/${rel}`);
          }
        }
      }
    };
    if (fs.existsSync(targetDir) && fs.statSync(targetDir).isDirectory()) {
      walk(targetDir);
    }
    return out;
  }

  async fetchFilesBatch(paths: string[]): Promise<Map<string, string>> {
    const root = this.ensureRoot();
    const out = new Map<string, string>();
    for (const p of paths) {
      const rel = p.replace(/^\$\/Automation\/Staging\/?/i, "");
      const full = path.join(root, rel.replace(/\//g, path.sep));
      try {
        out.set(p, fs.readFileSync(full, "utf8"));
      } catch {
        out.set(p, "");
      }
    }
    return out;
  }
}