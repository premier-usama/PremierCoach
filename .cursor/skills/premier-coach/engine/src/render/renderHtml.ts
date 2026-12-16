import fs from "node:fs/promises";
import path from "node:path";
import type { WorkflowDocument } from "../validate/workflowModel.js";

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export async function renderHtml(workflow: WorkflowDocument, outDir: string): Promise<string> {
  await fs.mkdir(outDir, { recursive: true });
  const screens = [...workflow.mockupScreens].sort((a, b) => a.order - b.order);
  const scenarioHtml = workflow.customerUsageScenarios
    .map(
      (s) => `
      <article class="scenario">
        <h3>${escapeHtml(s.title)}</h3>
        <p><strong>Actor:</strong> ${escapeHtml(s.actor)}</p>
        <p><strong>Goal:</strong> ${escapeHtml(s.goal)}</p>
        <ol>${s.steps.map((st) => `<li>${escapeHtml(st)}</li>`).join("")}</ol>
        <p><strong>Outcome:</strong> ${escapeHtml(s.outcome)}</p>
      </article>`
    )
    .join("\n");

  const screenSections = screens
    .map((screen, idx) => {
      const prereq = screen.prerequisites
        .map((p) => `<li>${escapeHtml(p.text)}</li>`)
        .join("");
      const controls = screen.controls
        .map((c) => {
          const src = c.sources.map((s) => s.path).join(", ");
          const tip = [
            `Data source: ${c.dataSource}`,
            c.prerequisites.length
              ? `Prerequisites: ${c.prerequisites.join("; ")}`
              : "Prerequisites: (none cited)",
            `Source: ${src}`,
          ].join(" | ");
          return `
        <div class="control">
          <label for="${escapeHtml(c.id)}">${escapeHtml(c.label)}</label>
          <input id="${escapeHtml(c.id)}" type="text" readonly aria-describedby="tip-${escapeHtml(c.id)}" />
          <button type="button" class="tip-btn" aria-label="Info for ${escapeHtml(c.label)}"
            aria-controls="tip-${escapeHtml(c.id)}" data-tip="${escapeHtml(tip)}">i</button>
          <div id="tip-${escapeHtml(c.id)}" class="tooltip" role="tooltip" hidden></div>
        </div>`;
        })
        .join("\n");
      return `
    <section class="screen-panel" data-screen-index="${idx}" ${idx === 0 ? "" : 'hidden'}>
      <header><h2>${escapeHtml(screen.title)}</h2></header>
      <aside class="prereq"><h3>Prerequisites</h3><ul>${prereq || "<li>Unknown — not found in Core/Phoenix/Staging</li>"}</ul></aside>
      <div class="form-mock">${controls || "<p>No controls extracted from tests.</p>"}</div>
    </section>`;
    })
    .join("\n");

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(workflow.feature)} — PremierCoach</title>
  <style>
    :root { font-family: system-ui, sans-serif; color: #111; background: #f6f6f8; }
    body { margin: 0; padding: 1rem 1.5rem 3rem; max-width: 960px; }
    header.page { margin-bottom: 1rem; }
    nav.steps { display: flex; gap: .5rem; flex-wrap: wrap; margin-bottom: 1rem; }
  nav.steps button { padding: .4rem .8rem; border: 1px solid #444; background: #fff; cursor: pointer; }
    nav.steps button[aria-current="step"] { background: #1a4; color: #fff; border-color: #1a4; }
    .screen-panel { background: #fff; border: 1px solid #ccc; border-radius: 8px; padding: 1rem; }
    .prereq { background: #f0f4ff; padding: .75rem; border-radius: 6px; margin-bottom: 1rem; }
    .control { display: grid; grid-template-columns: 1fr auto; gap: .5rem; margin: .5rem 0; align-items: center; }
    .control label { grid-column: 1 / -1; font-weight: 600; }
    .control input { padding: .4rem; border: 1px solid #999; border-radius: 4px; }
    .tip-btn { width: 2rem; height: 2rem; border-radius: 50%; border: 1px solid #333; background: #eef; cursor: pointer; font-weight: bold; }
    .tip-btn:focus-visible { outline: 2px solid #06c; outline-offset: 2px; }
    .tooltip { position: fixed; max-width:  min(420px, 90vw); background: #222; color: #fff; padding: .75rem; border-radius: 6px; z-index: 10; font-size: .9rem; }
    #scenarios { margin-top: 2rem; }
    .scenario { border-top: 1px solid #ddd; padding-top: 1rem; margin-top: 1rem; }
  </style>
</head>
<body>
  <header class="page">
    <h1>${escapeHtml(workflow.feature)}</h1>
    <p>Default path: <strong>${escapeHtml(workflow.defaultPath)}</strong>. Evidence from <strong>Core/Phoenix/Staging</strong> only.</p>
  </header>
  <nav class="steps" aria-label="Screens">
    ${screens
      .map(
        (s, i) =>
          `<button type="button" data-goto="${i}" ${i === 0 ? 'aria-current="step"' : ""}>${escapeHtml(s.title)}</button>`
      )
      .join("")}
  </nav>
  ${screenSections}
  <section id="scenarios">
    <h2>Customer usage scenarios</h2>
    ${scenarioHtml}
  </section>
  <script>
    const panels = [...document.querySelectorAll('.screen-panel')];
    const navBtns = [...document.querySelectorAll('nav.steps button')];
    function showScreen(i) {
      panels.forEach((p, idx) => { p.hidden = idx !== i; });
      navBtns.forEach((b, idx) => {
        if (idx === i) b.setAttribute('aria-current', 'step');
        else b.removeAttribute('aria-current');
      });
    }
    navBtns.forEach((btn) => btn.addEventListener('click', () => showScreen(Number(btn.dataset.goto))));
    let openTip = null;
    document.querySelectorAll('.tip-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('aria-controls');
        const tip = document.getElementById(id);
        if (!tip) return;
        if (openTip && openTip !== tip) openTip.hidden = true;
        tip.textContent = btn.dataset.tip || '';
        const r = btn.getBoundingClientRect();
        tip.style.left = Math.min(r.left, window.innerWidth - 440) + 'px';
        tip.style.top = (r.bottom + 8) + 'px';
        tip.hidden = !tip.hidden;
        openTip = tip.hidden ? null : tip;
      });
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && openTip) { openTip.hidden = true; openTip = null; }
    });
  </script>
</body>
</html>`;

  const outPath = path.join(outDir, "index.html");
  await fs.writeFile(outPath, html, "utf8");
  return outPath;
}