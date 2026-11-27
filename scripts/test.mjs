#!/usr/bin/env node
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { CORE_RULES } from '../engine/core_rules.mjs';
import { PROVIDER_PRESETS, deriveModelsUrl, runPlaytestBatch } from '../engine/llm_playtest_runner.mjs';
import { startPlaytestServer, loadDotEnv } from './playtest_server.mjs';
import { DEFAULT_FACTIONS, DEFAULT_SHARED_CARDS, DEFAULT_SECTORS } from '../engine/game_data.mjs';
import {
  createGameState,
  startTurn,
  getLegalActions,
  applyAction,
  runFullGame,
  runBalanceBatch,
  buildLLMPrompt,
  parseAndValidateLLMAction,
  mulberry32
} from '../engine/rules_engine.mjs';

const root = path.resolve(import.meta.dirname, '..');

function countWords(str) {
  return String(str || '').trim().split(/\s+/).filter(Boolean).length;
}

console.log('1. Validating spec/core_rules.json, design guardrails & SSOT drift...');
const specRules = JSON.parse(fs.readFileSync(path.join(root, 'spec/core_rules.json'), 'utf8'));
assert.deepEqual(CORE_RULES, specRules, 'engine/core_rules.mjs must match spec/core_rules.json');
assert.equal(specRules.version, '2.0.0', 'V2 version must be 2.0.0');
assert.equal(specRules.hp.starting, 20, 'Starting HP must be 20');
assert.equal(specRules.designGuardrails.zeroEnergyMath, true, 'zeroEnergyMath guardrail must be enabled');
assert.equal(specRules.designGuardrails.maxAbilityWords, 20, 'maxAbilityWords must be 20');

for (const f of DEFAULT_FACTIONS) {
  assert.ok(countWords(f.passiveRules) <= specRules.designGuardrails.maxAbilityWords, `${f.id} passive exceeds 20 words: ${f.passiveRules}`);
  for (const c of f.deck) {
    assert.ok(countWords(c.rules) <= specRules.designGuardrails.maxAbilityWords, `${c.id} (${c.name}) exceeds 20 words: ${c.rules}`);
  }
}
for (const sc of DEFAULT_SHARED_CARDS) {
  assert.ok(countWords(sc.rules) <= specRules.designGuardrails.maxAbilityWords, `${sc.id} (${sc.name}) exceeds 20 words: ${sc.rules}`);
}
for (const sec of DEFAULT_SECTORS) {
  assert.ok(countWords(sec.crownPerkLabel) <= specRules.designGuardrails.maxAbilityWords, `${sec.id} crownPerk exceeds 20 words`);
  assert.ok(countWords(sec.detonateLabel) <= specRules.designGuardrails.maxAbilityWords, `${sec.id} detonateLabel exceeds 20 words`);
}

execFileSync(process.execPath, ['scripts/generate_all.mjs', '--check'], { cwd: root, stdio: 'pipe' });
console.log('   OK: spec/core_rules.json valid, <=20-word guardrails & zero SSOT drift');

console.log('2. Validating V2 CSV datasets...');
function readCsvLines(rel) {
  return fs.readFileSync(path.join(root, rel), 'utf8').trim().split(/\r?\n/);
}
assert.equal(fs.existsSync(path.join(root, 'data/draft_cards.csv')), false, 'Obsolete data/draft_cards.csv must be removed');

const factionsLines = readCsvLines('data/factions.csv');
assert.equal(factionsLines.length - 1, 6, 'Expected 6 factions in factions.csv');

const factionCardsLines = readCsvLines('data/faction_cards.csv');
assert.equal(factionCardsLines.length - 1, 36, 'Expected 36 unique faction card designs');
let totalFactionQty = 0;
const perFactionQty = {};
for (let i = 1; i < factionCardsLines.length; i++) {
  const cols = factionCardsLines[i].split(',');
  const fid = cols[1];
  const qty = Number(cols[3]);
  totalFactionQty += qty;
  perFactionQty[fid] = (perFactionQty[fid] || 0) + qty;
}
assert.equal(totalFactionQty, 72, 'Expected 72 total faction cards');
for (let f = 1; f <= 6; f++) {
  assert.equal(perFactionQty[`F0${f}`], 12, `Faction F0${f} must sum to 12 cards`);
}

const sharedLines = readCsvLines('data/shared_cards.csv');
assert.equal(sharedLines.length - 1, 24, 'Expected 24 unique shared card designs');
let totalSharedQty = 0;
for (let i = 1; i < sharedLines.length; i++) {
  totalSharedQty += Number(sharedLines[i].split(',')[1]);
}
assert.equal(totalSharedQty, 48, 'Expected 48 total shared cards');

const sectorsLines = readCsvLines('data/sectors.csv');
assert.equal(sectorsLines.length - 1, 12, 'Expected 12 environment sectors in sectors.csv');
console.log('   OK: 6 factions, 72 faction cards, 48 shared cards, 12 sectors');

console.log('3. Validating deterministic rules engine & LIFO NOPE! stack...');
const g1 = runFullGame({ factionIds: ['F01', 'F02', 'F03', 'F06'], seed: 2026 });
const g2 = runFullGame({ factionIds: ['F01', 'F02', 'F03', 'F06'], seed: 2026 });
assert.deepEqual(
  g1.state.players.map(p => ({ hp: p.hp, eliminated: p.eliminated })),
  g2.state.players.map(p => ({ hp: p.hp, eliminated: p.eliminated })),
  'Same seed must produce identical HP and elimination outcomes'
);
assert.equal(g1.state.finished, true, 'Game must finish cleanly');
assert.equal(g1.state.players.filter(p => !p.eliminated).length, 1, 'Last Faction Standing must leave exactly 1 survivor');
for (const p of g1.state.players) {
  assert.ok(Number.isFinite(p.hp) && p.hp >= 0 && p.hp <= CORE_RULES.hp.max, 'HP must stay within 0..max');
}

// Explicit LIFO NOPE! + Counter-NOPE! stack test
{
  const { state: st } = createGameState({ factionIds: ['F01', 'F02', 'F03', 'F04'], seed: 99 });
  const r = mulberry32(99);
  startTurn(st, r);
  const p0 = st.players[0], p1 = st.players[1];
  p0.hand = [
    { id: 'SH01', name: 'Rift Bruiser', type: 'Crew', atk: 2, effect: 'NONE', deckSource: 'shared' },
    { id: 'SH20', name: 'NOPE!', type: 'Instant', reactsTo: 'ANY', effect: 'INST_NOPE', deckSource: 'shared' }
  ];
  p1.hand = [
    { id: 'SH20', name: 'NOPE!', type: 'Instant', reactsTo: 'ANY', effect: 'INST_NOPE', deckSource: 'shared' }
  ];
  st.players[2].hand = [];
  st.players[3].hand = [];
  const playBruiser = getLegalActions(st, 0).find(a => a.type === 'PLAY_CARD');
  applyAction(st, 0, playBruiser, r);
  assert.equal(st.phase, 'REACTION', 'Playing a Crew must enter REACTION phase');
  const p1Nope = getLegalActions(st, 1).find(a => a.type === 'PLAY_INSTANT');
  assert.ok(p1Nope, 'Rival must be able to play NOPE!');
  applyAction(st, 1, p1Nope, r);
  // P2, P3 pass reaction -> P0 counter-NOPEs
  applyAction(st, 2, { type: 'PASS_REACTION' }, r);
  applyAction(st, 3, { type: 'PASS_REACTION' }, r);
  const p0Counter = getLegalActions(st, 0).find(a => a.type === 'PLAY_INSTANT');
  assert.ok(p0Counter, 'Original player must be able to counter-NOPE!');
  applyAction(st, 0, p0Counter, r);
  applyAction(st, 1, { type: 'PASS_REACTION' }, r);
  applyAction(st, 2, { type: 'PASS_REACTION' }, r);
  applyAction(st, 3, { type: 'PASS_REACTION' }, r);
  assert.equal(p0.crew.length, 1, 'Counter-NOPE must cancel rival NOPE so Rift Bruiser enters play');
}
console.log('   OK: Deterministic reproducibility & LIFO NOPE! stack verified');

console.log('4. Validating LLM Prompt & Strict Action Validator...');
const { state: llmState, rng: llmRng } = createGameState({ factionIds: ['F01', 'F02', 'F03', 'F04'], seed: 7 });
startTurn(llmState, llmRng);
const legal = getLegalActions(llmState, 0);
const prompt = buildLLMPrompt(llmState, 0, legal);
assert.ok(prompt.system.includes('Space Cats'), 'Prompt must inject faction persona');
const validRes = parseAndValidateLLMAction('{"actionIndex": 0, "taunt": "Meow!", "reason": "test"}', legal);
assert.equal(validRes.valid, true);
const invalidRes = parseAndValidateLLMAction('{"actionIndex": 99999}', legal);
assert.equal(invalidRes.valid, false, 'Out-of-range LLM index must be rejected');
assert.deepEqual(invalidRes.action, legal[0], 'Invalid LLM action must fall back safely to legal[0]');
console.log('   OK: LLM prompt builder & strict validator passed');

console.log('5. Validating Web Lab HTML & inline JS syntax...');
const html = fs.readFileSync(path.join(root, 'app/index.html'), 'utf8');
const match = html.match(/<script>([\s\S]*?)<\/script>/);
assert.ok(match, 'app/index.html must contain inline script');
new Function(match[1]);
assert.ok(html.includes('--background'), 'GitHub Pages standalone CSS theme variables must be defined');
console.log('   OK: app/index.html JS syntax & theme checks passed');

console.log('6. Validating compiled zero-clip 3D STL meshes...');
const requiredStls = [
  'grunt_pawn.stl', 'champion_monolith.stl', 'collapse_pedestal.stl', 'collapse_ring.stl',
  'hazard_tower_ring.stl', 'power_riser.stl', 'dominance_crown.stl', 'curse_mine.stl',
  'rage_dial_base.stl', 'rage_dial_top.stl',
  'emblem_CATS.stl', 'emblem_JANUSZ.stl', 'emblem_BABCIA.stl',
  'emblem_VHS.stl', 'emblem_TRASH.stl', 'emblem_PIGEON.stl'
];
for (const stl of requiredStls) {
  const st = fs.statSync(path.join(root, 'models-3d/stl', stl));
  const minBytes = stl.startsWith('emblem_') ? 15000 : 10000;
  assert.ok(st.size > minBytes, `${stl} appears empty, corrupt, or under ${minBytes} bytes (${st.size})`);
}
console.log(`   OK: All ${requiredStls.length} required STL meshes verified`);

console.log('7. Validating 30 Polaroid artworks in assets/art/...');
const expectedArt = [];
for (let i = 1; i <= 6; i++) {
  const fid = `F0${i}`;
  expectedArt.push(`${fid}_board.png`, `${fid}_sigA.png`, `${fid}_sigB.png`);
}
for (let i = 1; i <= 12; i++) {
  expectedArt.push(`S${String(i).padStart(2, '0')}.png`);
}
const artDir = path.join(root, 'assets/art');
assert.ok(fs.existsSync(artDir), 'assets/art/ directory must exist');
const missingArt = expectedArt.filter(f => !fs.existsSync(path.join(artDir, f)));
assert.equal(missingArt.length, 0, `Missing art files in assets/art/: ${missingArt.join(', ')}`);
for (const art of expectedArt) {
  const st = fs.statSync(path.join(artDir, art));
  assert.ok(st.size > 10000, `${art} appears empty or corrupt (${st.size} bytes)`);
}
console.log(`   OK: All ${expectedArt.length} art files verified in assets/art/`);

console.log('8. Validating Antigravity AI Harness (AGENTS.md, Skills, Personas, Hooks)...');
assert.ok(fs.existsSync(path.join(root, 'AGENTS.md')), 'Root AGENTS.md must exist');
for (const sk of ['core-rule-change', 'rebalance-factions', 'add-faction-or-sector', 'playtest-council', 'release-and-qa']) {
  const sp = path.join(root, `.agents/skills/${sk}/SKILL.md`);
  assert.ok(fs.existsSync(sp), `Missing skill: ${sk}`);
  const txt = fs.readFileSync(sp, 'utf8');
  assert.ok(txt.startsWith('---') && txt.includes(`name: ${sk}`), `Skill ${sk} must have valid YAML frontmatter`);
}
for (const pr of ['rules-architect', 'balance-mathematician', 'chaos-playtester', 'new-player-advocate', 'art-and-print-director']) {
  assert.ok(fs.existsSync(path.join(root, `.agents/personas/${pr}.md`)), `Missing persona: ${pr}`);
}
const hooksCfg = JSON.parse(fs.readFileSync(path.join(root, '.agents/hooks.json'), 'utf8'));
assert.ok(hooksCfg['rift-rage-session-context'] && hooksCfg['rift-rage-post-edit-syntax'] && hooksCfg['rift-rage-verify-gate'], 'hooks.json must define all 3 harness hooks');
const agentsMd = fs.readFileSync(path.join(root, 'AGENTS.md'), 'utf8');
assert.ok(agentsMd.includes('playtest:ui') && agentsMd.includes('logs/playtests'), 'AGENTS.md must document playtest:ui and logs/playtests workflow');
const sessionHookRaw = execFileSync(process.execPath, ['.agents/hooks/session_context.mjs'], { cwd: root, input: '{}', encoding: 'utf8' });
const sessionHookOut = JSON.parse(sessionHookRaw);
const sessionMsg = sessionHookOut?.injectSteps?.[0]?.systemMessage?.systemMessage || '';
assert.ok(sessionMsg.includes('playtest:ui') && sessionMsg.includes('logs/playtests'), 'SessionStart hook must surface playtest:ui and logs/playtests');
console.log('   OK: AGENTS.md, 5 skills, 5 personas, and 3 lifecycle hooks verified');

console.log('9. Running 300-game Multi-Persona & FPA CI balance smoke batch...');
const rep = runBalanceBatch({ games: 300, playerCount: 4, pack: 'MIXED', seedBase: 42, usePersonas: true });
assert.equal(rep.factions.length, 6);
assert.equal(rep.seatStats.length, 4);
assert.ok(Array.isArray(rep.deadCards) && Array.isArray(rep.autoIncludes), 'Card health telemetry must be present');
assert.equal(rep.alerts.length, 0, `Expected 0 balance alerts in 300-game 4P smoke batch, got: ${rep.alerts.join(' | ')}`);
assert.equal(rep.fpaAlerts.length, 0, `Expected 0 FPA seat alerts in 300-game 4P smoke batch, got: ${rep.fpaAlerts.join(' | ')}`);
console.log('   OK: Avg rounds =', rep.meta.avgRoundsPerGame, '| Avg NOPEs =', rep.meta.avgNopesPerGame, '| Avg Detonations =', rep.meta.avgDetonationsPerGame, '| 0 faction & FPA alerts!');

console.log('10. Validating Parallel LLM Playtest Runner, Zen Free -> OpenCode Go fallback & log export...');
assert.equal(PROVIDER_PRESETS['opencode-zen-free'].model, 'deepseek-v4.1-flash-free', 'OpenCode Zen Free preset must default to deepseek-v4.1-flash-free');
assert.equal(PROVIDER_PRESETS['opencode-go'].model, 'deepseek-v4.1-flash', 'OpenCode Go preset must default to deepseek-v4.1-flash');
assert.equal(deriveModelsUrl('https://opencode.ai/zen/v1/chat/completions'), 'https://opencode.ai/zen/v1/models');
assert.equal(deriveModelsUrl('https://opencode.ai/zen/go/v1/chat/completions'), 'https://opencode.ai/zen/go/v1/models');
assert.equal(deriveModelsUrl('https://opencode.ai/zen/go/v1/'), 'https://opencode.ai/zen/go/v1/models');
assert.equal(typeof startPlaytestServer, 'function', 'playtest_server.mjs must export startPlaytestServer');
assert.equal(typeof loadDotEnv, 'function', 'playtest_server.mjs must export loadDotEnv');
assert.ok(fs.existsSync(path.join(root, 'scripts/llm_playtest.mjs')), 'scripts/llm_playtest.mjs must exist');
assert.ok(fs.existsSync(path.join(root, '.env.example')), '.env.example must exist');
const pkgJson = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
assert.ok(pkgJson.scripts?.['playtest:ui'] && pkgJson.scripts?.['playtest:llm'], 'package.json must expose playtest:ui and playtest:llm scripts');
for (const uiToken of ['arena-multitable-view', 'mt-inspect-dialog', 'opencode-zen-free', 'opencode-go', 'initMultiTableRunner']) {
  assert.ok(html.includes(uiToken), `app/index.html must include Multi-Table LLM Watch token: ${uiToken}`);
}
{
  const tmpOut = fs.mkdtempSync(path.join(os.tmpdir(), 'rift-rage-llm-test-'));
  let mockCalls = 0;
  try {
    const batch = await runPlaytestBatch(
      {
        runId: 'unit-test-fallback',
        games: 2,
        concurrency: 2,
        playerCount: 4,
        preset: 'opencode-zen-free',
        apiKey: 'secret-test-key-should-not-leak',
        seatMode: 'ALL_LLM',
        stepDelayMs: 0,
        seedBase: 777,
        outputDir: tmpOut,
        customLLMCaller: async ({ endpoint, model, legalActions }) => {
          mockCalls++;
          if (endpoint.includes('/zen/v1/') && model === 'deepseek-v4.1-flash-free') {
            return { ok: false, valid: false, httpStatus: 404, errorCode: 'HTTP_404', errorMessage: 'Free model unavailable', latencyMs: 5, usage: { promptTokens: 0, completionTokens: 0 } };
          }
          return {
            ok: true,
            valid: true,
            action: legalActions[0],
            taunt: 'Test taunt!',
            reason: 'Testing OpenCode Go fallback',
            latencyMs: 12,
            usage: { promptTokens: 100, completionTokens: 20 }
          };
        }
      }
    );
    assert.equal(batch.summary.meta.gamesCompleted, 2, 'Parallel batch must complete all 2 games');
    assert.equal(batch.summary.meta.modelUsed, 'deepseek-v4.1-flash', 'Fallback must switch model to OpenCode Go deepseek-v4.1-flash');
    assert.ok(batch.summary.meta.fallbackNotice.includes('OpenCode Go'), 'Fallback notice must be recorded in summary');
    assert.ok(mockCalls > 2, 'Mock LLM caller must have been invoked across decisions');
    const summaryText = fs.readFileSync(path.join(tmpOut, 'summary.json'), 'utf8');
    assert.equal(summaryText.includes('secret-test-key-should-not-leak'), false, 'summary.json must never leak API key');
    assert.ok(fs.existsSync(path.join(tmpOut, 'games.jsonl')), 'games.jsonl must be written');
    assert.ok(fs.existsSync(path.join(tmpOut, 'highlights.md')), 'highlights.md must be written');
    console.log('   OK: Parallel LLM runner, Zen Free -> OpenCode Go fallback, and secret-safe logs verified');
  } finally {
    fs.rmSync(tmpOut, { recursive: true, force: true });
  }
}

console.log('\nALL V2 CI CHECKS PASSED!');
