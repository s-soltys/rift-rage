---
name: playtest-council
description: >-
  Use this skill when reviewing major rules changes, new factions, or big design
  shifts using a multi-perspective council of tabletop engineering personas.
---

# Tabletop Playtest Council (V2 Unstable Rift Edition)

Before finalizing a major mechanic or faction overhaul, convene the 5 specialized personas in `.agents/personas/` (using subagents or `/swarm` workers) to review the diff against `spec/core_rules.json`, `engine/rules_engine.mjs`, `npm run audit` output, and the latest `logs/playtests/<run-id>/highlights.md` (if present).

## Council Roster
1. **Rules Architect** (`.agents/personas/rules-architect.md`) — Checks edge cases, LIFO Instant stack ordering, tie-breaking, and 1:1 parity between `rules_engine.mjs` and generated docs.
2. **Balance Mathematician** (`.agents/personas/balance-mathematician.md`) — Reviews 600-game 4P Standard + Multi-Persona sims, FPA seat equity, and dead/auto-include card rates.
3. **Chaos Playtester** (`.agents/personas/chaos-playtester.md`) — Stress-tests degenerate combos, Heat detonation chains, and feels-bad loops against the 4 Anti-Unfun Guardrails.
4. **New-Player Advocate** (`.agents/personas/new-player-advocate.md`) — Checks 2-minute onboarding clarity, card text word count (`<= 20` words), and example board setup comprehensibility.
5. **Art & Print Director** (`.agents/personas/art-and-print-director.md`) — Audits Borderless MTG Full-Art legibility, 80s Polaroid aesthetic consistency, `822x1122px` bleed/safe zones, and zero-clip 3D printability.
