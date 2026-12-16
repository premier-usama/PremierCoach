import axios, { type AxiosInstance, isAxiosError } from "axios";
import type { AppConfig } from "../config.js";
import type { AutomationSourceClient, ConnectResult, TfvcItem } from "./types.js";
import { withRetry } from "../utils/retry.js";
import { AdoAuthError, PatMissingError } from "./gitClient.js";

export class TfvcScopeMissingError extends Error {
  constructor(scopePath: string, project: string) {
    super(
      `TFVC path ${scopePath} was not found in project ${project}, or the PAT lacks Code (Read) access.`
    );
    this.name = "TfvcScopeMissingError";
  }
}

function normalizeTfvcPath(pathValue: string, scopePath: string): string {
  const p = pathValue.replace(/\\/g, "/").trim();
  if (p.startsWith("$/")) {
    return p;
  }
  if (p.startsWith("/")) {
    return `$${p}`;
  }
  return `${scopePath}/${p.replace(/^\//, "")}`;
}

export class TfvcClient implements AutomationSourceClient {
  private readonly http: AxiosInstance;
  private changesetVersion: number | undefined;
  private resolvedBranchPath: string | undefined;

  constructor(private readonly config: AppConfig) {
    if (!config.adoPat) {
      throw new PatMissingError();
    }
    const token = Buffer.from(`:${config.adoPat}`).toString("base64");
    this.http = axios.create({
      baseURL: `${config.adoCollectionUrl.replace(/\/+$/, "")}/${encodeURIComponent(config.adoProject)}/_apis/tfvc`,
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: `Basic ${token}`,
      },
      timeout: 300_000,
      validateStatus: (s) => s >= 200 && s < 300,
    });
  }

  getActiveProject(): string {
    return this.config.adoProject;
  }

  private versionParams(): Record<string, string> {
    if (this.resolvedBranchPath && this.resolvedBranchPath !== this.config.tfvcScopePath) {
      return {
        "versionDescriptor.versionType": "tip",
        "versionDescriptor.version": this.resolvedBranchPath,
      };
    }
    return { "versionDescriptor.versionType": "latest" };
  }

  private async resolveStagingBranchPath(): Promise<string> {
    const wanted = this.config.adoBranch;
    const scopes = [this.config.tfvcScopePath, "$/"];
    const paths = new Set<string>();
    for (const scope of scopes) {
      const branches = await this.listBranchesAt(scope);
      for (const b of branches) {
        if (b) {
          paths.add(b);
        }
      }
    }
    const list = [...paths];
    const exact = list.find((p) => /\/Staging$/i.test(p) || p.toLowerCase().endsWith("/staging"));
    if (exact) {
      return exact;
    }
    const named = list.find((p) => new RegExp(wanted, "i").test(p));
    if (named) {
      return named;
    }
    return this.config.tfvcScopePath;
  }

  async connect(): Promise<ConnectResult> {
    const scope = this.config.tfvcScopePath;
    this.resolvedBranchPath = await this.resolveStagingBranchPath();
    const root = await this.getItemMetadata(scope);
    if (!root?.path) {
      throw new TfvcScopeMissingError(scope, this.config.adoProject);
    }
    this.changesetVersion = root.version;
    const ver = String(root.version ?? "unknown");
    return {
      sourceType: "tfvc",
      repositoryId: scope,
      repositoryName: scope.replace(/^\$\//, ""),
      branch: this.config.adoBranch,
      commitId: ver,
      commitShort: ver.length > 8 ? ver.slice(0, 8) : ver,
      scopePath: scope,
      changesetVersion: root.version,
      webUrl: undefined,
    };
  }

  async listAllPaths(): Promise<string[]> {
    return this.listScopedPaths(this.config.tfvcScopePath);
  }

  async listScopedPaths(scopePath: string): Promise<string[]> {
    const items = await this.listItems(scopePath, "Full");
    return items
      .filter((i) => !i.isFolder && i.path)
      .map((i) => i.path!)
      .filter((p) => !p.endsWith("/"));
  }

  async fetchFilesBatch(paths: string[]): Promise<Map<string, string>> {
    const out = new Map<string, string>();
    for (const p of paths) {
      const path = normalizeTfvcPath(p, this.config.tfvcScopePath);
      try {
        const item = await this.getItemContent(path);
        out.set(p, item ?? "");
      } catch {
        out.set(p, "");
      }
    }
    return out;
  }

  private async getItemMetadata(path: string): Promise<TfvcItem | undefined> {
    const data = await this.getJson<TfvcItem | TfvcItem[]>(
      `items?path=${encodeURIComponent(path)}&recursionLevel=None&api-version=7.1`,
      this.versionParams()
    );
    return Array.isArray(data) ? data[0] : data;
  }

  private async getItemContent(path: string): Promise<string> {
    const data = await this.getJson<TfvcItem>(
      `items?path=${encodeURIComponent(path)}&includeContent=true&api-version=7.1`,
      this.versionParams()
    );
    if (typeof data.content === "string") {
      return data.content;
    }
    return "";
  }

  private async listItems(scopePath: string, recursion: "Full" | "OneLevel"): Promise<TfvcItem[]> {
    const data = await this.getJson<TfvcItem[] | { value: TfvcItem[] }>(
      `items?scopePath=${encodeURIComponent(scopePath)}&recursionLevel=${recursion}&api-version=7.1`,
      this.versionParams()
    );
    if (Array.isArray(data)) {
      return data;
    }
    return data.value ?? [];
  }

  async listBranches(): Promise<string[]> {
    return this.listBranchesAt(this.config.tfvcScopePath);
  }

  async probePath(path: string): Promise<{ ok: boolean; version?: number }> {
    try {
      const item = await this.getItemMetadata(path);
      return { ok: Boolean(item?.path), version: item?.version };
    } catch {
      return { ok: false };
    }
  }

  private async listBranchesAt(scope: string): Promise<string[]> {
    try {
      const data = await this.getJson<{ value?: { path?: string }[] } | { path?: string }[]>(
        `branches?scope=${encodeURIComponent(scope)}&includeDeleted=false&includeLinks=false&api-version=7.1`
      );
      const list = Array.isArray(data) ? data : data.value ?? [];
      return list.map((b) => b.path).filter((p): p is string => Boolean(p));
    } catch {
      return [];
    }
  }

  private async getJson<T>(urlPath: string, extra?: Record<string, string>): Promise<T> {
    return withRetry(
      async () => {
        try {
          const response = await this.http.get<T>(urlPath, { params: extra });
          if (typeof response.data === "string" && response.data.trim().startsWith("<")) {
            throw new AdoAuthError("Azure DevOps returned HTML instead of JSON (check PAT).");
          }
          return response.data;
        } catch (error) {
          if (isAxiosError(error) && error.response?.status === 404) {
            throw new TfvcScopeMissingError(this.config.tfvcScopePath, this.config.adoProject);
          }
          throw this.wrapError(error);
        }
      },
      { retries: this.config.httpRetryCount, label: `GET ${urlPath}` }
    );
  }

  private wrapError(error: unknown): Error {
    if (isAxiosError(error)) {
      const status = error.response?.status;
      if (status === 401 || status === 203) {
        return new AdoAuthError();
      }
      const msg =
        typeof error.response?.data === "object" && error.response?.data !== null
          ? JSON.stringify(error.response.data)
          : error.message;
      return new Error(`Azure DevOps TFVC request failed (${status ?? "network"}): ${msg}`);
    }
    return error instanceof Error ? error : new Error(String(error));
  }
}