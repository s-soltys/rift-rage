---
name: rebalance-factions
description: >-
  Use this skill when faction win rates, seat-order equity (FPA), or card play
  rates drift outside balance bands, or after any faction/card/rule tweak.
---

# Closed-Loop AI Rebalancing Runbook (V2 Unstable Rift Edition)

Use the deterministic Monte Carlo + Multi-Persona harness to diagnose and resolve mathematical imbalances without breaking faction identity or V2 guardrails.

## Steps

1. **Diagnose Current State:**
   ```sh
   node engine/harness.mjs --games 600 --players 4 --pack MIXED --personas --fpa --dead-cards --suggest-tuning --compare-baseline
   ```
2. **Identify Root Cause Before Editing:**
   - **Overpowered faction (`>+6%`):** Lower Boss/Crew ATK by 1, reduce heal/burn on Signature Bombs by 1, or tighten Passive trigger.
   - **Underpowered faction (`<-6%`):** Check if `chooseAIAction` under-values its signature synergy, OR grant `+1 ATK` / `+1 HP` heal/burn within `maxDirectDamagePerCard: 5`.
   - **First-Player Advantage (FPA `S1` or `S4` skewed):** Tune `seatEquity.seat1SkipRound1Strike`, `seatEquity.startingHandBySeat`, or `seatEquity.startingHpDeltaBySeat` in `spec/core_rules.json`.
   - **Auto-Include / Dead Cards:** Adjust `atk`, `boostPower`, or `rules` / AI scoring in `engine/game_data.mjs` and `engine/rules_engine.mjs`.
3. **Verify Design Guardrails:**
   - Confirm `zeroEnergyMath: true`, no permanent unit loss, no uncompensated discard, direct card damage `<= 5 HP`, and ability text `<= 20` words.
4. **Propagate, Update Baseline & Gate:**
   ```sh
   npm run generate
   node scripts/balance_audit.mjs --update-baseline --gate
   npm run generate
   npm run harness:verify
   ```

## Stage 2: Qualitative Parallel LLM Playtests (OpenCode Zen / Go)
Use the visual multi-table runner (`npm run playtest:ui`) or CLI (`npm run playtest:llm`) to collect LLM reasoning (`summary.json`, `highlights.md`, `games.jsonl`) in `logs/playtests/<run-id>/`:
1. Check `logs/playtests/` first for an existing `<latest>` run (`highlights.md` + `summary.json`) rather than running live LLM games inside the agent loop.
2. Inspect `logs/playtests/<run-id>/highlights.md` for confusing card wording, `NOPE!` stack mind-games, kingmaking, held-at-end clunky cards, or runaway snowballing.
3. Cross-reference those qualitative findings against `npm run audit`, execute one bounded SSOT edit pass in `spec/core_rules.json` / `engine/game_data.mjs`, run `npm run generate && npm run harness:verify` once, and stop.
