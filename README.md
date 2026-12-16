# PremierCoach

Feature Discovery and teaching agent for Premier applications, backed by TFVC **`$/Core/Phoenix/Staging`** on Azure DevOps (REST only).

## Cursor skill

The skill lives at [`.cursor/skills/premier-coach`](../.cursor/skills/premier-coach) when the workspace root is `D:\PremierCoach`. See [docs/README.md](../.cursor/skills/premier-coach/docs/README.md) for PAT and engine setup.

## Quick start

1. Place a Code (Read) PAT in `Agent/local-pat.txt`.
2. `npm install` in `.cursor/skills/premier-coach/engine`.
3. Invoke **premier-coach** in Cursor or run:
   `npx tsx src/cli.ts mvp --prompt "Teach me AP Invoice"` from the engine folder.

Results are written under `results/FeatureDiscovery*/`.