# PremierCoach

Module teaching agent for Premier applications, backed by **Automation Staging** PoC test scenarios (`$/Automation/Staging/PhoenixAutomation/PoC/TestScenarios`).

## Cursor skill

The skill lives at [`.cursor/skills/premier-coach`](.cursor/skills/premier-coach). See [docs/README.md](.cursor/skills/premier-coach/docs/README.md) for PAT and engine setup.

## Quick start

1. Place a Code (Read) PAT in `Agent/local-pat.txt`.
2. `npm install` in `.cursor/skills/premier-coach/engine`.
3. Invoke **premier-coach** in Cursor (e.g. **Teach me AP Invoice**) or run:
   `npx tsx src/cli.ts discover --prompt "Teach me AP Invoice"` from the engine folder, then refine outputs per the skill.

Results are written under `results/FeatureDiscovery*/`.