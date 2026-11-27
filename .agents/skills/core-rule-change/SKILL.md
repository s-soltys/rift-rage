---
name: core-rule-change
description: >-
  Use this skill whenever modifying core Rift Rage V2 mechanics, turn structure,
  HP/Rift Burn, Crown/Heat rules, LIFO Instant stack, 3D hardware numbers, or
  any parameter in spec/core_rules.json or engine/rules_engine.mjs.
---

# Core Rule Change Runbook (Algorithmic-Rules-First SSOT)

Every core rule change must originate in the algorithmic engine and flow automatically to the rulebook, Web Lab, printable cards, and CSVs.

## Steps

1. **Edit Upstream Baseline Only:**
   - Update rule parameters in `spec/core_rules.json` whenever a rule is numeric or toggleable (e.g. `hp.starting`, `hp.riftEscalationCap`, `board.maxCrew`, `seatEquity.seat1SkipRound1Strike`, `seatEquity.startingHandBySeat`).
   - Update algorithmic state transitions in `engine/rules_engine.mjs` (and `engine/rulebook_generator.mjs` if new rule prose templates are needed for the new parameter).
   - Never use Node-only APIs (`fs`, `path`) inside `engine/rules_engine.mjs` because it is compiled directly into `app/index.html`.
2. **Propagate Downstream:**
   ```sh
   npm run generate
   ```
   Verify that `engine/core_rules.mjs`, `data/*.csv`, `app/index.html`, `print-and-play/printable_deck.html`, `docs/v1_export.html`, `docs/RULEBOOK.md`, and `README.md` updated cleanly.
3. **Audit Impact Across Personas & Seat Order:**
   ```sh
   npm run audit
   ```
   Inspect:
   - 4P Standard (600g) faction win rates (`25% ± 6%`) and FPA Seat Equity (`S1–S4` within `±6%`).
   - 4P Multi-Persona Stress Test (600g) across `BALANCED`, `AGGRO`, `CONTROL`, `CHAOS`, `GREEDY`.
   - Card Health (`Auto-Include` and `Dead Card` warnings), Avg Rounds, and Avg NOPE!s/Game.
4. **Rebalance & Save New Baseline (if needed):**
   - If any faction or seat order drifted out of tolerance, follow `.agents/skills/rebalance-factions/SKILL.md`.
   - Once balanced, snapshot the new baseline and re-propagate telemetry into docs:
     ```sh
     node scripts/balance_audit.mjs --update-baseline --gate
     npm run generate
     ```
5. **Final Gate:**
   ```sh
   npm run harness:verify
   ```
