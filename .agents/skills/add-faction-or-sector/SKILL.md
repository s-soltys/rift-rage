---
name: add-faction-or-sector
description: >-
  Use this skill when adding or replacing a faction, signature card, shared card,
  or environment sector, including rules, 1980s Polaroid art, 3D STL emblem, and
  downstream regeneration.
---

# Add Faction or Environment Sector Pipeline (V2 Unstable Rift Edition)

## Steps

1. **Design to V2 Guardrails:**
   - Check `spec/core_rules.json` (`maxAbilityWords: 20`, `maxDirectDamagePerCard: 5`, `zeroEnergyMath: true`).
   - Faction: 1 Passive Board + 6 unique designs summing to 12 cards (1 Boss Crew, 2 Signature Bombs, supporting Crew/Boost/Curse/Instant).
   - Sector: `heatLimit` (3 or 4), `crownPerk` + `crownPerkLabel`, `detonateEffect` + `detonateLabel`.
2. **Implement Algorithmically First:**
   - Add the faction/sector entry to `engine/game_data.mjs` with `art: 'assets/art/<ID>.png'`.
   - Implement any new `effect` / `crownPerk` / `detonateEffect` hooks in `engine/rules_engine.mjs`.
3. **Generate 1980s Polaroid Full-Art Assets:**
   - Enforce the Polaroid style bible: candid 1980s Polaroid 600/SX-70 direct flash, practical props/sets, analog film grain, **ZERO white Polaroid border**, **ZERO text/logos**, shadowed lower third for MTG translucent rules box.
   - Convert to PNG max 900px width under `assets/art/` (`sips -s format png -Z 900`).
4. **Generate Watertight 18mm 3D Emblem STL (if Faction):**
   - Update `models-3d/faction_emblem_disc.scad` and generate a binary watertight STL (`> 15 KB`) under `models-3d/stl/emblem_<TAG>.stl`.
5. **Balance, Propagate & Verify:**
   ```sh
   npm run generate
   node scripts/balance_audit.mjs --update-baseline --gate
   npm run generate
   npm run harness:verify
   ```
   Then verify visually in a browser via `.agents/skills/release-and-qa/SKILL.md`.
