# RIFT RAGE v2.0 — Web-First Board Game Lab, AI Balance Harness & 3D Print Kit

**Live Web Lab (GitHub Pages):** https://s-soltys.github.io/rift-rage/  
**Players:** 3–5 | **Time:** 45–60 min | **Cards:** 100% Standard MTG Size (`63.5 × 88.9 mm`) | **DNA:** *Smash Up* × *Blood Rage* × Zero-Clip FDM 3D Printing

## Web-First Iterative Development Loop
1. **Test & Balance in Web Lab (`app/index.html`) or CLI (`npm test` / `npm run sim`):** Run 100–600 automated games, inspect win-rate & Avg Glory telemetry, or connect a live Generative AI LLM to pilot factions under strict rules enforcement.
2. **Send Telemetry Back to AI Agent:** Click **Export AI Agent Telemetry** in the Web Lab (or run `node engine/harness.mjs --games 600 --json`) to iterate faction/card tuning.
3. **Human Playtest in Browser:** Play Seat 1 against 2–4 AI bots directly on the 5-Sector ring before printing anything.
4. **Export for Online Printers & 3D Print:** Export **300 DPI `822×1122px` bleed-ready PNGs** (exact MakePlayingCards / The Game Crafter / BoardGamesMaker specs), **Dextrous CSVs**, or **A4 MTG-Sleeve Slips (`62×87mm`)**, and slice the zero-clip `.stl` models.
5. **CI/CD Automation:** Every push to `main` runs `npm test` + a 300-game AI Balance Summary in GitHub Actions and automatically deploys the live Web Lab + downloadable STLs to GitHub Pages.

---

## First 6 AI-Balanced Factions (600-Game Verified)
1. **Space Cats (`CATS`)** — Shoving enemies off Sectors, stacking Collapse Rings, and *Admiral Whiskers*'s Nine Lives.
2. **Janusze Biznesu (`JANUSZ`)** — *Januszex Intergalactic Sp. z o.o.*: 0-EN unpaid-intern Grunts (*Cebula Deal*), *Prezes w Passacie B5 TDI* (wycięty DPF smoke Hazard Rings!), *Areczku, dla Zarządu...*, and *Nie Ma Na Podwyżki*.
3. **Void-Touched Cultists (`VOID`)** — Lovecraftian *Martyrdom Engine* & Loki-style *Blasphemous Bargain*.
4. **Bio-Swarm Xenomorphs (`SWARM`)** — Spreading spiky *Hazard Tower Rings* & feasting on poisoned Sectors.
5. **Orbital Repo Syndicate (`REPO`)** — Energy theft on defense, Glory extraction on Raid wins, and *Asset Seizure*.
6. **Weaponized Capybaras (`CAPY`)** — Unbothered tie-winners who ignore Hazard Rot and drop *Gold Power Risers*.

---

## Folder Map
- `app/index.html` — Full self-contained **Rift Rage Web Lab** (Balance Sim, Playable Arena + LLM Playtester, Live Tuner, 300-DPI MPC/TGC Print Export).
- `engine/rules_engine.mjs` & `engine/game_data.mjs` — Shared deterministic rules engine, Heuristic AI, and LLM Prompt/Validator adapter.
- `engine/harness.mjs` — CLI batch simulator (`node engine/harness.mjs --games 600 --players 4 --json`).
- `docs/RULEBOOK.md`, `docs/FACTION_BUILDER_GUIDE.md`, `docs/PRODUCTION_GUIDE.md`.
- `data/factions.csv`, `data/draft_cards.csv`, `data/sectors.csv` — Synced CSVs for Dextrous / Component.Studio / nanDECK.
- `models-3d/*.scad` & `models-3d/stl/*.stl` — **Zero-clip, support-free FDM meshes**:
  - `collapse_pedestal.stl`, `collapse_ring.stl`, **`hazard_tower_ring.stl`** (spiky red rings stack straight onto Towers!)
  - **`power_riser.stl`** (loose gravity-drop gold +2 Power pedestal), **`dominance_crown.stl`** (drops onto Tower top), **`curse_mine.stl`** (toss onto enemy Faction Board)
  - `grunt_pawn.stl`, `champion_monolith.stl`, `rage_dial_base.stl`, `rage_dial_top.stl`, and all 6 faction emblems (`emblem_CATS/JANUSZ/VOID/SWARM/REPO/CAPY.stl`).
