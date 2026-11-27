# RIFT RAGE V2 — Unstable Rift Edition (Web Lab, AI Balance Harness & 3D Print Kit)

**Live Web Lab (GitHub Pages):** https://s-soltys.github.io/rift-rage/  
**Standalone Printable Rulebook & Full-Art Showcase:** [docs/v1_export.html](./docs/v1_export.html)  
**Official Generated Rulebook:** [docs/RULEBOOK.md](./docs/RULEBOOK.md)  
**63×88mm Print-and-Play Deck:** [print-and-play/printable_deck.html](./print-and-play/printable_deck.html)  
**Players:** 3–5 | **Time:** 20–30 min | **Cards:** 100% Standard MTG Size (`63.5 × 88.9 mm`) | **Win Condition:** **20 HP** (Max `25`) — **Zero Energy / Mana** — **Last Faction Standing Wins!**  
**DNA:** *Unstable Unicorns* (5 Card Types + LIFO `NOPE!` Instant Stack) × *King of the Hill* (1 Central Polaroid Sector + Escalating Rift Burn) × Zero-Clip FDM 3D Printing

---

## Web-First Iterative Development Loop (SSOT Harness)
1. **Edit Upstream Truth Only (`spec/core_rules.json`, `engine/game_data.mjs`, `engine/rules_engine.mjs`) & Propagate (`npm run generate`):** Single Source of Truth generator compiles `engine/core_rules.mjs`, `data/*.csv`, `app/index.html`, `print-and-play/printable_deck.html`, `docs/v1_export.html`, `docs/RULEBOOK.md`, and the faction table below.
2. **Test & Balance in Web Lab (`app/index.html`) or CLI (`npm test` / `npm run sim` / `npm run audit`):** Run 300–600 automated games across multi-persona AI bots, inspect **Avg End HP**, **FPA seat-order equity**, **NOPE! stack frequency**, and **Dead/Auto-Include card health**, or launch `npm run playtest:ui` (`http://127.0.0.1:4173/`) / `npm run playtest:llm` to watch concurrent OpenCode Zen Free (`deepseek-v4.1-flash-free`, auto-fallback to OpenCode Go `deepseek-v4.1-flash`) LLM tables and export `logs/playtests/<run-id>/{summary.json,highlights.md,games.jsonl}`.
3. **Send Telemetry Back to AI Agent:** Click **Export AI Agent Telemetry**, **Copy Agent Balance Prompt** in Multi-Table Watch, or run `node engine/harness.mjs --games 600 --players 4 --pack MIXED --personas --fpa --dead-cards --json` to iterate faction/card tuning.
4. **Human Playtest in Browser:** Play Seat 1 against 2–4 AI bots around the **1 Central Polaroid Sector** with 4-Crew / 3-Boost / 3-Curse Stables and live LIFO `NOPE!` reaction prompts before printing anything.
5. **Export for Print-to-PDF, Online Printers & 3D Print:**
   - Open [`docs/v1_export.html`](./docs/v1_export.html) for a clean A4 **Print / Save as PDF** booklet with the King-of-the-Hill 4P setup diagram, zero-clip 3D schematics, all `6 × 12` Personal Faction Decks, the `48`-card Shared Deck manifest, and all 30 Borderless MTG Full-Art cards.
   - Export **300 DPI `822×1122px` bleed-ready PNGs** (MakePlayingCards / The Game Crafter / BoardGamesMaker), **Dextrous CSVs** (`data/faction_cards.csv`, `data/shared_cards.csv`), or **A4 MTG-Sleeve Slips (`62×87mm`)**, and slice the zero-clip `.stl` models.
6. **CI/CD & Verification Gate (`npm run harness:verify`):** Runs `sync:check` (zero SSOT drift), `npm test` (CSVs, LIFO `NOPE!` stack, hooks, skills, STLs, art, 300-game smoke sim), `audit:gate` (600-game 4P Standard + Multi-Persona balance & FPA equity gate), and `build:pages` (`dist/`).

---

<!-- @SSOT:README_FACTIONS:START -->
## The 6 V3 Base-Breaker Factions (600-Game 4P Verified)
*Generated from `spec/core_rules.json` + `engine/game_data.mjs`. Verified across 600 4-player MIXED-pack simulations (Target `25%`, `0` balance alerts, Avg Rounds `8.3`, Avg Specials `9.07`):*

| Faction | Tag | 4P Win Rate | Avg End HP | Core Identity & Passive |
| :--- | :--- | :---: | :---: | :--- |
| **Space Cats** | `CATS` | **27.7%** (`+2.7%`) | `1.8 HP` | **Knock It Off**: Once per turn when your Crew enters a Base: destroy 1 rival Upgrade there or deal 1 HP. |
| **Janusze Biznesu** | `JANUSZ` | **24.1%** (`-0.9%`) | `1.7 HP` | **Cebula Deal**: When a rival plays a Boss Crew, heal 1 HP. Your Base breaks deal +1 HP. |
| **Babcia Pierogi Cartel** | `BABCIA` | **24%** (`-1%`) | `1.8 HP` | **You Look Too Thin!**: Whenever one of your Crew leaves a Base (including Base breaks), heal 1 HP. |
| **Haunted VHS Ghosts** | `VHS` | **21.7%** (`-3.3%`) | `1.3 HP` | **Unrewound Static**: Once per turn when you play a Curse, zap all rivals 1 HP and heal 1 HP. |
| **Bureaucratic Raccoons** | `TRASH` | **27.2%** (`+2.2%`) | `1.5 HP` | **Surprise Tax Audit**: When a rival targets you or deals 3+ damage to you, deal 1 HP back. |
| **Disco Pigeon Mafia** | `PIGEON` | **25.4%** (`+0.4%`) | `1.5 HP` | **Zero-Fucks Strut**: You win ALL Base control ties automatically and ignore the first Curse damage each turn. |
<!-- @SSOT:README_FACTIONS:END -->

---

## 30 × 1980s Polaroid Borderless MTG Full-Art Assets (`assets/art/`)
- **18 Faction & Signature Bomb Artworks (`F01_board.png`..`F06_sigB.png`):** Candid 1980s flash-Polaroid portraits & scenes for all 6 V2 Faction Boards and 12 Signature Bomb cards.
- **12 Central Polaroid Sector Artworks (`S01.png`..`S12.png`):** Practical 1980s sci-fi/horror miniature photography for *Eldritch Void* (`S01`–`S06`) and *Derelict Mega-Station* (`S07`–`S12`).

---

## Folder Map
- `spec/core_rules.json` & `spec/balance_baseline.json` — Upstream V2 rule constants (`20 HP`, `maxCrew: 4`, `maxBoosts: 3`, `maxCursesPerPlayer: 3`, `handLimit: 7`, guardrails) and verified 600-game telemetry baseline.
- `engine/game_data.mjs` & `engine/rules_engine.mjs` — Canonical 6 × 12 Faction Decks (`72` cards), 24-design Shared Deck (`48` cards across `Crew`, `Boost`, `Curse`, `Action`, `Instant`), 12 Polaroid Sectors, deterministic V2 LIFO `NOPE!` state machine, AI personas, and LLM validator.
- `engine/harness.mjs`, `engine/llm_playtest_runner.mjs`, `scripts/generate_all.mjs`, `scripts/balance_audit.mjs`, `scripts/playtest_server.mjs`, `scripts/llm_playtest.mjs` — CLI batch simulator, parallel OpenCode Zen/Go LLM playtest runner & live SSE server (`npm run playtest:ui`), SSOT downstream generator, and 600-game Standard + Multi-Persona balance & FPA equity gate.
- `app/index.html` — Self-contained **Rift Rage V2 Web Lab** (4-Step Rules & Setup, 6-Faction Full-Art Gallery, Unstable Rift Playtest Arena + LLM Playtester, AI Balance Harness, Live Tuner, 300-DPI MPC/TGC Print Studio, 3D Print Kit).
- `docs/v1_export.html` — Standalone **V2 Official Rulebook, King-of-the-Hill Setup Diagram & Full-Art Showcase** (screen + print-to-PDF A4 booklet).
- `docs/RULEBOOK.md`, `docs/FACTION_BUILDER_GUIDE.md`, `docs/PRODUCTION_GUIDE.md` — Auto-generated V2 Markdown rulebook, faction builder guide, and MTG sleeve/printer guide.
- `print-and-play/printable_deck.html` — Full `63×88mm` V2 Print-and-Play sheets (`72` Faction cards + `48` Shared cards + `12` Sectors + `6` Faction Boards + `2` Reference Cards) with Ink-Saver toggle.
- `assets/art/` — All 30 retro 1980s Polaroid PNGs (`F01_board.png`–`F06_sigB.png`, `S01.png`–`S12.png`).
- `data/factions.csv`, `data/faction_cards.csv`, `data/shared_cards.csv`, `data/sectors.csv` — Synced V2 CSVs for Dextrous / Component.Studio / nanDECK.
- `models-3d/*.scad` & `models-3d/stl/*.stl` — **Zero-clip, support-free FDM meshes**:
  - `collapse_pedestal.stl`, `collapse_ring.stl`, **`hazard_tower_ring.stl`** (Central Heat Tower pedestal & stackable Heat Rings toward Sector Detonation)
  - **`dominance_crown.stl`** (rests loosely atop the Heat Tower for the highest-Power player), **`power_riser.stl`** (loose gravity-drop `+2` Gold Power Riser), **`curse_mine.stl`** (Spiky Curse Token for enemy Stables)
  - `grunt_pawn.stl` (Crew Pawn), `champion_monolith.stl` (Boss Pawn), `rage_dial_base.stl` + `rage_dial_top.stl` (`0–25 HP` Dial), and all 6 faction emblems (`emblem_CATS.stl`, `emblem_JANUSZ.stl`, `emblem_BABCIA.stl`, `emblem_VHS.stl`, `emblem_TRASH.stl`, `emblem_PIGEON.stl`).
