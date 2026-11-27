#!/usr/bin/env node
// RIFT RAGE V2 — Algorithmic SSOT Propagator & Drift Gate
// Upstream truth: spec/core_rules.json + engine/game_data.mjs + engine/rules_engine.mjs + spec/balance_baseline.json
// Downstream targets: engine/core_rules.mjs, data/*.csv, app/index.html, print-and-play/printable_deck.html,
//                     docs/v1_export.html, docs/RULEBOOK.md, README.md

import fs from 'node:fs';
import path from 'node:path';
import { DEFAULT_FACTIONS, DEFAULT_SHARED_CARDS, DEFAULT_SECTORS } from '../engine/game_data.mjs';
import {
  generateReferenceCards,
  generateWebRulesSnippetHTML,
  generateExportRulesHTML,
  generateReadmeFactionsBlock,
  generateRulebookMarkdown
} from '../engine/rulebook_generator.mjs';

const root = path.resolve(import.meta.dirname, '..');
const checkOnly = process.argv.includes('--check');

function readText(rel) {
  return fs.readFileSync(path.join(root, rel), 'utf8');
}

function writeOrCheck(rel, nextContent, drifted) {
  const abs = path.join(root, rel);
  const prev = fs.existsSync(abs) ? fs.readFileSync(abs, 'utf8') : null;
  if (prev === nextContent) return false;
  if (checkOnly) {
    drifted.push(rel);
    return true;
  }
  fs.writeFileSync(abs, nextContent, 'utf8');
  return true;
}

function replaceBlock(content, startMarker, endMarker, replacement, fileRel) {
  const sIdx = content.indexOf(startMarker);
  const eIdx = content.indexOf(endMarker);
  if (sIdx < 0 || eIdx < 0 || eIdx <= sIdx) {
    throw new Error(`Missing SSOT markers in ${fileRel}: ${startMarker} ... ${endMarker}`);
  }
  const before = content.slice(0, sIdx + startMarker.length);
  const after = content.slice(eIdx);
  return `${before}\n${replacement}\n${after}`;
}

function csvSafe(val) {
  return String(val ?? '').replace(/,/g, '').replace(/\r?\n/g, ' ').trim();
}

function buildCoreRulesModule(rules) {
  return `// AUTO-GENERATED from spec/core_rules.json via scripts/generate_all.mjs — DO NOT HAND-EDIT\nexport const CORE_RULES = ${JSON.stringify(rules, null, 2)};\n`;
}

function buildFactionsCsv(factions) {
  const header = 'FactionID,Name,Theme,ColorHex,EmblemText,PassiveName,PassiveRules,BossName,DeckSize,UniqueDesigns,Playstyle';
  const rows = factions.map(f => {
    const deckSize = (f.deck || []).reduce((s, c) => s + (Number(c.qty) || 1), 0);
    return [
      f.id, csvSafe(f.name), csvSafe(f.theme), f.color, f.tag,
      csvSafe(f.passiveName), csvSafe(f.passiveRules),
      csvSafe(f.bossName), deckSize, (f.deck || []).length, csvSafe(f.playstyle)
    ].join(',');
  });
  return [header, ...rows].join('\n') + '\n';
}

function buildFactionCardsCsv(factions) {
  const header = 'CardID,FactionID,FactionTag,Qty,Name,Type,ATK,BoostPower,IsBoss,IsBomb,Effect,Rules,Flavor,Art';
  const rows = [];
  for (const f of factions) {
    for (const c of (f.deck || [])) {
      rows.push([
        c.id, f.id, f.tag, c.qty, csvSafe(c.name), c.type,
        c.atk || 0, c.boostPower || 0, c.isBoss ? 'true' : 'false', c.isBomb ? 'true' : 'false',
        c.effect || 'NONE', csvSafe(c.rules), csvSafe(c.flavor), c.art || f.art
      ].join(','));
    }
  }
  return [header, ...rows].join('\n') + '\n';
}

function buildSharedCardsCsv(sharedCards) {
  const header = 'CardID,Qty,Name,Type,ATK,BoostPower,IsBomb,Effect,Rules,Flavor';
  const rows = sharedCards.map(c => [
    c.id, c.qty, csvSafe(c.name), c.type,
    c.atk || 0, c.boostPower || 0, c.isBomb ? 'true' : 'false',
    c.effect || 'NONE', csvSafe(c.rules), csvSafe(c.flavor)
  ].join(','));
  return [header, ...rows].join('\n') + '\n';
}

function buildSectorsCsv(sectors) {
  const header = 'SectorID,Pack,Name,HeatLimit,CrownPerk,DetonateEffect,Flavor,Art';
  const rows = sectors.map(s => [
    s.id, csvSafe(s.pack), csvSafe(s.name), s.heatLimit,
    csvSafe(s.crownPerkLabel), csvSafe(s.detonateLabel), csvSafe(s.flavor), s.art
  ].join(','));
  return [header, ...rows].join('\n') + '\n';
}

function buildBrowserEngineBundle(rules, factions, sharedCards, sectors, refCards, baseline) {
  const rawEngine = readText('engine/rules_engine.mjs');
  const engineBody = rawEngine
    .replace(/^import\s+.*?;\r?\n/gm, '')
    .replace(/^export\s+/gm, '')
    .trim();

  const balMap = {};
  for (const f of (baseline?.fourPlayer?.factions || [])) {
    balMap[f.id] = {
      winRate: `${f.winRate}%`,
      avgHp: `${f.avgHp} HP`,
      delta: `${f.delta >= 0 ? '+' : ''}${f.delta}%`
    };
  }

  return `// AUTO-GENERATED FROM spec/core_rules.json + engine/game_data.mjs + engine/rules_engine.mjs
const CORE_RULES = ${JSON.stringify(rules)};
const DEFAULT_FACTIONS = ${JSON.stringify(factions)};
const DEFAULT_SHARED_CARDS = ${JSON.stringify(sharedCards)};
const DEFAULT_SECTORS = ${JSON.stringify(sectors)};
const BASE_FACTIONS = DEFAULT_FACTIONS;
const BASE_SHARED_CARDS = DEFAULT_SHARED_CARDS;
const BASE_SECTORS = DEFAULT_SECTORS;
const GENERATED_REF_CARDS = ${JSON.stringify(refCards)};
const VERIFIED_4P_600G = ${JSON.stringify(balMap)};

let FACTIONS = structuredClone(BASE_FACTIONS);
let SHARED_CARDS = structuredClone(BASE_SHARED_CARDS);
let DRAFT_CARDS = SHARED_CARDS;
let SECTORS = structuredClone(BASE_SECTORS);
let LAST_REPORT = null;

${engineBody}

function createLiveGameState(opts = {}) {
  return createGameState({
    factionsData: FACTIONS,
    sharedCardsData: SHARED_CARDS,
    sectorsData: SECTORS,
    ...opts
  });
}
function runLiveBalanceBatch(opts = {}) {
  return runBalanceBatch({
    factionsData: FACTIONS,
    sharedCardsData: SHARED_CARDS,
    sectorsData: SECTORS,
    ...opts
  });
}`;
}

function buildPnpDataBundle(rules, factions, sectors, sharedCards, refCards) {
  const pnpFactions = factions.map(f => ({
    ...f,
    art: `../${f.art}`,
    sigAArt: `../${f.sigAArt}`,
    sigBArt: `../${f.sigBArt}`,
    deck: (f.deck || []).map(c => ({ ...c, art: `../${c.art || f.art}` }))
  }));
  const pnpSectors = sectors.map(s => ({
    id: s.id,
    pack: s.pack,
    name: s.name,
    art: `../${s.art}`,
    heatLimit: s.heatLimit,
    crownPerkLabel: s.crownPerkLabel,
    detonateLabel: s.detonateLabel,
    flavor: s.flavor
  }));
  const pnpShared = sharedCards.map(c => ({
    id: c.id,
    qty: c.qty,
    name: c.name,
    type: c.type,
    atk: c.atk || 0,
    boostPower: c.boostPower || 0,
    isBomb: !!c.isBomb,
    rules: c.rules,
    flavor: c.flavor || ''
  }));
  const pnpFactionCards = [];
  for (const f of pnpFactions) {
    for (const c of f.deck) {
      pnpFactionCards.push({ ...c, factionId: f.id, factionTag: f.tag, color: f.color });
    }
  }
  const pnpRefs = refCards.map(r => ({
    id: r.id, badge: r.badge, pill: r.pill, color: r.color, title: r.title, sub: r.sub, rules: r.rules
  }));

  return `// AUTO-GENERATED FROM spec/core_rules.json + engine/game_data.mjs
const CORE_RULES = ${JSON.stringify(rules)};
const FACTIONS = ${JSON.stringify(pnpFactions)};
const SECTORS = ${JSON.stringify(pnpSectors)};
const SHARED_CARDS = ${JSON.stringify(pnpShared)};
const FACTION_CARDS = ${JSON.stringify(pnpFactionCards)};
const DRAFT_CARDS = SHARED_CARDS;
const PLAYER_REFS = ${JSON.stringify(pnpRefs)};`;
}

function buildV1ExportDataBundle(rules, factions, sectors, sharedCards, baseline) {
  const stamps = {
    F01: ["'84 08 12", "'85 03 19", "'83 11 04"],
    F02: ["'88 04 19", "'87 06 28", "'89 01 15"],
    F03: ["'85 09 03", "'84 12 24", "'86 05 09"],
    F04: ["'87 10 31", "'86 07 11", "'88 02 18"],
    F05: ["'83 05 14", "'84 04 15", "'85 08 29"],
    F06: ["'82 07 22", "'83 09 07", "'81 12 31"]
  };
  const bMap = new Map((baseline?.fourPlayer?.factions || []).map(f => [f.id, f]));

  const expFactions = factions.map(f => {
    const b = bMap.get(f.id);
    const st = stamps[f.id] || ["'86 11 27", "'86 11 27", "'86 11 27"];
    return {
      ...f,
      art: `../${f.art}`,
      sigAArt: `../${f.sigAArt}`,
      sigBArt: `../${f.sigBArt}`,
      stamp: st[0],
      sigAStamp: st[1],
      sigBStamp: st[2],
      winRate: b ? `${b.winRate}%` : '25.0%',
      delta: b ? `${b.delta >= 0 ? '+' : ''}${b.delta}%` : '+0.0%',
      avgHp: b ? String(b.avgHp) : '10.0',
      deck: (f.deck || []).map(c => ({ ...c, art: `../${c.art || f.art}` }))
    };
  });
  const expSectors = sectors.map(s => ({ ...s, art: `../${s.art}` }));
  const telemetryMeta = baseline?.fourPlayer?.meta || {
    games: rules.balance.auditGames,
    targetWinRate: 25.0,
    avgRoundsPerGame: 9.0,
    avgNopesPerGame: 3.0,
    avgDetonationsPerGame: 2.0
  };

  return `// AUTO-GENERATED FROM spec/core_rules.json + engine/game_data.mjs + spec/balance_baseline.json
    const CORE_RULES = ${JSON.stringify(rules)};
    const BALANCE_META = ${JSON.stringify(telemetryMeta)};
    const FACTIONS = ${JSON.stringify(expFactions)};
    const SHARED_CARDS = ${JSON.stringify(sharedCards)};
    const SECTORS = ${JSON.stringify(expSectors)};`;
}

// --- MAIN ---
const rules = JSON.parse(readText('spec/core_rules.json'));
const baselinePath = path.join(root, 'spec/balance_baseline.json');
const baseline = fs.existsSync(baselinePath) ? JSON.parse(fs.readFileSync(baselinePath, 'utf8')) : null;
const refCards = generateReferenceCards(rules);

const drifted = [];
const updated = [];

function track(rel, nextContent) {
  const changed = writeOrCheck(rel, nextContent, drifted);
  if (changed && !checkOnly) updated.push(rel);
}

// 1. engine/core_rules.mjs
track('engine/core_rules.mjs', buildCoreRulesModule(rules));

// 2. data/*.csv (remove obsolete draft_cards.csv if present on --write)
const obsoleteDraftCsv = path.join(root, 'data/draft_cards.csv');
if (fs.existsSync(obsoleteDraftCsv)) {
  if (checkOnly) drifted.push('data/draft_cards.csv (obsolete)');
  else {
    fs.unlinkSync(obsoleteDraftCsv);
    updated.push('removed data/draft_cards.csv');
  }
}
track('data/factions.csv', buildFactionsCsv(DEFAULT_FACTIONS));
track('data/faction_cards.csv', buildFactionCardsCsv(DEFAULT_FACTIONS));
track('data/shared_cards.csv', buildSharedCardsCsv(DEFAULT_SHARED_CARDS));
track('data/sectors.csv', buildSectorsCsv(DEFAULT_SECTORS));

// 3. app/index.html
{
  let html = readText('app/index.html');
  html = replaceBlock(
    html,
    '<!-- @SSOT:RULES_HTML:START -->',
    '<!-- @SSOT:RULES_HTML:END -->',
    generateWebRulesSnippetHTML(rules),
    'app/index.html'
  );
  html = replaceBlock(
    html,
    '/* @SSOT:ENGINE_BUNDLE:START */',
    '/* @SSOT:ENGINE_BUNDLE:END */',
    buildBrowserEngineBundle(rules, DEFAULT_FACTIONS, DEFAULT_SHARED_CARDS, DEFAULT_SECTORS, refCards, baseline),
    'app/index.html'
  );
  track('app/index.html', html);
}

// 4. print-and-play/printable_deck.html
{
  let pnp = readText('print-and-play/printable_deck.html');
  pnp = replaceBlock(
    pnp,
    '/* @SSOT:PNP_DATA:START */',
    '/* @SSOT:PNP_DATA:END */',
    buildPnpDataBundle(rules, DEFAULT_FACTIONS, DEFAULT_SECTORS, DEFAULT_SHARED_CARDS, refCards),
    'print-and-play/printable_deck.html'
  );
  track('print-and-play/printable_deck.html', pnp);
}

// 5. docs/v1_export.html
{
  let exp = readText('docs/v1_export.html');
  exp = replaceBlock(
    exp,
    '<!-- @SSOT:EXPORT_RULES_HTML:START -->',
    '<!-- @SSOT:EXPORT_RULES_HTML:END -->',
    generateExportRulesHTML(rules),
    'docs/v1_export.html'
  );
  exp = replaceBlock(
    exp,
    '/* @SSOT:EXPORT_DATA:START */',
    '/* @SSOT:EXPORT_DATA:END */',
    buildV1ExportDataBundle(rules, DEFAULT_FACTIONS, DEFAULT_SECTORS, DEFAULT_SHARED_CARDS, baseline),
    'docs/v1_export.html'
  );
  track('docs/v1_export.html', exp);
}

// 6. docs/RULEBOOK.md
track('docs/RULEBOOK.md', generateRulebookMarkdown(rules, DEFAULT_FACTIONS, DEFAULT_SHARED_CARDS, DEFAULT_SECTORS, baseline));

// 7. README.md
{
  let readme = readText('README.md');
  readme = replaceBlock(
    readme,
    '<!-- @SSOT:README_FACTIONS:START -->',
    '<!-- @SSOT:README_FACTIONS:END -->',
    generateReadmeFactionsBlock(rules, DEFAULT_FACTIONS, baseline),
    'README.md'
  );
  track('README.md', readme);
}

if (checkOnly) {
  if (drifted.length) {
    console.error(`[SSOT DRIFT DETECTED] Out-of-sync files:\n  - ${drifted.join('\n  - ')}\nRun \`npm run generate\` to propagate upstream changes.`);
    process.exit(1);
  }
  console.log('SSOT CHECK OK: All downstream files match spec/core_rules.json + engine/game_data.mjs + engine/rules_engine.mjs.');
} else {
  console.log(`SSOT GENERATE OK: ${updated.length ? `updated ${updated.length} file(s): ${updated.join(', ')}` : 'all files already up to date'}.`);
}
