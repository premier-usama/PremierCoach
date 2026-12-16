# PremierCoach developer setup

PremierCoach reads evidence from **`Core/Phoenix/Staging` on disk** by default (`ADO_SOURCE=local`, folder `D:\Core\Phoenix\Staging` or `PHOENIX_STAGING_ROOT`). Optional TFVC: `ADO_SOURCE=tfvc` and `TFVC_SCOPE_PATH=$/Core/Phoenix/Staging`.

## PAT

1. Create an Azure DevOps PAT with **Code (Read)** scope.
2. Put the token on **one line** in `PremierCoach/Agent/local-pat.txt` (relative to this workspace), or set `ADO_PAT`.
3. Never commit the PAT. The file is listed in `.gitignore`.

## Engine install

```powershell
cd .cursor\skills\premier-coach\engine
npm install
```

## Verify setup

```powershell
npx tsx src/cli.ts setup-check
npx tsx src/cli.ts connect
```

If connect returns 401, replace the PAT and try again. The agent must **STOP** and not continue without a valid connection.

## Commands

| Command | Purpose |
|--------|---------|
| `setup-check` | PAT presence and `node_modules` |
| `connect` | Verify `$/Core/Phoenix/Staging` (TFVC REST) |
| `list-repos` | TFVC branches under scope (or Git repos if `ADO_SOURCE=git`) |

Environment (optional):

- `TFVC_SCOPE_PATH` — default `$/Core/Phoenix/Staging`
- `ADO_PROJECT` — default `Core`
- `ADO_BRANCH` — default `Staging`
- `ADO_SOURCE` — `local` (default), `tfvc`, or `git`
- `PHOENIX_STAGING_ROOT` — override path to `Core/Phoenix/Staging`
| `discover --prompt "..."` | Search/fetch tests into evidence pack |
| `synthesize --pack <json>` | Bootstrap workflow + markdown from evidence |
| `validate --dir <folder>` | Schema and md/json consistency |
| `render-html --dir <folder>` | Build `index.html` from workflow JSON |
| `mvp --prompt "Teach me AP Invoice"` | End-to-end bootstrap for MVP |

Set `PREMIER_COACH_REQUIRE_HTML=1` when validating after HTML render.

## Results

Outputs live under `PremierCoach/results/FeatureDiscovery{FeatureOrScreen}/`:

- `FeatureDiscovery*.md` — functional documentation
- `FeatureDiscovery*.workflow.json` — scenarios and mockup metadata
- `index.html` — offline interactive mockups with tooltips

## Troubleshooting

- **Missing branch Staging**: confirm repo name `Automation` and branch spelling.
- **Empty search results**: feature may use different folder naming; refine keywords in the skill extraction step.
- **Unknown fields in HTML**: tests did not cite field lineage; expected per guard rails.