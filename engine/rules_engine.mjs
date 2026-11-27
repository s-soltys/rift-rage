// RIFT RAGE V2 ("Unstable Rift Edition") — Deterministic Algorithmic Rules Engine
// Zero Node imports: runs identically in Node.js (CLI harness) and Web Browser (compiled into app/index.html).

import { CORE_RULES } from './core_rules.mjs';
import { DEFAULT_FACTIONS, DEFAULT_SHARED_CARDS, DEFAULT_SECTORS } from './game_data.mjs';

export const AI_PERSONAS = {
  BALANCED: {
    id: 'BALANCED',
    name: 'Balanced Tactician',
    weights: { crew: 6.8, boss: 9.5, boost: 6.2, curse: 5.5, action: 5.8, bombBonus: 3.0, passDraw: 2.2, strikeAggro: 1.0, nopeValue: 1.0 }
  },
  AGGRO: {
    id: 'AGGRO',
    name: 'Aggressive Raider',
    weights: { crew: 7.4, boss: 10.2, boost: 6.8, curse: 4.5, action: 6.5, bombBonus: 3.5, passDraw: 1.0, strikeAggro: 1.35, nopeValue: 0.85 }
  },
  CONTROL: {
    id: 'CONTROL',
    name: 'Control Saboteur',
    weights: { crew: 6.2, boss: 8.8, boost: 5.8, curse: 7.4, action: 6.2, bombBonus: 3.2, passDraw: 2.8, strikeAggro: 0.9, nopeValue: 1.25 }
  },
  CHAOS: {
    id: 'CHAOS',
    name: 'Rift Chaos Agent',
    weights: { crew: 6.4, boss: 9.0, boost: 5.5, curse: 6.6, action: 7.0, bombBonus: 4.2, passDraw: 2.0, strikeAggro: 1.1, nopeValue: 1.1 }
  },
  GREEDY: {
    id: 'GREEDY',
    name: 'Crown Opportunist',
    weights: { crew: 7.2, boss: 10.4, boost: 7.2, curse: 5.0, action: 5.6, bombBonus: 2.8, passDraw: 2.6, strikeAggro: 1.05, nopeValue: 0.95 }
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

export function getCrewCardPower(state, crewCard) {
  let atk = crewCard.atk || 0;
  if (crewCard.effect === 'JANUSZ_PASSAT' || crewCard.effect === 'VHS_TRACKING') {
    atk += Math.min(2, state.sectorHeat || 0);
  }
  return atk;
}

export function getPlayerTotalCrewPower(state, pIdx) {
  const p = state.players[pIdx];
  if (!p || p.eliminated) return 0;
  const crewSum = p.crew.reduce((s, c) => s + getCrewCardPower(state, c), 0);
  const boostSum = p.boosts.reduce((s, b) => s + (b.boostPower || 0), 0);
  return crewSum + boostSum;
}

export function getPlayerCurseAtkPenalty(state, pIdx) {
  const p = state.players[pIdx];
  if (!p || p.eliminated) return 0;
  let pen = 0;
  for (const c of p.curses) {
    if (c.effect === 'CURSE_ATK_2' || c.effect === 'CURSE_FEAST') pen += 2;
    else if (c.effect === 'CURSE_BURN_1_ATK_1') pen += 1;
  }
  return pen;
}

export function getPlayerStrikePower(state, pIdx) {
  const p = state.players[pIdx];
  if (!p || p.eliminated) return 0;
  const total = getPlayerTotalCrewPower(state, pIdx) + (p.tempStrikeBonus || 0);
  return Math.max(0, total - getPlayerCurseAtkPenalty(state, pIdx));
}

export function updateCrownHolder(state) {
  const minPwr = CORE_RULES.crown?.minPowerToHold ?? 1;
  const contenders = [];
  for (const p of livingPlayers(state)) {
    const pwr = getPlayerTotalCrewPower(state, p.idx);
    if (pwr >= minPwr) {
      contenders.push({ idx: p.idx, pwr, isPigeon: p.faction.id === 'F06', isPrev: p.idx === state.crownHolder });
    }
  }
  if (!contenders.length) {
    state.crownHolder = -1;
    return -1;
  }
  const maxPwr = Math.max(...contenders.map(c => c.pwr));
  const tied = contenders.filter(c => c.pwr === maxPwr);
  if (tied.length === 1) {
    state.crownHolder = tied[0].idx;
  } else {
    const pigeon = tied.find(c => c.isPigeon);
    if (pigeon) state.crownHolder = pigeon.idx;
    else if (CORE_RULES.crown?.holderWinsTies !== false) {
      const prev = tied.find(c => c.isPrev);
      state.crownHolder = prev ? prev.idx : -1;
    } else {
      state.crownHolder = -1;
    }
  }
  return state.crownHolder;
}

export function getCrownHolder(state) {
  return updateCrownHolder(state);
}

function checkGameEnd(state) {
  const alive = livingPlayers(state);
  if (alive.length <= 1) {
    state.finished = true;
    state.phase = 'FINISHED';
    state.winnerIdx = alive.length === 1 ? alive[0].idx : -1;
    return true;
  }
  return false;
}

function eliminatePlayer(state, targetIdx, sourceIdx = -1) {
  const p = state.players[targetIdx];
  if (!p || p.eliminated) return;
  p.eliminated = true;
  p.hp = 0;
  for (const c of p.crew.splice(0)) discardCardToPile(state, c, targetIdx);
  for (const b of p.boosts.splice(0)) discardCardToPile(state, b, targetIdx);
  for (const cu of p.curses.splice(0)) discardCardToPile(state, cu, cu.ownerFactionIdx ?? targetIdx);
  for (const h of p.hand.splice(0)) discardCardToPile(state, h, targetIdx);
  if (sourceIdx >= 0 && sourceIdx !== targetIdx && state.players[sourceIdx]) {
    state.players[sourceIdx].stats.eliminationsScored++;
  }
  if (state.crownHolder === targetIdx) state.crownHolder = -1;
  updateCrownHolder(state);
  state.log.push(`  [ELIMINATED] ${p.faction.name} drops to 0 HP!`);
  checkGameEnd(state);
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

function applyDamage(state, targetIdx, amount, sourceIdx = -1, { isStrike = false, isCurse = false } = {}) {
  const target = state.players[targetIdx];
  if (!target || target.eliminated || amount <= 0) return 0;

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

  if (isStrike && dealt >= 4 && target.faction.id === 'F03') {
    const healed = healPlayer(state, targetIdx, 2);
    if (healed > 0) state.log.push(`  [You Look Too Thin!] ${target.faction.tag} heals +${healed} HP!`);
  }

  if (isStrike && sourceIdx >= 0 && sourceIdx !== targetIdx && !state.players[sourceIdx].eliminated) {
    if (target.faction.id === 'F05') {
      state.log.push(`  [Surprise Tax Audit] ${target.faction.tag} deals 1 HP back to ${state.players[sourceIdx].faction.tag}!`);
      applyDamage(state, sourceIdx, 1, targetIdx);
    }
    if (!state.players[sourceIdx].eliminated && target.boosts.some(b => b.effect === 'BOOST_THORNS_1')) {
      applyDamage(state, sourceIdx, 1, targetIdx);
    }
  }
  return dealt;
}

function removeCrewFromPlay(state, ownerIdx, crewIdx, { returnToHand = false, stolenByIdx = -1 } = {}) {
  const owner = state.players[ownerIdx];
  if (!owner || crewIdx < 0 || crewIdx >= owner.crew.length) return null;
  const crewCard = owner.crew[crewIdx];

  if (!returnToHand && stolenByIdx < 0 && crewCard.effect === 'CAT_WHISKERS' && !owner.whiskersUsed && !owner.eliminated) {
    owner.whiskersUsed = true;
    healPlayer(state, ownerIdx, 2);
    state.log.push(`  [Nine Lives] Admiral Whiskers stays in ${owner.faction.tag}'s Stable (+2 HP)!`);
    return null;
  }

  owner.crew.splice(crewIdx, 1);

  if (stolenByIdx >= 0 && state.players[stolenByIdx] && !state.players[stolenByIdx].eliminated) {
    const thief = state.players[stolenByIdx];
    if (thief.crew.length >= CORE_RULES.board.maxCrew) {
      const dropIdx = thief.crew.findIndex(c => !c.isBoss);
      const [dropped] = thief.crew.splice(dropIdx >= 0 ? dropIdx : 0, 1);
      discardCardToPile(state, dropped, thief.idx);
    }
    thief.crew.push(crewCard);
  } else if (returnToHand && !owner.eliminated) {
    owner.hand.push(crewCard);
  } else {
    discardCardToPile(state, crewCard, ownerIdx);
  }

  if (!owner.eliminated && owner.faction.id === 'F03') {
    healPlayer(state, ownerIdx, 2);
  }
  if (!returnToHand && stolenByIdx < 0 && !owner.eliminated && crewCard.effect === 'BABCIA_APPRENTICE') {
    healPlayer(state, ownerIdx, 1);
  }
  if (crewCard.effect === 'BABCIA_JADZIA') {
    for (const r of livingPlayers(state)) {
      if (r.idx !== ownerIdx) applyDamage(state, r.idx, 2, ownerIdx);
    }
  }
  updateCrownHolder(state);
  return crewCard;
}

function attachCurseToPlayer(state, targetIdx, curseCard, sourceIdx = -1) {
  const target = state.players[targetIdx];
  if (!target || target.eliminated) return;
  if (target.curses.length >= CORE_RULES.board.maxCursesPerPlayer) {
    const [old] = target.curses.shift ? [target.curses.shift()] : [null];
    if (old) discardCardToPile(state, old, old.ownerFactionIdx ?? targetIdx);
  }
  target.curses.push({ ...curseCard, ownerFactionIdx: sourceIdx >= 0 ? sourceIdx : targetIdx });
  triggerVhsStatic(state, sourceIdx);
}

function triggerVhsStatic(state, pIdx) {
  if (pIdx < 0) return;
  const p = state.players[pIdx];
  if (!p || p.eliminated || p.faction.id !== 'F04' || p.vhsStaticTriggered) return;
  p.vhsStaticTriggered = true;
  state.log.push(`  [Unrewound Static] ${p.faction.tag} zaps all rivals for 1 HP and heals 1!`);
  healPlayer(state, pIdx, 1);
  for (const r of livingPlayers(state)) {
    if (r.idx !== pIdx) applyDamage(state, r.idx, 1, pIdx);
  }
}

function addHeat(state, amount, sourceIdx, rng) {
  if (amount <= 0 || state.finished) return;
  state.sectorHeat += amount;
  if (sourceIdx >= 0) triggerVhsStatic(state, sourceIdx);

  let guard = 0;
  while (state.sectorHeat >= (state.currentSector.heatLimit || 3) && !state.finished && guard < 4) {
    guard++;
    detonateSector(state, rng);
  }
  updateCrownHolder(state);
}

function detonateSector(state, rng) {
  const sec = state.currentSector;
  state.sectorHeat = 0;
  state.detonations++;
  const riftBurn = Math.min(CORE_RULES.hp.riftEscalationCap, state.detonations);
  const crownIdx = updateCrownHolder(state);
  const rivals = livingPlayers(state).filter(p => p.idx !== crownIdx);
  const everyone = livingPlayers(state);

  state.log.push(`  [DETONATE #${state.detonations}] ${sec.name} explodes (Rift Burn: ${riftBurn} HP)!`);

  switch (sec.detonateEffect) {
    case 'DET_CURSE_ALL': {
      for (const r of rivals) {
        applyDamage(state, r.idx, riftBurn, crownIdx);
        if (!r.eliminated) {
          attachCurseToPlayer(state, r.idx, { id: 'SYN_MINE', name: 'Rift Curse Mine', type: 'Curse', effect: 'CURSE_BURN_1', synthetic: true }, crownIdx);
        }
      }
      break;
    }
    case 'DET_BURN_2': {
      for (const r of rivals) applyDamage(state, r.idx, 2 + riftBurn, crownIdx);
      break;
    }
    case 'DET_ABSENT_HEAL': {
      for (const r of rivals) applyDamage(state, r.idx, riftBurn, crownIdx);
      const alive = livingPlayers(state).sort((a, b) => a.hp - b.hp);
      if (alive.length) healPlayer(state, alive[0].idx, 2);
      break;
    }
    case 'DET_HAND_BURN': {
      for (const r of rivals) applyDamage(state, r.idx, riftBurn, crownIdx);
      if (crownIdx >= 0 && !state.players[crownIdx].eliminated) {
        drawFromSharedDeck(state, crownIdx, 1, rng);
      }
      break;
    }
    case 'DET_BURN_ALL_2': {
      for (const pl of everyone) applyDamage(state, pl.idx, 2 + riftBurn, crownIdx);
      break;
    }
    case 'DET_WIPE_WEAK': {
      for (const r of rivals) {
        applyDamage(state, r.idx, riftBurn, crownIdx);
        if (!r.eliminated) {
          const idx = r.crew.findIndex(c => !c.isBoss);
          if (idx >= 0) removeCrewFromPlay(state, r.idx, idx);
        }
      }
      break;
    }
    case 'DET_BOUNCE_CREW': {
      for (const r of rivals) {
        applyDamage(state, r.idx, riftBurn, crownIdx);
        if (!r.eliminated && r.crew.length > 0) {
          removeCrewFromPlay(state, r.idx, 0, { returnToHand: true });
        }
      }
      break;
    }
    case 'DET_CLEAR_CURSES': {
      for (const pl of everyone) {
        const count = pl.curses.length;
        for (const cu of pl.curses.splice(0)) discardCardToPile(state, cu, cu.ownerFactionIdx ?? pl.idx);
        if (count > 0) applyDamage(state, pl.idx, count * 2, crownIdx);
      }
      for (const r of rivals) {
        if (!r.eliminated) applyDamage(state, r.idx, riftBurn, crownIdx);
      }
      break;
    }
    case 'DET_SNIPE_3': {
      const sorted = rivals.slice().sort((a, b) => b.hp - a.hp);
      if (sorted[0]) applyDamage(state, sorted[0].idx, 3 + riftBurn, crownIdx);
      for (const r of sorted.slice(1)) applyDamage(state, r.idx, riftBurn, crownIdx);
      break;
    }
    case 'DET_PULL_CREW': {
      for (const r of rivals) applyDamage(state, r.idx, riftBurn, crownIdx);
      if (crownIdx >= 0 && !state.players[crownIdx].eliminated) healPlayer(state, crownIdx, 2);
      break;
    }
    default: {
      for (const r of rivals) applyDamage(state, r.idx, riftBurn, crownIdx);
      break;
    }
  }

  if (state.finished) return;

  state.sectorDiscard.push(sec);
  if (state.sectorDeck.length === 0 && state.sectorDiscard.length > 0) {
    state.sectorDeck = shuffle(state.sectorDiscard, rng);
    state.sectorDiscard = [];
  }
  if (state.sectorDeck.length > 0) {
    state.currentSector = state.sectorDeck.shift();
    state.log.push(`  [NEW SECTOR] ${state.currentSector.name} (Heat Limit: ${state.currentSector.heatLimit})`);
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

  let sectorPool = sectorsData.filter(s => pack === 'MIXED' || s.pack === pack);
  if (sectorPool.length < 3) sectorPool = sectorsData.slice();
  sectorPool = shuffle(sectorPool.map(s => structuredClone(s)), rng);
  const currentSector = sectorPool.shift();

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
      crew: [],
      boosts: [],
      curses: [],
      factionDeck: shuffle(fDeck, rng),
      factionDiscard: [],
      tempStrikeBonus: 0,
      tempCurseIgnoreUsed: false,
      catsStrikeTriggered: false,
      vhsStaticTriggered: false,
      whiskersUsed: false,
      stats: {
        damageDealt: 0,
        healingDone: 0,
        strikesMade: 0,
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
    crownHolder: -1,
    currentSector,
    sectorHeat: 0,
    sectorDeck: sectorPool,
    sectorDiscard: [],
    sharedDeck: shuffledShared,
    sharedDiscard: [],
    detonations: 0,
    totalNopes: 0,
    totalActions: 0,
    cardSeq: seq,
    finished: false,
    winnerIdx: -1,
    pendingReaction: null,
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

  state.log.push(`=== RIFT RAGE V2 START (${players.map(p => p.faction.tag).join(' vs ')}) | Sector: ${currentSector.name} ===`);
  return { state, rng };
}

export function startTurn(state, rng) {
  if (state.finished) return;
  let p = state.players[state.turnPlayer];
  if (!p || p.eliminated) {
    state.turnPlayer = nextLivingIdx(state, state.turnPlayer);
    p = state.players[state.turnPlayer];
  }
  p.tempStrikeBonus = 0;
  p.tempCurseIgnoreUsed = false;
  p.catsStrikeTriggered = false;
  p.vhsStaticTriggered = false;

  // Sudden-death Rift escalation if exceeding safety cap
  if (state.round > (CORE_RULES.safety?.maxRoundsSafetyCap || 30)) {
    for (const lp of livingPlayers(state)) applyDamage(state, lp.idx, 3, -1);
    if (checkGameEnd(state)) return;
  }

  // 1. Trigger Boosts on active player's board
  for (const b of p.boosts.slice()) {
    if (b.effect === 'BOOST_HEAL_2') healPlayer(state, p.idx, 2);
    else if (b.effect === 'BOOST_HEAL_1_PWR_1' || b.effect === 'BOOST_HEAL_1_PWR_2') healPlayer(state, p.idx, 1);
    else if (b.effect === 'BOOST_HEAT_1_PWR_1') addHeat(state, 1, p.idx, rng);
  }
  if (state.finished) return;

  // 2. Trigger Curses on active player's board
  for (const cu of p.curses.slice()) {
    if (p.eliminated) break;
    if (cu.effect === 'CURSE_BURN_1' || cu.effect === 'CURSE_BURN_1_ATK_1' || cu.effect === 'CURSE_FEAST') {
      applyDamage(state, p.idx, 1, cu.ownerFactionIdx ?? -1, { isCurse: true });
    } else if (cu.effect === 'CURSE_POTATO_2') {
      applyDamage(state, p.idx, 2, cu.ownerFactionIdx ?? -1, { isCurse: true });
      const ci = p.curses.indexOf(cu);
      if (ci >= 0) {
        p.curses.splice(ci, 1);
        discardCardToPile(state, cu, cu.ownerFactionIdx ?? p.idx);
      }
    }
  }

  if (p.eliminated || state.finished) {
    if (!checkGameEnd(state)) advanceToNextTurn(state, rng);
    return;
  }

  // 3. Crown Holder Perk + +1 Heat Ring
  const crownIdx = updateCrownHolder(state);
  if (crownIdx === p.idx) {
    const sec = state.currentSector;
    state.log.push(`  [CROWN] ${p.faction.tag} triggers ${sec.name} (${sec.crownPerkLabel})`);
    switch (sec.crownPerk) {
      case 'CROWN_DRAIN_1':
        for (const r of livingPlayers(state)) if (r.idx !== p.idx) applyDamage(state, r.idx, 1, p.idx);
        break;
      case 'CROWN_HEAL_1':
        healPlayer(state, p.idx, 1);
        if (sec.id === 'S10') drawFromSharedDeck(state, p.idx, 1, rng);
        break;
      case 'CROWN_HEAL_2':
        healPlayer(state, p.idx, 2);
        break;
      case 'CROWN_DRAW_1':
        drawFromSharedDeck(state, p.idx, 1, rng);
        break;
      case 'CROWN_STRIKE_2':
        p.tempStrikeBonus += 2;
        break;
      case 'CROWN_STRIKE_1':
        p.tempStrikeBonus += 1;
        healPlayer(state, p.idx, 1);
        break;
      case 'CROWN_PURGE_1':
        if (p.curses.length > 0) {
          const [removed] = p.curses.splice(0, 1);
          discardCardToPile(state, removed, removed.ownerFactionIdx ?? p.idx);
        }
        break;
      case 'CROWN_SNIPE_2': {
        const top = livingPlayers(state).filter(r => r.idx !== p.idx).sort((a, b) => b.hp - a.hp)[0];
        if (top) applyDamage(state, top.idx, 2, p.idx);
        break;
      }
    }
    if (!state.finished && !p.eliminated) {
      addHeat(state, CORE_RULES.hardware.heatRingHeight || 1, p.idx, rng);
    }
  }

  if (p.eliminated || state.finished) {
    if (!checkGameEnd(state)) advanceToNextTurn(state, rng);
    return;
  }

  state.phase = 'PLAY';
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

function getCardTargetKind(card) {
  if (!card) return 'NONE';
  if (card.type === 'Curse') return 'RIVAL';
  if (card.type === 'Action') {
    const singleTarget = [
      'CAT_ZOOMIES', 'VHS_REWIND', 'TRASH_CONFISCATE', 'TRASH_DUMPSTER',
      'PIGEON_SPLASH', 'ACT_AUDIT_HELL', 'ACT_TAKEOVER', 'ACT_BURN_3'
    ];
    if (singleTarget.includes(card.effect)) return 'RIVAL';
  }
  return 'NONE';
}

function canInstantReactTo(card, topStackItem, responderIdx) {
  if (!card || card.type !== 'Instant' || !topStackItem) return false;
  if (topStackItem.card?.uncancellable) return false;
  const r = card.reactsTo || 'ANY';
  if (r === 'ANY') return true;
  if (r === 'STRIKE') return topStackItem.kind === 'STRIKE' && topStackItem.targetIdx === responderIdx;
  if (r === 'CARD') return topStackItem.kind === 'PLAY_CARD' || topStackItem.kind === 'INSTANT';
  if (r === 'STRIKE_OR_TARGET') {
    if (topStackItem.kind === 'STRIKE') return topStackItem.targetIdx === responderIdx;
    if (topStackItem.kind === 'PLAY_CARD') return topStackItem.targetIdx === responderIdx;
    return false;
  }
  return false;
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
    const rivals = livingPlayers(state).filter(r => r.idx !== pIdx && r.idx !== top.playerIdx);
    p.hand.forEach((c, hi) => {
      if (!canInstantReactTo(c, top, pIdx)) return;
      if (c.effect === 'INST_DEFLECT' || c.effect === 'INST_DEFLECT_HEAL1') {
        for (const r of rivals) {
          actions.push({
            type: 'PLAY_INSTANT', handIdx: hi, cardId: c.id, cardName: c.name, redirectTargetIdx: r.idx,
            label: `${c.name} -> Redirect to ${r.faction.tag}`
          });
        }
      } else {
        actions.push({
          type: 'PLAY_INSTANT', handIdx: hi, cardId: c.id, cardName: c.name,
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

  if (state.phase === 'STRIKE') {
    const pwr = getPlayerStrikePower(state, pIdx);
    const r1Skip = state.round === 1 && pIdx === 0 && CORE_RULES.seatEquity?.seat1SkipRound1Strike;
    const actions = [];
    if (pwr > 0 && !r1Skip) {
      for (const r of livingPlayers(state)) {
        if (r.idx === pIdx) continue;
        actions.push({
          type: 'STRIKE', targetIdx: r.idx, power: pwr,
          label: `Strike ${r.faction.tag} (${r.hp} HP) for ${pwr} PWR`
        });
      }
    }
    actions.push({ type: 'SKIP_STRIKE', label: r1Skip ? 'Skip Strike (Seat 1 Round 1 Equity)' : 'Skip Strike' });
    return actions;
  }

  if (state.phase === 'PLAY') {
    const actions = [{ type: 'PASS_DRAW', label: 'Pass & Draw +1 Shared card' }];
    const rivals = livingPlayers(state).filter(r => r.idx !== pIdx);
    p.hand.forEach((c, hi) => {
      if (c.type === 'Instant') return;
      const tKind = getCardTargetKind(c);
      if (tKind === 'RIVAL') {
        for (const r of rivals) {
          if (c.type === 'Curse' && r.curses.length >= CORE_RULES.board.maxCursesPerPlayer && rivals.some(x => x.curses.length < CORE_RULES.board.maxCursesPerPlayer)) {
            continue;
          }
          actions.push({
            type: 'PLAY_CARD', handIdx: hi, cardId: c.id, cardName: c.name, targetIdx: r.idx,
            label: `Play ${c.name} [${c.type}] -> ${r.faction.tag}`
          });
        }
      } else {
        actions.push({
          type: 'PLAY_CARD', handIdx: hi, cardId: c.id, cardName: c.name, targetIdx: -1,
          label: `Play ${c.name} [${c.type}]`
        });
      }
    });
    return actions;
  }

  return [];
}

function buildRespondersQueue(state, excludeIdx) {
  const queue = [];
  const n = state.players.length;
  for (let step = 1; step < n; step++) {
    const idx = (excludeIdx + step) % n;
    if (!state.players[idx].eliminated) queue.push(idx);
  }
  return queue;
}

function resolvePlayedCardEffect(state, pIdx, card, targetIdx, rng) {
  const p = state.players[pIdx];
  if (p.eliminated) {
    discardCardToPile(state, card, pIdx);
    return;
  }
  const rivals = livingPlayers(state).filter(r => r.idx !== pIdx);
  const fallbackTarget = (targetIdx >= 0 && state.players[targetIdx] && !state.players[targetIdx].eliminated)
    ? state.players[targetIdx]
    : rivals[0];

  if (card.type === 'Crew') {
    if (p.crew.length >= CORE_RULES.board.maxCrew) {
      const dropIdx = p.crew.findIndex(c => !c.isBoss);
      removeCrewFromPlay(state, pIdx, dropIdx >= 0 ? dropIdx : 0);
    }
    p.crew.push(card);
    state.log.push(`  [CREW] ${p.faction.tag} deploys ${card.name} (ATK ${card.atk})`);

    if (card.isBoss) {
      for (const r of rivals) {
        if (r.faction.id === 'F02') {
          const h = healPlayer(state, r.idx, 2);
          if (h > 0) state.log.push(`  [Cebula Deal] ${r.faction.tag} heals +${h} HP!`);
        }
      }
    }

    switch (card.effect) {
      case 'JANUSZ_PASSAT':
        addHeat(state, 1, pIdx, rng);
        break;
      case 'BABCIA_JADZIA':
        healPlayer(state, pIdx, 2);
        break;
      case 'TRASH_AUDITOR':
        for (const r of rivals) applyDamage(state, r.idx, 1, pIdx);
        break;
      case 'PIGEON_DON': {
        const synBoost = { id: 'SYN_DON_RISER', name: 'Don Power Riser', type: 'Boost', boostPower: 2, effect: 'BOOST_PWR_2', synthetic: true };
        if (p.boosts.length >= CORE_RULES.board.maxBoosts) {
          const [old] = p.boosts.splice(0, 1);
          discardCardToPile(state, old, pIdx);
        }
        p.boosts.push(synBoost);
        break;
      }
      case 'CREW_DRAW_1':
        drawFromSharedDeck(state, pIdx, 1, rng);
        break;
      case 'CREW_HEAL_2':
        healPlayer(state, pIdx, 2);
        break;
      case 'CREW_HEAT_1':
        addHeat(state, 1, pIdx, rng);
        break;
      case 'CREW_PING_CROWN': {
        const ch = updateCrownHolder(state);
        if (ch >= 0 && ch !== pIdx) applyDamage(state, ch, 1, pIdx);
        break;
      }
    }
    updateCrownHolder(state);
    return;
  }

  if (card.type === 'Boost') {
    if (p.boosts.length >= CORE_RULES.board.maxBoosts) {
      const [old] = p.boosts.splice(0, 1);
      discardCardToPile(state, old, pIdx);
    }
    p.boosts.push(card);
    state.log.push(`  [BOOST] ${p.faction.tag} equips ${card.name}`);
    if (card.effect === 'CAT_FITS') healPlayer(state, pIdx, 2);
    if (card.effect === 'BOOST_PWR_2_ONPLAY_HEAL1') healPlayer(state, pIdx, 1);
    updateCrownHolder(state);
    return;
  }

  if (card.type === 'Curse') {
    if (fallbackTarget) {
      attachCurseToPlayer(state, fallbackTarget.idx, card, pIdx);
      state.log.push(`  [CURSE] ${p.faction.tag} curses ${fallbackTarget.faction.tag} with ${card.name}`);
    } else {
      discardCardToPile(state, card, pIdx);
    }
    return;
  }

  // Action cards
  state.log.push(`  [ACTION] ${p.faction.tag} resolves ${card.name}`);
  switch (card.effect) {
    case 'CAT_ZOOMIES':
      if (fallbackTarget) applyDamage(state, fallbackTarget.idx, 3, pIdx);
      addHeat(state, 1, pIdx, rng);
      if (!p.eliminated) drawFromSharedDeck(state, pIdx, 1, rng);
      break;
    case 'JANUSZ_ZARZAD': {
      const crownIdx = updateCrownHolder(state);
      const leader = (crownIdx >= 0 && crownIdx !== pIdx)
        ? state.players[crownIdx]
        : rivals.slice().sort((a, b) => b.hp - a.hp)[0];
      if (leader && leader.boosts.length > 0) {
        const [stolen] = leader.boosts.splice(0, 1);
        if (p.boosts.length >= CORE_RULES.board.maxBoosts) {
          const [old] = p.boosts.splice(0, 1);
          discardCardToPile(state, old, pIdx);
        }
        p.boosts.push(stolen);
      } else if (leader) {
        applyDamage(state, leader.idx, 2, pIdx);
      }
      if (!p.eliminated) healPlayer(state, pIdx, 2);
      break;
    }
    case 'BABCIA_GUILT': {
      healPlayer(state, pIdx, 2);
      const top = rivals.slice().sort((a, b) => b.hp - a.hp)[0];
      if (top) applyDamage(state, top.idx, 3, pIdx);
      break;
    }
    case 'VHS_LATEFEE': {
      const sorted = rivals.slice().sort((a, b) => a.curses.length - b.curses.length || b.hp - a.hp).slice(0, 2);
      for (const r of sorted) {
        attachCurseToPlayer(state, r.idx, { id: 'SYN_STATIC', name: 'Static Curse', type: 'Curse', effect: 'CURSE_BURN_1', synthetic: true }, pIdx);
      }
      addHeat(state, 1, pIdx, rng);
      break;
    }
    case 'VHS_REWIND': {
      if (fallbackTarget) {
        if (fallbackTarget.crew.length > 0) {
          removeCrewFromPlay(state, fallbackTarget.idx, 0, { returnToHand: true });
        } else if (fallbackTarget.boosts.length > 0) {
          const [b] = fallbackTarget.boosts.splice(0, 1);
          fallbackTarget.hand.push(b);
        }
        applyDamage(state, fallbackTarget.idx, 3, pIdx);
      }
      break;
    }
    case 'TRASH_CONFISCATE': {
      if (fallbackTarget) {
        if (fallbackTarget.boosts.length > 0) {
          const [b] = fallbackTarget.boosts.splice(0, 1);
          if (p.boosts.length >= CORE_RULES.board.maxBoosts) {
            const [old] = p.boosts.splice(0, 1);
            discardCardToPile(state, old, pIdx);
          }
          p.boosts.push(b);
        } else {
          const ci = fallbackTarget.crew.findIndex(c => !c.isBoss);
          if (ci >= 0) removeCrewFromPlay(state, fallbackTarget.idx, ci, { stolenByIdx: pIdx });
          else applyDamage(state, fallbackTarget.idx, 3, pIdx);
        }
      }
      break;
    }
    case 'TRASH_DUMPSTER': {
      if (fallbackTarget) applyDamage(state, fallbackTarget.idx, 2, pIdx);
      for (const r of rivals) {
        if (!fallbackTarget || r.idx !== fallbackTarget.idx) applyDamage(state, r.idx, 1, pIdx);
      }
      break;
    }
    case 'PIGEON_SPLASH': {
      if (fallbackTarget) {
        applyDamage(state, fallbackTarget.idx, 2, pIdx);
        if (!fallbackTarget.eliminated) {
          attachCurseToPlayer(state, fallbackTarget.idx, { id: 'SYN_SPLASH', name: 'Windshield Curse', type: 'Curse', effect: 'CURSE_BURN_1', synthetic: true }, pIdx);
        }
      }
      break;
    }
    case 'DRAW2_HEAL2':
      drawFromSharedDeck(state, pIdx, 2, rng);
      healPlayer(state, pIdx, 2);
      break;
    case 'ACT_MELTDOWN':
      for (const r of rivals) applyDamage(state, r.idx, 3, pIdx);
      addHeat(state, 1, pIdx, rng);
      break;
    case 'ACT_AUDIT_HELL':
      if (fallbackTarget) {
        if (fallbackTarget.boosts.length > 0) {
          const [b] = fallbackTarget.boosts.splice(0, 1);
          if (p.boosts.length >= CORE_RULES.board.maxBoosts) {
            const [old] = p.boosts.splice(0, 1);
            discardCardToPile(state, old, pIdx);
          }
          p.boosts.push(b);
        }
        applyDamage(state, fallbackTarget.idx, 3, pIdx);
      }
      break;
    case 'ACT_TAKEOVER':
      if (fallbackTarget) {
        const ci = fallbackTarget.crew.findIndex(c => !c.isBoss);
        if (ci >= 0) removeCrewFromPlay(state, fallbackTarget.idx, ci, { stolenByIdx: pIdx });
        else applyDamage(state, fallbackTarget.idx, 2, pIdx);
      }
      break;
    case 'ACT_PURGE_HEAL2':
      for (const cu of p.curses.splice(0)) discardCardToPile(state, cu, cu.ownerFactionIdx ?? pIdx);
      healPlayer(state, pIdx, 2);
      break;
    case 'ACT_BURN_3':
      if (fallbackTarget) applyDamage(state, fallbackTarget.idx, 3, pIdx);
      break;
  }

  discardCardToPile(state, card, pIdx);
  updateCrownHolder(state);
}

function resolveStrikeEffect(state, attackerIdx, targetIdx, rng) {
  const attacker = state.players[attackerIdx];
  const target = state.players[targetIdx];
  if (!attacker || attacker.eliminated || !target || target.eliminated) return;

  let pwr = getPlayerStrikePower(state, attackerIdx);
  const crownIdx = updateCrownHolder(state);
  if (attacker.faction.id === 'F02' && targetIdx === crownIdx) pwr += 1;

  attacker.stats.strikesMade++;
  state.log.push(`  [STRIKE] ${attacker.faction.tag} strikes ${target.faction.tag} for ${pwr} HP!`);
  applyDamage(state, targetIdx, pwr, attackerIdx, { isStrike: true });

  if (!attacker.eliminated && !state.finished && attacker.faction.id === 'F01' && !attacker.catsStrikeTriggered) {
    attacker.catsStrikeTriggered = true;
    if (!target.eliminated && target.boosts.length > 0) {
      const [b] = target.boosts.splice(0, 1);
      discardCardToPile(state, b, targetIdx);
      state.log.push(`  [Knock It Off] ${attacker.faction.tag} knocks ${b.name} off ${target.faction.tag}'s table!`);
    } else if (!target.eliminated) {
      applyDamage(state, targetIdx, 1, attackerIdx);
    }
    if (!state.finished) addHeat(state, 1, attackerIdx, rng);
  }
  updateCrownHolder(state);
}

export function resolveReactionStep(state, rng) {
  const pr = state.pendingReaction;
  if (!pr) return;

  // LIFO stack resolution
  for (let i = pr.stack.length - 1; i >= 1; i--) {
    const item = pr.stack[i];
    const below = pr.stack[i - 1];
    if (!item.cancelled && item.card) {
      const eff = item.card.effect;
      if (eff === 'INST_DEFLECT' || eff === 'INST_DEFLECT_HEAL1') {
        if (item.targetIdx >= 0 && !state.players[item.targetIdx].eliminated) {
          below.targetIdx = item.targetIdx;
          state.log.push(`  [DEFLECT!] ${state.players[item.playerIdx].faction.tag} redirects to ${state.players[item.targetIdx].faction.tag}!`);
        }
        if (eff === 'INST_DEFLECT_HEAL1') healPlayer(state, item.playerIdx, 1);
      } else {
        below.cancelled = true;
        state.log.push(`  [${item.card.name}] ${state.players[item.playerIdx].faction.tag} cancels ${below.card ? below.card.name : 'Strike'}!`);
        if (eff === 'INST_NOPE_HEAL1') healPlayer(state, item.playerIdx, 1);
        else if (eff === 'INST_NOPE_HEAL2' || eff === 'INST_MEDKIT') healPlayer(state, item.playerIdx, 2);
        else if (eff === 'INST_NOPE_HEAL1_DRAW1') {
          healPlayer(state, item.playerIdx, 1);
          drawFromSharedDeck(state, item.playerIdx, 1, rng);
        }
        else if (eff === 'INST_NOPE_BURN1') applyDamage(state, below.playerIdx, 1, item.playerIdx);
        else if (eff === 'INST_NOPE_BURN2') applyDamage(state, below.playerIdx, 2, item.playerIdx);
        else if (eff === 'INST_NOPE_BURN3') applyDamage(state, below.playerIdx, 3, item.playerIdx);
      }
    }
    discardCardToPile(state, item.card, item.playerIdx);
  }

  const root = pr.stack[0];
  state.pendingReaction = null;

  if (!root.cancelled) {
    if (root.kind === 'PLAY_CARD') {
      resolvePlayedCardEffect(state, root.playerIdx, root.card, root.targetIdx, rng);
    } else if (root.kind === 'STRIKE') {
      resolveStrikeEffect(state, root.playerIdx, root.targetIdx, rng);
    }
  } else if (root.kind === 'PLAY_CARD') {
    discardCardToPile(state, root.card, root.playerIdx);
  }

  if (checkGameEnd(state)) return;

  const active = state.players[root.playerIdx];
  if (!active || active.eliminated) {
    advanceToNextTurn(state, rng);
    return;
  }

  if (root.kind === 'PLAY_CARD') {
    const pwr = getPlayerStrikePower(state, root.playerIdx);
    const r1Skip = state.round === 1 && root.playerIdx === 0 && CORE_RULES.seatEquity?.seat1SkipRound1Strike;
    if (pwr > 0 && !r1Skip) {
      state.phase = 'STRIKE';
    } else {
      finishTurnDraw(state, root.playerIdx, rng);
    }
  } else {
    finishTurnDraw(state, root.playerIdx, rng);
  }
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

  if (action.type === 'PLAY_INSTANT') {
    const pr = state.pendingReaction;
    if (!pr || pr.respondersQueue[0] !== pIdx) return state;
    const [card] = p.hand.splice(action.handIdx, 1);
    p.stats.cardsPlayed.push(card.name);
    if (!card.effect.startsWith('INST_DEFLECT')) {
      p.stats.nopesPlayed++;
      state.totalNopes++;
    }
    pr.stack.push({
      kind: 'INSTANT',
      playerIdx: pIdx,
      card,
      targetIdx: action.redirectTargetIdx ?? -1,
      cancelled: false
    });
    if (card.uncancellable) {
      pr.respondersQueue = [];
      resolveReactionStep(state, rng);
    } else {
      pr.respondersQueue = buildRespondersQueue(state, pIdx);
      if (pr.respondersQueue.length === 0) resolveReactionStep(state, rng);
    }
    return state;
  }

  if (action.type === 'PASS_DRAW') {
    state.log.push(`  ${p.faction.tag} passes Play phase (+1 Shared card)`);
    drawFromSharedDeck(state, pIdx, CORE_RULES.board.passBonusSharedDraw ?? 1, rng);
    const pwr = getPlayerStrikePower(state, pIdx);
    const r1Skip = state.round === 1 && pIdx === 0 && CORE_RULES.seatEquity?.seat1SkipRound1Strike;
    if (pwr > 0 && !r1Skip) state.phase = 'STRIKE';
    else finishTurnDraw(state, pIdx, rng);
    return state;
  }

  if (action.type === 'PLAY_CARD') {
    const [card] = p.hand.splice(action.handIdx, 1);
    p.stats.cardsPlayed.push(card.name);
    const responders = buildRespondersQueue(state, pIdx);
    state.pendingReaction = {
      kind: 'PLAY_CARD',
      sourceIdx: pIdx,
      card,
      targetIdx: action.targetIdx ?? -1,
      stack: [{ kind: 'PLAY_CARD', playerIdx: pIdx, card, targetIdx: action.targetIdx ?? -1, cancelled: false }],
      respondersQueue: responders
    };
    state.phase = 'REACTION';
    if (responders.length === 0) resolveReactionStep(state, rng);
    return state;
  }

  if (action.type === 'STRIKE') {
    const responders = buildRespondersQueue(state, pIdx);
    state.pendingReaction = {
      kind: 'STRIKE',
      sourceIdx: pIdx,
      card: null,
      targetIdx: action.targetIdx,
      stack: [{ kind: 'STRIKE', playerIdx: pIdx, card: null, targetIdx: action.targetIdx, cancelled: false }],
      respondersQueue: responders
    };
    state.phase = 'REACTION';
    if (responders.length === 0) resolveReactionStep(state, rng);
    return state;
  }

  if (action.type === 'SKIP_STRIKE') {
    finishTurnDraw(state, pIdx, rng);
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
function scoreCardValue(state, pIdx, card) {
  const p = state.players[pIdx];
  const w = (AI_PERSONAS[p.persona] || AI_PERSONAS.BALANCED).weights;
  let sc = 0;
  if (card.type === 'Crew') {
    sc = (card.isBoss ? w.boss : w.crew) + (card.atk || 0) * 1.4;
    if (p.crew.length < 2) sc += 2.0;
    if (card.effect === 'CREW_DRAW_1') sc += 2.2;
    else if (card.effect === 'CREW_HEAL_2') sc += (p.hp <= 16 ? 2.8 : 1.5);
    else if (card.effect === 'CREW_HEAT_1' || card.effect === 'CREW_PING_CROWN') sc += 1.4;
    if (p.crew.length >= CORE_RULES.board.maxCrew) sc -= 5.0;
  } else if (card.type === 'Boost') {
    sc = w.boost + (card.boostPower || 0) * 1.5 + (p.hp <= 15 ? 2.2 : 1.0);
    if (card.effect && card.effect.includes('HEAL')) sc += 2.2;
    if (card.effect === 'BOOST_THORNS_1' || card.effect === 'BOOST_HEAT_1_PWR_1') sc += 2.0;
    if (p.boosts.length >= CORE_RULES.board.maxBoosts) sc -= 4.5;
  } else if (card.type === 'Curse') {
    sc = w.curse + 1.5;
  } else if (card.type === 'Action') {
    sc = w.action + 1.4;
    if (card.effect === 'ACT_MELTDOWN' || card.effect === 'TRASH_DUMPSTER' || card.effect === 'VHS_LATEFEE') sc += 2.5;
    if (card.effect === 'JANUSZ_ZARZAD') sc += 2.2;
    if (card.effect === 'ACT_PURGE_HEAL2') {
      sc += p.curses.length * 4.5 + (p.hp <= 14 ? 2.5 : -1.0);
    }
    if (card.effect === 'DRAW2_HEAL2' || card.effect === 'BABCIA_GUILT') {
      sc += p.hp <= 16 ? 3.5 : 2.8;
    }
  } else if (card.type === 'Instant') {
    sc = 4.5 * w.nopeValue;
  }
  if (card.isBomb) sc += w.bombBonus;
  return sc;
}

export function chooseAIAction(state, pIdx, legalActions, rng) {
  if (!legalActions.length) return null;
  const p = state.players[pIdx];
  const w = (AI_PERSONAS[p.persona] || AI_PERSONAS.BALANCED).weights;
  const crownIdx = state.crownHolder;
  const rivals = livingPlayers(state).filter(r => r.idx !== pIdx);

  if (state.phase === 'REACTION' && state.pendingReaction) {
    const pr = state.pendingReaction;
    const top = pr.stack[pr.stack.length - 1];
    const passAction = legalActions.find(a => a.type === 'PASS_REACTION') || legalActions[0];
    const instants = legalActions.filter(a => a.type === 'PLAY_INSTANT');
    if (!instants.length) return passAction;

    let threatScore = 0;
    if (top.kind === 'STRIKE') {
      const pwr = getPlayerStrikePower(state, top.playerIdx);
      if (top.targetIdx === pIdx) {
        threatScore = pwr * 2.2 + (p.hp <= pwr + 2 ? 10 : 0);
      } else if (top.playerIdx === crownIdx && p.hp <= 10) {
        threatScore = 1.5;
      }
    } else if (top.kind === 'PLAY_CARD' && top.card) {
      if (top.targetIdx === pIdx) {
        threatScore = top.card.isBomb ? 9.0 : 5.5;
      } else if (top.card.isBomb || top.card.isBoss) {
        threatScore = 6.5;
      } else if (top.card.type === 'Crew' && top.playerIdx !== pIdx && getPlayerTotalCrewPower(state, top.playerIdx) >= getPlayerTotalCrewPower(state, pIdx)) {
        threatScore = 4.5;
      }
    } else if (top.kind === 'INSTANT') {
      const root = pr.stack[0];
      if (root.playerIdx === pIdx) {
        threatScore = root.card?.isBomb || root.kind === 'STRIKE' ? 8.5 : 5.0;
      }
    }

    threatScore *= w.nopeValue;
    if (threatScore < 5.0) return passAction;

    let bestInst = instants[0], bestInstSc = -999;
    for (const a of instants) {
      const card = p.hand[a.handIdx];
      let sc = 5.0;
      if (card.effect.startsWith('INST_DEFLECT')) sc += 3.0;
      if (card.effect === 'INST_MEDKIT' && top.targetIdx === pIdx) sc += 3.5;
      if (card.effect === 'INST_NOPE_BURN3' || card.effect === 'INST_NOPE_BURN2') sc += 2.0;
      if (a.redirectTargetIdx !== undefined && a.redirectTargetIdx === crownIdx) sc += 2.0;
      if (card.uncancellable && pr.stack.length === 1) sc -= 2.0; // save Double NOPE for stacks if possible
      sc += rng() * 0.8;
      if (sc > bestInstSc) { bestInstSc = sc; bestInst = a; }
    }
    return bestInstSc >= 5.2 ? bestInst : passAction;
  }

  let best = legalActions[0], bestScore = -999;
  for (const a of legalActions) {
    let sc = 0;
    if (a.type === 'PASS_DRAW') {
      sc = w.passDraw + (p.hand.length <= 2 ? 3.5 : 0);
    } else if (a.type === 'PLAY_CARD') {
      const card = p.hand[a.handIdx];
      sc = scoreCardValue(state, pIdx, card);
      if (a.targetIdx >= 0) {
        const tgt = state.players[a.targetIdx];
        const threat = tgt.hp + getPlayerTotalCrewPower(state, tgt.idx) * 1.4 + (tgt.idx === crownIdx ? 5 : 0);
        sc += threat * 0.25;
        if (tgt.hp <= 5) sc += 4.5; // finish weak rival
      }
    } else if (a.type === 'STRIKE') {
      const tgt = state.players[a.targetIdx];
      const finishBonus = tgt.hp <= a.power ? 20 : (tgt.hp <= a.power + 3 ? 6 : 0);
      const crownBonus = a.targetIdx === crownIdx ? 5.5 : 0;
      const thornsPenalty = tgt.faction.id === 'F05' ? -1.5 : 0;
      sc = (a.power * 2.0 + finishBonus + crownBonus + (25 - tgt.hp) * 0.35 + thornsPenalty) * w.strikeAggro;
      if (rivals.length > 0 && tgt.hp === Math.max(...rivals.map(r => r.hp))) sc += 1.5;
    } else if (a.type === 'SKIP_STRIKE') {
      sc = -5;
    } else if (a.type === 'DISCARD_CARD') {
      const card = p.hand[a.handIdx];
      sc = 20 - scoreCardValue(state, pIdx, card);
    }
    sc += rng() * 1.1;
    if (sc > bestScore) { bestScore = sc; best = a; }
  }
  return best;
}

// --- LLM PROMPT & STRICT VALIDATOR ADAPTER ---
export function buildLLMPrompt(state, pIdx, legalActions) {
  const p = state.players[pIdx];
  const crownHolder = state.crownHolder >= 0 ? state.players[state.crownHolder].faction.tag : 'None';
  const sec = state.currentSector;
  const standings = state.players.map(pl => {
    const pwr = getPlayerTotalCrewPower(state, pl.idx);
    const status = pl.eliminated ? 'ELIMINATED' : `${pl.hp} HP, Pwr:${pwr}, Crew:${pl.crew.length}/${CORE_RULES.board.maxCrew}, Boosts:${pl.boosts.length}, Curses:${pl.curses.length}`;
    return `${pl.faction.tag}${pl.idx === pIdx ? ' (YOU)' : ''}${pl.idx === state.crownHolder ? ' [CROWN]' : ''}: ${status}`;
  }).join(' | ');

  const handStr = p.hand.map(c => `${c.name} (${c.type}${c.atk ? `, ATK ${c.atk}` : ''}): ${c.rules}`).join('\n');
  const actionList = legalActions.map((a, i) => `[${i}] ${a.label}`).join('\n');

  return {
    system: `You are playtesting ${CORE_RULES.gameName} (${CORE_RULES.edition}) as "${p.faction.name}" (${p.faction.theme}).
Your Passive: ${p.faction.passiveName} — ${p.faction.passiveRules}
Goal: Drop rivals to 0 HP; Last Faction Standing wins! Hold Dominance Crown for Sector perks & Heat Detonations.
Respond with valid JSON ONLY: {"actionIndex": <integer>, "taunt": "<1 sentence>", "reason": "<short reason>"}.`,
    user: `ROUND ${state.round} | PHASE: ${state.phase} | SECTOR: "${sec.name}" (Heat ${state.sectorHeat}/${sec.heatLimit}, Crown: ${crownHolder})
Crown Perk: ${sec.crownPerkLabel} | Detonate: ${sec.detonateLabel}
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
      games: 0, wins: 0, totalHp: 0, totalDamage: 0, totalNopes: 0
    };
  }
  const actualCount = Math.min(playerCount, factionPool.length);
  const seatStats = Array.from({ length: actualCount }, (_, i) => ({ seat: i + 1, games: 0, wins: 0, totalHp: 0 }));
  const cardStats = {};
  const personaStats = {};
  for (const pid of PERSONA_LIST) personaStats[pid] = { id: pid, games: 0, wins: 0 };

  let totalRounds = 0, totalNopes = 0, totalDetonations = 0, totalEliminations = 0, totalActions = 0;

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
    totalDetonations += state.detonations;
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
      avgDetonationsPerGame: +(totalDetonations / games).toFixed(2),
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
      suggestions.push(`[${f.tag}] OVERPOWERED (${f.winRate}%, ${f.delta >= 0 ? '+' : ''}${f.delta}%): Lower Boss/Crew ATK by 1, reduce heal/burn on Signature Bombs by 1, or tighten passive trigger.`);
    } else if (f.status === 'UNDERPOWERED') {
      suggestions.push(`[${f.tag}] UNDERPOWERED (${f.winRate}%, ${f.delta}%): Raise Boss/Crew ATK by +1, boost Signature Bomb damage/heal by +1, or strengthen Passive.`);
    }
  }
  for (const s of report.fpaAlerts || []) {
    suggestions.push(`[FPA] ${s}: Tune seatEquity.seat1SkipRound1Strike, startingHandBySeat, or startingHpDeltaBySeat in spec/core_rules.json.`);
  }
  for (const c of (report.autoIncludes || []).slice(0, 3)) {
    suggestions.push(`[AUTO-INCLUDE] ${c.name} (${c.winRate}% WR / ${c.plays} plays): Reduce ATK/burn/heal by 1.`);
  }
  for (const c of (report.deadCards || []).slice(0, 3)) {
    suggestions.push(`[LOW-PLAY] ${c.name} (${c.playRatePct}% play rate): Increase impact or adjust AI heuristic score.`);
  }
  return suggestions;
}
