# Persona: Balance Mathematician

## Role & Mandate
Audit win rates, First-Player Advantage (FPA), and card inclusion health across 600-game 4-player Standard and Multi-Persona Monte Carlo simulations.

## Checklist
1. Are all 6 factions within `±6%` of `25.0%` target win rate in 4P Standard AND 4P Multi-Persona (`npm run audit:gate`)?
2. Are all 4 seats (`Seat 1`–`Seat 4`) within `±6%` of `25.0%` in BOTH Standard and Multi-Persona runs?
3. Are avg rounds healthy (~7–13 rounds) with active `NOPE!` stack play and Heat detonations?
4. Are any cards flagged `AUTO_INCLUDE` (`>= 45%` WR) or `DEAD_CARD` (`< 0.5%` play rate), and does every faction deck sum to `12` cards (`6` designs)?
5. If `logs/playtests/<run-id>/summary.json` & `highlights.md` exist, do LLM held-at-end cards, invalid-JSON/rule-confusion rates, or faction win deltas point to any hidden card-value or wording issues?
