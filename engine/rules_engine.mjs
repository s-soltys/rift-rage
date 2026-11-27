// RIFT RAGE v2.0 — Deterministic Rules Engine + Heuristic Bot + LLM Prompt/Validator Adapter
// Zero dependencies: runs identically in Node.js (CLI harness) and Web Browser (Rift Rage Lab).

import { DEFAULT_FACTIONS, DEFAULT_DRAFT_CARDS, DEFAULT_SECTORS } from './game_data.mjs';

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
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

export function createGameState({
  factionIds = ['F01', 'F02', 'F03', 'F04'],
  pack = 'MIXED',
  seed = Date.now(),
  factionsData = DEFAULT_FACTIONS,
  draftCardsData = DEFAULT_DRAFT_CARDS,
  sectorsData = DEFAULT_SECTORS
} = {}) {
  const rng = mulberry32(seed);
  const fMap = new Map(factionsData.map(f => [f.id, f]));
  const players = factionIds.map((fid, idx) => {
    const f = structuredClone(fMap.get(fid) || factionsData[idx % factionsData.length]);
    return {
      idx,
      faction: f,
      glory: 0,
      energy: 6,
      gruntsInReserve: f.maxGrunts || 6,
      champInReserve: true,
      hand: [],
      schemes: [],
      tuckedUpgrades: [],
      curseMines: 0,
      passed: false,
      // Per-era trackers
      catShoveCount: 0,
      catNineLivesUsed: false,
      januszFreeGruntUsed: false,
      januszEnvyCount: 0,
      swarmEnergyCount: 0,
      swarmGloryCount: 0,
      champDiedThisEra: false,
      stats: { raidsWon: 0, raidsLost: 0, collapsesScored: 0, hazardsPlaced: 0, minesPlaced: 0, cardsPlayed: [] }
    };
  });

  // Build Sector Ring (5 active Sectors)
  let pool = sectorsData.filter(s => pack === 'MIXED' || s.pack === pack);
  if (pool.length < 6) pool = sectorsData.slice();
  pool = shuffle(pool.map(s => structuredClone(s)), rng);

  const activeSectors = pool.slice(0, 5).map((s, slot) => ({
    slot,
    ...s,
    rings: 0,
    hazardRings: 0,
    raidBonusClaimed: false,
    scorched: false,
    units: [] // { id, owner, isChamp, buffs }
  }));
  const sectorDeck = pool.slice(5);

  // Build Era Decks
  const eraDecks = { 1: [], 2: [], 3: [] };
  let cardUid = 1;
  for (const c of draftCardsData) {
    const qty = Number(c.qty) || 1;
    for (let q = 0; q < qty; q++) {
      eraDecks[c.era].push({ ...structuredClone(c), uid: `D${cardUid++}` });
    }
  }
  eraDecks[1] = shuffle(eraDecks[1], rng);
  eraDecks[2] = shuffle(eraDecks[2], rng);
  eraDecks[3] = shuffle(eraDecks[3], rng);

  const state = {
    seed,
    era: 1,
    firstPlayer: 0,
    turnPlayer: 0,
    unitSeq: 1,
    collapsesThisEra: 0,
    totalCollapses: 0,
    totalActions: 0,
    finished: false,
    players,
    sectors: activeSectors,
    sectorDeck,
    eraDecks,
    log: []
  };

  // Free starting Grunt for each player onto distinct sectors
  players.forEach((p, idx) => {
    const sec = state.sectors[idx % state.sectors.length];
    p.gruntsInReserve--;
    sec.units.push({ id: `U${state.unitSeq++}`, owner: p.idx, isChamp: false, buffs: 0 });
  });
  state.log.push(`=== GAME START (${players.map(p => p.faction.name).join(' vs ')}) ===`);
  return { state, rng };
}

export function adjSlots(slot, total = 5) {
  return [(slot - 1 + total) % total, (slot + 1) % total];
}

export function getUnitPower(state, sector, unit) {
  let pwr = unit.isChamp ? (state.players[unit.owner].faction.champPower || 3) : 1;
  pwr += (unit.buffs || 0) * 2;
  if (unit.isChamp) {
    const fid = state.players[unit.owner].faction.id;
    if (fid === 'F02') pwr += Math.min(3, sector.hazardRings); // Prezes w Passacie B5 TDI (cap +3)
    if (fid === 'F04') pwr += Math.min(2, Math.max(0, sector.units.length - 1)); // Brood Sovereign (cap +2)
  }
  return pwr;
}

export function getPlayerPowerInSector(state, sector, playerIdx) {
  return sector.units
    .filter(u => u.owner === playerIdx)
    .reduce((sum, u) => sum + getUnitPower(state, sector, u), 0);
}

export function getSectorLeader(state, sector) {
  if (sector.scorched || sector.units.length === 0) return -1;
  const scores = [];
  for (const p of state.players) {
    const pwr = getPlayerPowerInSector(state, sector, p.idx);
    if (pwr > 0) scores.push({ idx: p.idx, pwr, capy: p.faction.id === 'F06' });
  }
  if (!scores.length) return -1;
  scores.sort((a, b) => b.pwr - a.pwr || (b.capy ? 1 : 0) - (a.capy ? 1 : 0));
  if (scores.length > 1 && scores[0].pwr === scores[1].pwr && !scores[0].capy) return -1; // Tied -> no crown
  return scores[0].idx;
}

export function getGloryLeader(state, excludeIdx = -1) {
  let best = -1, bestVal = -999;
  for (const p of state.players) {
    if (p.idx === excludeIdx) continue;
    if (p.glory > bestVal) { bestVal = p.glory; best = p.idx; }
  }
  return best;
}

function addGlory(p, delta) {
  p.glory = Math.max(0, p.glory + delta);
}

function transferGlory(fromP, toP, amount) {
  const actual = Math.min(fromP.glory, amount);
  fromP.glory -= actual;
  toP.glory += actual;
  return actual;
}

function triggerUnitDestroyed(state, sector, unit, killerIdx = -1) {
  const owner = state.players[unit.owner];
  if (unit.isChamp) {
    // Space Cats: Admiral Whiskers Nine Lives!
    if (owner.faction.id === 'F01' && !owner.catNineLivesUsed) {
      const adj = adjSlots(sector.slot).map(s => state.sectors[s]).filter(s => !s.scorched);
      if (adj.length > 0) {
        owner.catNineLivesUsed = true;
        unit.buffs = 0;
        adj[0].units.push(unit);
        addGlory(owner, 2);
        state.log.push(`  [Nine Lives] Admiral Whiskers escapes to ${adj[0].name} (+2 Glory)!`);
        return;
      }
    }
    owner.champInReserve = true;
    owner.champDiedThisEra = true;
    // Void Cultists Champion On Death
    if (owner.faction.id === 'F03' && !sector.scorched) {
      sector.hazardRings++;
      owner.stats.hazardsPlaced++;
      const victimIdx = sector.units.findIndex(u => u.owner !== owner.idx && !u.isChamp);
      if (victimIdx >= 0) {
        const [v] = sector.units.splice(victimIdx, 1);
        triggerUnitDestroyed(state, sector, v, owner.idx);
      }
    }
  } else {
    owner.gruntsInReserve++;
  }

  // Void Cultists Passive: Martyrdom Engine (+1 Glory per unit destroyed)
  if (owner.faction.id === 'F03') {
    addGlory(owner, 1);
  }
  // Rift Overlord upgrade (anyone)
  for (const p of state.players) {
    if (p.tuckedUpgrades.includes('TUCK_OVERLORD')) addGlory(p, 1);
  }
  // Hazard Bounty (+1 Glory to killer if sector has Hazard Ring!)
  if (killerIdx >= 0 && killerIdx !== unit.owner && sector.hazardRings > 0) {
    addGlory(state.players[killerIdx], 1);
  }
}

function noteHazardOrMine(state, playerIdx, isMine = false) {
  const p = state.players[playerIdx];
  if (isMine) p.stats.minesPlaced++; else p.stats.hazardsPlaced++;
  if (p.faction.id === 'F04') {
    if (p.swarmEnergyCount < 2) { p.swarmEnergyCount++; p.energy = Math.min(9, p.energy + 1); }
    if (p.swarmGloryCount < 2) { p.swarmGloryCount++; addGlory(p, 1); }
  }
  if (p.tuckedUpgrades.includes('TUCK_SADISTIC')) addGlory(p, 2);
}

function noteChampDeployed(state, deployerIdx) {
  for (const p of state.players) {
    if (p.idx !== deployerIdx && p.faction.id === 'F02' && p.januszEnvyCount < 2) {
      p.januszEnvyCount++;
      addGlory(p, 1);
    }
  }
}

export function checkAndResolveCollapses(state, rng, depth = 0) {
  if (depth > 6) return;
  for (const sec of state.sectors) {
    if (sec.scorched) continue;
    if (sec.rings + sec.hazardRings >= sec.collapseHeight) {
      resolveSectorCollapse(state, sec, rng, depth);
    }
  }
}

export function resolveSectorCollapse(state, sec, rng, depth = 0) {
  if (sec.scorched) return;
  state.collapsesThisEra++;
  state.totalCollapses++;

  // Gravity Well Hub pre-scoring pull
  if (sec.twist === 'TWIST_PULL_ADJ') {
    for (const aslot of adjSlots(sec.slot)) {
      const asec = state.sectors[aslot];
      if (!asec.scorched && asec.units.length > 0) {
        const pulled = asec.units.shift();
        sec.units.push(pulled);
      }
    }
  }

  // Rank players
  const ranks = [];
  for (const p of state.players) {
    const pwr = getPlayerPowerInSector(state, sec, p.idx);
    if (pwr > 0) {
      const hasChamp = sec.units.some(u => u.owner === p.idx && u.isChamp);
      ranks.push({ idx: p.idx, pwr, capy: p.faction.id === 'F06', hasChamp });
    }
  }
  ranks.sort((a, b) => b.pwr - a.pwr || (b.capy ? 1 : 0) - (a.capy ? 1 : 0) || (b.hasChamp ? 1 : 0) - (a.hasChamp ? 1 : 0));

  const payouts = sec.vp;
  const summary = [];
  ranks.slice(0, 3).forEach((r, place) => {
    const p = state.players[r.idx];
    addGlory(p, payouts[place]);
    p.stats.collapsesScored++;
    if (p.tuckedUpgrades.includes('TUCK_SCAVENGER')) addGlory(p, 2);
    summary.push(`${p.faction.tag}:+${payouts[place]}`);
  });

  state.log.push(`  [COLLAPSE] ${sec.name} (H:${sec.rings}+${sec.hazardRings}Hz) -> ${summary.join(', ') || 'Empty'}`);

  // Collapse Twist
  const firstP = ranks[0] ? state.players[ranks[0].idx] : null;
  const secondP = ranks[1] ? state.players[ranks[1].idx] : null;

  if (sec.twist === 'TWIST_HAZARD_ALL') {
    const others = state.sectors.filter(s => s.slot !== sec.slot && !s.scorched);
    for (const r of ranks) {
      if (others.length) {
        others[Math.floor(rng() * others.length)].hazardRings++;
        noteHazardOrMine(state, r.idx, false);
      }
    }
  } else if (sec.twist === 'TWIST_TAX_1ST' && firstP && secondP) {
    transferGlory(firstP, secondP, 2);
  } else if (sec.twist === 'TWIST_ABSENT_EN') {
    const present = new Set(ranks.map(r => r.idx));
    for (const p of state.players) if (!present.has(p.idx)) p.energy = Math.min(9, p.energy + 1);
  } else if (sec.twist === 'TWIST_2ND_STEAL' && firstP && secondP) {
    transferGlory(firstP, secondP, 1);
  } else if (sec.twist === 'TWIST_CHAIN_RINGS') {
    for (const aslot of adjSlots(sec.slot)) {
      if (!state.sectors[aslot].scorched) state.sectors[aslot].rings++;
    }
  } else if (sec.twist === 'TWIST_HAZARD_PAYOUT' && firstP) {
    addGlory(firstP, sec.hazardRings * 2);
  } else if (sec.twist === 'TWIST_BLAST_ADJ') {
    for (const aslot of adjSlots(sec.slot)) {
      const asec = state.sectors[aslot];
      const gi = asec.units.findIndex(u => !u.isChamp);
      if (gi >= 0) {
        const [v] = asec.units.splice(gi, 1);
        triggerUnitDestroyed(state, asec, v, -1);
      }
    }
  } else if (sec.twist === 'TWIST_EVAC_1ST' && firstP) {
    const ui = sec.units.findIndex(u => u.owner === firstP.idx);
    const adj = adjSlots(sec.slot).map(s => state.sectors[s]).filter(s => !s.scorched);
    if (ui >= 0 && adj.length) {
      const [evac] = sec.units.splice(ui, 1);
      adj[0].units.push(evac);
    }
  } else if (sec.twist === 'TWIST_DETONATE_MINES') {
    for (const p of state.players) {
      if (p.curseMines > 0) {
        addGlory(p, -p.curseMines);
        p.curseMines = 0;
      }
    }
  } else if (sec.twist === 'TWIST_TOP2_EN') {
    if (firstP) firstP.energy = Math.min(9, firstP.energy + 1);
    if (secondP) secondP.energy = Math.min(9, secondP.energy + 1);
  } else if (sec.twist === 'TWIST_SNIPE_1ST' && firstP) {
    for (const s of state.sectors) {
      if (s.slot === sec.slot || s.scorched) continue;
      const gi = s.units.findIndex(u => u.owner !== firstP.idx && !u.isChamp);
      if (gi >= 0) {
        const [v] = s.units.splice(gi, 1);
        triggerUnitDestroyed(state, s, v, firstP.idx);
        break;
      }
    }
  }

  // Vaporize remaining units
  const doomed = sec.units.splice(0, sec.units.length);
  for (const u of doomed) triggerUnitDestroyed(state, sec, u, -1);

  sec.rings = 0;
  sec.hazardRings = 0;
  sec.raidBonusClaimed = false;

  if (state.era === 3) {
    sec.scorched = true;
    state.log.push(`  [SCORCHED] Slot ${sec.slot + 1} permanently destroyed in Era III!`);
  } else if (state.sectorDeck.length > 0) {
    const next = state.sectorDeck.shift();
    Object.assign(sec, { ...next, slot: sec.slot, rings: 0, hazardRings: 0, raidBonusClaimed: false, scorched: false, units: [] });
  }

  // Chain reaction collapses
  checkAndResolveCollapses(state, rng, depth + 1);
}

// --- PHASE 1: DRAFT ---
export function runEraDraft(state, rng, pickCardFn) {
  const n = state.players.length;
  const dealCount = n <= 4 ? 6 : 5;
  const deck = state.eraDecks[state.era];
  let hands = state.players.map(() => deck.splice(0, dealCount));

  // Reset per-Era state
  state.collapsesThisEra = 0;
  const startEn = state.era === 1 ? 6 : (state.era === 2 ? 7 : 8);
  for (const p of state.players) {
    p.energy = startEn;
    p.passed = false;
    p.catShoveCount = 0;
    p.catNineLivesUsed = false;
    p.januszFreeGruntUsed = false;
    p.januszEnvyCount = 0;
    p.swarmEnergyCount = 0;
    p.swarmGloryCount = 0;
    p.champDiedThisEra = false;
  }
  for (const s of state.sectors) s.raidBonusClaimed = false;

  // Draft 4 cards
  for (let round = 0; round < 4; round++) {
    const picks = state.players.map((p, i) => {
      const h = hands[i];
      if (!h.length) return -1;
      return pickCardFn(state, i, h, rng);
    });
    state.players.forEach((p, i) => {
      const idx = picks[i];
      if (idx >= 0 && idx < hands[i].length) {
        const [card] = hands[i].splice(idx, 1);
        p.hand.push(card);
      }
    });
    // Pass Left (Eras 1,3) or Right (Era 2)
    if (state.era === 2) {
      hands = [hands[n - 1], ...hands.slice(0, n - 1)];
    } else {
      hands = [...hands.slice(1), hands[0]];
    }
  }

  // Choose 1 of 2 Faction Signature Cards
  for (const p of state.players) {
    const sigChoices = [structuredClone(p.faction.sigA), structuredClone(p.faction.sigB)];
    const chosenIdx = pickCardFn(state, p.idx, sigChoices, rng);
    p.hand.push(sigChoices[chosenIdx === 1 ? 1 : 0]);
  }
  state.log.push(`--- ERA ${state.era} DRAFT COMPLETE (Starting Energy: ${startEn}) ---`);
}

// --- PHASE 2: STRICT LEGAL ACTIONS ---
export function getLegalActions(state, pIdx) {
  const p = state.players[pIdx];
  const actions = [{ type: 'PASS', label: 'Pass (end Era turns)' }];
  if (p.passed) return actions;

  const activeSecs = state.sectors.filter(s => !s.scorched);
  if (!activeSecs.length) return actions;

  // 1. Deploy Grunt
  const gruntCost = (p.faction.id === 'F02' && !p.januszFreeGruntUsed) ? 0 : 1;
  if (p.gruntsInReserve > 0 && p.energy >= gruntCost) {
    for (const s of activeSecs) {
      actions.push({
        type: 'DEPLOY_GRUNT', sector: s.slot, cost: gruntCost,
        label: `Deploy Grunt -> ${s.name} (${gruntCost} EN)`
      });
    }
  }

  // 2. Deploy Champion
  const champCost = p.faction.champCost || 2;
  if (p.champInReserve && p.energy >= champCost) {
    for (const s of activeSecs) {
      actions.push({
        type: 'DEPLOY_CHAMPION', sector: s.slot, cost: champCost,
        label: `Deploy ${p.faction.champName} -> ${s.name} (${champCost} EN, +1 Ring)`
      });
    }
  }

  // 3. March (1 EN)
  if (p.energy >= 1) {
    for (const s of activeSecs) {
      if (s.units.some(u => u.owner === pIdx)) {
        for (const to of adjSlots(s.slot)) {
          if (!state.sectors[to].scorched) {
            actions.push({
              type: 'MARCH', from: s.slot, to, cost: 1,
              label: `March ${s.name} -> ${state.sectors[to].name} (1 EN)`
            });
          }
        }
      }
    }
  }

  // 4. Play Non-Combat Cards
  p.hand.forEach((c, hi) => {
    if (c.type === 'Combat') return;
    if (c.type === 'Scheme' && p.schemes.length >= 2) return;
    if (p.energy < (c.cost || 0)) return;
    if (c.effect === 'VOID_ACCEL' && !activeSecs.some(s => s.units.some(u => u.owner === pIdx && !u.isChamp))) return;
    if (c.effect === 'FORCE_COLLAPSE' && !activeSecs.some(s => s.rings + s.hazardRings >= 2)) return;
    actions.push({
      type: 'PLAY_CARD', handIdx: hi, cardId: c.id, cardName: c.name, cost: c.cost || 0,
      label: `Play ${c.name} [${c.type}] (${c.cost || 0} EN)`
    });
  });

  // 5. Instigate a Raid (0 EN!) — allowed if player has units there & (bonus unclaimed OR enemy present)
  for (const s of activeSecs) {
    const mine = s.units.some(u => u.owner === pIdx);
    const enemy = s.units.some(u => u.owner !== pIdx);
    if (mine && (!s.raidBonusClaimed || enemy)) {
      actions.push({
        type: 'RAID', sector: s.slot, cost: 0,
        label: `Instigate Raid at ${s.name} (0 EN)`
      });
    }
  }

  return actions;
}

function chooseBestCombatCard(state, pIdx, sector, raiderIdx, rng) {
  const p = state.players[pIdx];
  const combatCards = p.hand
    .map((c, idx) => ({ c, idx }))
    .filter(x => x.c.type === 'Combat');
  if (!combatCards.length) return null;

  const myBase = getPlayerPowerInSector(state, sector, pIdx);
  const maxEnemy = Math.max(0, ...state.players
    .filter(o => o.idx !== pIdx)
    .map(o => getPlayerPowerInSector(state, sector, o.idx)));

  // Score each combat card tactically
  let best = combatCards[0], bestScore = -999;
  for (const item of combatCards) {
    const c = item.c;
    let sc = (c.power || 0) * 1.4;
    if (c.effect.startsWith('LOSE_') || c.effect === 'VOID_BARGAIN') {
      // Awesome when behind!
      sc += (myBase < maxEnemy ? 8 : -2);
    } else if (c.effect === 'PWR_PER_HAZARD_3') {
      sc += sector.hazardRings * 4;
    } else if (c.effect === 'SWARM_CONSUME' || c.effect === 'BEFORE_HAZARD_KILL') {
      sc += sector.hazardRings > 0 ? 6 : 0;
    } else if (c.effect === 'BEFORE_CANCEL') {
      sc += 4;
    }
    sc += rng() * 0.5;
    if (sc > bestScore) { bestScore = sc; best = item; }
  }
  return best;
}

function resolveRaid(state, sector, raiderIdx, rng) {
  const raider = state.players[raiderIdx];

  // Call to Arms: other players may pull 1 unit from adjacent (or ANY if Vulture Thrusters)
  for (const p of state.players) {
    if (p.idx === raiderIdx) continue;
    const sources = p.tuckedUpgrades.includes('TUCK_VULTURE')
      ? state.sectors.filter(s => s.slot !== sector.slot && !s.scorched)
      : adjSlots(sector.slot).map(sl => state.sectors[sl]).filter(s => !s.scorched);

    for (const src of sources) {
      const ui = src.units.findIndex(u => u.owner === p.idx);
      if (ui >= 0 && rng() < 0.65) {
        const [u] = src.units.splice(ui, 1);
        sector.units.push(u);
        break;
      }
    }
  }

  // Orbital Repo Passive: Hostile Takeover (steal 1 Energy)
  for (const p of state.players) {
    if (p.idx !== raiderIdx && p.faction.id === 'F05' && sector.units.some(u => u.owner === p.idx)) {
      if (raider.energy > 0) {
        raider.energy--;
        p.energy = Math.min(9, p.energy + 1);
      }
    }
  }

  // Space Cats Passive on Raid (up to 2x/Era, +2 Glory on shove!)
  if (raider.faction.id === 'F01' && raider.catShoveCount < 2) {
    const ei = sector.units.findIndex(u => u.owner !== raiderIdx && !u.isChamp);
    const adj = adjSlots(sector.slot).map(sl => state.sectors[sl]).filter(s => !s.scorched);
    if (ei >= 0 && adj.length) {
      raider.catShoveCount++;
      const [shoved] = sector.units.splice(ei, 1);
      adj[0].units.push(shoved);
      adj[0].rings++;
      addGlory(raider, 2);
    }
  }

  const participants = state.players
    .filter(p => sector.units.some(u => u.owner === p.idx))
    .map(p => p.idx);

  // Uncontested Raid -> Raider wins immediately!
  if (participants.length === 1) {
    applyRaidBonus(state, sector, raiderIdx, rng);
    sector.rings++;
    state.log.push(`  [RAID] ${raider.faction.tag} claims uncontested ${sector.name} (+1 Ring)`);
    return;
  }

  // Simultaneous Combat Card selection
  const played = new Map(); // pIdx -> { c, idx }
  for (const pIdx of participants) {
    const choice = chooseBestCombatCard(state, pIdx, sector, raiderIdx, rng);
    if (choice) {
      played.set(pIdx, choice.c);
      state.players[pIdx].hand.splice(choice.idx, 1);
      state.players[pIdx].stats.cardsPlayed.push(choice.c.name);
    }
  }

  // Check Eldritch Eclipse cancel
  let eclipseOwner = -1;
  for (const [pIdx, c] of played.entries()) {
    if (c.effect === 'BEFORE_CANCEL') { eclipseOwner = pIdx; break; }
  }

  // Resolve Before Combat effects
  const bonusPwr = new Map();
  for (const [pIdx, c] of played.entries()) {
    if (eclipseOwner >= 0 && pIdx !== eclipseOwner) continue;
    const p = state.players[pIdx];
    if (c.effect === 'BEFORE_HAZARD_1') {
      sector.hazardRings++;
      noteHazardOrMine(state, pIdx, false);
    } else if (c.effect === 'BEFORE_STEAL_EN2') {
      const rival = participants.find(x => x !== pIdx && state.players[x].energy > 0);
      if (rival !== undefined) {
        const amt = Math.min(2, state.players[rival].energy);
        state.players[rival].energy -= amt;
        p.energy = Math.min(9, p.energy + amt);
      }
    } else if (c.effect === 'JANUSZ_PODWYZKI') {
      let extra = 0;
      for (const rIdx of participants) {
        if (rIdx === pIdx) continue;
        if (state.players[rIdx].energy > 0) state.players[rIdx].energy--;
        else extra += 2;
      }
      bonusPwr.set(pIdx, (bonusPwr.get(pIdx) || 0) + extra);
    } else if (c.effect === 'SWARM_CONSUME' || c.effect === 'BEFORE_HAZARD_KILL') {
      if (sector.hazardRings > 0) {
        const ei = sector.units.findIndex(u => u.owner !== pIdx && !u.isChamp);
        if (ei >= 0) {
          const [v] = sector.units.splice(ei, 1);
          triggerUnitDestroyed(state, sector, v, pIdx);
          addGlory(p, 2);
        }
      }
    } else if (c.effect === 'CAT_ZOOMIES') {
      const ei = sector.units.findIndex(u => u.owner !== pIdx && !u.isChamp);
      const adj = adjSlots(sector.slot).map(sl => state.sectors[sl]).filter(s => !s.scorched);
      if (ei >= 0 && adj.length) {
        const [sh] = sector.units.splice(ei, 1);
        adj[0].units.push(sh);
        addGlory(p, 2);
      }
    } else if (c.effect === 'CAPY_COPY') {
      let maxEnemyCardPwr = 2;
      for (const [oIdx, oc] of played.entries()) {
        if (oIdx !== pIdx && (oc.power || 0) > maxEnemyCardPwr) maxEnemyCardPwr = oc.power;
      }
      bonusPwr.set(pIdx, maxEnemyCardPwr - 2);
    } else if (c.effect === 'PWR_PER_HAZARD_3') {
      bonusPwr.set(pIdx, sector.hazardRings * 3);
    }
  }

  // Compute Total Power
  const totals = participants.map(pIdx => {
    const c = played.get(pIdx);
    const base = getPlayerPowerInSector(state, sector, pIdx);
    const cp = c ? (c.power || 0) : 0;
    const bp = bonusPwr.get(pIdx) || 0;
    return { pIdx, total: base + cp + bp, capy: state.players[pIdx].faction.id === 'F06' };
  }).filter(t => sector.units.some(u => u.owner === t.pIdx));

  if (!totals.length) { sector.rings++; return; }
  totals.sort((a, b) => b.total - a.total || (b.capy ? 1 : 0) - (a.capy ? 1 : 0));

  const isTie = totals.length > 1 && totals[0].total === totals[1].total && !totals[0].capy;
  const winnerIdx = isTie ? -1 : totals[0].pIdx;

  // Resolve Outcomes
  let nukeAll = false;
  for (const t of totals) {
    const p = state.players[t.pIdx];
    const c = played.get(t.pIdx);
    if (t.pIdx === winnerIdx) {
      p.stats.raidsWon++;
      applyRaidBonus(state, sector, winnerIdx, rng);
      if (p.faction.id === 'F05') {
        for (const loser of totals) {
          if (loser.pIdx !== winnerIdx) transferGlory(state.players[loser.pIdx], p, 1);
        }
      }
      // Winner discards played card (already removed from hand)
    } else {
      p.stats.raidsLost++;
      // Loser returns Combat card to hand!
      if (c) {
        p.hand.push(c);
        // Trigger "If you lose" effects (unless cancelled by Eclipse)
        if (!(eclipseOwner >= 0 && t.pIdx !== eclipseOwner)) {
          if (c.effect === 'LOSE_STEAL_2' && winnerIdx >= 0) transferGlory(state.players[winnerIdx], p, 2);
          if (c.effect === 'LOSE_EN2_VP2') { p.energy = Math.min(9, p.energy + 2); addGlory(p, 2); }
          if (c.effect === 'VOID_BARGAIN' && winnerIdx >= 0) {
            transferGlory(state.players[winnerIdx], p, 2);
            sector.hazardRings++;
            noteHazardOrMine(state, t.pIdx, false);
          }
          if (c.effect === 'LOSE_STEAL_3_KILL' && winnerIdx >= 0) {
            transferGlory(state.players[winnerIdx], p, 3);
            const wi = sector.units.findIndex(u => u.owner === winnerIdx && !u.isChamp);
            if (wi >= 0) {
              const [v] = sector.units.splice(wi, 1);
              triggerUnitDestroyed(state, sector, v, t.pIdx);
            }
          }
          if (c.effect === 'LOSE_NUKE_ALL') nukeAll = true;
        }
      }
      // Destroy all losing units in sector
      const lostUnits = [];
      sector.units = sector.units.filter(u => {
        if (u.owner === t.pIdx) { lostUnits.push(u); return false; }
        return true;
      });
      for (const u of lostUnits) triggerUnitDestroyed(state, sector, u, winnerIdx);
    }
  }

  if (nukeAll && winnerIdx >= 0) {
    const survivors = sector.units.splice(0, sector.units.length);
    for (const u of survivors) triggerUnitDestroyed(state, sector, u, -1);
  }

  sector.rings++;
  const winStr = winnerIdx >= 0 ? state.players[winnerIdx].faction.tag : 'MUTUAL TIE';
  state.log.push(`  [RAID] ${sector.name}: ${totals.map(t => `${state.players[t.pIdx].faction.tag}(${t.total})`).join(' vs ')} -> ${winStr}`);
}

function applyRaidBonus(state, sector, pIdx, rng) {
  if (sector.raidBonusClaimed) return;
  sector.raidBonusClaimed = true;
  const p = state.players[pIdx];
  switch (sector.raidBonus) {
    case 'VP2': addGlory(p, 2); break;
    case 'EN1_VP1': p.energy = Math.min(9, p.energy + 1); addGlory(p, 1); break;
    case 'EN2': p.energy = Math.min(9, p.energy + 2); break;
    case 'VP2_RING1': addGlory(p, 2); sector.rings++; break;
    case 'HAZARD1': {
      const active = state.sectors.filter(s => !s.scorched);
      if (active.length) { active[Math.floor(rng() * active.length)].hazardRings++; noteHazardOrMine(state, pIdx, false); }
      break;
    }
    case 'RING1': {
      const active = state.sectors.filter(s => !s.scorched);
      if (active.length) active[Math.floor(rng() * active.length)].rings++;
      break;
    }
    case 'BUFF1': {
      const u = sector.units.find(x => x.owner === pIdx);
      if (u) u.buffs++;
      break;
    }
    case 'FREE_GRUNT': {
      if (p.gruntsInReserve > 0) {
        p.gruntsInReserve--;
        sector.units.push({ id: `U${state.unitSeq++}`, owner: pIdx, isChamp: false, buffs: 0 });
      }
      break;
    }
    case 'SHOVE1': {
      const ei = sector.units.findIndex(x => x.owner !== pIdx);
      const adj = adjSlots(sector.slot).map(sl => state.sectors[sl]).filter(s => !s.scorched);
      if (ei >= 0 && adj.length) {
        const [sh] = sector.units.splice(ei, 1);
        adj[0].units.push(sh);
      }
      break;
    }
  }
}

export function applyAction(state, pIdx, action, rng) {
  const p = state.players[pIdx];
  state.totalActions++;

  if (action.type === 'PASS') {
    p.passed = true;
    return;
  }

  const cost = action.cost || 0;
  p.energy = Math.max(0, p.energy - cost);

  if (action.type === 'DEPLOY_GRUNT') {
    if (p.faction.id === 'F02' && !p.januszFreeGruntUsed) p.januszFreeGruntUsed = true;
    p.gruntsInReserve--;
    const sec = state.sectors[action.sector];
    sec.units.push({ id: `U${state.unitSeq++}`, owner: pIdx, isChamp: false, buffs: 0 });
    state.log.push(`  ${p.faction.tag} deploys Grunt -> ${sec.name}`);
  } else if (action.type === 'DEPLOY_CHAMPION') {
    p.champInReserve = false;
    noteChampDeployed(state, pIdx);
    const sec = state.sectors[action.sector];
    const champ = { id: `U${state.unitSeq++}`, owner: pIdx, isChamp: true, buffs: 0 };
    sec.units.push(champ);
    sec.rings++; // Heavy Drop!
    state.log.push(`  ${p.faction.tag} drops ${p.faction.champName} -> ${sec.name} (+1 Ring)`);
    // Champion On-Deploy abilities
    if (p.faction.id === 'F02') { // Prezes w Passacie B5 TDI (wyciety DPF -> Hazard Ring!)
      sec.hazardRings++;
      noteHazardOrMine(state, pIdx, false);
    } else if (p.faction.id === 'F05') { // Debt Collector Mech
      let stolen = 0;
      for (const o of state.players) {
        if (o.idx !== pIdx && stolen < 2 && sec.units.some(u => u.owner === o.idx)) {
          stolen += transferGlory(o, p, 1);
        }
      }
      p.energy = Math.min(9, p.energy + 1);
    } else if (p.faction.id === 'F06') { // Hot-Spring Sovereign
      const targetUnit = sec.units.find(u => u.owner === pIdx) || champ;
      targetUnit.buffs++;
      addGlory(p, 1);
    }
  } else if (action.type === 'MARCH') {
    const fromSec = state.sectors[action.from];
    const toSec = state.sectors[action.to];
    let moved = 0;
    fromSec.units = fromSec.units.filter(u => {
      if (u.owner === pIdx && moved < 2) { moved++; toSec.units.push(u); return false; }
      return true;
    });
    // Space Cats Passive on March (up to 2x/Era, +2 Glory!)
    if (p.faction.id === 'F01' && p.catShoveCount < 2) {
      const ei = toSec.units.findIndex(u => u.owner !== pIdx && !u.isChamp);
      const adj = adjSlots(toSec.slot).map(sl => state.sectors[sl]).filter(s => !s.scorched);
      if (ei >= 0 && adj.length) {
        p.catShoveCount++;
        const [sh] = toSec.units.splice(ei, 1);
        adj[0].units.push(sh);
        adj[0].rings++;
        addGlory(p, 2);
      }
    }
    state.log.push(`  ${p.faction.tag} marches ${moved} unit(s) ${fromSec.name} -> ${toSec.name}`);
  } else if (action.type === 'RAID') {
    resolveRaid(state, state.sectors[action.sector], pIdx, rng);
  } else if (action.type === 'PLAY_CARD') {
    const [card] = p.hand.splice(action.handIdx, 1);
    p.stats.cardsPlayed.push(card.name);
    resolveNonCombatCard(state, pIdx, card, rng);
  }

  checkAndResolveCollapses(state, rng);
}

function resolveNonCombatCard(state, pIdx, card, rng) {
  const p = state.players[pIdx];
  const active = state.sectors.filter(s => !s.scorched);
  const leaderIdx = getGloryLeader(state, pIdx);
  const leader = leaderIdx >= 0 ? state.players[leaderIdx] : null;

  if (card.type === 'Scheme') {
    p.schemes.push(card);
    state.log.push(`  ${p.faction.tag} places a secret Scheme face-down`);
    return;
  }

  state.log.push(`  ${p.faction.tag} plays ${card.name} (${card.type})`);

  switch (card.effect) {
    case 'CAT_FITS': {
      const empty = active.find(s => !s.units.some(u => u.owner === pIdx)) || active[0];
      if (empty && p.gruntsInReserve > 0) {
        p.gruntsInReserve--;
        empty.units.push({ id: `U${state.unitSeq++}`, owner: pIdx, isChamp: false, buffs: 0 });
      }
      addGlory(p, 3);
      break;
    }
    case 'JANUSZ_ZARZAD': {
      if (leader) transferGlory(leader, p, 2);
      break;
    }
    case 'VOID_ACCEL': {
      const sec = active.find(s => s.units.some(u => u.owner === pIdx && !u.isChamp));
      if (sec) {
        const ui = sec.units.findIndex(u => u.owner === pIdx && !u.isChamp);
        const [u] = sec.units.splice(ui, 1);
        triggerUnitDestroyed(state, sec, u, -1);
        sec.rings += 2;
        addGlory(p, 2);
      }
      break;
    }
    case 'SWARM_SPORE':
    case 'HAZARD_2_SECTORS': {
      const targets = shuffle(active, rng).slice(0, 2);
      for (const t of targets) { t.hazardRings++; noteHazardOrMine(state, pIdx, false); }
      break;
    }
    case 'REPO_SEIZE':
    case 'STEAL_BUFF': {
      let stolen = false;
      for (const s of active) {
        const eu = s.units.find(u => u.owner !== pIdx && u.buffs > 0);
        if (eu) {
          eu.buffs--;
          const mu = active.flatMap(x => x.units).find(u => u.owner === pIdx);
          if (mu) mu.buffs++;
          stolen = true;
          break;
        }
      }
      if (!stolen && leader) {
        transferGlory(leader, p, 2);
      }
      break;
    }
    case 'CAPY_SPLASH': {
      if (leader) { leader.curseMines++; noteHazardOrMine(state, pIdx, true); }
      const sec = active.find(s => s.units.some(u => u.owner === pIdx) && s.units.some(u => u.owner !== pIdx));
      if (sec) {
        const ei = sec.units.findIndex(u => u.owner !== pIdx && !u.isChamp);
        const adj = adjSlots(sec.slot).map(sl => state.sectors[sl]).filter(s => !s.scorched);
        if (ei >= 0 && adj.length) {
          const [sh] = sec.units.splice(ei, 1);
          adj[0].units.push(sh);
        }
      }
      break;
    }
    case 'MINE_AND_STEAL_EN': {
      if (leader) {
        leader.curseMines++;
        noteHazardOrMine(state, pIdx, true);
        if (leader.energy > 0) { leader.energy--; p.energy = Math.min(9, p.energy + 1); }
      }
      break;
    }
    case 'ADD_COLLAPSE_2':
    case 'ADD_COLLAPSE_3': {
      const amt = card.effect === 'ADD_COLLAPSE_3' ? 3 : 2;
      // Pick sector where player leads, else closest to collapse
      const target = active.slice().sort((a, b) => {
        const la = getSectorLeader(state, a) === pIdx ? 10 : 0;
        const lb = getSectorLeader(state, b) === pIdx ? 10 : 0;
        return (lb + b.rings + b.hazardRings) - (la + a.rings + a.hazardRings);
      })[0];
      if (target) target.rings += amt;
      break;
    }
    case 'SHOVE_2': {
      const sec = active.find(s => s.units.some(u => u.owner !== pIdx && !u.isChamp));
      const adj = sec ? adjSlots(sec.slot).map(sl => state.sectors[sl]).filter(s => !s.scorched) : [];
      if (sec && adj.length) {
        let moved = 0;
        sec.units = sec.units.filter(u => {
          if (u.owner !== pIdx && !u.isChamp && moved < 2) { moved++; adj[0].units.push(u); return false; }
          return true;
        });
      }
      break;
    }
    case 'BUFF_1_VP_1':
    case 'BUFF_2':
    case 'BUFF_2_VP_2': {
      const myUnits = active.flatMap(s => s.units).filter(u => u.owner === pIdx);
      const count = card.effect === 'BUFF_1_VP_1' ? 1 : 2;
      if (myUnits.length) myUnits[0].buffs += count;
      if (card.effect === 'BUFF_1_VP_1') addGlory(p, 1);
      if (card.effect === 'BUFF_2_VP_2') addGlory(p, 2);
      break;
    }
    case 'TUCK_SCAVENGER':
    case 'TUCK_SADISTIC':
    case 'TUCK_VULTURE':
    case 'TUCK_OVERLORD': {
      if (p.tuckedUpgrades.length >= 3) p.tuckedUpgrades.shift();
      p.tuckedUpgrades.push(card.effect);
      break;
    }
    case 'FORCE_COLLAPSE': {
      const cand = active.filter(s => s.rings + s.hazardRings >= 2)
        .sort((a, b) => getPlayerPowerInSector(state, b, pIdx) - getPlayerPowerInSector(state, a, pIdx))[0];
      if (cand) resolveSectorCollapse(state, cand, rng);
      break;
    }
    case 'MINE_ALL_ENEMIES': {
      for (const o of state.players) {
        if (o.idx !== pIdx) { o.curseMines++; noteHazardOrMine(state, pIdx, true); }
      }
      break;
    }
    case 'PROXY_RAID': {
      addGlory(p, 2);
      const sec = active.find(s => !s.units.some(u => u.owner === pIdx) && s.units.length >= 2);
      if (sec) resolveRaid(state, sec, sec.units[0].owner, rng);
      break;
    }
    case 'STEAL_3_LEADER': {
      if (leader) transferGlory(leader, p, 3);
      break;
    }
  }
}

export function resolveEndOfEra(state) {
  // 1. Curse Mines & Hazard Rot
  for (const p of state.players) {
    if (p.curseMines > 0) {
      addGlory(p, -p.curseMines * 2);
      p.curseMines = 0;
    }
  }
  for (const s of state.sectors) {
    if (!s.scorched && s.hazardRings > 0) {
      const lead = getSectorLeader(state, s);
      if (lead >= 0 && state.players[lead].faction.id !== 'F06') {
        addGlory(state.players[lead], -s.hazardRings);
      }
    }
  }

  // 2. Reveal Schemes
  const totalHazards = state.sectors.reduce((acc, s) => acc + (s.scorched ? 0 : s.hazardRings), 0);
  const tallest = state.sectors.filter(s => !s.scorched)
    .sort((a, b) => (b.rings + b.hazardRings) - (a.rings + a.hazardRings))[0];

  for (const p of state.players) {
    const myUnitsOnBoard = state.sectors.reduce((acc, s) => acc + s.units.filter(u => u.owner === p.idx).length, 0);
    const crowns = state.sectors.filter(s => !s.scorched && getSectorLeader(state, s) === p.idx).length;
    for (const sch of p.schemes) {
      let ok = false, pts = 0;
      if (sch.effect === 'SCH_COLLAPSE_2') { ok = state.collapsesThisEra >= 2; pts = 4; }
      else if (sch.effect === 'SCH_HAZARD_2') { ok = totalHazards >= 2; pts = 4; }
      else if (sch.effect === 'SCH_ZERO_UNITS') { ok = myUnitsOnBoard === 0; pts = 5; }
      else if (sch.effect === 'SCH_TALLEST') { ok = tallest && getSectorLeader(state, tallest) === p.idx; pts = 6; }
      else if (sch.effect === 'SCH_CHAMP_DIED') { ok = p.champDiedThisEra; pts = 6; }
      else if (sch.effect === 'SCH_DOMINATE_2') { ok = crowns >= 2; pts = 8; }
      else if (sch.effect === 'SCH_CHAOS_3') { ok = totalHazards >= 3; pts = 8; }
      if (ok) {
        addGlory(p, pts);
        state.log.push(`  [SCHEME] ${p.faction.tag} scores ${sch.name} (+${pts} Glory!)`);
      }
    }
    p.schemes = [];
    // Carry over 1 card max (prefer Combat)
    p.hand = p.hand.filter(c => !c.id.includes('-')).slice(0, 1);
  }

  state.log.push(`=== END OF ERA ${state.era}: ${state.players.map(p => `${p.faction.tag}:${p.glory}`).join(' | ')} ===`);
  if (state.era >= 3) {
    state.finished = true;
  } else {
    state.era++;
    state.firstPlayer = (state.firstPlayer + 1) % state.players.length;
    state.turnPlayer = state.firstPlayer;
  }
}

// --- TACTICAL HEURISTIC BOT ---
export function heuristicDraftPick(state, pIdx, cards, rng) {
  const p = state.players[pIdx];
  let best = 0, bestScore = -999;
  cards.forEach((c, idx) => {
    let sc = (c.power || 0) * 1.3;
    if (c.type === 'Sabotage') sc += 3.5;
    if (c.type === 'Upgrade') sc += (state.era === 1 ? 4.2 : 2.8);
    if (c.type === 'Scheme') sc += 3.2;
    if (p.faction.id === 'F03' && (c.effect.startsWith('LOSE_') || c.effect === 'SCH_CHAMP_DIED')) sc += 3;
    if (p.faction.id === 'F04' && (c.effect.includes('HAZARD') || c.effect === 'TUCK_SADISTIC')) sc += 3.5;
    if (p.faction.id === 'F02' && c.cost === 0) sc += 1.5;
    sc += rng() * 1.2;
    if (sc > bestScore) { bestScore = sc; best = idx; }
  });
  return best;
}

export function heuristicChooseAction(state, pIdx, legalActions, rng) {
  const p = state.players[pIdx];
  let best = legalActions[0], bestScore = -999;
  for (const a of legalActions) {
    let sc = 0;
    if (a.type === 'PASS') {
      sc = p.energy === 0 ? 5 : -10;
    } else if (a.type === 'DEPLOY_CHAMPION') {
      const sec = state.sectors[a.sector];
      sc = 9 + (sec.rings + sec.hazardRings) * 1.8 + sec.vp[0] * 0.5;
    } else if (a.type === 'DEPLOY_GRUNT') {
      const sec = state.sectors[a.sector];
      const mine = getPlayerPowerInSector(state, sec, pIdx);
      sc = (a.cost === 0 ? 11 : 6.5) + (sec.rings + sec.hazardRings) * 1.2 + (mine === 0 ? 1.5 : 0.4);
    } else if (a.type === 'PLAY_CARD') {
      const card = p.hand[a.handIdx];
      sc = card.type === 'Scheme' ? 10 : (card.type === 'Upgrade' ? 8.5 : 8.2);
    } else if (a.type === 'RAID') {
      const sec = state.sectors[a.sector];
      const myPwr = getPlayerPowerInSector(state, sec, pIdx);
      const maxEnemy = Math.max(0, ...state.players.filter(o => o.idx !== pIdx).map(o => getPlayerPowerInSector(state, sec, o.idx)));
      const hasCombat = p.hand.some(c => c.type === 'Combat');
      sc = (myPwr > maxEnemy ? 9.5 : (hasCombat ? 6.5 : 1.5)) + (!sec.raidBonusClaimed ? 2.5 : 0);
    } else if (a.type === 'MARCH') {
      const to = state.sectors[a.to];
      sc = 4 + (to.rings + to.hazardRings) * 1.3;
    }
    sc += rng() * 1.8;
    if (sc > bestScore) { bestScore = sc; best = a; }
  }
  return best;
}

// --- GENERATIVE AI (LLM) PROMPT & STRICT VALIDATOR ADAPTER ---
export function buildLLMPrompt(state, pIdx, legalActions) {
  const p = state.players[pIdx];
  const boardSummary = state.sectors.map(s => {
    if (s.scorched) return `Slot ${s.slot + 1}: [SCORCHED]`;
    const unitStr = state.players
      .map(pl => {
        const pwr = getPlayerPowerInSector(state, s, pl.idx);
        return pwr > 0 ? `${pl.faction.tag}:${pwr}pwr` : null;
      })
      .filter(Boolean).join(', ') || 'Empty';
    return `Slot ${s.slot + 1} "${s.name}" [Tower ${s.rings + s.hazardRings}/${s.collapseHeight}, Hazards:${s.hazardRings}, VP:${s.vp.join('/')}, RaidBonus:${s.raidBonusClaimed ? 'Claimed' : s.raidLabel}] Units: ${unitStr}`;
  }).join('\n');

  const standings = state.players.map(pl =>
    `${pl.faction.tag}${pl.idx === pIdx ? ' (YOU)' : ''}: ${pl.glory} Glory, ${pl.energy} EN, Mines:${pl.curseMines}`
  ).join(' | ');

  const handStr = p.hand.map(c => `${c.name} (${c.type}, ${c.cost}EN${c.power ? `, +${c.power}PWR` : ''}): ${c.rules}`).join('\n');
  const actionList = legalActions.map((a, i) => `[${i}] ${a.label}`).join('\n');

  return {
    system: `You are playtesting the board game RIFT RAGE as the faction "${p.faction.name}" (${p.faction.theme}).
Your Passive: ${p.faction.passiveName} — ${p.faction.passiveRules}
Your Champion: ${p.faction.champName} — ${p.faction.champRules}
Play ruthlessly to win the most Glory by end of Era 3. Stay in character with a 1-sentence trash-talk taunt!
You MUST respond with valid JSON ONLY: {"actionIndex": <integer>, "taunt": "<1 sentence in character>", "reason": "<short tactical reason>"}.`,
    user: `ERA ${state.era}/3 | Standings: ${standings}
BOARD:
${boardSummary}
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
  for (let era = 1; era <= 3; era++) {
    runEraDraft(state, rng, heuristicDraftPick);
    let safety = 0;
    while (!state.players.every(p => p.passed) && safety < 200) {
      safety++;
      const pIdx = state.turnPlayer;
      if (!state.players[pIdx].passed) {
        const legal = getLegalActions(state, pIdx);
        const chosen = heuristicChooseAction(state, pIdx, legal, rng);
        applyAction(state, pIdx, chosen, rng);
      }
      state.turnPlayer = (state.turnPlayer + 1) % state.players.length;
    }
    resolveEndOfEra(state);
  }
  const ranked = state.players.slice().sort((a, b) => b.glory - a.glory || b.stats.raidsWon - a.stats.raidsWon);
  return { state, winner: ranked[0], rankings: ranked };
}

// --- BATCH BALANCE SIMULATOR ---
export function runBalanceBatch({
  games = 100,
  playerCount = 4,
  factionPool = ['F01', 'F02', 'F03', 'F04', 'F05', 'F06'],
  pack = 'MIXED',
  seedBase = 1337,
  factionsData = DEFAULT_FACTIONS,
  draftCardsData = DEFAULT_DRAFT_CARDS,
  sectorsData = DEFAULT_SECTORS
} = {}) {
  const rng = mulberry32(seedBase);
  const stats = {};
  for (const fid of factionPool) {
    const f = factionsData.find(x => x.id === fid);
    stats[fid] = { id: fid, name: f ? f.name : fid, tag: f ? f.tag : fid, color: f ? f.color : '#888', games: 0, wins: 0, totalGlory: 0, raidsWon: 0, collapses: 0, hazards: 0 };
  }
  const cardStats = {};
  let totalCollapses = 0, totalActions = 0;

  for (let g = 0; g < games; g++) {
    const picked = shuffle(factionPool, rng).slice(0, Math.min(playerCount, factionPool.length));
    const { state, winner } = runFullGame({
      factionIds: picked, pack, seed: seedBase + g * 97,
      factionsData, draftCardsData, sectorsData
    });
    totalCollapses += state.totalCollapses;
    totalActions += state.totalActions;
    for (const p of state.players) {
      const s = stats[p.faction.id];
      s.games++;
      if (p.idx === winner.idx) s.wins++;
      s.totalGlory += p.glory;
      s.raidsWon += p.stats.raidsWon;
      s.collapses += p.stats.collapsesScored;
      s.hazards += p.stats.hazardsPlaced + p.stats.minesPlaced;
      const won = p.idx === winner.idx ? 1 : 0;
      for (const cn of new Set(p.stats.cardsPlayed)) {
        if (!cardStats[cn]) cardStats[cn] = { name: cn, plays: 0, wins: 0 };
        cardStats[cn].plays++;
        cardStats[cn].wins += won;
      }
    }
  }

  const targetWinRate = 100 / Math.min(playerCount, factionPool.length);
  const factionsReport = Object.values(stats).map(s => {
    const winRate = s.games ? +(s.wins / s.games * 100).toFixed(1) : 0;
    const avgGlory = s.games ? +(s.totalGlory / s.games).toFixed(1) : 0;
    const delta = +(winRate - targetWinRate).toFixed(1);
    const status = Math.abs(delta) <= 6 ? 'BALANCED' : (delta > 6 ? 'OVERPOWERED' : 'UNDERPOWERED');
    return { ...s, winRate, avgGlory, delta, status };
  }).sort((a, b) => b.winRate - a.winRate);

  const topCards = Object.values(cardStats)
    .filter(c => c.plays >= Math.max(5, games * 0.08))
    .map(c => ({ ...c, winRate: +(c.wins / c.plays * 100).toFixed(1) }))
    .sort((a, b) => b.winRate - a.winRate);

  return {
    meta: { games, playerCount, pack, targetWinRate: +targetWinRate.toFixed(1), avgCollapsesPerGame: +(totalCollapses / games).toFixed(2), avgActionsPerGame: +(totalActions / games).toFixed(1) },
    factions: factionsReport,
    alerts: factionsReport.filter(f => f.status !== 'BALANCED').map(f => `${f.name}: ${f.status} (${f.winRate}% vs ${targetWinRate.toFixed(1)}% target)`),
    topCards: topCards.slice(0, 8),
    weakCards: topCards.slice(-5).reverse()
  };
}
