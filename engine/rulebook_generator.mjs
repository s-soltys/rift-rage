// RIFT RAGE V2 — Algorithmic Rulebook & Reference Card Generator (SSOT Downstream)
// Generates docs/RULEBOOK.md, player reference cards, Web Lab rules HTML, and README faction tables
// directly from spec/core_rules.json + engine/game_data.mjs.

import { CORE_RULES } from './core_rules.mjs';
import { DEFAULT_FACTIONS, DEFAULT_SHARED_CARDS, DEFAULT_SECTORS } from './game_data.mjs';

export function generateReferenceCards(rules = CORE_RULES) {
  return [
    {
      id: 'REF01',
      filename: 'REF01_TURN_CHEATSHEET',
      kind: 'REF',
      badge: 'PLAYER REFERENCE',
      pill: 'MTG FIT',
      color: '#0ea5e9',
      title: 'V2 Turn Cheat Sheet',
      sub: `Start ${rules.hp.starting} HP (Max ${rules.hp.max}) • Zero Energy!`,
      rules:
        `1. START OF TURN:\n` +
        `• Trigger your Boosts -> Enemy Curses on you.\n` +
        `• Hold Dominance Crown? Trigger Central Sector Crown Perk + stack +1 Heat Ring! (Heat >= Limit -> DETONATE + Rift Burn 1–${rules.hp.riftEscalationCap}!)\n\n` +
        `2. PLAY PHASE (NOPE!-able Stack!):\n` +
        `• Play 1 card (Crew max ${rules.board.maxCrew}, Boost max ${rules.board.maxBoosts}, Curse max ${rules.board.maxCursesPerPlayer}, or Action) OR Pass & Draw +1 Shared.\n\n` +
        `3. STRIKE PHASE:\n` +
        `• Strike 1 rival for Crew + Boost ATK - Curse penalty (Seat 1 skips Round 1 Strike).\n\n` +
        `4. END DRAW:\n` +
        `• Draw 1 Faction + 1 Shared card. Discard down to ${rules.board.handLimit}. Last Faction Standing wins!`,
      footer: 'SLIDE INTO AN MTG SLEEVE!'
    },
    {
      id: 'REF02',
      filename: 'REF02_3D_PIECES_LEGEND',
      kind: 'REF',
      badge: '3D PIECES LEGEND',
      pill: 'ZERO-CLIP',
      color: '#e11d48',
      title: '3D Hardware Guide',
      sub: 'No Clipping — Stack & Drop Only',
      rules:
        `• HP DIAL (0–${rules.hp.max}): Track your Faction HP (Start ${rules.hp.starting}, 0 = Eliminated).\n` +
        `• HEAT TOWER + RINGS: Stack +${rules.hardware.heatRingHeight} Heat Ring when Crown triggers at Start of Turn. Hit Sector Heat Limit (3–4) -> DETONATE!\n` +
        `• DOMINANCE CROWN: Worn by highest Total Crew Power (PIGEON wins all ties!).\n` +
        `• GOLD RISER: +${rules.hardware.powerRiserBonus} Power under a Crew.\n` +
        `• CURSE TOKEN: Marks Curses on a Stable (max ${rules.board.maxCursesPerPlayer}).\n\n` +
        `Sleeves: ${rules.sleeves.factionDecks} • ${rules.sleeves.sharedDeck} Shared • ${rules.sleeves.sectors} Sectors • ${rules.sleeves.factionsAndRefs}`,
      footer: `${rules.gameName} ${rules.edition.toUpperCase()}`
    }
  ];
}

export function generateWebRulesSnippetHTML(rules = CORE_RULES) {
  return `<div class="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
            <div class="p-3 rounded-xl bg-[var(--background)] border border-[var(--border)] space-y-1.5">
              <div class="font-bold text-[var(--primary)]">1. Start of Turn &amp; Crown</div>
              <p class="text-[var(--muted-foreground)]">Trigger your <strong>Boosts</strong>, then enemy <strong>Curses</strong>. Highest Crew Power wears the <strong>Dominance Crown</strong> (PIGEON wins ties). Crown holder triggers the Central Sector Perk + adds <strong>+1 Heat Ring</strong> (Detonate at 3–4!).</p>
            </div>
            <div class="p-3 rounded-xl bg-[var(--background)] border border-[var(--border)] space-y-1.5">
              <div class="font-bold text-[var(--chart-1)]">2. Play Phase &amp; NOPE! Stack</div>
              <p class="text-[var(--muted-foreground)]">Zero Energy! Play <strong>1 card</strong> (Crew max ${rules.board.maxCrew}, Boost max ${rules.board.maxBoosts}, Curse max ${rules.board.maxCursesPerPlayer}, or Action) OR <strong>Pass &amp; Draw +1 Shared</strong>. Rivals may respond with LIFO <strong>NOPE!</strong> or <strong>Deflect!</strong> Instants.</p>
            </div>
            <div class="p-3 rounded-xl bg-[var(--background)] border border-[var(--border)] space-y-1.5">
              <div class="font-bold text-[var(--warning)]">3. Strike Phase</div>
              <p class="text-[var(--muted-foreground)]">Pick <strong>1 living rival</strong> and Strike for your total <strong>Crew + Boost ATK − Curse penalty</strong>. Target may react with <strong>NOPE!</strong> or <strong>Deflect!</strong> (${rules.seatEquity?.seat1SkipRound1Strike ? 'Seat 1 skips Round 1 Strike' : 'All seats strike Round 1'}).</p>
            </div>
            <div class="p-3 rounded-xl bg-[var(--background)] border border-[var(--border)] space-y-1.5">
              <div class="font-bold text-[var(--success)]">4. End-of-Turn Draw &amp; Win</div>
              <p class="text-[var(--muted-foreground)]">Draw <strong>1 Faction + 1 Shared card</strong> at end of turn (hand limit ${rules.board.handLimit}). Escalating Rift Burn (${rules.hp.riftEscalationCap} cap) accelerates detonations. Drop rivals to <strong>0 HP</strong> — <strong>Last Faction Standing wins!</strong></p>
            </div>
          </div>`;
}

export function generateExportRulesHTML(rules = CORE_RULES) {
  return `<div class="era-flow">
        <div class="era-step">
          <span class="era-num">STEP 1 • START OF TURN</span>
          <h4>Boosts, Curses &amp; Crown</h4>
          <p class="small" style="margin-top:4px;">
            Start at <strong>${rules.hp.starting} HP</strong> (cap ${rules.hp.max}). Trigger your active <strong>Boosts</strong>, then enemy <strong>Curses</strong>. If you wear the <strong>Dominance Crown</strong> (highest Crew Power; <em>Pigeon</em> wins all ties), trigger the Central Sector's <strong>Crown Perk</strong> and stack <strong>+1 Heat Ring</strong> (Detonate at 3–4 + Rift Burn 1–${rules.hp.riftEscalationCap}!).
          </p>
        </div>
        <div class="era-step">
          <span class="era-num">STEP 2 • PLAY PHASE</span>
          <h4>Play 1 Card or Pass</h4>
          <p class="small" style="margin-top:4px;">
            <strong>Zero Energy math!</strong> Play <strong>1 card</strong> from hand (<em>Crew</em> max ${rules.board.maxCrew}, <em>Boost</em> max ${rules.board.maxBoosts}, <em>Curse</em> max ${rules.board.maxCursesPerPlayer}, or <em>Action</em>) OR <strong>Pass &amp; Draw +1 Shared card</strong>. Any living rival can interrupt on the LIFO <strong>Instant Stack</strong> with <code>NOPE!</code>, <code>Double NOPE!</code>, or <code>Deflect!</code>.
          </p>
        </div>
        <div class="era-step">
          <span class="era-num">STEP 3 • STRIKE</span>
          <h4>Strike 1 Living Rival</h4>
          <p class="small" style="margin-top:4px;">
            Choose 1 living rival and Strike for <code>Crew + Boost ATK − Curse penalty</code>. Defenders may react with <code>NOPE!</code> or <code>Deflect!</code>. (${rules.seatEquity?.seat1SkipRound1Strike ? 'Seat 1 skips Strike on Round 1 for seat equity.' : 'All seats may strike Round 1.'})
          </p>
        </div>
        <div class="era-step">
          <span class="era-num">STEP 4 • END DRAW</span>
          <h4>Draw 2 &amp; Last Standing</h4>
          <p class="small" style="margin-top:4px;">
            At end of turn, draw <strong>1 Personal Faction card + 1 Shared card</strong> (reshuffle empty discards). Discard down to <strong>${rules.board.handLimit} cards</strong>. Drop every rival to <strong>0 HP</strong> — <strong>Last Faction Standing wins!</strong>
          </p>
        </div>
      </div>`;
}

export function generateReadmeFactionsBlock(
  rules = CORE_RULES,
  factions = DEFAULT_FACTIONS,
  baseline = null
) {
  const bMap = new Map((baseline?.fourPlayer?.factions || []).map(f => [f.id, f]));
  const games = baseline?.fourPlayer?.meta?.games || rules.balance.auditGames;
  const target = baseline?.fourPlayer?.meta?.targetWinRate || 25.0;
  const avgRounds = baseline?.fourPlayer?.meta?.avgRoundsPerGame ?? '—';
  const avgNopes = baseline?.fourPlayer?.meta?.avgNopesPerGame ?? '—';
  const alertsCount = baseline?.fourPlayer?.alerts?.length ?? 0;

  const rows = factions.map(f => {
    const b = bMap.get(f.id);
    const wr = b ? `**${b.winRate}%** (\`${b.delta >= 0 ? '+' : ''}${b.delta}%\`)` : '—';
    const hp = b ? `\`${b.avgHp} HP\`` : '—';
    return `| **${f.name}** | \`${f.tag}\` | ${wr} | ${hp} | **${f.passiveName}**: ${f.passiveRules} |`;
  }).join('\n');

  return `## The ${factions.length} V2 AI-Balanced Factions (${games}-Game ${rules.players.primary}P Verified)
*Generated from \`spec/core_rules.json\` + \`engine/game_data.mjs\`. Verified across ${games} ${rules.players.primary}-player MIXED-pack simulations (Target \`${target}%\`, \`${alertsCount}\` balance alerts, Avg Rounds \`${avgRounds}\`, Avg NOPE!s \`${avgNopes}\`):*

| Faction | Tag | 4P Win Rate | Avg End HP | Core Identity & Passive |
| :--- | :--- | :---: | :---: | :--- |
${rows}`;
}

export function generateRulebookMarkdown(
  rules = CORE_RULES,
  factions = DEFAULT_FACTIONS,
  sharedCards = DEFAULT_SHARED_CARDS,
  sectors = DEFAULT_SECTORS,
  baseline = null
) {
  const bMap = new Map((baseline?.fourPlayer?.factions || []).map(f => [f.id, f]));
  const totalFactionCards = factions.reduce((s, f) => s + f.deck.reduce((d, c) => d + (c.qty || 1), 0), 0);
  const totalSharedCards = sharedCards.reduce((s, c) => s + (c.qty || 1), 0);

  const factionRows = factions.map(f => {
    const b = bMap.get(f.id);
    const stats = b ? `${b.winRate}% (${b.delta >= 0 ? '+' : ''}${b.delta}%), Avg ${b.avgHp} HP` : 'Balanced';
    const bombs = f.deck.filter(c => c.isBomb).map(c => `*${c.name}*`).join(' / ');
    return `| **${f.name}** (\`${f.tag}\`) | **${f.passiveName}:** ${f.passiveRules} | **${f.bossName}** | ${bombs} | ${stats} |`;
  }).join('\n');

  return `<!-- AUTO-GENERATED from spec/core_rules.json + engine/game_data.mjs via \`npm run generate\`. Edit upstream, never this file directly. -->
# ${rules.gameName} ${rules.edition} — Official Rulebook

> **Players:** ${rules.players.min}–${rules.players.max} (Balanced baseline: ${rules.players.primary}P) | **Time:** ${rules.playtimeMinutes} min | **Cards:** 100% Standard **MTG** Size (\`${rules.cardSizeMm.w} × ${rules.cardSizeMm.h} mm\`) | **Version:** \`${rules.version}\`

**Interactive & Printable Exports:**
- **Interactive Web Lab & Playtest Arena:** [app/index.html](../app/index.html)
- **Standalone Printable Rulebook, Setup & Full-Art Booklet:** [docs/v1_export.html](./v1_export.html)
- **63×88mm Print-and-Play Deck Sheets:** [print-and-play/printable_deck.html](../print-and-play/printable_deck.html)

---

## Learn in 2 Minutes (*Unstable Unicorns* × *King of the Hill*)
- **Zero Energy, Zero VP Math:** Everyone starts at **${rules.hp.starting} HP** (max \`${rules.hp.max}\`). Drop rivals to \`0 HP\` to eliminate them — **Last Faction Standing wins!**
- **Personal Stable + 1 Central Polaroid Sector:** Build up to **${rules.board.maxCrew} Crew**, **${rules.board.maxBoosts} Boosts**, and endure up to **${rules.board.maxCursesPerPlayer} Curses**. Highest Total Crew Power wears the **Dominance Crown** (0 Power = no Crown; previous holder wins ties, except *Disco Pigeon Mafia* wins ALL ties!).
- **LIFO Instant Stack:** Play \`NOPE!\`, \`Double NOPE!\`, \`Deflect!\`, or Faction Instants out-of-turn to cancel cards, Strikes, or counter-\`NOPE!\`!

---

## The Zero-Clip 3D Pieces
Every 3D piece has **one simple rule** and never clips onto miniatures:
| 3D Piece | How You Use It | Rule |
| :--- | :--- | :--- |
| **HP Dial (\`0–${rules.hp.max}\`)** | Set to \`${rules.hp.starting}\` at setup | Tracks your Faction HP. Hit \`0\` = eliminated! |
| **Central Heat Tower + Rings** | Place on the 1 active Sector | Crown holder adds \`+${rules.hardware.heatRingHeight}\` Heat Ring at Start of Turn. Hit \`heatLimit\` (3–4) -> **DETONATE** + Rift Burn (\`1 -> 2 -> ${rules.hp.riftEscalationCap}\` cap) & flip next Polaroid Sector! |
| **Dominance Crown** | Rest on top of the Heat Tower | Marks the player with highest Total Crew Power. |
| **Gold Power Riser** | Drop under any Crew card | \`+${rules.hardware.powerRiserBonus} Power\` while active. |
| **Spiky Curse Token** | Place on an enemy Stable | Marks active Curses (max \`${rules.board.maxCursesPerPlayer}\` per player). |

---

## Setup (1 Minute — All MTG-Sleeved!)
1. **Pick a Faction:** Take your **Faction Board**, **12-card Personal Faction Deck** (${totalFactionCards} cards across 6 factions), and set your **HP Dial to ${rules.hp.starting}**.
2. **Center of Table:** Shuffle the **${sectors.length} Polaroid Sectors** and flip \`1\` active Sector with the **Heat Tower** at \`0\` rings and **Dominance Crown** beside it.
3. **Shared Deck (${totalSharedCards} cards):** Shuffle and deal starting hands (Seat 1–3: \`4\` cards, Seat 4–5: \`5\` cards — 2 Faction + 2–3 Shared).

---

## Turn Structure (4 Fast Steps)
1. **Start of Turn:**
   - Resolve your active **Boosts**, then enemy **Curses** on your Stable.
   - If you hold the **Dominance Crown**, trigger the Central Sector's **Crown Perk** and add **+${rules.hardware.heatRingHeight} Heat Ring**. If \`Heat >= Limit\`, **DETONATE!**: resolve Sector Detonate effect, apply escalating Rift Burn (\`1 -> 2 -> ${rules.hp.riftEscalationCap}\` cap), reset Heat to \`0\`, and flip the next Polaroid Sector.
2. **Play Phase:**
   - Play **1 card** from hand (*Crew*, *Boost*, *Curse*, or *Action*) **OR** **Pass & Draw +1 Shared card**.
   - Any living rival may interrupt on the **LIFO Instant Stack** (\`NOPE!\`, \`Double NOPE!\`, \`Deflect!\`, Faction Instants).
3. **Strike Phase:**
   - Choose **1 living rival** and Strike for \`Crew + Boost ATK − Curse penalty\`. Target (or any rival) may react with an Instant.
   - *Seat Equity:* ${rules.seatEquity?.seat1SkipRound1Strike ? 'Seat 1 skips their Strike on Round 1.' : 'All seats may Strike on Round 1.'}
4. **End of Turn Draw:**
   - Draw **${rules.board.drawPerTurn.faction} card from your Personal Faction Deck + ${rules.board.drawPerTurn.shared} card from the Shared Deck** (reshuffle empty discards).
   - Discard down to **${rules.board.handLimit} cards**.

---

## The ${factions.length} V2 Factions (72 Faction Cards)

| Faction | Passive | Boss Crew | Signature Bombs | 4P Telemetry |
| :--- | :--- | :--- | :--- | :--- |
${factionRows}

---

## Algorithmic Design Guardrails (SSOT)
- **Zero Energy Math:** \`${rules.designGuardrails.zeroEnergyMath}\` — no energy pools or VP counting.
- **Max Direct Card Damage:** \`${rules.designGuardrails.maxDirectDamagePerCard} HP\` per card.
- **Max Ability Words:** \`${rules.designGuardrails.maxAbilityWords}\` words for instant \`63.5 × 88.9 mm\` readability.
- **No Permanent Unit Loss:** \`${rules.designGuardrails.noPermanentUnitLoss}\` & **No Uncompensated Forced Discard:** \`${rules.designGuardrails.noUncompensatedForcedDiscard}\`.
- **Balance Target Band:** \`±${rules.balance.winRateTolerancePct}%\` around \`${(100 / rules.players.primary).toFixed(1)}%\` in 4P, max First-Player Advantage delta \`±${rules.balance.fpaMaxDeltaPct}%\`.
`;
}
