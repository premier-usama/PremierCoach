# PremierCoach developer setup

PremierCoach teaches Premier modules from **Automation Staging** PoC scenarios (`PhoenixAutomation/PoC/TestScenarios`), not from Phoenix application source.

## Evidence source (pick one)

| Mode | Environment | Use when |
|------|-------------|----------|
| **tfvc** (default) | `ADO_SOURCE=tfvc`, `TFVC_SCOPE_PATH=$/Automation/Staging` | TFVC Automation branch (typical) |
| **git** | `ADO_SOURCE=git`, `ADO_REPO_NAME=Automation`, `ADO_BRANCH=Staging` | Git mirror of Automation |
| **local-automation** | `ADO_SOURCE=local-automation`, `AUTOMATION_STAGING_ROOT=<path>` | Offline checkout of Automation/Staging |

Collection: `https://dev.azure.com/JonasPremier`, project: `Core`.

## PAT

1. Create an Azure DevOps PAT with **Code (Read)** scope.
2. Put the token on **one line** in `PremierCoach/Agent/local-pat.txt`, or set `ADO_PAT`.
3. Never commit the PAT.

## Engine install

```powershell
cd .cursor\skills\premier-coach\engine
npm install
npx playwright install chromium
```

`playwright` is used only for optional screen capture (Step 6).

## Verify setup

```powershell
$env:ADO_SOURCE = "tfvc"
$env:TFVC_SCOPE_PATH = "$/Automation/Staging"
npx tsx src/cli.ts setup-check
npx tsx src/cli.ts connect
```

If connect returns 401, replace the PAT.

## Commands

| Command | Purpose |
|--------|---------|
| `setup-check` | PAT presence and `node_modules` |
| `connect` | Verify Automation Staging |
| `discover --prompt "Teach me AP Invoice"` | Fetch `*Scenario.cs` + helpers into evidence pack |
| `discover --legacy-discover` | Old Phoenix keyword search (not for teaching) |
| `synthesize --pack <json>` | Bootstrap workflow + markdown from evidence |
| `validate --dir <folder>` | Schema and md/json consistency |
| `render-html --dir <folder>` | Build `index.html` (workflow template + screen guide; copies `pc-workflow-assets/`) |
| `capture-screens --dir <folder> ...` | Optional live app screenshots |
| `mvp --prompt "..." --bootstrap-only` | Discover + draft outputs only |

## Results

Outputs live under `PremierCoach/results/FeatureDiscovery{FeatureOrScreen}/`:

- `FeatureDiscovery*.md` — functional documentation
- `FeatureDiscovery*.workflow.json` — scenarios and mockup metadata (includes traceability `sources`)
- `index.html` — interactive teaching view (workflow diagram + screen guide; open directly in a browser, no HTTP server required)
- `pc-workflow-assets/` — workflow viewer CSS/JS copied from repo `Templates/` on each render
- `screens/` — optional captures from Step 6

## Invoke in Cursor

Ask PremierCoach to teach a module by name, for example: **Teach me AP Invoice** or **How does New AP Invoice work?**

For screenshots, include application URL, username, password, and client id in the same request (password is never stored in results).