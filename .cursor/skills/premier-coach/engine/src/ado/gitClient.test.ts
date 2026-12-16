import { describe, expect, it, vi, beforeEach } from "vitest";
import axios from "axios";
import type { AppConfig } from "../config.js";
import { AdoGitClient, AdoAuthError, PatMissingError } from "./gitClient.js";

vi.mock("axios", () => {
  const create = vi.fn();
  return { default: { create }, isAxiosError: (e: unknown) => Boolean((e as { isAxiosError?: boolean })?.isAxiosError) };
});

const baseConfig: AppConfig = {
  adoCollectionUrl: "https://dev.azure.com/JonasPremier",
  adoProject: "Core",
  adoSource: "git",
  tfvcScopePath: "$/Core/Phoenix/Staging",
  adoRepoName: "Automation",
  adoBranch: "Staging",
  adoPat: "abcdefghijklmnopqrstuvwxyz0123456789",
  premierCoachRepoRoot: "D:/PremierCoach/PremierCoach",
  httpRetryCount: 0,
};

describe("AdoGitClient", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("throws PatMissingError without PAT", () => {
    expect(() => new AdoGitClient({ ...baseConfig, adoPat: undefined })).toThrow(PatMissingError);
  });

  it("maps 401 to AdoAuthError", async () => {
    const get = vi.fn().mockRejectedValue({
      isAxiosError: true,
      response: { status: 401, data: {} },
      message: "Unauthorized",
    });
    vi.mocked(axios.create).mockReturnValue({ get } as never);
    const client = new AdoGitClient(baseConfig);
    await expect(client.connect()).rejects.toBeInstanceOf(AdoAuthError);
  });
});