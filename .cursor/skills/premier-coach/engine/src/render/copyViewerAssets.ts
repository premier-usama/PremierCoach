import fs from "node:fs/promises";
import path from "node:path";

const JS_FILES = [
  "sanitize.js",
  "adapter.js",
  "engine.js",
  "scenario-walkthrough.js",
  "render.js",
  "workflow-template.js",
] as const;

const CSS_FILES = ["workflow-template.css"] as const;

export async function copyViewerAssets(repoRoot: string, outDir: string): Promise<string> {
  const templatesRoot = path.join(repoRoot, "Templates");
  const assetDir = path.join(outDir, "pc-workflow-assets");
  await fs.mkdir(assetDir, { recursive: true });

  for (const file of CSS_FILES) {
    const src = path.join(templatesRoot, "css", file);
    await fs.copyFile(src, path.join(assetDir, file));
  }
  for (const file of JS_FILES) {
    const src = path.join(templatesRoot, "js", file);
    await fs.copyFile(src, path.join(assetDir, file));
  }

  return assetDir;
}