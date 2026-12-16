import fs from "node:fs/promises";
import path from "node:path";
import type { WorkflowDocument } from "../validate/workflowModel.js";
import { resolvePremierCoachRepoRoot } from "../config.js";
import { copyViewerAssets } from "./copyViewerAssets.js";
import { embedWorkflowJson, toPremierWorkflowPayload } from "./toPremierWorkflowPayload.js";

export interface RenderHtmlOptions {
  repoRoot?: string;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function buildScreenGuide(workflow: WorkflowDocument): string {
  const screens = [...workflow.mockupScreens].sort((a, b) => a.order - b.order);

  const screenSections = screens
    .map((screen, idx) => {
      const prereq = screen.prerequisites
        .map((p) => `<li>${escapeHtml(p.text)}</li>`)
        .join("");
      const narrative = screen.narrative
        ? `<p class="pc-screen-narrative">${escapeHtml(screen.narrative)}</p>`
        : "";
      const screenshot = screen.screenshot
        ? `<figure><img src="${escapeHtml(screen.screenshot)}" alt="${escapeHtml(screen.title)} screenshot" class="pc-screen-shot" /></figure>`
        : "";
      const controls = screen.controls
        .map((c) => {
          const tip = [
            c.dataSource,
            c.prerequisites.length
              ? `Before you start: ${c.prerequisites.join("; ")}`
              : "",
          ]
            .filter(Boolean)
            .join(" ");
          return `
        <div class="pc-control">
          <label for="${escapeHtml(c.id)}">${escapeHtml(c.label)}</label>
          <input id="${escapeHtml(c.id)}" type="text" readonly aria-describedby="tip-${escapeHtml(c.id)}" />
          <button type="button" class="pc-tip-btn" aria-label="Info for ${escapeHtml(c.label)}"
            aria-controls="tip-${escapeHtml(c.id)}" data-tip="${escapeHtml(tip)}">i</button>
          <div id="tip-${escapeHtml(c.id)}" class="pc-tooltip" role="tooltip" hidden></div>
        </div>`;
        })
        .join("\n");
      return `
    <section class="pc-screen-panel" data-screen-index="${idx}" ${idx === 0 ? "" : "hidden"}>
      <header><h3>${escapeHtml(screen.title)}</h3></header>
      <aside class="pc-prereq"><h4>Prerequisites (where to fill)</h4><ul>${prereq || "<li>Unknown — not found in Automation Staging</li>"}</ul></aside>
      ${narrative}
      ${screenshot}
      <div class="pc-form-mock">${controls.length ? controls : "<p>See the usage scenarios in the workflow section above for fields and steps on this screen.</p>"}</div>
    </section>`;
    })
    .join("\n");

  const nav = screens
    .map(
      (s, i) =>
        `<button type="button" class="pc-screen-tab" data-goto="${i}" ${i === 0 ? 'aria-current="step"' : ""}>${escapeHtml(s.title)}</button>`
    )
    .join("");

  return `
  <section class="pc-screen-guide" id="pc-screen-guide" aria-labelledby="pc-screen-guide-title">
    <p class="pc-screen-kicker">Screen guide</p>
    <h2 id="pc-screen-guide-title">Premier screens and fields</h2>
    <p class="pc-screen-lead">Wireframe-style reference for where to enter data. Tooltips describe what to prepare; they are not live Premier screens.</p>
    <nav class="pc-screen-nav" aria-label="Screens">${nav}</nav>
    ${screenSections}
  </section>`;
}

export async function renderHtml(
  workflow: WorkflowDocument,
  outDir: string,
  options: RenderHtmlOptions = {}
): Promise<string> {
  await fs.mkdir(outDir, { recursive: true });
  const repoRoot = options.repoRoot ?? resolvePremierCoachRepoRoot();
  await copyViewerAssets(repoRoot, outDir);

  const payload = toPremierWorkflowPayload(workflow);
  const embeddedJson = embedWorkflowJson(payload);
  const screenGuide = buildScreenGuide(workflow);

  const title = `${workflow.feature} — PremierCoach`;

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(title)}</title>
  <link rel="stylesheet" href="./pc-workflow-assets/workflow-template.css" />
  <style>
    body { margin: 0; background: #e4ebf1; }
    #pc-workflow-root { width: min(1180px, calc(100% - 32px)); margin: 16px auto; }
    .pc-screen-guide {
      width: min(1180px, calc(100% - 32px));
      margin: 24px auto 48px;
      padding: 0 0 24px;
      font-family: system-ui, sans-serif;
      color: #111;
    }
    .pc-screen-kicker { font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.08em; color: #456; margin: 0 0 0.25rem; }
    .pc-screen-lead { max-width: 52rem; margin: 0 0 1rem; color: #333; }
    .pc-screen-nav { display: flex; flex-wrap: wrap; gap: 0.5rem; margin-bottom: 1rem; }
    .pc-screen-tab {
      padding: 0.4rem 0.8rem;
      border: 1px solid #444;
      background: #fff;
      cursor: pointer;
      border-radius: 4px;
    }
    .pc-screen-tab[aria-current="step"] { background: #1a4; color: #fff; border-color: #1a4; }
    .pc-screen-panel {
      background: #fff;
      border: 1px solid #ccc;
      border-radius: 8px;
      padding: 1rem 1.25rem;
    }
    .pc-prereq { background: #f0f4ff; padding: 0.75rem; border-radius: 6px; margin-bottom: 1rem; }
    .pc-prereq h4 { margin: 0 0 0.5rem; font-size: 0.95rem; }
    .pc-control {
      display: grid;
      grid-template-columns: 1fr auto;
      gap: 0.5rem;
      margin: 0.5rem 0;
      align-items: center;
    }
    .pc-control label { grid-column: 1 / -1; font-weight: 600; }
    .pc-control input { padding: 0.4rem; border: 1px solid #999; border-radius: 4px; }
    .pc-tip-btn {
      width: 2rem;
      height: 2rem;
      border-radius: 50%;
      border: 1px solid #333;
      background: #eef;
      cursor: pointer;
      font-weight: bold;
    }
    .pc-tooltip {
      position: fixed;
      max-width: min(420px, 90vw);
      background: #222;
      color: #fff;
      padding: 0.75rem;
      border-radius: 6px;
      z-index: 100;
      font-size: 0.9rem;
    }
    .pc-screen-shot { max-width: 100%; border: 1px solid #ccc; border-radius: 4px; }
  </style>
</head>
<body>
  <div id="pc-workflow-root"></div>
  <script type="application/json" id="pc-workflow-json">${embeddedJson}</script>
  <script src="./pc-workflow-assets/sanitize.js"></script>
  <script src="./pc-workflow-assets/adapter.js"></script>
  <script src="./pc-workflow-assets/engine.js"></script>
  <script src="./pc-workflow-assets/scenario-walkthrough.js"></script>
  <script src="./pc-workflow-assets/render.js"></script>
  <script src="./pc-workflow-assets/workflow-template.js"></script>
  <script>
    (function () {
      var root = document.getElementById("pc-workflow-root");
      if (root) PremierWorkflow.mount(root);
    })();
  </script>
  ${screenGuide}
  <script>
    (function () {
      var panels = [].slice.call(document.querySelectorAll(".pc-screen-panel"));
      var navBtns = [].slice.call(document.querySelectorAll(".pc-screen-tab"));
      function showScreen(i) {
        panels.forEach(function (p, idx) { p.hidden = idx !== i; });
        navBtns.forEach(function (b, idx) {
          if (idx === i) b.setAttribute("aria-current", "step");
          else b.removeAttribute("aria-current");
        });
      }
      navBtns.forEach(function (btn) {
        btn.addEventListener("click", function () { showScreen(Number(btn.dataset.goto)); });
      });
      var openTip = null;
      document.querySelectorAll(".pc-tip-btn").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var id = btn.getAttribute("aria-controls");
          var tip = document.getElementById(id);
          if (!tip) return;
          if (openTip && openTip !== tip) openTip.hidden = true;
          tip.textContent = btn.getAttribute("data-tip") || "";
          var r = btn.getBoundingClientRect();
          tip.style.left = Math.min(r.left, window.innerWidth - 440) + "px";
          tip.style.top = r.bottom + 8 + "px";
          tip.hidden = !tip.hidden;
          openTip = tip.hidden ? null : tip;
        });
      });
      document.addEventListener("keydown", function (e) {
        if (e.key === "Escape" && openTip) { openTip.hidden = true; openTip = null; }
      });
    })();
  </script>
</body>
</html>`;

  const outPath = path.join(outDir, "index.html");
  await fs.writeFile(outPath, html, "utf8");
  return outPath;
}