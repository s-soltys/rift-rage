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
  getBaseTotalPower,
  getBaseLeader,
  getPlayerTotalCrewPower,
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

console.log('1. Validating spec/core_rules.json, V3 design guardrails & SSOT drift...');
const specRules = JSON.parse(fs.readFileSync(path.join(root, 'spec/core_rules.json'), 'utf8'));
assert.deepEqual(CORE_RULES, specRules, 'engine/core_rules.mjs must match spec/core_rules.json');
assert.equal(specRules.version, '3.0.0', 'V3 version must be 3.0.0');
assert.equal(specRules.hp.starting, 20, 'Starting HP must be 20');
assert.equal(specRules.board.centralSectors, 2, 'V3 must have 2 Active Bases');
assert.equal(specRules.designGuardrails.zeroEnergyMath, true, 'zeroEnergyMath guardrail must be enabled');
assert.equal(specRules.designGuardrails.maxAbilityWords, 20, 'maxAbilityWords must be 20');

const VALID_TYPES = new Set(['Crew', 'Action', 'Upgrade', 'Curse', 'Special']);
const VALID_TRIGGERS = new Set(['ANY_CARD', 'ACTION_PLAYED', 'BEFORE_BASE_BREAKS', 'TAKE_DAMAGE', 'SPECIAL_PLAYED']);
const TIMING_RE = /^(When |Before )/;

for (const f of DEFAULT_FACTIONS) {
  assert.ok(countWords(f.passiveRules) <= specRules.designGuardrails.maxAbilityWords, `${f.id} passive exceeds 20 words: ${f.passiveRules}`);
  for (const c of f.deck) {
    assert.ok(VALID_TYPES.has(c.type), `${c.id} has invalid type: ${c.type}`);
    assert.ok(countWords(c.rules) <= specRules.designGuardrails.maxAbilityWords, `${c.id} (${c.name}) exceeds 20 words: ${c.rules}`);
    assert.equal(/\bATK\s+\d/i.test(c.rules || ''), false, `${c.id} rules must not contain "ATK X": ${c.rules}`);
    if (c.type === 'Special') {
      assert.ok(VALID_TRIGGERS.has(c.trigger), `${c.id} Special missing valid trigger: ${c.trigger}`);
      assert.ok(TIMING_RE.test(c.rules), `${c.id} Special rules must start with explicit timing clause: ${c.rules}`);
    }
  }
}
for (const sc of DEFAULT_SHARED_CARDS) {
  assert.ok(sc.alignment === 'Nice' || sc.alignment === 'Nasty', `${sc.id} missing Nice/Nasty alignment`);
  assert.ok(VALID_TYPES.has(sc.type), `${sc.id} has invalid type: ${sc.type}`);
  assert.ok(countWords(sc.rules) <= specRules.designGuardrails.maxAbilityWords, `${sc.id} (${sc.name}) exceeds 20 words: ${sc.rules}`);
  assert.equal(/\bATK\s+\d/i.test(sc.rules || ''), false, `${sc.id} rules must not contain "ATK X": ${sc.rules}`);
  if (sc.type === 'Special') {
    assert.ok(VALID_TRIGGERS.has(sc.trigger), `${sc.id} Special missing valid trigger: ${sc.trigger}`);
    assert.ok(TIMING_RE.test(sc.rules), `${sc.id} Special rules must start with explicit timing clause: ${sc.rules}`);
  }
}
for (const sec of DEFAULT_SECTORS) {
  assert.ok(sec.breakpoint >= 8 && sec.breakpoint <= 11, `${sec.id} breakpoint out of 8..11: ${sec.breakpoint}`);
  assert.ok(sec.blastDamage >= 3 && sec.blastDamage <= 4, `${sec.id} blastDamage out of 3..4: ${sec.blastDamage}`);
  assert.ok(sec.effectType === 'ONGOING' || sec.effectType === 'BREAK', `${sec.id} invalid effectType: ${sec.effectType}`);
  assert.ok(countWords(sec.rules) <= specRules.designGuardrails.maxAbilityWords, `${sec.id} rules exceeds 20 words`);
}

if (process.env.SKIP_HTML_SYNC !== '1') {
  execFileSync(process.execPath, ['scripts/generate_all.mjs', '--check'], { cwd: root, stdio: 'pipe' });
}
console.log('   OK: spec/core_rules.json valid, V3 guardrails & SSOT checks passed');

console.log('2. Validating V3 CSV datasets...');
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
assert.equal(totalSharedQty, 48, 'Expected 48 total shared Nice & Nasty cards');

const sectorsLines = readCsvLines('data/sectors.csv');
assert.equal(sectorsLines.length - 1, 12, 'Expected 12 bases in sectors.csv');
console.log('   OK: 6 factions, 72 faction cards, 48 Nice & Nasty cards, 12 bases');

console.log('3. Validating V3 rules engine: replay, LIFO NOPE!, Action Hijack & Before-Break Ambush...');
const g1 = runFullGame({ factionIds: ['F01', 'F02', 'F03', 'F06'], seed: 2026 });
const g2 = runFullGame({ factionIds: ['F01', 'F02', 'F03', 'F06'], seed: 2026 });
assert.deepEqual(
  g1.state.players.map(p => ({ hp: p.hp, eliminated: p.eliminated })),
  g2.state.players.map(p => ({ hp: p.hp, eliminated: p.eliminated })),
  'Same seed must produce identical HP and elimination outcomes'
);
assert.equal(g1.state.finished, true, 'Game must finish cleanly');
assert.equal(g1.state.bases.length, 2, '2 Active Bases must remain on table');
assert.equal(g1.state.players.filter(p => !p.eliminated).length, 1, 'Last Faction Standing must leave exactly 1 survivor');
for (const p of g1.state.players) {
  assert.ok(Number.isFinite(p.hp) && p.hp >= 0 && p.hp <= CORE_RULES.hp.max, 'HP must stay within 0..max');
}

// 3a. LIFO NOPE! + Double NOPE! stack test
{
  const { state: st } = createGameState({ factionIds: ['F01', 'F02', 'F03', 'F04'], seed: 99 });
  const r = mulberry32(99);
  startTurn(st, r);
  const p0 = st.players[0], p1 = st.players[1];
  p0.hand = [
    { id: 'SH01', name: 'Rift Bruiser', type: 'Crew', power: 3, atk: 3, effect: 'NONE', deckSource: 'shared' },
    { id: 'SH21', name: 'Double NOPE!', type: 'Special', trigger: 'SPECIAL_PLAYED', uncancellable: true, effect: 'SPEC_DOUBLE_NOPE', deckSource: 'shared' }
  ];
  p1.hand = [
    { id: 'SH20', name: 'NOPE!', type: 'Special', trigger: 'ANY_CARD', effect: 'SPEC_NOPE', deckSource: 'shared' }
  ];
  st.players[2].hand = [];
  st.players[3].hand = [];
  const playBruiser = getLegalActions(st, 0).find(a => a.type === 'PLAY_CARD' && a.targetBaseIdx === 0);
  applyAction(st, 0, playBruiser, r);
  assert.equal(st.phase, 'REACTION', 'Playing a Crew when rival holds NOPE! must enter REACTION phase');
  const p1Nope = getLegalActions(st, 1).find(a => a.type === 'PLAY_SPECIAL');
  assert.ok(p1Nope, 'Rival must be able to play NOPE!');
  applyAction(st, 1, p1Nope, r);
  const p0Double = getLegalActions(st, 0).find(a => a.type === 'PLAY_SPECIAL');
  assert.ok(p0Double, 'Original player must be able to counter-NOPE with Double NOPE!');
  applyAction(st, 0, p0Double, r);
  assert.equal(st.bases[0].crews.length, 1, 'Double NOPE! must cancel rival NOPE so Rift Bruiser deploys onto Base 0');
}

// 3b. Action Hijack (Mirror-Ball Copycat / Spell Hijack!) test
{
  const { state: st } = createGameState({ factionIds: ['F02', 'F06', 'F03', 'F04'], seed: 101 });
  const r = mulberry32(101);
  startTurn(st, r);
  st.players[0].hand = [{ id: 'SH14', name: 'Laser Barrage', type: 'Action', effect: 'ACT_BURN_3', deckSource: 'shared' }];
  st.players[1].hand = [{ id: 'F06-4', name: 'Mirror-Ball Copycat', type: 'Special', trigger: 'ACTION_PLAYED', effect: 'SPEC_HIJACK', deckSource: 'faction' }];
  st.players[2].hand = [];
  st.players[3].hand = [];
  const p2Before = st.players[2].hp;
  const barrageAtP1 = getLegalActions(st, 0).find(a => a.type === 'PLAY_CARD' && a.targetIdx === 1);
  applyAction(st, 0, barrageAtP1, r);
  assert.equal(st.phase, 'REACTION', 'Action must enter REACTION when P1 holds Mirror-Ball Copycat');
  const hijackOntoP2 = getLegalActions(st, 1).find(a => a.type === 'PLAY_SPECIAL' && a.redirectTargetIdx === 2);
  assert.ok(hijackOntoP2, 'P1 must be able to hijack Laser Barrage onto P2');
  applyAction(st, 1, hijackOntoP2, r);
  assert.equal(st.players[1].hp, 20, 'P1 must take 0 damage after hijacking Laser Barrage');
  assert.equal(st.players[2].hp, p2Before - 3, 'P2 must take 3 damage from hijacked Laser Barrage');
}

// 3c. BEFORE_BASE_BREAKS Ambush Drop! test
{
  const { state: st } = createGameState({ factionIds: ['F01', 'F02', 'F03', 'F04'], seed: 202 });
  const r = mulberry32(202);
  st.bases[0] = { id: 'S04', pack: 'Eldritch Void', name: 'Non-Euclidean Library', breakpoint: 8, blastDamage: 4, effectType: 'BREAK', effect: 'BASE_BREAK_DRAW_2', rules: '', slot: 0, crews: [] };
  st.bases[0].crews.push({ uid: 'T1', ownerIdx: 0, card: { name: 'Tester', type: 'Crew', power: 6, atk: 6 }, upgrades: [], curses: [], tempPowerBonus: 0 });
  startTurn(st, r);
  st.players[0].hand = [{ id: 'SH01', name: 'Rift Bruiser', type: 'Crew', power: 3, atk: 3, effect: 'NONE', deckSource: 'shared' }];
  st.players[1].hand = [{ id: 'SH23', name: 'Ambush Drop!', type: 'Special', trigger: 'BEFORE_BASE_BREAKS', effect: 'SPEC_AMBUSH', deckSource: 'shared' }];
  st.players[2].hand = [];
  st.players[3].hand = [];
  const deployToBase0 = getLegalActions(st, 0).find(a => a.type === 'PLAY_CARD' && a.targetBaseIdx === 0);
  applyAction(st, 0, deployToBase0, r);
  assert.equal(st.phase, 'REACTION', 'Breaking Base must open BEFORE_BASE_BREAKS window when P1 holds Ambush Drop!');
  assert.equal(st.pendingReaction.kind, 'BEFORE_BASE_BREAKS');
  const ambush = getLegalActions(st, 1).find(a => a.type === 'PLAY_SPECIAL');
  applyAction(st, 1, ambush, r);
  assert.equal(st.baseBreaks, 1, 'Base must finish breaking after BEFORE_BASE_BREAKS resolves');
  assert.ok(getBaseTotalPower(st, 0) === 0, 'Replacement Base must start clean with 0 Power');
}
console.log('   OK: Deterministic replay, LIFO NOPE!, Action Hijack, and Before-Break Ambush verified');

console.log('4. Validating LLM Prompt & Strict Action Validator...');
const { state: llmState, rng: llmRng } = createGameState({ factionIds: ['F01', 'F02', 'F03', 'F04'], seed: 7 });
startTurn(llmState, llmRng);
const legal = getLegalActions(llmState, 0);
const prompt = buildLLMPrompt(llmState, 0, legal);
assert.ok(prompt.system.includes('Space Cats'), 'Prompt must inject faction persona');
assert.ok(prompt.user.includes('ACTIVE BASES:'), 'Prompt must include V3 Active Bases');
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
console.log('   OK: Avg rounds =', rep.meta.avgRoundsPerGame, '| Avg Specials =', rep.meta.avgNopesPerGame, '| Avg Base Breaks =', rep.meta.avgBaseBreaksPerGame, '| 0 faction & FPA alerts!');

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

console.log('\nALL V3 CI CHECKS PASSED!');
