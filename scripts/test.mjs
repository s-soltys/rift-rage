#!/usr/bin/env node
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  createGameState,
  runFullGame,
  runBalanceBatch,
  getLegalActions,
  buildLLMPrompt,
  parseAndValidateLLMAction
} from '../engine/rules_engine.mjs';

const root = path.resolve(import.meta.dirname, '..');

console.log('1. Validating CSV datasets...');
function readCsvLines(rel) {
  return fs.readFileSync(path.join(root, rel), 'utf8').trim().split(/\r?\n/);
}
const factionsLines = readCsvLines('data/factions.csv');
assert.equal(factionsLines.length - 1, 6, 'Expected 6 starter factions in factions.csv');

const sectorsLines = readCsvLines('data/sectors.csv');
assert.equal(sectorsLines.length - 1, 12, 'Expected 12 environment sectors in sectors.csv');

const draftLines = readCsvLines('data/draft_cards.csv');
assert.equal(draftLines.length - 1, 36, 'Expected 36 unique draft card designs');
const eraTotals = { 'Era I': 0, 'Era II': 0, 'Era III': 0 };
for (let i = 1; i < draftLines.length; i++) {
  const cols = draftLines[i].split(',');
  eraTotals[cols[1]] += Number(cols[2]);
}
assert.deepEqual(eraTotals, { 'Era I': 25, 'Era II': 25, 'Era III': 25 }, 'Each Era must sum to exactly 25 cards');
console.log('   OK: 6 factions, 12 sectors, 75 draft cards (25/25/25)');

console.log('2. Validating deterministic rules engine & reproducibility...');
const g1 = runFullGame({ factionIds: ['F01', 'F02', 'F03', 'F06'], seed: 2026 });
const g2 = runFullGame({ factionIds: ['F01', 'F02', 'F03', 'F06'], seed: 2026 });
assert.deepEqual(
  g1.state.players.map(p => p.glory),
  g2.state.players.map(p => p.glory),
  'Same seed must produce identical Glory outcomes'
);
assert.equal(g1.state.finished, true, 'Game must finish cleanly after Era 3');
for (const p of g1.state.players) {
  assert.ok(Number.isFinite(p.glory) && p.glory >= 0, 'Glory must be finite & non-negative');
  assert.ok(p.energy >= 0 && p.energy <= 9, 'Energy must stay within 0..9 Rage Dial bounds');
}
console.log('   OK: Deterministic reproducibility & state invariants passed');

console.log('3. Validating LLM Prompt & Strict Action Validator...');
const { state } = createGameState({ factionIds: ['F01', 'F02', 'F03', 'F04'], seed: 7 });
const legal = getLegalActions(state, 0);
const prompt = buildLLMPrompt(state, 0, legal);
assert.ok(prompt.system.includes('Space Cats'), 'Prompt must inject faction persona');
const validRes = parseAndValidateLLMAction('{"actionIndex": 0, "taunt": "Meow!", "reason": "test"}', legal);
assert.equal(validRes.valid, true);
const invalidRes = parseAndValidateLLMAction('{"actionIndex": 99999}', legal);
assert.equal(invalidRes.valid, false, 'Out-of-range LLM index must be rejected');
assert.deepEqual(invalidRes.action, legal[0], 'Invalid LLM action must fall back safely to legal[0]');
console.log('   OK: LLM prompt builder & strict validator passed');

console.log('4. Validating Web Lab HTML & inline JS syntax...');
const html = fs.readFileSync(path.join(root, 'app/index.html'), 'utf8');
const match = html.match(/<script>([\s\S]*?)<\/script>/);
assert.ok(match, 'app/index.html must contain inline script');
new Function(match[1]);
assert.ok(html.includes('--background'), 'GitHub Pages standalone CSS theme variables must be defined');
console.log('   OK: app/index.html JS syntax & theme checks passed');

console.log('5. Validating compiled zero-clip 3D STL meshes...');
const requiredStls = [
  'grunt_pawn.stl',
  'champion_monolith.stl',
  'collapse_pedestal.stl',
  'collapse_ring.stl',
  'hazard_tower_ring.stl',
  'power_riser.stl',
  'dominance_crown.stl',
  'curse_mine.stl',
  'rage_dial_base.stl',
  'rage_dial_top.stl',
  'emblem_CATS.stl',
  'emblem_JANUSZ.stl',
  'emblem_VOID.stl',
  'emblem_SWARM.stl',
  'emblem_REPO.stl',
  'emblem_CAPY.stl'
];
for (const stl of requiredStls) {
  const st = fs.statSync(path.join(root, 'models-3d/stl', stl));
  assert.ok(st.size > 10000, `${stl} appears empty or corrupt`);
}
console.log(`   OK: All ${requiredStls.length} required STL meshes verified`);

console.log('6. Running 100-game CI balance smoke batch...');
const rep = runBalanceBatch({ games: 100, playerCount: 4, pack: 'MIXED', seedBase: 42 });
assert.equal(rep.factions.length, 6);
console.log('   OK: Avg collapses/game =', rep.meta.avgCollapsesPerGame, '| Avg actions/game =', rep.meta.avgActionsPerGame);
console.log('\nALL CI CHECKS PASSED!');
