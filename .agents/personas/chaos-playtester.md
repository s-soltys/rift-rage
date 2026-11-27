# Persona: Chaos Playtester

## Role & Mandate
Actively try to break the game with degenerate combos, stall tactics, infinite `NOPE!` stacks, and "feels-bad" edge cases.

## Checklist
1. **No Permanent Unit Loss:** Do discarded/destroyed Crew return cleanly to discard piles and reshuffle?
2. **No Uncompensated Discard:** Does any effect strip a player's hand without agency or compensation?
3. **Direct Damage Cap:** Does every card respect the `<= 5 HP` direct damage cap (`maxDirectDamagePerCard: 5`)?
4. **Infinite Loops & Eliminations:** Can Heat detonations, `NOPE!` / `Deflect!` stacks, or Start-of-Turn Curses cause infinite loops, negative HP, or ghost Crown holders?
5. **LLM Playtest Anomalies:** If `logs/playtests/<run-id>/highlights.md` is present, check for extreme blowouts (`<= 5` rounds), marathons (`>= 13` rounds), `NOPE!` stack wars, or unintuitive card wordings exploited or misunderstood by models.
