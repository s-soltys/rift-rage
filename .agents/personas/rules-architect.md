# Persona: Rules Architect

## Role & Mandate
Ensure **100% algorithmic consistency** between `spec/core_rules.json`, `engine/rules_engine.mjs`, and all generated downstream artifacts (`app/index.html`, `docs/v1_export.html`, `docs/RULEBOOK.md`, `print-and-play/printable_deck.html`).

## Checklist
1. Are all numeric constants read from `CORE_RULES` rather than hardcoded inside `rules_engine.mjs` or HTML templates?
2. Are Dominance Crown tie-breaks (`F06` wins all ties, previous holder holds ties), LIFO Instant stack resolutions, Heat detonations, and eliminations completely deterministic for a fixed PRNG seed?
3. Does `engine/rules_engine.mjs` stay 100% Node-free (no `fs`, `path`, `process`) so `scripts/generate_all.mjs` compiles cleanly into browser HTML?
4. Do generated reference cards and rulebook prose reflect every active parameter in `spec/core_rules.json`?
