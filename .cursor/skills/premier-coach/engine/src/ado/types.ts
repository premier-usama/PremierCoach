export interface GitRepository {
  id: string;
  name: string;
  webUrl?: string;
  project?: { id: string; name: string };
}

export interface GitRef {
  name: string;
  objectId: string;
}

export interface GitItem {
  objectId: string;
  gitObjectType: "blob" | "tree" | "commit";
  path: string;
  url?: string;
  content?: string;
  isFolder?: boolean;
}

export type AdoSourceType = "tfvc" | "git" | "local";

export interface ConnectResult {
  sourceType: AdoSourceType;
  repositoryId: string;
  repositoryName: string;
  branch: string;
  commitId: string;
  commitShort: string;
  webUrl?: string;
  scopePath?: string;
  changesetVersion?: number;
}

export interface AutomationSourceClient {
  connect(): Promise<ConnectResult>;
  listAllPaths(): Promise<string[]>;
  /** List file paths under a TFVC/Git scope or folder prefix (preferred for scenario discover). */
  listScopedPaths(scopePath: string): Promise<string[]>;
  fetchFilesBatch(paths: string[]): Promise<Map<string, string>>;
  getActiveProject(): string;
}

export interface TfvcItem {
  path: string;
  isFolder?: boolean;
  content?: string;
  version?: number;
  size?: number;
}