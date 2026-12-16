import axios, { type AxiosInstance, isAxiosError } from "axios";
import type { AppConfig } from "../config.js";
import type {
  AutomationSourceClient,
  ConnectResult,
  GitItem,
  GitRef,
  GitRepository,
} from "./types.js";
import { withRetry } from "../utils/retry.js";

export class PatMissingError extends Error {
  constructor() {
    super(
      "No Azure DevOps PAT. Set ADO_PAT or put a Code (Read) PAT on one line in Agent/local-pat.txt."
    );
    this.name = "PatMissingError";
  }
}

export class AdoAuthError extends Error {
  constructor(message = "Azure DevOps returned 401. Replace the PAT in Agent/local-pat.txt.") {
    super(message);
    this.name = "AdoAuthError";
  }
}

export class BranchMissingError extends Error {
  constructor(branch: string) {
    super(`Branch ${branch} was not found on repository Automation.`);
    this.name = "BranchMissingError";
  }
}

export class RepositoryNotFoundError extends Error {
  constructor(repoName: string, hint?: string) {
    super(
      hint
        ? `Git repository ${repoName} was not found. ${hint}`
        : `Git repository ${repoName} was not found in project or organization.`
    );
    this.name = "RepositoryNotFoundError";
  }
}

export class AdoGitClient implements AutomationSourceClient {
  private http: AxiosInstance;
  private repositoryId: string | undefined;
  private resolvedCommit: string | undefined;
  private activeProject: string;

  constructor(private readonly config: AppConfig) {
    if (!config.adoPat) {
      throw new PatMissingError();
    }
    this.activeProject = config.adoProject;
    this.http = this.createProjectHttp(this.activeProject);
  }

  private collectionRoot(): string {
    return this.config.adoCollectionUrl.replace(/\/+$/, "");
  }

  private gitBase(project: string): string {
    return `${this.collectionRoot()}/${encodeURIComponent(project)}/_apis/git`;
  }

  private createProjectHttp(project: string): AxiosInstance {
    const token = Buffer.from(`:${this.config.adoPat}`).toString("base64");
    return axios.create({
      baseURL: this.gitBase(project),
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: `Basic ${token}`,
      },
      timeout: 120_000,
      validateStatus: (s) => s >= 200 && s < 300,
    });
  }

  private createOrgHttp(): AxiosInstance {
    const token = Buffer.from(`:${this.config.adoPat}`).toString("base64");
    return axios.create({
      baseURL: `${this.collectionRoot()}/_apis/git`,
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: `Basic ${token}`,
      },
      timeout: 120_000,
      validateStatus: (s) => s >= 200 && s < 300,
    });
  }

  private repoSegment(): string {
    if (!this.repositoryId) {
      throw new Error("Repository not resolved. Run connect first.");
    }
    return `repositories/${this.repositoryId}`;
  }

  async listRepositoriesInScope(): Promise<{ project: string; names: string[] }[]> {
    const scopes: { project: string; names: string[] }[] = [];
    const projectList = await this.getJsonWith<{ value: GitRepository[] }>(
      this.http,
      `repositories?api-version=7.1`
    );
    scopes.push({
      project: this.activeProject,
      names: projectList.value.map((r) => r.name).sort(),
    });

    const orgHttp = this.createOrgHttp();
    const all = await this.getJsonWith<{ value: GitRepository[] }>(
      orgHttp,
      `repositories?api-version=7.1`
    );
    const byProject = new Map<string, string[]>();
    for (const repo of all.value) {
      const project = repo.project?.name ?? "(unknown project)";
      const list = byProject.get(project) ?? [];
      list.push(repo.name);
      byProject.set(project, list);
    }
    for (const [project, names] of byProject) {
      if (project === this.activeProject) {
        continue;
      }
      scopes.push({ project, names: names.sort() });
    }
    return scopes;
  }

  private async resolveRepository(): Promise<GitRepository> {
    const wanted = this.config.adoRepoName;
    const encoded = encodeURIComponent(wanted);

    try {
      const byName = await this.getJsonWith<GitRepository>(
        this.http,
        `repositories/${encoded}?api-version=7.1`
      );
      if (byName?.id && byName.name) {
        return byName;
      }
    } catch (error) {
      const status = isAxiosError(error) ? error.response?.status : undefined;
      const is404 =
        status === 404 ||
        (error instanceof Error &&
          /404|GitRepositoryNotFoundException|does not exist/i.test(error.message));
      if (!is404) {
        throw this.wrapError(error);
      }
    }

    const projectList = await this.getJsonWith<{ value: GitRepository[] }>(
      this.http,
      `repositories?api-version=7.1`
    );
    const inProject = projectList.value.find(
      (r) => r.name.toLowerCase() === wanted.toLowerCase()
    );
    if (inProject) {
      return inProject;
    }

    const orgHttp = this.createOrgHttp();
    const all = await this.getJsonWith<{ value: GitRepository[] }>(
      orgHttp,
      `repositories?api-version=7.1`
    );
    const match = all.value.find((r) => r.name.toLowerCase() === wanted.toLowerCase());
    if (match?.project?.name) {
      this.activeProject = match.project.name;
      this.http = this.createProjectHttp(this.activeProject);
      return match;
    }

    const hintNames = all.value
      .filter((r) => /automation|test|auto/i.test(r.name))
      .slice(0, 15)
      .map((r) => `${r.name} (${r.project?.name ?? "?"})`)
      .join(", ");
    const hint = hintNames
      ? `Similar repos: ${hintNames}. Set ADO_PROJECT and ADO_REPO_NAME if needed.`
      : `No Git repos visible to this PAT in org ${this.collectionRoot()}. Use Code (Read) scope and access to project Core.`;
    throw new RepositoryNotFoundError(wanted, hint);
  }

  async connect(): Promise<ConnectResult> {
    const repo = await this.resolveRepository();
    this.repositoryId = repo.id;

    const filter = `heads/${this.config.adoBranch}`;
    const refs = await this.getJson<{ value: GitRef[] }>(
      `${this.repoSegment()}/refs?filter=${encodeURIComponent(filter)}&api-version=7.1`
    );
    const refName = `refs/heads/${this.config.adoBranch}`;
    const match = refs.value.find((r) => r.name === refName);
    if (!match) {
      throw new BranchMissingError(this.config.adoBranch);
    }
    this.resolvedCommit = match.objectId;
    const short = match.objectId.slice(0, 8);
    return {
      sourceType: "git",
      repositoryId: repo.id,
      repositoryName: repo.name,
      branch: this.config.adoBranch,
      commitId: match.objectId,
      commitShort: short,
      webUrl: repo.webUrl,
    };
  }

  getCommitId(): string {
    if (!this.resolvedCommit) {
      throw new Error("Branch commit not resolved. Run connect first.");
    }
    return this.resolvedCommit;
  }

  getActiveProject(): string {
    return this.activeProject;
  }

  async listAllPaths(): Promise<string[]> {
    return this.listScopedPaths("/");
  }

  async listScopedPaths(scopePath: string): Promise<string[]> {
    const commit = this.getCommitId();
    const normalized = scopePath.startsWith("/") ? scopePath : `/${scopePath}`;
    const data = await this.getJson<{ value: GitItem[] }>(
      `${this.repoSegment()}/items?scopePath=${encodeURIComponent(normalized)}&recursionLevel=Full&versionDescriptor.versionType=commit&versionDescriptor.version=${commit}&api-version=7.1`
    );
    return data.value
      .filter((i) => i.gitObjectType === "blob" && i.path)
      .map((i) => i.path.replace(/^\//, ""));
  }

  async fetchFileContent(repoPath: string): Promise<string> {
    const commit = this.getCommitId();
    const normalized = repoPath.startsWith("/") ? repoPath : `/${repoPath}`;
    const data = await this.getJson<GitItem>(
      `${this.repoSegment()}/items?path=${encodeURIComponent(normalized)}&includeContent=true&versionDescriptor.versionType=commit&versionDescriptor.version=${commit}&api-version=7.1`
    );
    if (!data.content) {
      return "";
    }
    return Buffer.from(data.content, "base64").toString("utf8");
  }

  async fetchFilesBatch(paths: string[]): Promise<Map<string, string>> {
    const commit = this.getCommitId();
    const out = new Map<string, string>();
    const chunkSize = 20;
    for (let i = 0; i < paths.length; i += chunkSize) {
      const chunk = paths.slice(i, i + chunkSize);
      const body = {
        itemDescriptors: chunk.map((p) => ({
          path: p.startsWith("/") ? p : `/${p}`,
          version: commit,
          versionType: "commit",
        })),
        includeContent: true,
      };
      const data = await this.postJson<{ value: GitItem[] }>(
        `${this.repoSegment()}/itemsbatch?api-version=7.1`,
        body
      );
      for (const item of data.value) {
        const key = item.path.replace(/^\//, "");
        out.set(
          key,
          item.content ? Buffer.from(item.content, "base64").toString("utf8") : ""
        );
      }
    }
    return out;
  }

  private async getJsonWith<T>(http: AxiosInstance, urlPath: string): Promise<T> {
    return withRetry(
      async () => {
        try {
          const response = await http.get<T>(urlPath);
          if (typeof response.data === "string" && response.data.trim().startsWith("<")) {
            throw new AdoAuthError("Azure DevOps returned HTML instead of JSON (check PAT).");
          }
          return response.data;
        } catch (error) {
          throw this.wrapError(error);
        }
      },
      { retries: this.config.httpRetryCount, label: `GET ${urlPath}` }
    );
  }

  private async getJson<T>(urlPath: string): Promise<T> {
    return this.getJsonWith<T>(this.http, urlPath);
  }

  private async postJson<T>(urlPath: string, body: unknown): Promise<T> {
    return withRetry(
      async () => {
        try {
          const response = await this.http.post<T>(urlPath, body);
          return response.data;
        } catch (error) {
          throw this.wrapError(error);
        }
      },
      { retries: this.config.httpRetryCount, label: `POST ${urlPath}` }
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
      return new Error(`Azure DevOps request failed (${status ?? "network"}): ${msg}`);
    }
    return error instanceof Error ? error : new Error(String(error));
  }
}