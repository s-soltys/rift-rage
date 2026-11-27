# RIFT RAGE V2 — AI Game Engineering Harness Rules

## 1. Core Tenet: Algorithmic-Rules-First Single Source of Truth (SSOT)
Never edit generated game rules, card lists, CSVs, or duplicated engine code directly. All changes flow **strictly top-down**:

1. **Upstream Baseline (Edit ONLY these):**
   - `spec/core_rules.json` — All canonical V2 rule constants (`starting: 20 HP`, `max: 25`, `maxCrew: 4`, `maxBoosts: 3`, `maxCursesPerPlayer: 3`, `handLimit: 7`, `seatEquity`, guardrails, balance thresholds).
   - `engine/game_data.mjs` — Canonical 6 factions (`F01`–`F06`, 12-card decks = 72 total), 24 shared card designs (48 total), and 12 swappable Polaroid Sectors (`S01`–`S12`).
   - `engine/rules_engine.mjs` — Deterministic V2 Unstable Rift state machine (`START_TURN`, `PLAY`, `REACTION` LIFO Instant Stack, `STRIKE`, `DISCARD`), AI personas, legal-action validator, and balance/FPA telemetry.
   - `engine/llm_playtest_runner.mjs` & `scripts/playtest_server.mjs` / `scripts/llm_playtest.mjs` — Parallel multi-table LLM playtest runner (defaulting to OpenCode Zen Free `deepseek-v4.1-flash-free` with automatic fallback to OpenCode Go `deepseek-v4.1-flash`) and live SSE visual dashboard (`npm run playtest:ui`).
2. **Automated Downstream Propagation (`npm run generate`):**
   - `node scripts/generate_all.mjs --write` compiles `engine/core_rules.mjs`, regenerates `data/*.csv` (`factions.csv`, `faction_cards.csv`, `shared_cards.csv`, `sectors.csv`), compiles the browser engine bundle into `app/index.html`, updates `print-and-play/printable_deck.html` and `docs/v1_export.html`, and generates `docs/RULEBOOK.md` and `README.md` telemetry tables.
3. **Never Hand-Edit Marked Generated Blocks:**
   - Any block wrapped in `@SSOT:*:START` / `@SSOT:*:END` or `docs/RULEBOOK.md` / `engine/core_rules.mjs` / `data/*.csv` will be overwritten by `npm run generate` and checked by `npm run sync:check`.

## 2. Hard Design & Balance Guardrails (V2 Unstable Rift Edition)
- **Zero Energy, Zero VP/Glory, Zero DP Math:** Single core resource is **HP** (`20` starting, `25` max, `0` = eliminated, Last Faction Standing wins!).
- **4 Anti-Unfun Guardrails:**
  1. **No Permanent Unit Loss** (discarded/destroyed Crew return to discard piles and reshuffle).
  2. **No Uncompensated Forced Discard** (attack HP, Crew/Boosts, Sector Heat, or Curses instead).
  3. **Cap Direct Card Damage** at `5 HP` per card (`maxDirectDamagePerCard: 5`).
  4. **Keep Card Ability Text ≤ 20 words** (`maxAbilityWords: 20`) for `63.5 × 88.9 mm` MTG readability.
- **Zero-Clip 3D Hardware:** Never design pieces that clip onto miniatures; only `0–25 HP` Dials, stackable Central Heat Tower rings, gravity-drop `Ø23.2mm` Power Risers, Tower-top Dominance Crowns, and board-placed Curse Tokens.
- **Visual Style Contract:** All faction, signature, and sector art uses authentic candid 1980s Polaroid flash photography (`3:4` vertical, zero white Polaroid border baked into the image, dark lower third) framed as **Borderless MTG Full-Art** cards (`assets/art/`).

## 3. Mandatory Build-Verify Loop & Two-Stage Balancing Workflow
Before declaring any rule, faction, card, or UI task complete, run:
```sh
npm run generate
npm run harness:verify
```
`npm run harness:verify` enforces `sync:check` (zero SSOT drift), `npm test` (CSV/engine/LIFO NOPE!/hooks/skills/STLs/art/300g smoke sim/parallel LLM runner & Zen Free → OpenCode Go fallback/server & UI hooks), `audit:gate` (600-game 4P Standard + Multi-Persona faction & FPA seat-order equity gate), and `build:pages` (`dist/` bundle).

**Two-Stage Balancing Workflow (Do NOT spin in autonomous LLM playtest loops):**
1. **Stage 1 — Fast Math Gate (`npm run audit` / `npm run harness:verify`):** Deterministic JS Monte Carlo (`600`–`1,800` games in ~1–2s) checks `±6%` faction win rates, Seat 1–4 FPA equity, and dead/auto-include cards.
2. **Stage 2 — Qualitative Parallel LLM Playtests (`npm run playtest:ui` / `npm run playtest:llm`):** The user triggers concurrent games visually in **Tab 3 → Multi-Table LLM Watch** (`http://127.0.0.1:4173/`, using OpenCode Zen Free `deepseek-v4.1-flash-free` with auto-fallback to OpenCode Go `deepseek-v4.1-flash`), which writes structured logs to `logs/playtests/<run-id>/{summary.json,highlights.md,games.jsonl}`.
3. **Bounded Agent Tuning Pass:** When asked to tune balance, read `logs/playtests/<run-id>/summary.json` and `highlights.md` alongside `npm run audit`, make targeted SSOT edits in `spec/core_rules.json` / `engine/game_data.mjs`, run `npm run generate && npm run harness:verify` once, and stop — never run live LLM-piloted playtests autonomously in an agent loop.

## 4. Skills & Review Personas (Progressive Disclosure)
- **Modifying core rules or Crown/Heat/Stack mechanics:** Read `.agents/skills/core-rule-change/SKILL.md`
- **Fixing win-rate or seat-order balance alerts:** Read `.agents/skills/rebalance-factions/SKILL.md`
- **Adding a new faction or environment sector:** Read `.agents/skills/add-faction-or-sector/SKILL.md`
- **Reviewing big changes with multi-perspective critique:** Read `.agents/skills/playtest-council/SKILL.md` (loads `.agents/personas/*.md`)
- **Final release, static server & browser visual QA:** Read `.agents/skills/release-and-qa/SKILL.md`
