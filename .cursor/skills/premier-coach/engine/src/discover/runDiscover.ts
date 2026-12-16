import type { AutomationSourceClient } from "../ado/types.js";
import type { ConnectResult } from "../ado/types.js";
import {
  findAlternatePathHints,
  trimExcerpt,
  writeEvidencePack,
  type EvidencePack,
} from "./evidencePack.js";
import { defaultKeywordsForFeature, searchPaths } from "./search.js";
import type { FeatureTarget } from "./featurePlan.js";

export async function runDiscover(
  client: AutomationSourceClient,
  connect: ConnectResult,
  target: FeatureTarget,
  runId: string
): Promise<{ packPath: string; pack: EvidencePack }> {
  const keywords = [
    ...new Set([
      ...target.searchKeywords,
      ...defaultKeywordsForFeature(target.featureName),
    ]),
  ];
  const allPaths = await client.listAllPaths();
  const scope =
    connect.sourceType === "tfvc" || connect.sourceType === "local"
      ? connect.scopePath ?? connect.repositoryName
      : undefined;
  const matchedPaths = searchPaths(allPaths, { keywords, maxResults: 60 }, scope);
  const fetchPaths = matchedPaths.slice(0, 25);
  const contents = await client.fetchFilesBatch(fetchPaths);

  const files = fetchPaths.map((p) => ({
    path: p,
    excerpt: trimExcerpt(contents.get(p) ?? ""),
    branch: connect.branch,
    commitId: connect.commitId,
  }));

  const pack: EvidencePack = {
    feature: target.featureName,
    defaultPath: target.defaultPath,
    connect,
    searchTerms: keywords,
    matchedPaths,
    files,
    alternatePathHints: findAlternatePathHints(allPaths, keywords),
  };

  const packPath = await writeEvidencePack(pack, runId);
  return { packPath, pack };
}