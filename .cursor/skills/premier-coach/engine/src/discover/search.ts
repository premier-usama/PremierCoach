export interface SearchOptions {
  keywords: string[];
  maxResults?: number;
}

function scorePath(path: string, keywords: string[]): number {
  const lower = path.toLowerCase();
  let score = 0;
  for (const kw of keywords) {
    const k = kw.toLowerCase();
    if (!k) continue;
    if (lower.includes(k)) {
      score += 10;
    }
    const segments = lower.split(/[/\\]/);
    if (segments.some((s) => s.includes(k))) {
      score += 5;
    }
    if (segments[segments.length - 1]?.includes(k)) {
      score += 8;
    }
  }
  if (/\.(cs|ts|js|feature)$/i.test(path)) {
    score += 2;
  }
  return score;
}

export function searchPaths(
  allPaths: string[],
  options: SearchOptions,
  scopePrefix?: string
): string[] {
  const max = options.maxResults ?? 80;
  const scoped =
    scopePrefix
      ? allPaths.filter((p) => p.toLowerCase().startsWith(scopePrefix.toLowerCase()))
      : allPaths;
  const ranked = scoped
    .map((p) => ({ path: p, score: scorePath(p, options.keywords) }))
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score);
  return ranked.slice(0, max).map((r) => r.path);
}

export function defaultKeywordsForFeature(featureKey: string): string[] {
  const key = featureKey.toLowerCase();
  if (key.includes("ap") && key.includes("invoice")) {
    return [
      "APInvoice",
      "ApInvoice",
      "AP Invoice",
      "New AP Invoice",
      "NewAPInvoice",
      "AccountsPayable",
      "VendorInvoice",
    ];
  }
  return [featureKey.replace(/\s+/g, ""), featureKey];
}