import fs from "node:fs";
import path from "node:path";
import type { AppConfig } from "../config.js";
import type { AutomationSourceClient, ConnectResult } from "./types.js";

export class LocalStagingMissingError extends Error {
  constructor(resolved: string) {
    super(
      `Local Phoenix Staging folder was not found at ${resolved}. Set PHOENIX_STAGING_ROOT to Core/Phoenix/Staging on disk.`
    );
    this.name = "LocalStagingMissingError";
  }
}

const TEXT_EXTENSIONS = new Set([
  ".cs",
  ".ts",
  ".js",
  ".tsx",
  ".jsx",
  ".json",
  ".xml",
  ".md",
  ".sql",
  ".feature",
  ".cshtml",
  ".aspx",
  ".config",
  ".txt",
  ".html",
  ".css",
]);

export function resolveLocalStagingRoot(config: AppConfig): string {
  if (config.localStagingRoot) {
    return path.resolve(config.localStagingRoot);
  }
  if (process.env.PHOENIX_STAGING_ROOT?.trim()) {
    return path.resolve(process.env.PHOENIX_STAGING_ROOT.trim());
  }
  const candidates = [
    path.join("D:", "Core", "Phoenix", "Staging"),
    path.resolve(config.premierCoachRepoRoot, "..", "..", "Core", "Phoenix", "Staging"),
  ];
  for (const c of candidates) {
    if (fs.existsSync(c) && fs.statSync(c).isDirectory()) {
      return path.resolve(c);
    }
  }
  return candidates[0];
}

export class LocalStagingClient implements AutomationSourceClient {
  private root: string | undefined;

  constructor(private readonly config: AppConfig) {}

  getActiveProject(): string {
    return "Core/Phoenix/Staging";
  }

  private ensureRoot(): string {
    if (!this.root) {
      this.root = resolveLocalStagingRoot(this.config);
    }
    if (!fs.existsSync(this.root) || !fs.statSync(this.root).isDirectory()) {
      throw new LocalStagingMissingError(this.root);
    }
    return this.root;
  }

  async connect(): Promise<ConnectResult> {
    const root = this.ensureRoot();
    const label = "Core/Phoenix/Staging";
    return {
      sourceType: "local",
      repositoryId: root,
      repositoryName: label,
      branch: "Staging",
      commitId: "local",
      commitShort: "local",
      scopePath: label,
      webUrl: root,
    };
  }

  async listAllPaths(): Promise<string[]> {
    const root = this.ensureRoot();
    const out: string[] = [];
    const skipDirs = new Set([
      "node_modules",
      "bin",
      "obj",
      ".git",
      "packages",
    ]);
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
            out.push(`${this.getActiveProject()}/${rel}`);
          }
        }
      }
    };
    walk(root);
    return out;
  }

  async listScopedPaths(scopePath: string): Promise<string[]> {
    const root = this.ensureRoot();
    const prefix = `${this.getActiveProject()}/`;
    const relative = scopePath.startsWith(prefix)
      ? scopePath.slice(prefix.length)
      : scopePath.replace(/^\$\/Automation\/Staging\/?/i, "");
    const targetDir = path.join(root, relative.replace(/\//g, path.sep));
    if (!fs.existsSync(targetDir)) {
      return [];
    }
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
          const rel = path.relative(root, full).replace(/\\/g, "/");
          out.push(`${this.getActiveProject()}/${rel}`);
        }
      }
    };
    if (fs.statSync(targetDir).isDirectory()) {
      walk(targetDir);
    }
    return out;
  }

  async fetchFilesBatch(paths: string[]): Promise<Map<string, string>> {
    const root = this.ensureRoot();
    const prefix = `${this.getActiveProject()}/`;
    const out = new Map<string, string>();
    for (const p of paths) {
      const rel = p.startsWith(prefix) ? p.slice(prefix.length) : p;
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