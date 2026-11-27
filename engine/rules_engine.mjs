// RIFT RAGE V3 ("Base Breaker Edition") — Deterministic Algorithmic Rules Engine
// Zero Node imports: runs identically in Node.js (CLI harness) and Web Browser (compiled into app/index.html).

import { CORE_RULES } from './core_rules.mjs';
import { DEFAULT_FACTIONS, DEFAULT_SHARED_CARDS, DEFAULT_SECTORS } from './game_data.mjs';

export const AI_PERSONAS = {
  BALANCED: {
    id: 'BALANCED',
    name: 'Balanced Tactician',
    weights: { crew: 7.4, boss: 9.8, upgrade: 6.4, curse: 5.8, action: 6.2, bombBonus: 2.6, passDraw: 1.8, specialValue: 1.0 }
  },
  AGGRO: {
    id: 'AGGRO',
    name: 'Aggressive Raider',
    weights: { crew: 8.0, boss: 10.6, upgrade: 6.8, curse: 4.8, action: 7.0, bombBonus: 3.2, passDraw: 0.9, specialValue: 0.9 }
  },
  CONTROL: {
    id: 'CONTROL',
    name: 'Control Saboteur',
    weights: { crew: 6.6, boss: 9.0, upgrade: 6.0, curse: 7.6, action: 6.4, bombBonus: 2.8, passDraw: 2.4, specialValue: 1.25 }
  },
  CHAOS: {
    id: 'CHAOS',
    name: 'Rift Chaos Agent',
    weights: { crew: 7.0, boss: 9.2, upgrade: 5.8, curse: 6.8, action: 7.2, bombBonus: 3.8, passDraw: 1.6, specialValue: 1.1 }
  },
  GREEDY: {
    id: 'GREEDY',
    name: 'Base Opportunist',
    weights: { crew: 7.8, boss: 10.5, upgrade: 7.4, curse: 5.2, action: 5.8, bombBonus: 2.4, passDraw: 2.2, specialValue: 0.95 }
  }
};

export const PERSONA_LIST = Object.keys(AI_PERSONAS);

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle(arr, rng) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function livingPlayers(state) {
  return state.players.filter(p => !p.eliminated);
}

function nextLivingIdx(state, fromIdx) {
  const n = state.players.length;
  for (let step = 1; step <= n; step++) {
    const idx = (fromIdx + step) % n;
    if (!state.players[idx].eliminated) return idx;
  }
  return fromIdx;
}

function discardCardToPile(state, card, ownerIdx) {
  if (!card || card.synthetic) return;
  if (card.deckSource === 'faction') {
    const p = state.players[ownerIdx];
    if (p) p.factionDiscard.push(card);
  } else {
    state.sharedDiscard.push(card);
  }
}

function drawFromFactionDeck(state, pIdx, count, rng) {
  const p = state.players[pIdx];
  const drawn = [];
  for (let i = 0; i < count; i++) {
    if (p.factionDeck.length === 0 && p.factionDiscard.length > 0) {
      p.factionDeck = shuffle(p.factionDiscard, rng);
      p.factionDiscard = [];
    }
    if (p.factionDeck.length > 0) {
      const card = p.factionDeck.shift();
      p.hand.push(card);
      drawn.push(card);
    }
  }
  return drawn;
}

function drawFromSharedDeck(state, pIdx, count, rng) {
  const p = state.players[pIdx];
  const drawn = [];
  for (let i = 0; i < count; i++) {
    if (state.sharedDeck.length === 0 && state.sharedDiscard.length > 0) {
      state.sharedDeck = shuffle(state.sharedDiscard, rng);
      state.sharedDiscard = [];
    }
    if (state.sharedDeck.length > 0) {
      const card = state.sharedDeck.shift();
      p.hand.push(card);
      drawn.push(card);
    }
  }
  return drawn;
}

function countCursesInPlay(state) {
  let count = 0;
  for (const p of state.players) {
    if (!p.eliminated) count += p.curses.length;
  }
  for (const b of (state.bases || [])) {
    for (const ce of b.crews) count += ce.curses.length;
  }
  return count;
}

function countModsOnBase(base) {
  if (!base) return 0;
  let count = 0;
  for (const ce of base.crews) {
    count += ce.upgrades.length + ce.curses.length;
  }
  return count;
}

export function getCrewCardPower(state, crewEntryOrCard, baseSlot = -1) {
  if (!crewEntryOrCard) return 0;
  const isEntry = Boolean(crewEntryOrCard.card);
  const card = isEntry ? crewEntryOrCard.card : crewEntryOrCard;
  let pwr = card.power ?? card.atk ?? 0;

  const base = baseSlot >= 0 ? state?.bases?.[baseSlot] : null;
  if (card.effect === 'JANUSZ_PASSAT') {
    pwr += Math.min(3, countModsOnBase(base));
  } else if (card.effect === 'VHS_TRACKING') {
    pwr += Math.min(2, state ? countCursesInPlay(state) : 0);
  }

  if (base && base.effect === 'BASE_CREW_PLUS_1') {
    pwr += 1;
  }

  if (isEntry) {
    const upgBonus = base && base.effect === 'BASE_UPGRADE_PLUS_1' ? 1 : 0;
    for (const u of (crewEntryOrCard.upgrades || [])) {
      pwr += (u.boostPower || 0) + upgBonus;
    }
    for (const cu of (crewEntryOrCard.curses || [])) {
      if (cu.effect === 'CURSE_CREW_3' || cu.effect === 'CURSE_CREW_3_BURN_1' || cu.effect === 'CURSE_CREW_3_DRAW_1') pwr -= 3;
      else if (cu.effect === 'CURSE_CREW_2' || cu.effect === 'CURSE_CREW_2_BURN_1') pwr -= 2;
      else if (cu.effect === 'CURSE_CREW_1_BURN_1') pwr -= 1;
    }
    pwr += (crewEntryOrCard.tempPowerBonus || 0);
  }

  return Math.max(0, pwr);
}

export function getBasePlayerPower(state, baseIdx, pIdx) {
  const base = state?.bases?.[baseIdx];
  const p = state?.players?.[pIdx];
  if (!base || !p || p.eliminated) return 0;
  let sum = 0;
  for (const ce of base.crews) {
    if (ce.ownerIdx === pIdx) {
      sum += getCrewCardPower(state, ce, baseIdx);
    }
  }
  return sum;
}

export function getBaseTotalPower(state, baseIdx) {
  const base = state?.bases?.[baseIdx];
  if (!base) return 0;
  let sum = 0;
  for (const ce of base.crews) {
    sum += getCrewCardPower(state, ce, baseIdx);
  }
  return sum;
}

export function getBaseLeader(state, baseIdx, { activePlayerWinsTie = false } = {}) {
  const base = state?.bases?.[baseIdx];
  if (!base) return -1;
  const contenders = [];
  for (const p of livingPlayers(state)) {
    const pwr = getBasePlayerPower(state, baseIdx, p.idx);
    if (pwr > 0) {
      contenders.push({ idx: p.idx, pwr, isPigeon: p.faction.id === 'F06', isActive: p.idx === state.turnPlayer });
    }
  }
  if (!contenders.length) return -1;
  const maxPwr = Math.max(...contenders.map(c => c.pwr));
  const tied = contenders.filter(c => c.pwr === maxPwr);
  if (tied.length === 1) return tied[0].idx;
  const pigeon = tied.find(c => c.isPigeon);
  if (pigeon) return pigeon.idx;
  if (activePlayerWinsTie) {
    const active = tied.find(c => c.isActive);
    if (active) return active.idx;
  }
  return -1;
}

export function getPlayerAllCrews(state, pIdx) {
  const res = [];
  for (const base of (state?.bases || [])) {
    for (const ce of base.crews) {
      if (ce.ownerIdx === pIdx) res.push({ ...ce, baseSlot: base.slot });
    }
  }
  return res;
}

export function getPlayerTotalCrewPower(state, pIdx) {
  let sum = 0;
  for (const base of (state?.bases || [])) {
    sum += getBasePlayerPower(state, base.slot, pIdx);
  }
  return sum;
}

function checkGameEnd(state) {
  const alive = livingPlayers(state);
  if (alive.length <= 1) {
    state.finished = true;
    state.phase = 'FINISHED';
    state.winnerIdx = alive.length === 1 ? alive[0].idx : -1;
    state.pendingReaction = null;
    state.pendingQueue = [];
    return true;
  }
  return false;
}

function healPlayer(state, pIdx, amount) {
  const p = state.players[pIdx];
  if (!p || p.eliminated || amount <= 0) return 0;
  const prev = p.hp;
  p.hp = Math.min(CORE_RULES.hp.max, p.hp + amount);
  const gained = p.hp - prev;
  p.stats.healingDone += gained;
  return gained;
}

function discardCrewEntry(state, ce, baseSlot, { skipTriggers = false, returnToHand = false, stolenByIdx = -1, targetBaseSlot = -1 } = {}) {
  const base = state.bases[baseSlot];
  if (!base) return null;
  const idx = base.crews.indexOf(ce);
  if (idx < 0) return null;

  const ownerIdx = ce.ownerIdx;
  const owner = state.players[ownerIdx];

  if (!skipTriggers && !returnToHand && stolenByIdx < 0 && ce.card.effect === 'CAT_WHISKERS' && owner && !owner.eliminated && !owner.whiskersUsed) {
    owner.whiskersUsed = true;
    base.crews.splice(idx, 1);
    for (const u of ce.upgrades.splice(0)) discardCardToPile(state, u, ownerIdx);
    for (const cu of ce.curses.splice(0)) discardCardToPile(state, cu, cu.ownerFactionIdx ?? ownerIdx);
    owner.hand.push(ce.card);
    healPlayer(state, ownerIdx, 1);
    state.log.push(`  [Nine Lives] Admiral Whiskers returns to ${owner.faction.tag}'s hand (+1 HP)!`);
    return ce;
  }

  base.crews.splice(idx, 1);

  if (stolenByIdx >= 0 && state.players[stolenByIdx] && !state.players[stolenByIdx].eliminated) {
    const destSlot = targetBaseSlot >= 0 ? targetBaseSlot : baseSlot;
    const destBase = state.bases[destSlot] || base;
    ce.ownerIdx = stolenByIdx;
    destBase.crews.push(ce);
  } else {
    for (const u of ce.upgrades.splice(0)) discardCardToPile(state, u, ownerIdx);
    for (const cu of ce.curses.splice(0)) discardCardToPile(state, cu, cu.ownerFactionIdx ?? ownerIdx);
    if (returnToHand && owner && !owner.eliminated && !ce.card.synthetic) {
      owner.hand.push(ce.card);
    } else {
      discardCardToPile(state, ce.card, ownerIdx);
    }
  }

  if (!skipTriggers && owner && !owner.eliminated) {
    if (owner.faction.id === 'F03') {
      healPlayer(state, ownerIdx, 1);
    }
    if (ce.card.effect === 'BABCIA_APPRENTICE') {
      healPlayer(state, ownerIdx, 1);
    }
    if (ce.card.effect === 'BABCIA_JADZIA') {
      for (const r of livingPlayers(state)) {
        if (r.idx !== ownerIdx) applyDamageImmediate(state, r.idx, 2, ownerIdx);
      }
    }
  }
  return ce;
}

function eliminatePlayer(state, targetIdx, sourceIdx = -1) {
  const p = state.players[targetIdx];
  if (!p || p.eliminated) return;
  p.eliminated = true;
  p.hp = 0;

  for (const base of state.bases) {
    const owned = base.crews.filter(ce => ce.ownerIdx === targetIdx);
    for (const ce of owned) {
      discardCrewEntry(state, ce, base.slot, { skipTriggers: true });
    }
  }
  for (const u of p.upgrades.splice(0)) discardCardToPile(state, u, targetIdx);
  for (const cu of p.curses.splice(0)) discardCardToPile(state, cu, cu.ownerFactionIdx ?? targetIdx);
  for (const h of p.hand.splice(0)) discardCardToPile(state, h, targetIdx);

  if (sourceIdx >= 0 && sourceIdx !== targetIdx && state.players[sourceIdx]) {
    state.players[sourceIdx].stats.eliminationsScored++;
  }
  state.log.push(`  [ELIMINATED] ${p.faction.name} drops to 0 HP!`);
  checkGameEnd(state);
}

function applyDamageImmediate(state, targetIdx, amount, sourceIdx = -1, { isCurse = false } = {}) {
  const target = state.players[targetIdx];
  if (!target || target.eliminated || amount <= 0 || state.finished) return 0;

  if (isCurse && target.faction.id === 'F06' && !target.tempCurseIgnoreUsed) {
    target.tempCurseIgnoreUsed = true;
    state.log.push(`  [Zero-Fucks Strut] ${target.faction.tag} shrugs off ${amount} Curse damage!`);
    return 0;
  }

  const dealt = Math.min(target.hp, amount);
  target.hp = Math.max(0, target.hp - dealt);
  if (sourceIdx >= 0 && sourceIdx !== targetIdx && state.players[sourceIdx]) {
    state.players[sourceIdx].stats.damageDealt += dealt;
  }
  if (target.hp <= 0) {
    eliminatePlayer(state, targetIdx, sourceIdx);
    return dealt;
  }
  if (target.faction.id === 'F05' && dealt >= 3 && sourceIdx >= 0 && sourceIdx !== targetIdx && !state.players[sourceIdx]?.eliminated && !target.f05RetaliatedThisEvent) {
    target.f05RetaliatedThisEvent = true;
    const src = state.players[sourceIdx];
    const r = Math.min(src.hp, 1);
    src.hp = Math.max(0, src.hp - r);
    target.stats.damageDealt += r;
    state.log.push(`  [Surprise Tax Audit] ${target.faction.tag} deals 1 HP back to ${src.faction.tag}!`);
    if (src.hp <= 0) eliminatePlayer(state, sourceIdx, targetIdx);
    target.f05RetaliatedThisEvent = false;
  }
  return dealt;
}

function getTakeDamageSpecials(state, targetIdx) {
  const p = state.players[targetIdx];
  if (!p || p.eliminated) return [];
  return p.hand
    .map((c, hi) => ({ c, hi }))
    .filter(x => x.c.type === 'Special' && x.c.trigger === 'TAKE_DAMAGE');
}

function queueDamage(state, targetIdx, amount, sourceIdx = -1, { isCurse = false, noReflect = false } = {}) {
  const target = state.players[targetIdx];
  if (!target || target.eliminated || amount <= 0 || state.finished) return;
  if (isCurse && target.faction.id === 'F06' && !target.tempCurseIgnoreUsed) {
    target.tempCurseIgnoreUsed = true;
    state.log.push(`  [Zero-Fucks Strut] ${target.faction.tag} shrugs off ${amount} Curse damage!`);
    return;
  }
  if (!noReflect && getTakeDamageSpecials(state, targetIdx).length > 0) {
    const step = {
      kind: 'DAMAGE',
      targetIdx,
      amount,
      sourceIdx,
      isCurse
    };
    if (state._stepBuffer) state._stepBuffer.push(step);
    else state.pendingQueue.push(step);
  } else {
    applyDamageImmediate(state, targetIdx, amount, sourceIdx, { isCurse });
  }
}

function triggerF05Audit(state, f05Idx, attackerIdx) {
  if (attackerIdx < 0 || attackerIdx === f05Idx) return;
  const f05 = state.players[f05Idx];
  const atk = state.players[attackerIdx];
  if (!f05 || f05.eliminated || f05.faction.id !== 'F05' || !atk || atk.eliminated) return;
  state.log.push(`  [Surprise Tax Audit] ${f05.faction.tag} deals 1 HP back to ${atk.faction.tag}!`);
  applyDamageImmediate(state, attackerIdx, 1, f05Idx);
}

function triggerF04Static(state, pIdx) {
  if (pIdx < 0) return;
  const p = state.players[pIdx];
  if (!p || p.eliminated || p.faction.id !== 'F04' || p.vhsStaticTriggered) return;
  p.vhsStaticTriggered = true;
  state.log.push(`  [Unrewound Static] ${p.faction.tag} zaps all rivals 1 HP and heals 1!`);
  healPlayer(state, pIdx, 1);
  for (const r of livingPlayers(state)) {
    if (r.idx !== pIdx) applyDamageImmediate(state, r.idx, 1, pIdx);
  }
}

function attachUpgradeToTarget(state, pIdx, card, baseSlot = -1, crewUid = '') {
  const p = state.players[pIdx];
  if (!p || p.eliminated) return false;
  if (card.attachTarget === 'CREW') {
    let targetEntry = null;
    if (baseSlot >= 0 && crewUid && state.bases[baseSlot]) {
      targetEntry = state.bases[baseSlot].crews.find(ce => ce.uid === crewUid && ce.ownerIdx === pIdx);
    }
    if (!targetEntry) {
      for (const b of state.bases) {
        targetEntry = b.crews.find(ce => ce.ownerIdx === pIdx);
        if (targetEntry) break;
      }
    }
    if (!targetEntry) {
      discardCardToPile(state, card, pIdx);
      return false;
    }
    if (targetEntry.upgrades.length >= CORE_RULES.board.maxUpgrades) {
      const [old] = targetEntry.upgrades.splice(0, 1);
      discardCardToPile(state, old, pIdx);
    }
    targetEntry.upgrades.push(card);
    return true;
  }

  if (p.upgrades.length >= CORE_RULES.board.maxUpgrades) {
    const [old] = p.upgrades.splice(0, 1);
    discardCardToPile(state, old, pIdx);
  }
  p.upgrades.push(card);
  return true;
}

function attachCurseToTarget(state, sourceIdx, card, targetIdx, baseSlot = -1, crewUid = '') {
  const target = state.players[targetIdx];
  if (!target || target.eliminated) {
    discardCardToPile(state, card, sourceIdx);
    return false;
  }
  if (card.attachTarget === 'CREW') {
    let targetEntry = null;
    if (baseSlot >= 0 && crewUid && state.bases[baseSlot]) {
      targetEntry = state.bases[baseSlot].crews.find(ce => ce.uid === crewUid && ce.ownerIdx !== sourceIdx);
    }
    if (!targetEntry) {
      for (const b of state.bases) {
        targetEntry = b.crews.find(ce => ce.ownerIdx === targetIdx);
        if (targetEntry) break;
      }
    }
    if (!targetEntry) {
      discardCardToPile(state, card, sourceIdx);
      return false;
    }
    if (targetEntry.curses.length >= CORE_RULES.board.maxCursesPerPlayer) {
      const [old] = targetEntry.curses.splice(0, 1);
      discardCardToPile(state, old, old.ownerFactionIdx ?? sourceIdx);
    }
    targetEntry.curses.push({ ...card, ownerFactionIdx: sourceIdx >= 0 ? sourceIdx : targetIdx });
    triggerF04Static(state, sourceIdx);
    triggerF05Audit(state, targetEntry.ownerIdx, sourceIdx);
    return true;
  }

  if (target.curses.length >= CORE_RULES.board.maxCursesPerPlayer) {
    const [old] = target.curses.splice(0, 1);
    discardCardToPile(state, old, old.ownerFactionIdx ?? targetIdx);
  }
  target.curses.push({ ...card, ownerFactionIdx: sourceIdx >= 0 ? sourceIdx : targetIdx });
  triggerF04Static(state, sourceIdx);
  triggerF05Audit(state, targetIdx, sourceIdx);
  return true;
}

function canSpecialReactTo(card, topStackItem, reactionKind, responderIdx) {
  if (!card || card.type !== 'Special' || !topStackItem) return false;
  if (topStackItem.card?.uncancellable) return false;
  const trig = card.trigger;

  if (reactionKind === 'BEFORE_BASE_BREAKS') {
    if (topStackItem.kind === 'BASE_BREAK') {
      return trig === 'BEFORE_BASE_BREAKS';
    }
    if (topStackItem.kind === 'SPECIAL') {
      return trig === 'ANY_CARD' || trig === 'SPECIAL_PLAYED';
    }
    return false;
  }

  if (reactionKind === 'TAKE_DAMAGE') {
    if (topStackItem.kind === 'DAMAGE') {
      return trig === 'TAKE_DAMAGE' && topStackItem.targetIdx === responderIdx;
    }
    if (topStackItem.kind === 'SPECIAL') {
      return trig === 'ANY_CARD' || trig === 'SPECIAL_PLAYED';
    }
    return false;
  }

  // PLAY_CARD stack
  if (topStackItem.kind === 'PLAY_CARD') {
    if (trig === 'ANY_CARD') return true;
    if (trig === 'ACTION_PLAYED') return topStackItem.card?.type === 'Action';
    return false;
  }
  if (topStackItem.kind === 'SPECIAL') {
    return trig === 'ANY_CARD' || trig === 'SPECIAL_PLAYED';
  }
  return false;
}

function buildRespondersQueue(state, excludeIdx, topStackItem, reactionKind, includeActor = false) {
  const queue = [];
  const n = state.players.length;
  const startStep = includeActor ? 0 : 1;
  for (let step = startStep; step < n; step++) {
    const idx = (excludeIdx + step) % n;
    const pl = state.players[idx];
    if (!pl || pl.eliminated) continue;
    const hasMatch = pl.hand.some(c => canSpecialReactTo(c, topStackItem, reactionKind, idx));
    if (hasMatch) queue.push(idx);
  }
  return queue;
}

function deployCrewToBase(state, pIdx, card, baseSlot, rng) {
  const p = state.players[pIdx];
  const base = state.bases[baseSlot];
  if (!p || p.eliminated || !base) {
    discardCardToPile(state, card, pIdx);
    return null;
  }
  const ownedHere = base.crews.filter(ce => ce.ownerIdx === pIdx);
  if (ownedHere.length >= CORE_RULES.board.maxCrew) {
    const drop = ownedHere.find(ce => !ce.card.isBoss) || ownedHere[0];
    discardCrewEntry(state, drop, baseSlot);
  }
  const ce = {
    uid: card.uid || `CR${state.cardSeq++}`,
    ownerIdx: pIdx,
    card,
    upgrades: [],
    curses: [],
    tempPowerBonus: 0
  };
  base.crews.push(ce);
  state.log.push(`  [CREW] ${p.faction.tag} deploys ${card.name} (PWR ${card.power ?? card.atk ?? 0}) onto ${base.name}`);

  // F02 Cebula Deal: when rival plays a Boss Crew, heal 1 HP
  if (card.isBoss) {
    for (const r of livingPlayers(state)) {
      if (r.idx !== pIdx && r.faction.id === 'F02') {
        const h = healPlayer(state, r.idx, 1);
        if (h > 0) state.log.push(`  [Cebula Deal] ${r.faction.tag} heals +${h} HP!`);
      }
    }
  }

  // F01 Knock It Off: once per turn when Crew enters a Base
  if (p.faction.id === 'F01' && !p.f01KnockTriggered && !p.eliminated) {
    p.f01KnockTriggered = true;
    const rivalWithUpg = base.crews.find(x => x.ownerIdx !== pIdx && x.upgrades.length > 0);
    if (rivalWithUpg) {
      const [destroyed] = rivalWithUpg.upgrades.splice(0, 1);
      discardCardToPile(state, destroyed, rivalWithUpg.ownerIdx);
      state.log.push(`  [Knock It Off] ${p.faction.tag} knocks ${destroyed.name} off ${state.players[rivalWithUpg.ownerIdx].faction.tag}!`);
    } else {
      const leaderIdx = getBaseLeader(state, baseSlot);
      const pingTarget = (leaderIdx >= 0 && leaderIdx !== pIdx)
        ? state.players[leaderIdx]
        : livingPlayers(state).filter(r => r.idx !== pIdx).sort((a, b) => b.hp - a.hp)[0];
      if (pingTarget) queueDamage(state, pingTarget.idx, 1, pIdx);
    }
  }

  // Base ONGOING S01: first Crew deployed here each turn attaches a -1 HP Curse
  if (base.effect === 'BASE_CURSE_ON_DEPLOY' && !p.s01CurseUsed && !p.eliminated) {
    p.s01CurseUsed = true;
    const rivals = livingPlayers(state).filter(r => r.idx !== pIdx).sort((a, b) => a.curses.length - b.curses.length || b.hp - a.hp);
    if (rivals[0]) {
      attachCurseToTarget(state, pIdx, { id: 'SYN_VOID_CURSE', name: 'R\'lyeh Whisper', type: 'Curse', attachTarget: 'PLAYER', effect: 'CURSE_PLAYER_BURN_1', synthetic: true }, rivals[0].idx);
    }
  }

  // Crew On-Play effects
  const rivals = livingPlayers(state).filter(r => r.idx !== pIdx);
  switch (card.effect) {
    case 'BABCIA_JADZIA':
      healPlayer(state, pIdx, 1);
      break;
    case 'TRASH_AUDITOR':
      for (const r of rivals) queueDamage(state, r.idx, 1, pIdx);
      healPlayer(state, pIdx, 2);
      break;
    case 'PIGEON_DON': {
      const synUpg = { id: 'SYN_DON_RISER', name: 'Don Power Riser', type: 'Upgrade', attachTarget: 'CREW', boostPower: 2, effect: 'UPG_PWR_2', synthetic: true };
      attachUpgradeToTarget(state, pIdx, synUpg, baseSlot, ce.uid);
      break;
    }
    case 'CREW_DRAW_1':
      drawFromSharedDeck(state, pIdx, 1, rng);
      break;
    case 'CREW_HEAL_2':
      healPlayer(state, pIdx, 2);
      break;
    case 'CREW_CAPYBARA': {
      healPlayer(state, pIdx, 1);
      const leaderIdx = getBaseLeader(state, baseSlot);
      if (leaderIdx >= 0 && leaderIdx !== pIdx) healPlayer(state, leaderIdx, 1);
      break;
    }
    case 'CREW_MERC': {
      const leaderIdx = getBaseLeader(state, baseSlot);
      if (leaderIdx >= 0 && leaderIdx !== pIdx) queueDamage(state, leaderIdx, 1, pIdx);
      else healPlayer(state, pIdx, 1);
      break;
    }
  }

  return ce;
}

function resolvePlayedCardEffect(state, pIdx, card, actionData, rng) {
  const p = state.players[pIdx];
  if (!p || p.eliminated) {
    discardCardToPile(state, card, pIdx);
    return;
  }

  const baseSlot = (actionData.targetBaseIdx >= 0 && state.bases[actionData.targetBaseIdx]) ? actionData.targetBaseIdx : 0;
  const rivals = livingPlayers(state).filter(r => r.idx !== pIdx);
  const fallbackTarget = (actionData.targetIdx >= 0 && state.players[actionData.targetIdx] && !state.players[actionData.targetIdx].eliminated && actionData.targetIdx !== pIdx)
    ? state.players[actionData.targetIdx]
    : rivals[0];

  if (card.type === 'Crew') {
    deployCrewToBase(state, pIdx, card, baseSlot, rng);
    return;
  }

  if (card.type === 'Upgrade') {
    const ok = attachUpgradeToTarget(state, pIdx, card, baseSlot, actionData.targetCrewUid);
    if (ok) {
      state.log.push(`  [UPGRADE] ${p.faction.tag} equips ${card.name}`);
      if (card.effect === 'CAT_FITS') healPlayer(state, pIdx, 1);
      else if (card.effect === 'UPG_CREW_2_HEAL_1') healPlayer(state, pIdx, 1);
    }
    return;
  }

  if (card.type === 'Curse') {
    if (fallbackTarget) {
      const attached = attachCurseToTarget(state, pIdx, card, fallbackTarget.idx, baseSlot, actionData.targetCrewUid);
      state.log.push(`  [CURSE] ${p.faction.tag} curses ${fallbackTarget.faction.tag} with ${card.name}`);
      if (attached && card.effect === 'CURSE_CREW_3_DRAW_1' && !p.eliminated) {
        drawFromSharedDeck(state, pIdx, 1, rng);
      }
    } else {
      discardCardToPile(state, card, pIdx);
    }
    return;
  }

  // Action cards
  state.log.push(`  [ACTION] ${p.faction.tag} resolves ${card.name}`);
  switch (card.effect) {
    case 'JANUSZ_ZARZAD': {
      let stolen = null;
      const orderedRivals = fallbackTarget ? [fallbackTarget, ...rivals.filter(r => r.idx !== fallbackTarget.idx)] : rivals;
      for (const r of orderedRivals) {
        if (r.upgrades.length > 0) {
          stolen = { card: r.upgrades.splice(0, 1)[0], victimIdx: r.idx };
          break;
        }
        for (const b of state.bases) {
          const ce = b.crews.find(x => x.ownerIdx === r.idx && x.upgrades.length > 0);
          if (ce) {
            stolen = { card: ce.upgrades.splice(0, 1)[0], victimIdx: r.idx };
            break;
          }
        }
        if (stolen) break;
      }
      if (stolen) {
        attachUpgradeToTarget(state, pIdx, stolen.card);
        triggerF05Audit(state, stolen.victimIdx, pIdx);
      } else if (fallbackTarget) {
        queueDamage(state, fallbackTarget.idx, 2, pIdx);
        triggerF05Audit(state, fallbackTarget.idx, pIdx);
      }
      if (!p.eliminated) healPlayer(state, pIdx, 2);
      break;
    }
    case 'BABCIA_GUILT': {
      healPlayer(state, pIdx, 1);
      const top = fallbackTarget || rivals.slice().sort((a, b) => b.hp - a.hp)[0];
      if (top) {
        queueDamage(state, top.idx, 3, pIdx);
        triggerF05Audit(state, top.idx, pIdx);
      }
      break;
    }
    case 'VHS_LATEFEE': {
      const sorted = rivals.slice().sort((a, b) => a.curses.length - b.curses.length || b.hp - a.hp).slice(0, 2);
      for (const r of sorted) {
        attachCurseToTarget(state, pIdx, { id: 'SYN_STATIC', name: 'Static Curse', type: 'Curse', attachTarget: 'PLAYER', effect: 'CURSE_PLAYER_BURN_1', synthetic: true }, r.idx);
      }
      break;
    }
    case 'VHS_REWIND':
    case 'ACT_YEET': {
      const dmg = card.effect === 'VHS_REWIND' ? 3 : 2;
      let targetEntry = null;
      let targetBaseSlot = baseSlot;
      if (actionData.targetCrewUid && state.bases[baseSlot]) {
        targetEntry = state.bases[baseSlot].crews.find(ce => ce.uid === actionData.targetCrewUid && ce.ownerIdx !== pIdx);
      }
      if (!targetEntry && fallbackTarget) {
        for (const b of state.bases) {
          const found = b.crews.find(ce => ce.ownerIdx === fallbackTarget.idx);
          if (found) { targetEntry = found; targetBaseSlot = b.slot; break; }
        }
      }
      if (targetEntry) {
        const victimIdx = targetEntry.ownerIdx;
        discardCrewEntry(state, targetEntry, targetBaseSlot, { returnToHand: true });
        queueDamage(state, victimIdx, dmg, pIdx);
        triggerF05Audit(state, victimIdx, pIdx);
      } else if (fallbackTarget) {
        if (card.effect === 'VHS_REWIND' && fallbackTarget.upgrades.length > 0) {
          const [u] = fallbackTarget.upgrades.splice(0, 1);
          fallbackTarget.hand.push(u);
        }
        queueDamage(state, fallbackTarget.idx, dmg, pIdx);
        triggerF05Audit(state, fallbackTarget.idx, pIdx);
      }
      break;
    }
    case 'TRASH_CONFISCATE': {
      if (fallbackTarget) {
        let stolen = false;
        for (const b of state.bases) {
          const ce = b.crews.find(x => x.ownerIdx === fallbackTarget.idx && x.upgrades.length > 0);
          if (ce) {
            const [u] = ce.upgrades.splice(0, 1);
            attachUpgradeToTarget(state, pIdx, u);
            stolen = true;
            break;
          }
        }
        if (!stolen && fallbackTarget.upgrades.length > 0) {
          const [u] = fallbackTarget.upgrades.splice(0, 1);
          attachUpgradeToTarget(state, pIdx, u);
          stolen = true;
        }
        if (!stolen) {
          for (const b of state.bases) {
            const ce = b.crews.find(x => x.ownerIdx === fallbackTarget.idx && !x.card.isBoss);
            if (ce) {
              discardCrewEntry(state, ce, b.slot, { skipTriggers: true, stolenByIdx: pIdx });
              stolen = true;
              break;
            }
          }
        }
        if (!stolen) queueDamage(state, fallbackTarget.idx, 3, pIdx);
        healPlayer(state, pIdx, 2);
        triggerF05Audit(state, fallbackTarget.idx, pIdx);
      }
      break;
    }
    case 'TRASH_DUMPSTER': {
      if (fallbackTarget) {
        queueDamage(state, fallbackTarget.idx, 3, pIdx);
        triggerF05Audit(state, fallbackTarget.idx, pIdx);
      }
      for (const r of rivals) {
        if (!fallbackTarget || r.idx !== fallbackTarget.idx) queueDamage(state, r.idx, 1, pIdx);
      }
      break;
    }
    case 'PIGEON_SPLASH': {
      if (fallbackTarget) {
        queueDamage(state, fallbackTarget.idx, 2, pIdx);
        if (!fallbackTarget.eliminated) {
          attachCurseToTarget(state, pIdx, { id: 'SYN_SPLASH', name: 'Windshield Curse', type: 'Curse', attachTarget: 'PLAYER', effect: 'CURSE_PLAYER_BURN_1', synthetic: true }, fallbackTarget.idx);
        }
      }
      break;
    }
    case 'DRAW2_HEAL2':
      drawFromSharedDeck(state, pIdx, 2, rng);
      healPlayer(state, pIdx, 2);
      break;
    case 'DRAW2_HEAL1':
      drawFromSharedDeck(state, pIdx, 2, rng);
      healPlayer(state, pIdx, 1);
      break;
    case 'ACT_MELTDOWN':
      for (const r of rivals) queueDamage(state, r.idx, 3, pIdx);
      break;
    case 'ACT_AUDIT_HELL': {
      if (fallbackTarget) {
        let stolenUpg = null;
        if (fallbackTarget.upgrades.length > 0) {
          stolenUpg = fallbackTarget.upgrades.splice(0, 1)[0];
        } else {
          for (const b of state.bases) {
            const ce = b.crews.find(x => x.ownerIdx === fallbackTarget.idx && x.upgrades.length > 0);
            if (ce) { stolenUpg = ce.upgrades.splice(0, 1)[0]; break; }
          }
        }
        if (stolenUpg) attachUpgradeToTarget(state, pIdx, stolenUpg);
        queueDamage(state, fallbackTarget.idx, 3, pIdx);
        triggerF05Audit(state, fallbackTarget.idx, pIdx);
      }
      break;
    }
    case 'ACT_TAKEOVER': {
      let targetEntry = null;
      let targetBaseSlot = baseSlot;
      if (actionData.targetCrewUid && state.bases[baseSlot]) {
        targetEntry = state.bases[baseSlot].crews.find(ce => ce.uid === actionData.targetCrewUid && ce.ownerIdx !== pIdx && !ce.card.isBoss);
      }
      if (!targetEntry && fallbackTarget) {
        for (const b of state.bases) {
          const found = b.crews.find(ce => ce.ownerIdx === fallbackTarget.idx && !ce.card.isBoss);
          if (found) { targetEntry = found; targetBaseSlot = b.slot; break; }
        }
      }
      if (targetEntry) {
        const victimIdx = targetEntry.ownerIdx;
        discardCrewEntry(state, targetEntry, targetBaseSlot, { skipTriggers: true, stolenByIdx: pIdx });
        triggerF05Audit(state, victimIdx, pIdx);
      } else if (fallbackTarget) {
        queueDamage(state, fallbackTarget.idx, 2, pIdx);
        triggerF05Audit(state, fallbackTarget.idx, pIdx);
      }
      break;
    }
    case 'ACT_PURGE_HEAL2': {
      for (const cu of p.curses.splice(0)) discardCardToPile(state, cu, cu.ownerFactionIdx ?? pIdx);
      for (const b of state.bases) {
        for (const ce of b.crews) {
          if (ce.ownerIdx === pIdx) {
            for (const cu of ce.curses.splice(0)) discardCardToPile(state, cu, cu.ownerFactionIdx ?? pIdx);
          }
        }
      }
      healPlayer(state, pIdx, 2);
      break;
    }
    case 'ACT_BURN_3':
      if (fallbackTarget) {
        queueDamage(state, fallbackTarget.idx, 3, pIdx);
        triggerF05Audit(state, fallbackTarget.idx, pIdx);
      }
      break;
  }

  discardCardToPile(state, card, pIdx);
}

function executeBreakBase(state, baseSlot, rng) {
  const base = state.bases[baseSlot];
  if (!base || state.finished) return;

  state._stepBuffer = [];
  const winnerIdx = getBaseLeader(state, baseSlot, { activePlayerWinsTie: true });
  state.baseBreaks++;
  state.lastBrokenBaseName = base.name;

  if (winnerIdx < 0) {
    // Unbroken tie -> no winner, all living players take 2 HP splash
    const splash = CORE_RULES.hp.baseBreakTieSplash ?? 2;
    state.log.push(`  [BASE BREAK TIE] ${base.name} tied! All factions take ${splash} HP Rift Splash!`);
    for (const lp of livingPlayers(state)) {
      queueDamage(state, lp.idx, splash, -1);
    }
  } else {
    const winner = state.players[winnerIdx];
    const extraF02 = winner.faction.id === 'F02' ? 1 : 0;
    const blast = (base.blastDamage || 3) + extraF02;
    winner.stats.basesWon++;
    state.log.push(`  [BASE BREAK] ${winner.faction.tag} breaks ${base.name} and blasts rivals for ${blast} HP!`);

    const rivals = livingPlayers(state).filter(r => r.idx !== winnerIdx);
    for (const r of rivals) {
      queueDamage(state, r.idx, blast, winnerIdx);
    }

    if (base.effectType === 'BREAK' && !winner.eliminated) {
      switch (base.effect) {
        case 'BASE_BREAK_DRAW_2':
          drawFromSharedDeck(state, winnerIdx, 2, rng);
          break;
        case 'BASE_BREAK_SPLASH_ALL_2':
          for (const lp of livingPlayers(state)) queueDamage(state, lp.idx, 2, winnerIdx);
          break;
        case 'BASE_BREAK_BURN_1':
          for (const r of rivals) queueDamage(state, r.idx, 1, winnerIdx);
          break;
        case 'BASE_BREAK_BOUNCE_OTHER': {
          const otherSlot = baseSlot === 0 ? 1 : 0;
          const otherBase = state.bases[otherSlot];
          const rivalCrew = otherBase?.crews.find(ce => ce.ownerIdx !== winnerIdx);
          if (rivalCrew) discardCrewEntry(state, rivalCrew, otherSlot, { returnToHand: true });
          break;
        }
        case 'BASE_BREAK_PURGE_HEAL_2':
          for (const cu of winner.curses.splice(0)) discardCardToPile(state, cu, cu.ownerFactionIdx ?? winnerIdx);
          for (const b of state.bases) {
            for (const ce of b.crews) {
              if (ce.ownerIdx === winnerIdx) {
                for (const cu of ce.curses.splice(0)) discardCardToPile(state, cu, cu.ownerFactionIdx ?? winnerIdx);
              }
            }
          }
          healPlayer(state, winnerIdx, 2);
          break;
        case 'BASE_BREAK_SNIPE_2': {
          const top = rivals.slice().sort((a, b) => b.hp - a.hp)[0];
          if (top) queueDamage(state, top.idx, 2, winnerIdx);
          break;
        }
      }
    }
  }

  state._stepBuffer.push({ kind: 'BASE_BREAK_CLEANUP', baseSlot });
  const steps = state._stepBuffer;
  state._stepBuffer = null;
  state.pendingQueue.unshift(...steps);
}

function cleanupAndReplaceBase(state, baseSlot, rng) {
  const base = state.bases[baseSlot];
  if (!base || state.finished) return;
  for (const ce of base.crews.slice()) {
    discardCrewEntry(state, ce, baseSlot);
  }
  const { crews, slot, _breakPending, ...plainSector } = base;
  state.baseDiscard.push(plainSector);
  if (state.baseDeck.length === 0 && state.baseDiscard.length > 0) {
    state.baseDeck = shuffle(state.baseDiscard, rng);
    state.baseDiscard = [];
  }
  if (state.baseDeck.length > 0) {
    const nextSec = state.baseDeck.shift();
    state.bases[baseSlot] = { ...nextSec, slot: baseSlot, crews: [] };
    state.log.push(`  [NEW BASE] ${nextSec.name} enters Slot ${baseSlot + 1} (Breakpoint: ${nextSec.breakpoint}, Blast: ${nextSec.blastDamage})`);
  }
}

function processQueue(state, rng) {
  let guard = 0;
  while (!state.finished && state.phase !== 'REACTION' && state.pendingQueue.length > 0 && guard < 60) {
    guard++;
    const step = state.pendingQueue.shift();
    if (!step) continue;

    if (step.kind === 'DAMAGE') {
      const target = state.players[step.targetIdx];
      if (!target || target.eliminated || step.amount <= 0) continue;
      if (getTakeDamageSpecials(state, step.targetIdx).length > 0) {
        const topItem = {
          kind: 'DAMAGE',
          playerIdx: step.sourceIdx,
          targetIdx: step.targetIdx,
          amount: step.amount,
          isCurse: step.isCurse,
          cancelled: false
        };
        const queue = [step.targetIdx];
        state.pendingReaction = {
          kind: 'TAKE_DAMAGE',
          baseSlot: -1,
          sourceIdx: step.sourceIdx,
          stack: [topItem],
          respondersQueue: queue
        };
        state.phase = 'REACTION';
        return;
      }
      applyDamageImmediate(state, step.targetIdx, step.amount, step.sourceIdx, { isCurse: step.isCurse });
      if (checkGameEnd(state)) return;
      continue;
    }

    if (step.kind === 'BASE_BREAK_CLEANUP') {
      cleanupAndReplaceBase(state, step.baseSlot, rng);
      if (checkGameEnd(state)) return;
      continue;
    }

    if (step.kind === 'CHECK_BASE_BREAKS') {
      const breakingBase = state.bases.find(b => !b._breakPending && getBaseTotalPower(state, b.slot) >= b.breakpoint);
      if (breakingBase) {
        breakingBase._breakPending = true;
        // Re-check for additional base breaks after this one completes
        state.pendingQueue.unshift({ kind: 'CHECK_BASE_BREAKS' });

        const topItem = {
          kind: 'BASE_BREAK',
          baseSlot: breakingBase.slot,
          playerIdx: state.turnPlayer,
          cancelled: false
        };
        const queue = buildRespondersQueue(state, state.turnPlayer, topItem, 'BEFORE_BASE_BREAKS', true);
        if (queue.length > 0) {
          state.pendingReaction = {
            kind: 'BEFORE_BASE_BREAKS',
            baseSlot: breakingBase.slot,
            sourceIdx: state.turnPlayer,
            stack: [topItem],
            respondersQueue: queue
          };
          state.phase = 'REACTION';
          return;
        }
        executeBreakBase(state, breakingBase.slot, rng);
      }
      continue;
    }

    if (step.kind === 'AFTER_PLAY') {
      const p = state.players[step.playerIdx];
      if (!p || p.eliminated) {
        advanceToNextTurn(state, rng);
        return;
      }
      if (p.playedCrewThisTurn && p.playedNonCrewThisTurn) {
        finishTurnDraw(state, p.idx, rng);
        return;
      }
      state.phase = 'PLAY';
      return;
    }

    if (step.kind === 'START_TURN_CONTINUE') {
      const p = state.players[step.playerIdx];
      if (!p || p.eliminated) {
        advanceToNextTurn(state, rng);
        return;
      }
      state.phase = 'PLAY';
      return;
    }
  }
}

export function createGameState({
  factionIds = ['F01', 'F02', 'F03', 'F04'],
  pack = 'MIXED',
  seed = Date.now(),
  personas = null,
  factionsData = DEFAULT_FACTIONS,
  sharedCardsData = DEFAULT_SHARED_CARDS,
  sectorsData = DEFAULT_SECTORS
} = {}) {
  const rng = mulberry32(seed);
  const fMap = new Map(factionsData.map(f => [f.id, f]));
  let seq = 1;

  let basePool = sectorsData.filter(s => pack === 'MIXED' || s.pack === pack);
  if (basePool.length < 4) basePool = sectorsData.slice();
  basePool = shuffle(basePool.map(s => structuredClone(s)), rng);
  const base0 = { ...basePool.shift(), slot: 0, crews: [] };
  const base1 = { ...basePool.shift(), slot: 1, crews: [] };

  const sharedDeck = [];
  for (const sc of sharedCardsData) {
    const qty = Number(sc.qty) || 1;
    for (let q = 0; q < qty; q++) {
      sharedDeck.push({ ...structuredClone(sc), uid: `SH${seq++}`, deckSource: 'shared' });
    }
  }
  const shuffledShared = shuffle(sharedDeck, rng);

  const players = factionIds.map((fid, idx) => {
    const f = structuredClone(fMap.get(fid) || factionsData[idx % factionsData.length]);
    const personaId = (personas && personas[idx] && AI_PERSONAS[personas[idx]]) ? personas[idx] : 'BALANCED';
    const fDeck = [];
    for (const fc of (f.deck || [])) {
      const qty = Number(fc.qty) || 1;
      for (let q = 0; q < qty; q++) {
        fDeck.push({ ...structuredClone(fc), uid: `FC${seq++}`, deckSource: 'faction', ownerFactionId: f.id });
      }
    }
    const hpDelta = CORE_RULES.seatEquity?.startingHpDeltaBySeat?.[idx] || 0;
    return {
      idx,
      faction: f,
      persona: personaId,
      hp: Math.min(CORE_RULES.hp.max, Math.max(1, CORE_RULES.hp.starting + hpDelta)),
      eliminated: false,
      hand: [],
      upgrades: [],
      curses: [],
      factionDeck: shuffle(fDeck, rng),
      factionDiscard: [],
      playedCrewThisTurn: false,
      playedNonCrewThisTurn: false,
      tempCurseIgnoreUsed: false,
      f01KnockTriggered: false,
      vhsStaticTriggered: false,
      s01CurseUsed: false,
      whiskersUsed: false,
      stats: {
        damageDealt: 0,
        healingDone: 0,
        basesWon: 0,
        nopesPlayed: 0,
        cardsPlayed: [],
        eliminationsScored: 0
      }
    };
  });

  const state = {
    seed,
    round: 1,
    turnPlayer: 0,
    phase: 'START_TURN',
    bases: [base0, base1],
    baseDeck: basePool,
    baseDiscard: [],
    sharedDeck: shuffledShared,
    sharedDiscard: [],
    baseBreaks: 0,
    lastBrokenBaseName: '',
    totalNopes: 0,
    totalActions: 0,
    cardSeq: seq,
    finished: false,
    winnerIdx: -1,
    pendingReaction: null,
    pendingQueue: [],
    players,
    log: []
  };

  players.forEach((p, idx) => {
    const startHand = CORE_RULES.seatEquity?.startingHandBySeat?.[idx] ?? CORE_RULES.board.startingHandSize;
    const facCount = Math.min(2, startHand);
    const shCount = Math.max(0, startHand - facCount);
    drawFromFactionDeck(state, idx, facCount, rng);
    drawFromSharedDeck(state, idx, shCount, rng);
  });

  state.log.push(`=== RIFT RAGE V3 START (${players.map(p => p.faction.tag).join(' vs ')}) | Bases: ${base0.name} & ${base1.name} ===`);
  return { state, rng };
}

export function startTurn(state, rng) {
  if (state.finished) return;
  let p = state.players[state.turnPlayer];
  if (!p || p.eliminated) {
    state.turnPlayer = nextLivingIdx(state, state.turnPlayer);
    p = state.players[state.turnPlayer];
  }
  p.playedCrewThisTurn = false;
  p.playedNonCrewThisTurn = false;
  p.tempCurseIgnoreUsed = false;
  p.f01KnockTriggered = false;
  p.vhsStaticTriggered = false;
  p.s01CurseUsed = false;

  // Sudden-death Rift escalation if exceeding safety cap
  if (state.round > (CORE_RULES.safety?.maxRoundsSafetyCap || 30)) {
    for (const lp of livingPlayers(state)) applyDamageImmediate(state, lp.idx, 3, -1);
    if (checkGameEnd(state)) return;
  }

  // 1. Trigger Player Upgrades
  for (const u of p.upgrades.slice()) {
    if (u.effect === 'UPG_PLAYER_HEAL_1' || u.effect === 'UPG_HEAL_1') {
      healPlayer(state, p.idx, 1);
    }
  }

  // 2. Trigger Enemy Curses on Player & Crew
  for (const cu of p.curses.slice()) {
    if (p.eliminated) break;
    if (cu.effect === 'CURSE_PLAYER_BURN_1') {
      queueDamage(state, p.idx, 1, cu.ownerFactionIdx ?? -1, { isCurse: true });
    } else if (cu.effect === 'CURSE_POTATO_2') {
      queueDamage(state, p.idx, 2, cu.ownerFactionIdx ?? -1, { isCurse: true });
      const ci = p.curses.indexOf(cu);
      if (ci >= 0) {
        p.curses.splice(ci, 1);
        discardCardToPile(state, cu, cu.ownerFactionIdx ?? p.idx);
      }
    }
  }

  for (const base of state.bases) {
    for (const ce of base.crews) {
      if (ce.ownerIdx !== p.idx || p.eliminated) continue;
      for (const cu of ce.curses) {
        if (cu.effect === 'CURSE_CREW_2_BURN_1' || cu.effect === 'CURSE_CREW_1_BURN_1' || cu.effect === 'CURSE_CREW_3_BURN_1') {
          queueDamage(state, p.idx, 1, cu.ownerFactionIdx ?? -1, { isCurse: true });
        }
      }
    }
  }

  // 3. Base Control: for each Active Base player strictly controls (F06 wins ties), deal 1 HP to all living rivals + Base Ongoing leader perk
  for (const base of state.bases) {
    if (p.eliminated || state.finished) break;
    const leaderIdx = getBaseLeader(state, base.slot);
    if (leaderIdx === p.idx) {
      state.log.push(`  [BASE CONTROL] ${p.faction.tag} controls ${base.name} (1 HP to rivals)`);
      for (const r of livingPlayers(state)) {
        if (r.idx !== p.idx) queueDamage(state, r.idx, 1, p.idx);
      }
      if (base.effectType === 'ONGOING') {
        if (base.effect === 'BASE_LEADER_HEAL_1') healPlayer(state, p.idx, 1);
        else if (base.effect === 'BASE_LEADER_DRAW_1') drawFromSharedDeck(state, p.idx, 1, rng);
        else if (base.effect === 'BASE_LEADER_PING_1') {
          const top = livingPlayers(state).filter(r => r.idx !== p.idx).sort((a, b) => b.hp - a.hp)[0];
          if (top) queueDamage(state, top.idx, 1, p.idx);
        }
      }
    }
  }

  state.pendingQueue.push({ kind: 'START_TURN_CONTINUE', playerIdx: p.idx });
  processQueue(state, rng);
}

export function advanceToNextTurn(state, rng) {
  if (checkGameEnd(state)) return;
  const prev = state.turnPlayer;
  const next = nextLivingIdx(state, prev);
  if (next <= prev) state.round++;
  state.turnPlayer = next;
  state.phase = 'START_TURN';
}

function finishTurnDraw(state, pIdx, rng) {
  if (checkGameEnd(state)) return;
  const p = state.players[pIdx];
  if (p && !p.eliminated) {
    drawFromFactionDeck(state, pIdx, CORE_RULES.board.drawPerTurn?.faction ?? 1, rng);
    drawFromSharedDeck(state, pIdx, CORE_RULES.board.drawPerTurn?.shared ?? 1, rng);
    if (p.hand.length > CORE_RULES.board.handLimit) {
      state.phase = 'DISCARD';
      return;
    }
  }
  advanceToNextTurn(state, rng);
}

function getActionTargetKind(card) {
  if (!card) return 'NONE';
  if (card.type === 'Action') {
    const rivalTarget = ['JANUSZ_ZARZAD', 'BABCIA_GUILT', 'TRASH_CONFISCATE', 'TRASH_DUMPSTER', 'PIGEON_SPLASH', 'ACT_AUDIT_HELL', 'ACT_BURN_3'];
    if (rivalTarget.includes(card.effect)) return 'RIVAL';
    const crewTarget = ['VHS_REWIND', 'ACT_YEET', 'ACT_TAKEOVER'];
    if (crewTarget.includes(card.effect)) return 'RIVAL_CREW';
  }
  return 'NONE';
}

export function getLegalActions(state, pIdx) {
  if (state.finished) return [];
  const p = state.players[pIdx];
  if (!p || p.eliminated) return [];

  if (state.phase === 'REACTION' && state.pendingReaction) {
    const pr = state.pendingReaction;
    if (pr.respondersQueue[0] !== pIdx) return [];
    const top = pr.stack[pr.stack.length - 1];
    const actions = [{ type: 'PASS_REACTION', label: 'Pass (Do not react)' }];
    const rivals = livingPlayers(state).filter(r => r.idx !== pIdx);

    p.hand.forEach((c, hi) => {
      if (!canSpecialReactTo(c, top, pr.kind, pIdx)) return;

      if (c.effect === 'SPEC_HIJACK') {
        const rootCard = top.card;
        const tKind = getActionTargetKind(rootCard);
        if (tKind === 'RIVAL') {
          for (const r of rivals) {
            actions.push({
              type: 'PLAY_SPECIAL', handIdx: hi, cardId: c.id, cardName: c.name, redirectTargetIdx: r.idx,
              label: `${c.name} -> Hijack ${rootCard.name} onto ${r.faction.tag}`
            });
          }
        } else if (tKind === 'RIVAL_CREW') {
          let added = false;
          for (const b of state.bases) {
            for (const ce of b.crews) {
              if (ce.ownerIdx === pIdx) continue;
              if (rootCard.effect === 'ACT_TAKEOVER' && ce.card.isBoss) continue;
              added = true;
              actions.push({
                type: 'PLAY_SPECIAL', handIdx: hi, cardId: c.id, cardName: c.name,
                redirectTargetIdx: ce.ownerIdx, redirectBaseIdx: b.slot, redirectCrewUid: ce.uid,
                label: `${c.name} -> Hijack ${rootCard.name} onto ${ce.card.name}`
              });
            }
          }
          if (!added) {
            for (const r of rivals) {
              actions.push({
                type: 'PLAY_SPECIAL', handIdx: hi, cardId: c.id, cardName: c.name, redirectTargetIdx: r.idx,
                label: `${c.name} -> Hijack ${rootCard.name} onto ${r.faction.tag}`
              });
            }
          }
        } else {
          actions.push({
            type: 'PLAY_SPECIAL', handIdx: hi, cardId: c.id, cardName: c.name, redirectTargetIdx: -1,
            label: `${c.name} -> Hijack ${rootCard.name} for yourself!`
          });
        }
      } else if (c.effect === 'SPEC_VHS_FREEZE') {
        const base = state.bases[pr.baseSlot];
        for (const ce of (base?.crews || [])) {
          if (ce.ownerIdx !== pIdx) {
            actions.push({
              type: 'PLAY_SPECIAL', handIdx: hi, cardId: c.id, cardName: c.name,
              targetBaseIdx: pr.baseSlot, targetCrewUid: ce.uid, targetIdx: ce.ownerIdx,
              label: `${c.name} -> Bounce ${ce.card.name} (${state.players[ce.ownerIdx].faction.tag}) & draw 1`
            });
          }
        }
      } else if (c.effect === 'SPEC_CAT_ZOOMIES') {
        const otherSlot = pr.baseSlot === 0 ? 1 : 0;
        const otherCrews = state.bases[otherSlot]?.crews.filter(ce => ce.ownerIdx === pIdx) || [];
        const hereCrews = state.bases[pr.baseSlot]?.crews.filter(ce => ce.ownerIdx === pIdx) || [];
        for (const ce of otherCrews) {
          actions.push({
            type: 'PLAY_SPECIAL', handIdx: hi, cardId: c.id, cardName: c.name,
            targetBaseIdx: pr.baseSlot, targetCrewUid: ce.uid, fromBaseIdx: otherSlot,
            label: `${c.name} -> Move ${ce.card.name} here (+2 PWR)`
          });
        }
        if (otherCrews.length === 0) {
          for (const ce of hereCrews) {
            actions.push({
              type: 'PLAY_SPECIAL', handIdx: hi, cardId: c.id, cardName: c.name,
              targetBaseIdx: pr.baseSlot, targetCrewUid: ce.uid, fromBaseIdx: pr.baseSlot,
              label: `${c.name} -> Boost ${ce.card.name} (+2 PWR)`
            });
          }
          if (hereCrews.length === 0) {
            actions.push({
              type: 'PLAY_SPECIAL', handIdx: hi, cardId: c.id, cardName: c.name,
              targetBaseIdx: pr.baseSlot,
              label: `${c.name} -> Deploy 2-PWR Zoomies surge here`
            });
          }
        }
      } else {
        actions.push({
          type: 'PLAY_SPECIAL', handIdx: hi, cardId: c.id, cardName: c.name,
          label: `${c.name}: ${c.rules}`
        });
      }
    });

    return actions;
  }

  if (state.turnPlayer !== pIdx) return [];

  if (state.phase === 'DISCARD') {
    return p.hand.map((c, hi) => ({
      type: 'DISCARD_CARD', handIdx: hi, cardId: c.id, cardName: c.name,
      label: `Discard ${c.name} (${c.type})`
    }));
  }

  if (state.phase === 'PLAY') {
    const actions = [];
    const rivals = livingPlayers(state).filter(r => r.idx !== pIdx);

    if (!p.playedCrewThisTurn && !p.playedNonCrewThisTurn) {
      actions.push({ type: 'PASS_DRAW', label: 'Pass Play Phase & Draw +1 Nice & Nasty' });
    } else {
      actions.push({ type: 'END_PLAY', label: 'End Play Phase & Draw 2' });
    }

    p.hand.forEach((c, hi) => {
      if (c.type === 'Special') return;

      if (c.type === 'Crew') {
        if (p.playedCrewThisTurn) return;
        for (const base of state.bases) {
          actions.push({
            type: 'PLAY_CARD', handIdx: hi, cardId: c.id, cardName: c.name,
            targetBaseIdx: base.slot, targetIdx: -1,
            label: `Deploy ${c.name} (${c.power ?? c.atk ?? 0} PWR) -> ${base.name}`
          });
        }
        return;
      }

      if (p.playedNonCrewThisTurn) return;

      if (c.type === 'Upgrade') {
        if (c.attachTarget === 'CREW') {
          for (const b of state.bases) {
            for (const ce of b.crews) {
              if (ce.ownerIdx === pIdx) {
                actions.push({
                  type: 'PLAY_CARD', handIdx: hi, cardId: c.id, cardName: c.name,
                  targetIdx: pIdx, targetBaseIdx: b.slot, targetCrewUid: ce.uid,
                  label: `Attach ${c.name} [Upgrade] -> ${ce.card.name} (${b.name})`
                });
              }
            }
          }
        } else {
          actions.push({
            type: 'PLAY_CARD', handIdx: hi, cardId: c.id, cardName: c.name,
            targetIdx: pIdx,
            label: `Equip ${c.name} [Upgrade]`
          });
        }
        return;
      }

      if (c.type === 'Curse') {
        if (c.attachTarget === 'CREW') {
          for (const b of state.bases) {
            for (const ce of b.crews) {
              if (ce.ownerIdx !== pIdx) {
                actions.push({
                  type: 'PLAY_CARD', handIdx: hi, cardId: c.id, cardName: c.name,
                  targetIdx: ce.ownerIdx, targetBaseIdx: b.slot, targetCrewUid: ce.uid,
                  label: `Curse ${ce.card.name} (${state.players[ce.ownerIdx].faction.tag}) with ${c.name}`
                });
              }
            }
          }
        } else {
          for (const r of rivals) {
            if (r.curses.length >= CORE_RULES.board.maxCursesPerPlayer && rivals.some(x => x.curses.length < CORE_RULES.board.maxCursesPerPlayer)) {
              continue;
            }
            actions.push({
              type: 'PLAY_CARD', handIdx: hi, cardId: c.id, cardName: c.name,
              targetIdx: r.idx,
              label: `Curse ${r.faction.tag} with ${c.name}`
            });
          }
        }
        return;
      }

      // Action
      const tKind = getActionTargetKind(c);
      if (tKind === 'RIVAL') {
        for (const r of rivals) {
          actions.push({
            type: 'PLAY_CARD', handIdx: hi, cardId: c.id, cardName: c.name,
            targetIdx: r.idx,
            label: `Play ${c.name} [Action] -> ${r.faction.tag}`
          });
        }
      } else if (tKind === 'RIVAL_CREW') {
        let added = false;
        for (const b of state.bases) {
          for (const ce of b.crews) {
            if (ce.ownerIdx === pIdx) continue;
            if (c.effect === 'ACT_TAKEOVER' && ce.card.isBoss) continue;
            added = true;
            actions.push({
              type: 'PLAY_CARD', handIdx: hi, cardId: c.id, cardName: c.name,
              targetIdx: ce.ownerIdx, targetBaseIdx: b.slot, targetCrewUid: ce.uid,
              label: `Play ${c.name} [Action] -> ${ce.card.name} (${state.players[ce.ownerIdx].faction.tag})`
            });
          }
        }
        if (!added && c.effect !== 'ACT_YEET') {
          for (const r of rivals) {
            actions.push({
              type: 'PLAY_CARD', handIdx: hi, cardId: c.id, cardName: c.name,
              targetIdx: r.idx,
              label: `Play ${c.name} [Action] -> ${r.faction.tag}`
            });
          }
        }
      } else {
        actions.push({
          type: 'PLAY_CARD', handIdx: hi, cardId: c.id, cardName: c.name,
          targetIdx: -1,
          label: `Play ${c.name} [Action]`
        });
      }
    });

    return actions;
  }

  return [];
}

export function resolveReactionStep(state, rng) {
  const pr = state.pendingReaction;
  if (!pr) return;

  // LIFO resolution for all Special items above stack[0]
  for (let i = pr.stack.length - 1; i >= 1; i--) {
    const item = pr.stack[i];
    const below = pr.stack[i - 1];
    if (!item.cancelled && item.card) {
      const eff = item.card.effect;
      const actor = state.players[item.playerIdx];

      if (eff === 'SPEC_HIJACK') {
        if (below.kind === 'PLAY_CARD' && below.card?.type === 'Action') {
          below.playerIdx = item.playerIdx;
          if (item.targetIdx !== undefined) below.targetIdx = item.targetIdx;
          if (item.targetBaseIdx !== undefined) below.targetBaseIdx = item.targetBaseIdx;
          if (item.targetCrewUid !== undefined) below.targetCrewUid = item.targetCrewUid;
          state.log.push(`  [HIJACK!] ${actor.faction.tag} hijacks ${below.card.name}!`);
        }
      } else if (eff === 'SPEC_CAT_ZOOMIES') {
        const bSlot = item.targetBaseIdx ?? pr.baseSlot;
        const targetBase = state.bases[bSlot];
        if (targetBase && !actor.eliminated) {
          let moved = false;
          if (item.targetCrewUid && item.fromBaseIdx !== undefined) {
            const fromBase = state.bases[item.fromBaseIdx];
            const ci = fromBase ? fromBase.crews.findIndex(ce => ce.uid === item.targetCrewUid && ce.ownerIdx === item.playerIdx) : -1;
            if (ci >= 0) {
              const ce = fromBase.crews[ci];
              if (item.fromBaseIdx !== bSlot) {
                fromBase.crews.splice(ci, 1);
                targetBase.crews.push(ce);
              }
              ce.tempPowerBonus = (ce.tempPowerBonus || 0) + 2;
              moved = true;
              state.log.push(`  [3 AM Zoomies] ${actor.faction.tag} surges ${ce.card.name} (+2 PWR) onto ${targetBase.name}!`);
            }
          }
          if (!moved) {
            const synCrew = { id: 'SYN_ZOOMIES', name: 'Zoomies Ambush', type: 'Crew', power: 2, atk: 2, effect: 'NONE', synthetic: true };
            deployCrewToBase(state, item.playerIdx, synCrew, bSlot, rng);
          }
        }
      } else if (eff === 'SPEC_VHS_FREEZE') {
        const bSlot = item.targetBaseIdx ?? pr.baseSlot;
        const base = state.bases[bSlot];
        const ce = base?.crews.find(x => x.uid === item.targetCrewUid && x.ownerIdx !== item.playerIdx)
          || base?.crews.find(x => x.ownerIdx !== item.playerIdx);
        if (ce) {
          const victimIdx = ce.ownerIdx;
          discardCrewEntry(state, ce, bSlot, { returnToHand: true });
          state.log.push(`  [Freeze Frame] ${actor.faction.tag} bounces ${ce.card.name} off ${base.name}!`);
          applyDamageImmediate(state, victimIdx, 2, item.playerIdx);
        }
        if (!actor.eliminated) drawFromSharedDeck(state, item.playerIdx, 1, rng);
      } else if (eff === 'SPEC_AMBUSH') {
        const bSlot = pr.baseSlot;
        const synCrew = { id: 'SYN_AMBUSH', name: 'Ambush Drop', type: 'Crew', power: 3, atk: 3, effect: 'NONE', synthetic: true };
        deployCrewToBase(state, item.playerIdx, synCrew, bSlot, rng);
      } else if (eff === 'SPEC_PREVENT_HEAL_2' || eff === 'SPEC_PREVENT_HEAL_1') {
        below.cancelled = true;
        const hAmt = eff === 'SPEC_PREVENT_HEAL_1' ? 1 : 2;
        healPlayer(state, item.playerIdx, hAmt);
        state.log.push(`  [${item.card.name}] ${actor.faction.tag} prevents ${below.amount} damage and heals ${hAmt} HP!`);
      } else if (eff === 'SPEC_UNO_REVERSE') {
        below.cancelled = true;
        const reflectTarget = (below.playerIdx >= 0 && below.playerIdx !== item.playerIdx && !state.players[below.playerIdx]?.eliminated)
          ? state.players[below.playerIdx]
          : livingPlayers(state).filter(r => r.idx !== item.playerIdx).sort((a, b) => b.hp - a.hp)[0];
        if (reflectTarget) {
          state.log.push(`  [Uno Reverse!] ${actor.faction.tag} reflects ${below.amount} HP to ${reflectTarget.faction.tag}!`);
          applyDamageImmediate(state, reflectTarget.idx, below.amount, item.playerIdx);
        }
      } else {
        // Cancel / NOPE variants
        below.cancelled = true;
        state.log.push(`  [${item.card.name}] ${actor.faction.tag} cancels ${below.card ? below.card.name : below.kind}!`);
        if (eff === 'SPEC_NOPE_BURN_2') {
          applyDamageImmediate(state, below.playerIdx, 2, item.playerIdx);
        } else if (eff === 'SPEC_NOPE_SHRED') {
          let shredded = false;
          const victim = state.players[below.playerIdx];
          if (victim && !victim.eliminated && victim.upgrades.length > 0) {
            const [u] = victim.upgrades.splice(0, 1);
            discardCardToPile(state, u, victim.idx);
            shredded = true;
          } else if (victim && !victim.eliminated) {
            for (const b of state.bases) {
              const ce = b.crews.find(x => x.ownerIdx === victim.idx && x.upgrades.length > 0);
              if (ce) {
                const [u] = ce.upgrades.splice(0, 1);
                discardCardToPile(state, u, victim.idx);
                shredded = true;
                break;
              }
            }
          }
          if (!shredded && victim && !victim.eliminated) {
            applyDamageImmediate(state, victim.idx, 2, item.playerIdx);
          }
        }
      }
    }
    discardCardToPile(state, item.card, item.playerIdx);
  }

  const root = pr.stack[0];
  const kind = pr.kind;
  state.pendingReaction = null;

  if (kind === 'PLAY_CARD') {
    if (!root.cancelled) {
      state._stepBuffer = [];
      resolvePlayedCardEffect(state, root.playerIdx, root.card, root, rng);
      const steps = state._stepBuffer;
      state._stepBuffer = null;
      if (steps.length) state.pendingQueue.unshift(...steps);
    } else {
      discardCardToPile(state, root.card, root.origPlayerIdx ?? root.playerIdx);
    }
  } else if (kind === 'BEFORE_BASE_BREAKS') {
    executeBreakBase(state, root.baseSlot, rng);
  } else if (kind === 'TAKE_DAMAGE') {
    if (!root.cancelled) {
      applyDamageImmediate(state, root.targetIdx, root.amount, root.playerIdx, { isCurse: root.isCurse });
    }
  }

  if (checkGameEnd(state)) return;

  // Transition out of REACTION before draining pendingQueue
  state.phase = 'PLAY';
  processQueue(state, rng);
}

export function applyAction(state, pIdx, action, rng) {
  if (state.finished) return state;
  state.totalActions++;
  const p = state.players[pIdx];

  if (action.type === 'PASS_REACTION') {
    const pr = state.pendingReaction;
    if (pr && pr.respondersQueue[0] === pIdx) {
      pr.respondersQueue.shift();
      if (pr.respondersQueue.length === 0) resolveReactionStep(state, rng);
    }
    return state;
  }

  if (action.type === 'PLAY_SPECIAL') {
    const pr = state.pendingReaction;
    if (!pr || pr.respondersQueue[0] !== pIdx) return state;
    const [card] = p.hand.splice(action.handIdx, 1);
    p.stats.cardsPlayed.push(card.name);
    if (card.trigger === 'ANY_CARD' || card.trigger === 'ACTION_PLAYED' || card.trigger === 'SPECIAL_PLAYED') {
      p.stats.nopesPlayed++;
      state.totalNopes++;
    }
    const newItem = {
      kind: 'SPECIAL',
      playerIdx: pIdx,
      card,
      targetIdx: action.redirectTargetIdx ?? action.targetIdx ?? -1,
      targetBaseIdx: action.redirectBaseIdx ?? action.targetBaseIdx ?? -1,
      targetCrewUid: action.redirectCrewUid ?? action.targetCrewUid ?? '',
      fromBaseIdx: action.fromBaseIdx,
      cancelled: false
    };
    pr.stack.push(newItem);

    if (card.uncancellable) {
      pr.respondersQueue = [];
      resolveReactionStep(state, rng);
    } else {
      pr.respondersQueue = buildRespondersQueue(state, pIdx, newItem, pr.kind, false);
      if (pr.respondersQueue.length === 0) resolveReactionStep(state, rng);
    }
    return state;
  }

  if (action.type === 'PASS_DRAW') {
    state.log.push(`  ${p.faction.tag} passes Play phase (+1 Nice & Nasty)`);
    drawFromSharedDeck(state, pIdx, CORE_RULES.board.passBonusSharedDraw ?? 1, rng);
    finishTurnDraw(state, pIdx, rng);
    return state;
  }

  if (action.type === 'END_PLAY') {
    finishTurnDraw(state, pIdx, rng);
    return state;
  }

  if (action.type === 'PLAY_CARD') {
    const [card] = p.hand.splice(action.handIdx, 1);
    p.stats.cardsPlayed.push(card.name);
    if (card.type === 'Crew') p.playedCrewThisTurn = true;
    else p.playedNonCrewThisTurn = true;

    state.pendingQueue.push({ kind: 'CHECK_BASE_BREAKS' });
    state.pendingQueue.push({ kind: 'AFTER_PLAY', playerIdx: pIdx });

    const rootItem = {
      kind: 'PLAY_CARD',
      playerIdx: pIdx,
      origPlayerIdx: pIdx,
      card,
      targetIdx: action.targetIdx ?? -1,
      targetBaseIdx: action.targetBaseIdx ?? -1,
      targetCrewUid: action.targetCrewUid ?? '',
      cancelled: false
    };
    const responders = buildRespondersQueue(state, pIdx, rootItem, 'PLAY_CARD', false);
    state.pendingReaction = {
      kind: 'PLAY_CARD',
      baseSlot: -1,
      sourceIdx: pIdx,
      stack: [rootItem],
      respondersQueue: responders
    };
    state.phase = 'REACTION';
    if (responders.length === 0) resolveReactionStep(state, rng);
    return state;
  }

  if (action.type === 'DISCARD_CARD') {
    const [card] = p.hand.splice(action.handIdx, 1);
    discardCardToPile(state, card, pIdx);
    if (p.hand.length <= CORE_RULES.board.handLimit) {
      advanceToNextTurn(state, rng);
    }
    return state;
  }

  return state;
}

// --- PERSONA-DRIVEN AI DECISION ENGINE ---
function scoreCardValue(state, pIdx, card, action = {}) {
  const p = state.players[pIdx];
  const w = (AI_PERSONAS[p.persona] || AI_PERSONAS.BALANCED).weights;
  let sc = 0;

  if (card.type === 'Crew') {
    const pwr = card.power ?? card.atk ?? 0;
    sc = (card.isBoss ? w.boss : w.crew) + pwr * 1.4;
    if (card.effect === 'CREW_DRAW_1') sc += 2.2;
    else if (card.effect === 'CREW_HEAL_2') sc += (p.hp <= 16 ? 3.2 : 1.8);
    else if (card.effect === 'CREW_CAPYBARA') sc += (p.hp <= 16 ? 2.4 : 1.4);
    else if (card.effect === 'CREW_MERC') sc += 1.8;

    const bSlot = action.targetBaseIdx ?? 0;
    const base = state.bases[bSlot];
    if (base) {
      const curTotal = getBaseTotalPower(state, bSlot);
      const myPwr = getBasePlayerPower(state, bSlot, pIdx);
      const afterTotal = curTotal + pwr + (base.effect === 'BASE_CREW_PLUS_1' ? 1 : 0);
      if (afterTotal >= base.breakpoint) {
        // Check if we win or tie to break
        const rivalMax = Math.max(0, ...livingPlayers(state).filter(r => r.idx !== pIdx).map(r => getBasePlayerPower(state, bSlot, r.idx)));
        const newMyPwr = myPwr + pwr + (base.effect === 'BASE_CREW_PLUS_1' ? 1 : 0);
        if (newMyPwr > rivalMax || (newMyPwr >= rivalMax && p.faction.id === 'F06') || newMyPwr === rivalMax) {
          sc += 6.5; // Big reward for breaking and winning a Base!
        } else {
          sc -= 3.5; // Don't feed a Base break to a rival!
        }
      } else {
        const leader = getBaseLeader(state, bSlot);
        if (leader !== pIdx && myPwr + pwr > Math.max(0, ...livingPlayers(state).filter(r => r.idx !== pIdx).map(r => getBasePlayerPower(state, bSlot, r.idx)))) {
          sc += 2.2; // Take Base control
        }
      }
      if (base.crews.filter(ce => ce.ownerIdx === pIdx).length >= CORE_RULES.board.maxCrew) sc -= 5.0;
    }
  } else if (card.type === 'Upgrade') {
    sc = w.upgrade + (card.boostPower || 0) * 1.6 + (p.hp <= 16 ? 2.0 : 1.0);
    if (card.effect && card.effect.includes('HEAL')) sc += 2.2;
    if (action.targetBaseIdx >= 0) {
      const b = state.bases[action.targetBaseIdx];
      if (b && getBaseTotalPower(state, b.slot) + (card.boostPower || 0) >= b.breakpoint) {
        const myPwr = getBasePlayerPower(state, b.slot, pIdx) + (card.boostPower || 0);
        const rivalMax = Math.max(0, ...livingPlayers(state).filter(r => r.idx !== pIdx).map(r => getBasePlayerPower(state, b.slot, r.idx)));
        if (myPwr >= rivalMax) sc += 5.5;
        else sc -= 3.0;
      }
    }
  } else if (card.type === 'Curse') {
    sc = w.curse + 1.8;
  } else if (card.type === 'Action') {
    sc = w.action + 1.5;
    if (card.effect === 'ACT_MELTDOWN' || card.effect === 'TRASH_DUMPSTER' || card.effect === 'VHS_LATEFEE') sc += 2.8;
    if (card.effect === 'JANUSZ_ZARZAD' || card.effect === 'TRASH_CONFISCATE' || card.effect === 'ACT_AUDIT_HELL') sc += 2.4;
    if (card.effect === 'ACT_PURGE_HEAL2') {
      const myCurses = p.curses.length + getPlayerAllCrews(state, pIdx).reduce((s, c) => s + c.curses.length, 0);
      sc += myCurses * 4.5 + (p.hp <= 15 ? 2.5 : -0.5);
    }
    if (card.effect === 'DRAW2_HEAL2' || card.effect === 'BABCIA_GUILT') {
      sc += p.hp <= 16 ? 3.5 : 2.6;
    }
  } else if (card.type === 'Special') {
    sc = 4.6 * w.specialValue;
  }

  if (card.isBomb) sc += w.bombBonus;
  return sc;
}

export function chooseAIAction(state, pIdx, legalActions, rng) {
  if (!legalActions.length) return null;
  const p = state.players[pIdx];
  const w = (AI_PERSONAS[p.persona] || AI_PERSONAS.BALANCED).weights;
  const rivals = livingPlayers(state).filter(r => r.idx !== pIdx);

  if (state.phase === 'REACTION' && state.pendingReaction) {
    const pr = state.pendingReaction;
    const top = pr.stack[pr.stack.length - 1];
    const passAction = legalActions.find(a => a.type === 'PASS_REACTION') || legalActions[0];
    const specials = legalActions.filter(a => a.type === 'PLAY_SPECIAL');
    if (!specials.length) return passAction;

    let bestSpec = specials[0];
    let bestSc = -999;

    for (const a of specials) {
      const card = p.hand[a.handIdx];
      let sc = 0;

      if (pr.kind === 'TAKE_DAMAGE') {
        const dmg = top.amount || 0;
        if (top.kind === 'DAMAGE') {
          sc = dmg * 2.4 + (p.hp <= dmg ? 12 : (p.hp <= dmg + 3 ? 6 : 0));
          if (card.effect === 'SPEC_UNO_REVERSE' && top.playerIdx >= 0) sc += 2.5;
        } else if (top.kind === 'SPECIAL') {
          sc = pr.stack[0]?.playerIdx === pIdx ? 6.5 : 4.0;
        }
      } else if (pr.kind === 'BEFORE_BASE_BREAKS') {
        const base = state.bases[pr.baseSlot];
        const myPwr = getBasePlayerPower(state, pr.baseSlot, pIdx);
        const rivalMax = Math.max(0, ...rivals.map(r => getBasePlayerPower(state, pr.baseSlot, r.idx)));
        if (top.kind === 'BASE_BREAK') {
          if (card.effect === 'SPEC_CAT_ZOOMIES' || card.effect === 'SPEC_AMBUSH') {
            const gain = card.effect === 'SPEC_AMBUSH' ? 3 : 2;
            if (myPwr <= rivalMax && myPwr + gain >= rivalMax) sc = 9.5;
            else if (myPwr === rivalMax) sc = 6.5;
            else sc = 2.0;
          } else if (card.effect === 'SPEC_VHS_FREEZE' && a.targetIdx >= 0) {
            const tgtCrew = base?.crews.find(ce => ce.uid === a.targetCrewUid);
            const drop = tgtCrew ? getCrewCardPower(state, tgtCrew, pr.baseSlot) : 2;
            if (myPwr >= rivalMax - drop) sc = 9.0;
            else sc = 5.8;
          }
        } else if (top.kind === 'SPECIAL') {
          sc = top.playerIdx !== pIdx ? 6.5 : 2.0;
        }
      } else {
        // PLAY_CARD reaction
        if (top.kind === 'PLAY_CARD' && top.card) {
          let threat = 3.5;
          if (top.targetIdx === pIdx) threat = top.card.isBomb ? 9.2 : 6.4;
          else if (top.card.isBomb || top.card.isBoss) threat = 6.8;
          else if (top.card.type === 'Action') threat = 5.8;
          else if (top.card.type === 'Crew') {
            const tp = state.players[top.playerIdx];
            if (tp && tp.hp <= 12) threat = 5.4;
          }
          sc = threat;
          if (card.effect === 'SPEC_HIJACK') sc += 3.0;
          if (card.effect === 'SPEC_NOPE_BURN_2') sc += 1.5;
          if (card.effect === 'SPEC_NOPE_SHRED') sc += 1.2;
        } else if (top.kind === 'SPECIAL') {
          const root = pr.stack[0];
          if (root.playerIdx === pIdx) {
            sc = root.card?.isBomb ? 8.8 : 6.4;
          } else if (top.card?.effect === 'SPEC_HIJACK' && top.targetIdx === pIdx) {
            sc = 8.0;
          } else {
            sc = 3.2;
          }
        }
      }

      sc = sc * w.specialValue + rng() * 0.8;
      if (sc > bestSc) { bestSc = sc; bestSpec = a; }
    }

    return bestSc >= 5.0 ? bestSpec : passAction;
  }

  let best = legalActions[0], bestScore = -999;
  for (const a of legalActions) {
    let sc = 0;
    if (a.type === 'PASS_DRAW') {
      sc = w.passDraw + (p.hand.length <= 2 ? 3.8 : 0);
    } else if (a.type === 'END_PLAY') {
      sc = 1.5;
    } else if (a.type === 'PLAY_CARD') {
      const card = p.hand[a.handIdx];
      sc = scoreCardValue(state, pIdx, card, a);
      if (a.targetIdx >= 0 && a.targetIdx !== pIdx) {
        const tgt = state.players[a.targetIdx];
        const threat = tgt.hp + getPlayerTotalCrewPower(state, tgt.idx) * 1.2;
        sc += threat * 0.18;
        if (tgt.hp <= 5) sc += 5.0; // Finish low-HP rival
      }
    } else if (a.type === 'DISCARD_CARD') {
      const card = p.hand[a.handIdx];
      sc = 20 - scoreCardValue(state, pIdx, card);
    }
    sc += rng() * 1.0;
    if (sc > bestScore) { bestScore = sc; best = a; }
  }
  return best;
}

// --- LLM PROMPT & STRICT VALIDATOR ADAPTER ---
export function buildLLMPrompt(state, pIdx, legalActions) {
  const p = state.players[pIdx];
  const basesStr = state.bases.map((b, i) => {
    const total = getBaseTotalPower(state, i);
    const lIdx = getBaseLeader(state, i);
    const leaderTag = lIdx >= 0 ? state.players[lIdx].faction.tag : 'Tied/None';
    const crewSummary = b.crews.map(ce => `${state.players[ce.ownerIdx].faction.tag}:${ce.card.name}(${getCrewCardPower(state, ce, i)})`).join(', ') || 'Empty';
    return `Base ${i + 1} "${b.name}" [Power ${total}/${b.breakpoint}, Blast ${b.blastDamage} HP, Leader: ${leaderTag}] (${b.rules}) | Crew: ${crewSummary}`;
  }).join('\n');

  const standings = state.players.map(pl => {
    const pwr = getPlayerTotalCrewPower(state, pl.idx);
    const status = pl.eliminated ? 'ELIMINATED' : `${pl.hp} HP, TotalPwr:${pwr}, Upgrades:${pl.upgrades.length}, Curses:${pl.curses.length}`;
    return `${pl.faction.tag}${pl.idx === pIdx ? ' (YOU)' : ''}: ${status}`;
  }).join(' | ');

  const handStr = p.hand.map(c => {
    const meta = [c.type];
    if (c.alignment) meta.push(c.alignment);
    if (c.type === 'Crew') meta.push(`Power ${c.power ?? c.atk ?? 0}`);
    if (c.trigger) meta.push(c.trigger);
    return `${c.name} (${meta.join(', ')})${c.rules ? `: ${c.rules}` : ''}`;
  }).join('\n');
  const actionList = legalActions.map((a, i) => `[${i}] ${a.label}`).join('\n');

  return {
    system: `You are playtesting ${CORE_RULES.gameName} (${CORE_RULES.edition}) as "${p.faction.name}" (${p.faction.theme}).
Your Passive: ${p.faction.passiveName} — ${p.faction.passiveRules}
Goal: Deploy Crew & Upgrades onto 2 Active Bases to break them (Blast rivals for Base damage!) and drop all rivals to 0 HP. Last Faction Standing wins!
Respond with valid JSON ONLY: {"actionIndex": <integer>, "taunt": "<1 sentence>", "reason": "<short reason>"}.`,
    user: `ROUND ${state.round} | PHASE: ${state.phase} | PLAYED: Crew=${p.playedCrewThisTurn ? '1/1' : '0/1'}, Non-Crew=${p.playedNonCrewThisTurn ? '1/1' : '0/1'}
ACTIVE BASES:
${basesStr}
STANDINGS: ${standings}
YOUR HAND:
${handStr || '(Empty)'}
LEGAL ACTIONS (pick ONE index):
${actionList}`
  };
}

export function parseAndValidateLLMAction(rawText, legalActions) {
  try {
    const match = String(rawText).match(/\{[\s\S]*\}/);
    const parsed = JSON.parse(match ? match[0] : rawText);
    const idx = Number(parsed.actionIndex);
    if (Number.isInteger(idx) && idx >= 0 && idx < legalActions.length) {
      return { valid: true, action: legalActions[idx], taunt: parsed.taunt || '', reason: parsed.reason || '' };
    }
  } catch (_) {}
  return { valid: false, action: legalActions[0], taunt: '(Invalid LLM JSON — fallback to legal action)', reason: 'Rules engine enforced fallback' };
}

// --- RUN ONE COMPLETE GAME ---
export function runFullGame(options = {}) {
  const { state, rng } = createGameState(options);
  let safetySteps = 0;
  const maxSteps = 2500;

  while (!state.finished && safetySteps < maxSteps) {
    safetySteps++;
    if (state.phase === 'START_TURN') {
      startTurn(state, rng);
      if (state.finished) break;
    }

    if (state.phase === 'REACTION' && state.pendingReaction) {
      const rIdx = state.pendingReaction.respondersQueue[0];
      if (rIdx === undefined) {
        resolveReactionStep(state, rng);
        continue;
      }
      const legal = getLegalActions(state, rIdx);
      const chosen = chooseAIAction(state, rIdx, legal, rng);
      applyAction(state, rIdx, chosen, rng);
      continue;
    }

    const pIdx = state.turnPlayer;
    const legal = getLegalActions(state, pIdx);
    if (!legal.length) {
      advanceToNextTurn(state, rng);
      continue;
    }
    const chosen = chooseAIAction(state, pIdx, legal, rng);
    applyAction(state, pIdx, chosen, rng);
  }

  if (!state.finished) {
    const ranked = state.players.slice().sort((a, b) => (b.eliminated ? -1 : b.hp) - (a.eliminated ? -1 : a.hp) || b.stats.damageDealt - a.stats.damageDealt);
    state.finished = true;
    state.phase = 'FINISHED';
    state.winnerIdx = ranked[0].idx;
  }

  const ranked = state.players.slice().sort((a, b) => {
    if (a.idx === state.winnerIdx) return -1;
    if (b.idx === state.winnerIdx) return 1;
    if (a.eliminated !== b.eliminated) return a.eliminated ? 1 : -1;
    return b.hp - a.hp || b.stats.damageDealt - a.stats.damageDealt;
  });
  return { state, winner: ranked[0], rankings: ranked };
}

// --- BATCH BALANCE, FPA & CARD-HEALTH SIMULATOR ---
export function runBalanceBatch({
  games = 100,
  playerCount = CORE_RULES.players.primary,
  factionPool = ['F01', 'F02', 'F03', 'F04', 'F05', 'F06'],
  pack = 'MIXED',
  seedBase = 1337,
  usePersonas = false,
  factionsData = DEFAULT_FACTIONS,
  sharedCardsData = DEFAULT_SHARED_CARDS,
  sectorsData = DEFAULT_SECTORS
} = {}) {
  const rng = mulberry32(seedBase);
  const stats = {};
  for (const fid of factionPool) {
    const f = factionsData.find(x => x.id === fid);
    stats[fid] = {
      id: fid, name: f ? f.name : fid, tag: f ? f.tag : fid, color: f ? f.color : '#888',
      games: 0, wins: 0, totalHp: 0, totalDamage: 0, totalNopes: 0, totalBasesWon: 0
    };
  }
  const actualCount = Math.min(playerCount, factionPool.length);
  const seatStats = Array.from({ length: actualCount }, (_, i) => ({ seat: i + 1, games: 0, wins: 0, totalHp: 0 }));
  const cardStats = {};
  const personaStats = {};
  for (const pid of PERSONA_LIST) personaStats[pid] = { id: pid, games: 0, wins: 0 };

  let totalRounds = 0, totalNopes = 0, totalBaseBreaks = 0, totalEliminations = 0, totalActions = 0;

  for (let g = 0; g < games; g++) {
    const picked = shuffle(factionPool, rng).slice(0, actualCount);
    const personas = usePersonas
      ? Array.from({ length: actualCount }, () => PERSONA_LIST[Math.floor(rng() * PERSONA_LIST.length)])
      : null;

    const { state, winner } = runFullGame({
      factionIds: picked,
      pack,
      seed: seedBase + g * 97,
      personas,
      factionsData,
      sharedCardsData,
      sectorsData
    });

    totalRounds += state.round;
    totalNopes += state.totalNopes;
    totalBaseBreaks += state.baseBreaks;
    totalEliminations += state.players.filter(p => p.eliminated).length;
    totalActions += state.totalActions;

    for (const p of state.players) {
      const s = stats[p.faction.id];
      s.games++;
      const won = p.idx === winner.idx ? 1 : 0;
      if (won) s.wins++;
      s.totalHp += p.hp;
      s.totalDamage += p.stats.damageDealt;
      s.totalNopes += p.stats.nopesPlayed;
      s.totalBasesWon += p.stats.basesWon;

      const ss = seatStats[p.idx];
      if (ss) { ss.games++; ss.wins += won; ss.totalHp += p.hp; }
      const ps = personaStats[p.persona];
      if (ps) { ps.games++; ps.wins += won; }

      for (const cn of new Set(p.stats.cardsPlayed)) {
        if (!cardStats[cn]) cardStats[cn] = { name: cn, plays: 0, wins: 0 };
        cardStats[cn].plays++;
        cardStats[cn].wins += won;
      }
    }
  }

  const targetWinRate = 100 / actualCount;
  const tol = CORE_RULES.balance.winRateTolerancePct;
  const fpaTol = CORE_RULES.balance.fpaMaxDeltaPct;
  const deadMinPct = CORE_RULES.balance.deadCardMinPlayRatePct;
  const autoMaxWrPct = CORE_RULES.balance.autoIncludeMaxWinRatePct;

  const factionsReport = Object.values(stats).map(s => {
    const winRate = s.games ? +(s.wins / s.games * 100).toFixed(1) : 0;
    const avgHp = s.games ? +(s.totalHp / s.games).toFixed(1) : 0;
    const avgDamage = s.games ? +(s.totalDamage / s.games).toFixed(1) : 0;
    const delta = +(winRate - targetWinRate).toFixed(1);
    const status = Math.abs(delta) <= tol ? 'BALANCED' : (delta > tol ? 'OVERPOWERED' : 'UNDERPOWERED');
    return { ...s, winRate, avgHp, avgDamage, delta, status };
  }).sort((a, b) => b.winRate - a.winRate);

  const seatReport = seatStats.map(s => {
    const winRate = s.games ? +(s.wins / s.games * 100).toFixed(1) : 0;
    const avgHp = s.games ? +(s.totalHp / s.games).toFixed(1) : 0;
    const delta = +(winRate - targetWinRate).toFixed(1);
    const status = Math.abs(delta) <= fpaTol ? 'BALANCED' : 'SKEWED';
    return { ...s, winRate, avgHp, delta, status };
  });

  const totalPlayerGames = games * actualCount;
  const allCardHealth = Object.values(cardStats).map(c => {
    const playRatePct = totalPlayerGames ? +(c.plays / totalPlayerGames * 100).toFixed(1) : 0;
    const winRate = c.plays ? +(c.wins / c.plays * 100).toFixed(1) : 0;
    const flags = [];
    if (playRatePct < deadMinPct) flags.push('DEAD_CARD');
    if (c.plays >= Math.max(12, games * 0.1) && winRate >= autoMaxWrPct) flags.push('AUTO_INCLUDE');
    return { ...c, playRatePct, winRate, flags };
  });

  const topCards = allCardHealth
    .filter(c => c.plays >= Math.max(5, games * 0.08))
    .sort((a, b) => b.winRate - a.winRate);

  const deadCards = allCardHealth.filter(c => c.flags.includes('DEAD_CARD')).sort((a, b) => a.playRatePct - b.playRatePct);
  const autoIncludes = allCardHealth.filter(c => c.flags.includes('AUTO_INCLUDE')).sort((a, b) => b.winRate - a.winRate);

  return {
    meta: {
      games,
      playerCount: actualCount,
      pack,
      usePersonas,
      targetWinRate: +targetWinRate.toFixed(1),
      tolerancePct: tol,
      avgRoundsPerGame: +(totalRounds / games).toFixed(1),
      avgNopesPerGame: +(totalNopes / games).toFixed(2),
      avgDetonationsPerGame: +(totalBaseBreaks / games).toFixed(2),
      avgBaseBreaksPerGame: +(totalBaseBreaks / games).toFixed(2),
      avgEliminationsPerGame: +(totalEliminations / games).toFixed(2),
      avgActionsPerGame: +(totalActions / games).toFixed(1)
    },
    factions: factionsReport,
    seatStats: seatReport,
    personaStats: Object.values(personaStats).filter(p => p.games > 0).map(p => ({
      ...p,
      winRate: +(p.wins / p.games * 100).toFixed(1)
    })),
    alerts: factionsReport.filter(f => f.status !== 'BALANCED').map(f => `${f.name}: ${f.status} (${f.winRate}% vs ${targetWinRate.toFixed(1)}% target)`),
    fpaAlerts: seatReport.filter(s => s.status !== 'BALANCED').map(s => `Seat ${s.seat}: ${s.status} (${s.winRate}% vs ${targetWinRate.toFixed(1)}% target)`),
    topCards: topCards.slice(0, 8),
    weakCards: topCards.slice(-5).reverse(),
    deadCards,
    autoIncludes
  };
}

export function suggestTuning(report) {
  const suggestions = [];
  for (const f of report.factions || []) {
    if (f.status === 'OVERPOWERED') {
      suggestions.push(`[${f.tag}] OVERPOWERED (${f.winRate}%, ${f.delta >= 0 ? '+' : ''}${f.delta}%): Lower Boss/Crew Power by 1, reduce heal/burn on Signature Bombs by 1, or tighten passive trigger.`);
    } else if (f.status === 'UNDERPOWERED') {
      suggestions.push(`[${f.tag}] UNDERPOWERED (${f.winRate}%, ${f.delta}%): Raise Boss/Crew Power by +1, boost Signature Bomb damage/heal by +1, or strengthen Passive.`);
    }
  }
  for (const s of report.fpaAlerts || []) {
    suggestions.push(`[FPA] ${s}: Tune startingHandBySeat or startingHpDeltaBySeat in spec/core_rules.json.`);
  }
  for (const c of (report.autoIncludes || []).slice(0, 3)) {
    suggestions.push(`[AUTO-INCLUDE] ${c.name} (${c.winRate}% WR / ${c.plays} plays): Reduce Power/burn/heal by 1.`);
  }
  for (const c of (report.deadCards || []).slice(0, 3)) {
    suggestions.push(`[LOW-PLAY] ${c.name} (${c.playRatePct}% play rate): Increase impact or adjust AI heuristic score.`);
  }
  return suggestions;
}
