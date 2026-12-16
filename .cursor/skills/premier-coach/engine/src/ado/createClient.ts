import type { AppConfig } from "../config.js";
import type { AutomationSourceClient } from "./types.js";
import { AdoGitClient } from "./gitClient.js";
import { LocalAutomationClient } from "./localAutomationClient.js";
import { LocalStagingClient } from "./localStagingClient.js";
import { TfvcClient } from "./tfvcClient.js";

export function createAutomationClient(config: AppConfig): AutomationSourceClient {
  if (config.adoSource === "local-automation") {
    return new LocalAutomationClient(config);
  }
  if (config.adoSource === "local") {
    return new LocalStagingClient(config);
  }
  if (config.adoSource === "tfvc") {
    return new TfvcClient(config);
  }
  return new AdoGitClient(config);
}