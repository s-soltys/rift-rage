// RIFT RAGE V3 — Algorithmic Rulebook & Reference Card Generator (SSOT Downstream)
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
      title: 'V3 Base Breaker Turn',
      sub: `Start ${rules.hp.starting} HP (Max ${rules.hp.max}) • Zero Energy!`,
      rules:
        `1. START OF TURN:\n` +
        `• Resolve your Upgrades -> Enemy Curses on you/Crew.\n` +
        `• Control an Active Base (strictly highest Power; PIGEON wins ties)? Deal 1 HP to all rivals & trigger Ongoing Base perk!\n\n` +
        `2. PLAY PHASE (NOPE! / Hijack / Ambush Stack!):\n` +
        `• Play up to 1 Crew (onto Base 1 or Base 2) AND 1 Non-Crew (Action, Upgrade max ${rules.board.maxUpgrades}, Curse max ${rules.board.maxCursesPerPlayer}), OR Pass & Draw +1 Nice & Nasty.\n\n` +
        `3. BASE BREAKS (Power >= Breakpoint):\n` +
        `• Before-Break Specials -> Highest Power wins Base & blasts rivals for Blast Damage (3-4 HP)! Flip new Base.\n\n` +
        `4. END DRAW:\n` +
        `• Draw 1 Faction + 1 Nice & Nasty card (Hand limit ${rules.board.handLimit}). Last Faction Standing wins!`,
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
        `• DOMINANCE CROWN: Marks the current leader on each Active Base (PIGEON wins ties!).\n` +
        `• GOLD RISER: +${rules.hardware.powerRiserBonus} Power under a Crew.\n` +
        `• HEAT RINGS: Track Base Breakpoint progress or Blast Escalation.\n` +
        `• CURSE TOKEN: Marks Curses on a Player or Crew (max ${rules.board.maxCursesPerPlayer}).\n\n` +
        `Sleeves: ${rules.sleeves.factionDecks} • ${rules.sleeves.sharedDeck} Nice & Nasty • ${rules.sleeves.sectors} Bases • ${rules.sleeves.factionsAndRefs}`,
      footer: `${rules.gameName} ${rules.edition.toUpperCase()}`
    }
  ];
}

export function generateWebRulesSnippetHTML(rules = CORE_RULES) {
  return `<div class="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
            <div class="p-3 rounded-xl bg-[var(--background)] border border-[var(--border)] space-y-1.5">
              <div class="font-bold text-[var(--primary)]">1. Start of Turn &amp; Base Control</div>
              <p class="text-[var(--muted-foreground)]">Resolve your <strong>Upgrades</strong>, then enemy <strong>Curses</strong>. For each of the <strong>${rules.board.centralSectors} Active Bases</strong> you control (highest Power; PIGEON wins ties), deal <strong>1 HP</strong> to all rivals and trigger its Ongoing perk.</p>
            </div>
            <div class="p-3 rounded-xl bg-[var(--background)] border border-[var(--border)] space-y-1.5">
              <div class="font-bold text-[var(--chart-1)]">2. Play Phase (1 Crew + 1 Non-Crew)</div>
              <p class="text-[var(--muted-foreground)]">Zero Energy! Play up to <strong>1 Crew</strong> (onto Base 1 or 2) AND <strong>1 Non-Crew</strong> (Action, Upgrade, or Curse), OR <strong>Pass &amp; Draw +1 Nice &amp; Nasty</strong>. Rivals react on the LIFO <strong>Special Stack</strong> (NOPE!, Hijack!, Deflect).</p>
            </div>
            <div class="p-3 rounded-xl bg-[var(--background)] border border-[var(--border)] space-y-1.5">
              <div class="font-bold text-[var(--warning)]">3. Break Bases &amp; Blast Rivals</div>
              <p class="text-[var(--muted-foreground)]">When Total Power on a Base hits its <strong>Breakpoint (8–11)</strong>, <strong>Before-Break Specials</strong> trigger — then the Base leader blasts all rivals for <strong>3–4 HP</strong> + Break perk, discards Crew there, and flips a fresh Base!</p>
            </div>
            <div class="p-3 rounded-xl bg-[var(--background)] border border-[var(--border)] space-y-1.5">
              <div class="font-bold text-[var(--success)]">4. End-of-Turn Draw &amp; Win</div>
              <p class="text-[var(--muted-foreground)]">Draw <strong>1 Faction + 1 Nice &amp; Nasty card</strong> (hand limit ${rules.board.handLimit}). Drop every rival to <strong>0 HP</strong> — <strong>Last Faction Standing wins!</strong></p>
            </div>
          </div>`;
}

export function generateExportRulesHTML(rules = CORE_RULES) {
  return `<div class="era-flow">
        <div class="era-step">
          <span class="era-num">STEP 1 • START OF TURN</span>
          <h4>Upgrades, Curses &amp; Base Control</h4>
          <p class="small" style="margin-top:4px;">
            Start at <strong>${rules.hp.starting} HP</strong> (max ${rules.hp.max}). Trigger your <strong>Upgrades</strong>, then enemy <strong>Curses</strong>. For each of the <strong>${rules.board.centralSectors} Active Bases</strong> you lead (highest Power; <em>Pigeon</em> wins ties), deal <strong>1 HP</strong> to rivals and trigger its Ongoing perk.
          </p>
        </div>
        <div class="era-step">
          <span class="era-num">STEP 2 • PLAY PHASE</span>
          <h4>1 Crew + 1 Non-Crew (or Pass)</h4>
          <p class="small" style="margin-top:4px;">
            <strong>Zero Energy!</strong> Play up to <strong>1 Crew</strong> onto Base 1 or Base 2 AND <strong>1 Non-Crew</strong> (<em>Action</em>, <em>Upgrade</em>, or <em>Curse</em>), OR <strong>Pass &amp; Draw +1 Nice &amp; Nasty</strong>. Any rival can interrupt with out-of-turn <code>Special</code> cards (<code>NOPE!</code>, <code>Spell Hijack!</code>, <code>Uno Reverse!</code>).
          </p>
        </div>
        <div class="era-step">
          <span class="era-num">STEP 3 • BASE BREAK</span>
          <h4>Break Bases &amp; Blast Rivals</h4>
          <p class="small" style="margin-top:4px;">
            When Total Power on a Base reaches its <strong>Breakpoint (8–11)</strong>, <em>Before a Base breaks</em> Specials resolve. Then the highest Power player there wins the Base, blasts all rivals for <strong>3–4 HP</strong>, clears Crew there to discard, and flips a replacement Base!
          </p>
        </div>
        <div class="era-step">
          <span class="era-num">STEP 4 • END DRAW</span>
          <h4>Draw 2 &amp; Last Standing</h4>
          <p class="small" style="margin-top:4px;">
            At end of turn, draw <strong>1 Faction + 1 Nice &amp; Nasty card</strong> (reshuffle empty discards). Discard down to <strong>${rules.board.handLimit} cards</strong>. Drop rivals to <strong>0 HP</strong> — <strong>Last Faction Standing wins!</strong>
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

  return `## The ${factions.length} V3 Base-Breaker Factions (${games}-Game ${rules.players.primary}P Verified)
*Generated from \`spec/core_rules.json\` + \`engine/game_data.mjs\`. Verified across ${games} ${rules.players.primary}-player MIXED-pack simulations (Target \`${target}%\`, \`${alertsCount}\` balance alerts, Avg Rounds \`${avgRounds}\`, Avg Specials \`${avgNopes}\`):*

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
    const sigs = f.deck.filter(c => c.isBomb).map(c => `*${c.name}*`).join(' / ');
    return `| **${f.name}** (\`${f.tag}\`) | **${f.passiveName}:** ${f.passiveRules} | **${f.bossName}** | ${sigs} | ${stats} |`;
  }).join('\n');

  return `<!-- AUTO-GENERATED from spec/core_rules.json + engine/game_data.mjs via \`npm run generate\`. Edit upstream, never this file directly. -->
# ${rules.gameName} ${rules.edition} — Official Rulebook

> **Players:** ${rules.players.min}–${rules.players.max} (Balanced baseline: ${rules.players.primary}P) | **Time:** ${rules.playtimeMinutes} min | **Cards:** 100% Standard **MTG** Size (\`${rules.cardSizeMm.w} × ${rules.cardSizeMm.h} mm\`) | **Version:** \`${rules.version}\`

**Interactive & Printable Exports:**
- **Interactive Web Lab & Playtest Arena:** [app/index.html](../app/index.html)
- **Standalone Printable Rulebook, Setup & Full-Art Booklet:** [docs/v1_export.html](./v1_export.html)
- **63×88mm Print-and-Play Deck Sheets:** [print-and-play/printable_deck.html](../print-and-play/printable_deck.html)

---

## Learn in 2 Minutes (*King of Tokyo* × *Smash Up* × *Unstable Unicorns*)
- **Zero Energy, Zero VP Math:** Everyone starts at **${rules.hp.starting} HP** (max \`${rules.hp.max}\`). Drop rivals to \`0 HP\` to eliminate them — **Last Faction Standing wins!**
- **2 Active Polaroid Bases:** Deploy Crew onto either of the **${rules.board.centralSectors} Active Bases** (up to **${rules.board.maxCrew} Crew** per Base, **${rules.board.maxUpgrades} Upgrades**, **${rules.board.maxCursesPerPlayer} Curses**). Break a Base (\`Total Power >= Breakpoint\`) to blast all rivals for **3–4 HP**!
- **LIFO Special Stack (5 Triggers):** Play out-of-turn \`Special\` cards with explicit timing: \`ANY_CARD\`, \`ACTION_PLAYED\`, \`SPECIAL_PLAYED\`, \`BEFORE_BASE_BREAKS\`, or \`TAKE_DAMAGE\` (\`NOPE!\`, \`Spell Hijack!\`, \`Ambush Drop!\`, \`Uno Reverse!\`).

---

## The Zero-Clip 3D Pieces
Every 3D piece has **one simple rule** and never clips onto miniatures:
| 3D Piece | How You Use It | Rule |
| :--- | :--- | :--- |
| **HP Dial (\`0–${rules.hp.max}\`)** | Set to \`${rules.hp.starting}\` at setup | Tracks your Faction HP. Hit \`0\` = eliminated! |
| **Dominance Crown** | Place on leading Base | Marks the current leader on an Active Base (PIGEON wins ties!). |
| **Gold Power Riser** | Drop under any Crew card | \`+${rules.hardware.powerRiserBonus} Power\` while active. |
| **Heat Tower + Rings** | Track Base Breakpoint | Marks accumulating Power toward Base Breakpoint (8–11). |
| **Spiky Curse Token** | Place on rival Crew/Board | Marks active Curses (max \`${rules.board.maxCursesPerPlayer}\`). |

---

## Setup (1 Minute — All MTG-Sleeved!)
1. **Pick a Faction:** Take your **Faction Board**, **12-card Personal Faction Deck** (${totalFactionCards} cards across 6 factions), and set your **HP Dial to ${rules.hp.starting}**.
2. **Center of Table:** Shuffle the **${sectors.length} Polaroid Bases** and flip **${rules.board.centralSectors} Active Bases** face up.
3. **Nice & Nasty Shared Deck (${totalSharedCards} cards):** Shuffle and deal starting hands by seat (\`${(rules.seatEquity?.startingHandBySeat || [4, 4, 4, 4, 5]).join('/')}\` cards — 2 Faction + remaining Nice & Nasty; HP deltas \`${(rules.seatEquity?.startingHpDeltaBySeat || [0, 0, 0, 0, 0]).map(d => (d >= 0 ? `+${d}` : d)).join('/')}\`).

---

## Turn Structure (4 Fast Steps)
1. **Start of Turn:**
   - Resolve your active **Upgrades**, then enemy **Curses** on you and your Crew.
   - For each **Active Base** you control (strictly highest Power; *Disco Pigeon Mafia* wins all ties!), deal **1 HP** to all living rivals and trigger its \`Ongoing\` Base perk.
2. **Play Phase:**
   - Play up to **1 Crew** (onto Base 1 or Base 2) **AND** up to **1 Non-Crew** (*Action*, *Upgrade*, or *Curse*) in either order — **OR** if you played 0 cards, **Pass & Draw +1 Nice & Nasty card**.
   - Living rivals may interrupt on the **LIFO Special Stack**.
3. **Base Breaking (Automatic when Total Power >= Breakpoint):**
   - Open the \`Before a Base breaks:\` Special window (\`3 AM Zoomies\`, \`Freeze Frame\`, \`Ambush Drop!\`).
   - Highest Power on that Base wins (\`PIGEON\` wins ties, else active player wins ties, else tie = no winner & all take \`${rules.hp.baseBreakTieSplash} HP\` Rift Splash).
   - Winner blasts all living rivals for \`blastDamage HP\` (3–4 HP) + \`Break\` effect! All Crew & attachments there go to owners' discard piles, and a fresh Base flips from the Base Deck.
4. **End of Turn Draw:**
   - Draw **${rules.board.drawPerTurn.faction} Personal Faction card + ${rules.board.drawPerTurn.shared} Nice & Nasty card** (reshuffle empty discards).
   - Discard down to **${rules.board.handLimit} cards**.

---

## The ${factions.length} V3 Factions (72 Faction Cards)

| Faction | Passive | Boss Crew | Signature Cards | 4P Telemetry |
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
