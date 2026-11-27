// RIFT RAGE V3 — Parallel LLM Playtest Runner & Structured Telemetry Generator
// Zero external dependencies. Supports OpenCode Zen Free (auto-fallback -> OpenCode Go),
// OpenAI-compatible endpoints, local Ollama, and offline Heuristic Bot demos.

import fs from 'node:fs';
import path from 'node:path';
import { CORE_RULES } from './core_rules.mjs';
import { DEFAULT_FACTIONS, DEFAULT_SHARED_CARDS, DEFAULT_SECTORS } from './game_data.mjs';
import {
  createGameState,
  startTurn,
  advanceToNextTurn,
  getLegalActions,
  resolveReactionStep,
  applyAction,
  chooseAIAction,
  buildLLMPrompt,
  parseAndValidateLLMAction,
  getCrewCardPower,
  getBaseTotalPower,
  getBaseLeader,
  getPlayerAllCrews,
  getPlayerTotalCrewPower,
  mulberry32,
  PERSONA_LIST
} from './rules_engine.mjs';

export const PROVIDER_PRESETS = {
  'opencode-zen-free': {
    id: 'opencode-zen-free',
    label: 'OpenCode Zen Free — DeepSeek V4.1 Flash (Auto → Go)',
    endpoint: 'https://opencode.ai/zen/v1/chat/completions',
    modelsUrl: 'https://opencode.ai/zen/v1/models',
    model: 'deepseek-v4.1-flash-free',
    fallbackEndpoint: 'https://opencode.ai/zen/go/v1/chat/completions',
    fallbackModels: ['deepseek-v4.1-flash', 'deepseek-flash'],
    requiresKey: true,
    isLLM: true
  },
  'opencode-go': {
    id: 'opencode-go',
    label: 'OpenCode Go — DeepSeek V4.1 Flash',
    endpoint: 'https://opencode.ai/zen/go/v1/chat/completions',
    modelsUrl: 'https://opencode.ai/zen/go/v1/models',
    model: 'deepseek-v4.1-flash',
    fallbackEndpoint: 'https://opencode.ai/zen/go/v1/chat/completions',
    fallbackModels: ['deepseek-flash'],
    requiresKey: true,
    isLLM: true
  },
  'heuristic-demo': {
    id: 'heuristic-demo',
    label: 'Offline Heuristic Bots (Instant Multi-Table Preview / $0)',
    endpoint: '',
    modelsUrl: '',
    model: 'heuristic-v2',
    fallbackEndpoint: '',
    fallbackModels: [],
    requiresKey: false,
    isLLM: false
  },
  ollama: {
    id: 'ollama',
    label: 'Local Ollama (OpenAI-Compatible)',
    endpoint: 'http://localhost:11434/v1/chat/completions',
    modelsUrl: 'http://localhost:11434/v1/models',
    model: 'qwen2.5:7b',
    fallbackEndpoint: '',
    fallbackModels: [],
    requiresKey: false,
    isLLM: true
  },
  custom: {
    id: 'custom',
    label: 'Custom OpenAI-Compatible Endpoint',
    endpoint: 'https://api.openai.com/v1/chat/completions',
    modelsUrl: 'https://api.openai.com/v1/models',
    model: 'gpt-4o-mini',
    fallbackEndpoint: '',
    fallbackModels: [],
    requiresKey: true,
    isLLM: true
  }
};

function shuffleWithRng(arr, rng) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function clampInt(val, min, max, fallback) {
  const n = parseInt(val, 10);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

export function deriveModelsUrl(endpoint) {
  const raw = String(endpoint || '').trim();
  if (!raw) return '';
  if (/\/models\/?$/i.test(raw)) return raw;
  if (/\/chat\/completions\/?$/i.test(raw)) {
    return raw.replace(/\/chat\/completions\/?$/i, '/models');
  }
  return raw.replace(/\/+$/, '') + '/models';
}

export async function fetchAvailableModels({ endpoint, apiKey = '', timeoutMs = 10000 } = {}) {
  const modelsUrl = deriveModelsUrl(endpoint);
  if (!modelsUrl) {
    return { ok: false, modelsUrl: '', models: [], error: 'No endpoint URL configured.' };
  }
  try {
    const headers = { Accept: 'application/json' };
    if (apiKey) headers.Authorization = `Bearer ${apiKey}`;
    const res = await fetch(modelsUrl, {
      method: 'GET',
      headers,
      signal: AbortSignal.timeout(timeoutMs)
    });
    const text = await res.text();
    let json = null;
    try { json = JSON.parse(text); } catch (_) {}
    if (!res.ok) {
      const msg = json?.error?.message || json?.message || text.slice(0, 200) || `HTTP ${res.status}`;
      return { ok: false, modelsUrl, models: [], httpStatus: res.status, error: msg };
    }
    const rawList = Array.isArray(json?.data) ? json.data : (Array.isArray(json?.models) ? json.models : []);
    const ids = rawList
      .map(m => (typeof m === 'string' ? m : (m?.id || m?.name || '')))
      .filter(Boolean);
    const unique = [...new Set(ids)].sort((a, b) => {
      const score = (id) => {
        const l = id.toLowerCase();
        if (l.includes('deepseek') && l.includes('flash') && l.includes('free')) return 0;
        if (l.includes('deepseek') && l.includes('flash')) return 1;
        if (l.includes('deepseek')) return 2;
        if (l.includes('flash')) return 3;
        return 4;
      };
      return score(a) - score(b) || a.localeCompare(b);
    });
    return { ok: true, modelsUrl, models: unique };
  } catch (err) {
    return { ok: false, modelsUrl, models: [], error: err.message || 'Network error fetching models' };
  }
}

function extractMessageContent(data) {
  const content = data?.choices?.[0]?.message?.content;
  if (typeof content === 'string') return content;
  if (Array.isArray(content)) {
    return content.map(part => (typeof part === 'string' ? part : part?.text || '')).join('\n');
  }
  return '';
}

export async function callLLMDecision({
  endpoint,
  model,
  apiKey = '',
  prompt,
  legalActions,
  temperature = 0.4,
  maxTokens = 160,
  timeoutMs = 20000,
  supportsJsonMode = true,
  signal
}) {
  const started = Date.now();
  const buildBody = (useJsonMode) => {
    const body = {
      model,
      messages: [
        { role: 'system', content: prompt.system },
        { role: 'user', content: prompt.user }
      ],
      temperature,
      max_tokens: maxTokens
    };
    if (useJsonMode) body.response_format = { type: 'json_object' };
    return JSON.stringify(body);
  };

  const headers = { 'Content-Type': 'application/json' };
  if (apiKey) headers.Authorization = `Bearer ${apiKey}`;

  const doPost = async (useJsonMode) => {
    const timeoutSig = AbortSignal.timeout(timeoutMs);
    const combinedSig = signal ? AbortSignal.any([signal, timeoutSig]) : timeoutSig;
    const res = await fetch(endpoint, {
      method: 'POST',
      headers,
      body: buildBody(useJsonMode),
      signal: combinedSig
    });
    const text = await res.text();
    let json = null;
    try { json = JSON.parse(text); } catch (_) {}
    return { res, text, json };
  };

  try {
    let disableJsonMode = false;
    let { res, text, json } = await doPost(supportsJsonMode);

    if (!res.ok && res.status === 400 && supportsJsonMode && /response_format|json_object/i.test(text)) {
      disableJsonMode = true;
      ({ res, text, json } = await doPost(false));
    }

    const latencyMs = Date.now() - started;
    if (!res.ok) {
      const errMsg = json?.error?.message || json?.message || text.slice(0, 240) || `HTTP ${res.status}`;
      const errCode = json?.error?.code || json?.code || `HTTP_${res.status}`;
      return {
        ok: false,
        valid: false,
        disableJsonMode,
        httpStatus: res.status,
        errorCode: String(errCode),
        errorMessage: errMsg,
        latencyMs,
        usage: { promptTokens: 0, completionTokens: 0 }
      };
    }

    const raw = extractMessageContent(json);
    const parsed = parseAndValidateLLMAction(raw, legalActions);
    return {
      ok: true,
      valid: parsed.valid,
      action: parsed.action,
      taunt: parsed.taunt,
      reason: parsed.reason,
      raw,
      disableJsonMode,
      httpStatus: res.status,
      latencyMs,
      usage: {
        promptTokens: Number(json?.usage?.prompt_tokens || 0),
        completionTokens: Number(json?.usage?.completion_tokens || 0)
      }
    };
  } catch (err) {
    return {
      ok: false,
      valid: false,
      httpStatus: 0,
      errorCode: err.name === 'AbortError' ? 'ABORTED' : 'NETWORK_ERROR',
      errorMessage: err.message || 'Request failed',
      latencyMs: Date.now() - started,
      usage: { promptTokens: 0, completionTokens: 0 }
    };
  }
}

function getDecisionPlayerIdx(state) {
  if (!state || state.finished) return -1;
  if (state.phase === 'REACTION' && state.pendingReaction) {
    const q = state.pendingReaction.respondersQueue;
    return q.length > 0 ? q[0] : -1;
  }
  return state.turnPlayer;
}

function advanceAutomatedPhases(state, rng) {
  let guard = 0;
  while (!state.finished && guard < 40) {
    guard++;
    if (state.phase === 'START_TURN') {
      startTurn(state, rng);
      continue;
    }
    if (state.phase === 'REACTION' && state.pendingReaction && state.pendingReaction.respondersQueue.length === 0) {
      resolveReactionStep(state, rng);
      continue;
    }
    break;
  }
}

function buildSeatControllers(playerCount, seatMode, isLLMEnabled) {
  if (!isLLMEnabled || seatMode === 'HEURISTIC_ONLY') {
    return Array.from({ length: playerCount }, () => 'BOT');
  }
  if (seatMode === 'SEAT1_LLM') {
    return Array.from({ length: playerCount }, (_, i) => (i === 0 ? 'LLM' : 'BOT'));
  }
  if (seatMode === 'MIXED_50') {
    return Array.from({ length: playerCount }, (_, i) => (i % 2 === 0 ? 'LLM' : 'BOT'));
  }
  return Array.from({ length: playerCount }, () => 'LLM');
}

function shouldAutoFallbackToGo(runtime, res, calledEndpoint, calledModel) {
  if (!runtime.autoFallbackToGo || res.ok) return false;
  if (res.errorCode === 'ABORTED') return false;
  if (calledEndpoint !== runtime.activeEndpoint || calledModel !== runtime.activeModel) {
    return 'RETRY_CURRENT';
  }
  const statusTrigger = [400, 401, 402, 403, 404, 429].includes(res.httpStatus);
  const msgTrigger = /free|not found|unknown model|rate limit|quota|balance|tier|unsupported/i.test(res.errorMessage || '');
  if (!statusTrigger && !msgTrigger) return false;

  const isZenFree = runtime.activePreset === 'opencode-zen-free' ||
    /opencode\.ai\/zen\/v1/i.test(calledEndpoint) ||
    /-free$/i.test(calledModel);

  if (isZenFree && !runtime.switchedToGo) {
    return 'SWITCH_ZEN_TO_GO';
  }
  if (/opencode\.ai\/zen\/go/i.test(calledEndpoint) && res.httpStatus === 404 && runtime.fallbackModels.length > 0) {
    return 'TRY_NEXT_GO_MODEL';
  }
  return false;
}

function buildTableSnapshot({
  slot,
  gameIndex,
  totalGames,
  seed,
  status,
  state,
  controllers,
  seatMeta,
  lastAction
}) {
  const deciderIdx = getDecisionPlayerIdx(state);
  const pr = state.phase === 'REACTION' && state.pendingReaction ? state.pendingReaction : null;
  const winnerIdx = state.finished ? state.winnerIdx : -1;

  return {
    slot,
    gameIndex,
    totalGames,
    seed,
    status,
    round: state.round,
    phase: state.phase,
    deciderIdx,
    turnPlayer: state.turnPlayer,
    winnerIdx,
    winnerTag: winnerIdx >= 0 && state.players[winnerIdx] ? state.players[winnerIdx].faction.tag : null,
    baseBreaks: state.baseBreaks,
    bases: state.bases.map(b => ({
      slot: b.slot,
      id: b.id,
      name: b.name,
      pack: b.pack,
      art: b.art,
      breakpoint: b.breakpoint,
      blastDamage: b.blastDamage,
      effectType: b.effectType,
      rules: b.rules,
      totalPower: getBaseTotalPower(state, b.slot),
      leaderIdx: getBaseLeader(state, b.slot),
      crews: b.crews.map(ce => ({
        uid: ce.uid,
        ownerIdx: ce.ownerIdx,
        ownerTag: state.players[ce.ownerIdx]?.faction.tag || '?',
        name: ce.card.name,
        power: getCrewCardPower(state, ce, b.slot),
        isBoss: !!ce.card.isBoss,
        upgrades: ce.upgrades.map(u => ({ name: u.name, boostPower: u.boostPower || 0 })),
        curses: ce.curses.map(cu => ({ name: cu.name }))
      }))
    })),
    pendingReaction: pr ? {
      kind: pr.kind,
      baseSlot: pr.baseSlot,
      stack: pr.stack.map(item => ({
        kind: item.kind,
        playerIdx: item.playerIdx,
        playerTag: state.players[item.playerIdx]?.faction.tag || '?',
        targetIdx: item.targetIdx ?? -1,
        targetTag: item.targetIdx >= 0 && state.players[item.targetIdx] ? state.players[item.targetIdx].faction.tag : '',
        cardName: item.card?.name || (item.kind === 'BASE_BREAK' ? `Base Break #${(item.baseSlot ?? 0) + 1}` : (item.kind === 'DAMAGE' ? `Damage (${item.amount} HP)` : item.kind))
      })),
      respondersQueue: pr.respondersQueue.slice()
    } : null,
    players: state.players.map(p => ({
      idx: p.idx,
      id: p.faction.id,
      tag: p.faction.tag,
      name: p.faction.name,
      color: p.faction.color,
      art: p.faction.art,
      controller: controllers[p.idx] || 'BOT',
      persona: p.persona,
      hp: p.hp,
      maxHp: CORE_RULES.hp.max,
      eliminated: p.eliminated,
      crewPower: getPlayerTotalCrewPower(state, p.idx),
      handCount: p.hand.length,
      playedCrewThisTurn: p.playedCrewThisTurn,
      playedNonCrewThisTurn: p.playedNonCrewThisTurn,
      crew: getPlayerAllCrews(state, p.idx).map(ce => ({ name: ce.card.name, power: getCrewCardPower(state, ce, ce.baseSlot), baseSlot: ce.baseSlot, isBoss: !!ce.card.isBoss })),
      upgrades: p.upgrades.map(u => ({ name: u.name, boostPower: u.boostPower || 0 })),
      curses: p.curses.map(cu => ({ name: cu.name })),
      lastTaunt: seatMeta[p.idx]?.lastTaunt || '',
      lastReason: seatMeta[p.idx]?.lastReason || ''
    })),
    lastAction: lastAction || null,
    recentLogs: state.log.slice(-40)
  };
}

function buildHighlightsMarkdown(summary, gameRecords) {
  const lines = [];
  lines.push(`# Rift Rage V3 — LLM Playtest Highlights (\`${summary.meta.runId}\`)`);
  lines.push('');
  lines.push(`- **Started:** ${summary.meta.startedAt} | **Duration:** ${summary.meta.durationSec}s`);
  lines.push(`- **Provider:** \`${summary.meta.preset}\` | **Model Used:** \`${summary.meta.modelUsed}\` | **Seat Mode:** \`${summary.meta.seatMode}\``);
  lines.push(`- **Games:** ${summary.meta.gamesCompleted}/${summary.meta.gamesRequested} (${summary.meta.playerCount}P, Pack: ${summary.meta.pack}, Concurrency: ${summary.meta.concurrency})`);
  lines.push(`- **LLM Telemetry:** ${summary.llmStats.calls} API calls (${summary.llmStats.skippedTrivial} trivial skipped, ${summary.llmStats.invalidJsonFallbacks} invalid-JSON fallbacks, ${summary.llmStats.errorFallbacks} error fallbacks) • Avg Latency: ${summary.llmStats.avgLatencyMs}ms • Tokens: ${summary.llmStats.promptTokens} in / ${summary.llmStats.completionTokens} out`);
  if (summary.meta.fallbackNotice) {
    lines.push(`- **Auto-Fallback Triggered:** ${summary.meta.fallbackNotice}`);
  }
  lines.push('');

  lines.push('## Faction Performance');
  lines.push('');
  lines.push('| Faction | Tag | Games | Wins | Win% | Delta | Avg End HP | Status |');
  lines.push('| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :--- |');
  for (const f of summary.factions) {
    lines.push(`| ${f.name} | \`${f.tag}\` | ${f.games} | ${f.wins} | ${f.winRate}% | ${f.delta >= 0 ? '+' : ''}${f.delta}% | ${f.avgHp} | ${f.status} |`);
  }
  lines.push('');

  lines.push('## Seat-Order Equity (FPA)');
  lines.push('');
  lines.push('| Seat | Games | Wins | Win% | Delta | Avg End HP |');
  lines.push('| :---: | :---: | :---: | :---: | :---: | :---: |');
  for (const s of summary.seatStats) {
    lines.push(`| S${s.seat} | ${s.games} | ${s.wins} | ${s.winRate}% | ${s.delta >= 0 ? '+' : ''}${s.delta}% | ${s.avgHp} |`);
  }
  lines.push('');

  lines.push('## Card Health & Anomalies');
  lines.push('');
  if (summary.topCards.length) {
    lines.push('**Highest Win-Rate Cards:**');
    for (const c of summary.topCards.slice(0, 6)) {
      lines.push(`- **${c.name}**: ${c.winRate}% win rate (${c.plays} plays)`);
    }
  }
  if (summary.unplayedHeldCards.length) {
    lines.push('');
    lines.push('**Held-at-End (Potentially Clunky / Situational) Cards:**');
    for (const c of summary.unplayedHeldCards.slice(0, 6)) {
      lines.push(`- **${c.name}**: held unplayed at game end ${c.heldCount}×`);
    }
  }
  lines.push('');

  lines.push('## Notable Match Highlights');
  lines.push('');
  const blowouts = gameRecords.filter(g => g.rounds <= 5).slice(0, 4);
  const marathons = gameRecords.filter(g => g.rounds >= 13).slice(0, 4);
  const nailBiters = gameRecords.filter(g => g.winnerHp <= 4).slice(0, 4);
  const stackWars = gameRecords.slice().sort((a, b) => b.maxNopeStack - a.maxNopeStack).filter(g => g.maxNopeStack >= 2).slice(0, 4);

  if (!blowouts.length && !marathons.length && !nailBiters.length && !stackWars.length) {
    lines.push('- Standard pacing across all completed games (no extreme blowouts or marathon stalls).');
  } else {
    for (const g of blowouts) lines.push(`- **Fast Blowout (G${g.gameIndex + 1}):** ${g.winnerTag} won in **${g.rounds} rounds** (${g.winnerHp} HP, ${g.baseBreaks} Base breaks)`);
    for (const g of marathons) lines.push(`- **Marathon Match (G${g.gameIndex + 1}):** ${g.winnerTag} ground out a **${g.rounds}-round** win (${g.baseBreaks} Base breaks)`);
    for (const g of nailBiters) lines.push(`- **Nail-Biter (G${g.gameIndex + 1}):** ${g.winnerTag} survived on **${g.winnerHp} HP** after ${g.rounds} rounds`);
    for (const g of stackWars) lines.push(`- **Special Stack War (G${g.gameIndex + 1}):** Peak stack depth **${g.maxNopeStack}** (${g.nopes} total Specials)`);
  }
  lines.push('');

  const quotes = gameRecords.flatMap(g => g.quotes || []).slice(0, 14);
  if (quotes.length) {
    lines.push('## Sample LLM Tactical Reasoning & Table Talk');
    lines.push('');
    for (const q of quotes) {
      lines.push(`- **[G${q.gameIndex + 1} R${q.round} ${q.tag}]** chose \`${q.action}\` — *Reason:* ${q.reason}${q.taunt ? ` | 💬 "${q.taunt}"` : ''}`);
    }
    lines.push('');
  }

  lines.push('## Next Step: Agent Balance Handoff Prompt');
  lines.push('');
  lines.push('```text');
  lines.push(`Review logs/playtests/${summary.meta.runId}/summary.json and logs/playtests/${summary.meta.runId}/highlights.md alongside \`npm run audit\`. Identify any overpowered/underpowered factions, confusing card wording, or runaway snowball patterns, propose targeted edits to spec/core_rules.json and engine/game_data.mjs, and then run \`npm run generate && npm run harness:verify\`.`);
  lines.push('```');
  lines.push('');
  return lines.join('\n');
}

export async function runPlaytestBatch(options = {}, callbacks = {}) {
  const startedAtMs = Date.now();
  const nowIso = new Date(startedAtMs).toISOString();
  const safeStamp = nowIso.replace(/[:.]/g, '-').slice(0, 19);
  const runId = options.runId || `run-${safeStamp}`;

  const presetId = PROVIDER_PRESETS[options.preset] ? options.preset : 'opencode-zen-free';
  const preset = PROVIDER_PRESETS[presetId];
  const games = clampInt(options.games, 1, 40, 8);
  const concurrency = clampInt(options.concurrency, 1, 8, Math.min(4, games));
  const playerCount = clampInt(options.playerCount, 3, 5, CORE_RULES.players.primary);
  const pack = options.pack || 'MIXED';
  const factionPool = Array.isArray(options.factionPool) && options.factionPool.length >= playerCount
    ? options.factionPool
    : ['F01', 'F02', 'F03', 'F04', 'F05', 'F06'];
  const seatMode = options.seatMode || (preset.isLLM ? 'ALL_LLM' : 'HEURISTIC_ONLY');
  const skipTrivialDecisions = options.skipTrivialDecisions !== false;
  const autoFallbackToGo = options.autoFallbackToGo !== false;
  const temperature = Number.isFinite(Number(options.temperature)) ? Number(options.temperature) : 0.4;
  const seedBase = Number.isFinite(Number(options.seedBase)) ? Number(options.seedBase) : (startedAtMs % 100000);
  const stepDelayMs = Number.isFinite(Number(options.stepDelayMs))
    ? Math.max(0, Number(options.stepDelayMs))
    : ((preset.isLLM && seatMode !== 'HEURISTIC_ONLY') ? 0 : 80);
  const writeLogs = options.writeLogs !== false;
  const rootDir = path.resolve(import.meta.dirname, '..');
  const outputDir = options.outputDir || path.join(rootDir, 'logs', 'playtests', runId);

  const initialEndpoint = String(options.endpoint ?? preset.endpoint ?? '').trim();
  const initialModel = String(options.model ?? preset.model ?? '').trim();
  const apiKey = String(options.apiKey ?? '').trim();
  const isLLMEnabled = Boolean(preset.isLLM && initialEndpoint && seatMode !== 'HEURISTIC_ONLY');

  const runtime = {
    activePreset: presetId,
    activeEndpoint: initialEndpoint,
    activeModel: initialModel,
    fallbackModels: (preset.fallbackModels || []).slice(),
    switchedToGo: false,
    fallbackCount: 0,
    fallbackNotice: '',
    supportsJsonMode: true,
    autoFallbackToGo,
    llmStats: {
      calls: 0,
      skippedTrivial: 0,
      invalidJsonFallbacks: 0,
      errorFallbacks: 0,
      totalLatencyMs: 0,
      promptTokens: 0,
      completionTokens: 0
    }
  };

  if (writeLogs) {
    fs.mkdirSync(outputDir, { recursive: true });
  }
  const jsonlPath = path.join(outputDir, 'games.jsonl');
  const jsonlStream = writeLogs ? fs.createWriteStream(jsonlPath, { flags: 'w', encoding: 'utf8' }) : null;
  const writeJsonl = (obj) => {
    if (jsonlStream && !jsonlStream.destroyed) {
      jsonlStream.write(JSON.stringify(obj) + '\n');
    }
  };

  const emitNotice = (level, message) => {
    callbacks.onNotice?.({ level, message, activeEndpoint: runtime.activeEndpoint, activeModel: runtime.activeModel });
  };

  const caller = options.customLLMCaller || callLLMDecision;

  async function invokeLLMWithFallback(prompt, legalActions) {
    let calledEndpoint = runtime.activeEndpoint;
    let calledModel = runtime.activeModel;
    let attemptRes = await caller({
      endpoint: calledEndpoint,
      model: calledModel,
      apiKey,
      prompt,
      legalActions,
      temperature,
      supportsJsonMode: runtime.supportsJsonMode,
      signal: options.signal
    });
    if (attemptRes.disableJsonMode) runtime.supportsJsonMode = false;

    for (let retries = 0; retries < 2 && !attemptRes.ok; retries++) {
      const fbKind = shouldAutoFallbackToGo(runtime, attemptRes, calledEndpoint, calledModel);
      if (!fbKind) break;

      if (fbKind === 'SWITCH_ZEN_TO_GO') {
        const prevModel = runtime.activeModel;
        runtime.switchedToGo = true;
        runtime.fallbackCount++;
        runtime.activePreset = 'opencode-go';
        runtime.activeEndpoint = 'https://opencode.ai/zen/go/v1/chat/completions';
        runtime.activeModel = 'deepseek-v4.1-flash';
        runtime.fallbackModels = ['deepseek-flash'];
        runtime.fallbackNotice = `Free tier (${prevModel}) returned ${attemptRes.httpStatus || attemptRes.errorCode}: ${attemptRes.errorMessage}. Switched automatically to OpenCode Go (${runtime.activeModel}).`;
        emitNotice('warning', runtime.fallbackNotice);
      } else if (fbKind === 'TRY_NEXT_GO_MODEL') {
        const nextModel = runtime.fallbackModels.shift();
        if (!nextModel) break;
        runtime.fallbackCount++;
        const prevModel = runtime.activeModel;
        runtime.activeModel = nextModel;
        const msg = `Model "${prevModel}" returned 404 on OpenCode Go; switched to "${nextModel}".`;
        runtime.fallbackNotice = runtime.fallbackNotice ? `${runtime.fallbackNotice} ${msg}` : msg;
        emitNotice('warning', msg);
      }

      calledEndpoint = runtime.activeEndpoint;
      calledModel = runtime.activeModel;
      attemptRes = await caller({
        endpoint: calledEndpoint,
        model: calledModel,
        apiKey,
        prompt,
        legalActions,
        temperature,
        supportsJsonMode: runtime.supportsJsonMode,
        signal: options.signal
      });
      if (attemptRes.disableJsonMode) runtime.supportsJsonMode = false;
    }

    return attemptRes;
  }

  let nextGameIndex = 0;
  const gameRecords = [];
  const controllersPool = Array.from({ length: concurrency }, () => null);
  const deckRng = mulberry32(seedBase);
  const pickedPools = Array.from({ length: games }, () => shuffleWithRng(factionPool, deckRng).slice(0, playerCount));

  async function runSingleGame(slot, gameIndex) {
    const seed = seedBase + gameIndex * 97;
    const picked = pickedPools[gameIndex];
    const pRng = mulberry32(seed + 17);
    const personas = Array.from({ length: playerCount }, () => PERSONA_LIST[Math.floor(pRng() * PERSONA_LIST.length)]);
    const { state, rng } = createGameState({
      factionIds: picked,
      pack,
      seed,
      personas,
      factionsData: options.factionsData || DEFAULT_FACTIONS,
      sharedCardsData: options.sharedCardsData || DEFAULT_SHARED_CARDS,
      sectorsData: options.sectorsData || DEFAULT_SECTORS
    });

    const controllers = buildSeatControllers(playerCount, seatMode, isLLMEnabled);
    controllersPool[slot] = controllers;
    const seatMeta = Array.from({ length: playerCount }, () => ({ lastTaunt: '', lastReason: '' }));
    const quotes = [];
    let maxNopeStack = 0;
    let lastAction = null;
    let safetySteps = 0;
    const maxSteps = 2500;

    advanceAutomatedPhases(state, rng);

    const emitSnapshot = (status = 'running') => {
      callbacks.onTableUpdate?.(
        slot,
        buildTableSnapshot({
          slot,
          gameIndex,
          totalGames: games,
          seed,
          status,
          state,
          controllers,
          seatMeta,
          lastAction
        })
      );
    };

    emitSnapshot('running');

    while (!state.finished && safetySteps < maxSteps) {
      if (options.signal?.aborted) break;
      safetySteps++;

      if (state.phase === 'REACTION' && state.pendingReaction) {
        maxNopeStack = Math.max(maxNopeStack, state.pendingReaction.stack.length);
      }

      const deciderIdx = getDecisionPlayerIdx(state);
      if (deciderIdx < 0) {
        advanceAutomatedPhases(state, rng);
        continue;
      }

      const legal = getLegalActions(state, deciderIdx);
      if (!legal.length) {
        advanceToNextTurn(state, rng);
        advanceAutomatedPhases(state, rng);
        continue;
      }

      const controller = controllers[deciderIdx];
      let chosen = null;
      let taunt = '';
      let reason = '';
      let valid = true;
      let fallbackUsed = false;
      let latencyMs = 0;

      if (controller === 'LLM') {
        if (skipTrivialDecisions && legal.length === 1) {
          chosen = legal[0];
          runtime.llmStats.skippedTrivial++;
          reason = 'Single legal option (auto-skipped API call)';
        } else {
          const prompt = buildLLMPrompt(state, deciderIdx, legal);
          const res = await invokeLLMWithFallback(prompt, legal);
          runtime.llmStats.calls++;
          runtime.llmStats.totalLatencyMs += res.latencyMs || 0;
          runtime.llmStats.promptTokens += res.usage?.promptTokens || 0;
          runtime.llmStats.completionTokens += res.usage?.completionTokens || 0;
          latencyMs = res.latencyMs || 0;

          if (res.ok) {
            chosen = res.action;
            taunt = res.taunt || '';
            reason = res.reason || '';
            valid = res.valid;
            if (!res.valid) {
              runtime.llmStats.invalidJsonFallbacks++;
              fallbackUsed = true;
            }
          } else {
            runtime.llmStats.errorFallbacks++;
            fallbackUsed = true;
            valid = false;
            chosen = chooseAIAction(state, deciderIdx, legal, rng);
            reason = `Heuristic fallback (${res.errorCode || 'ERR'}: ${res.errorMessage || 'failed'})`;
            if (runtime.llmStats.errorFallbacks === 1) {
              emitNotice('error', `LLM request issue on Table #${slot + 1}: ${res.errorMessage} — fell back to Heuristic Bot for that turn.`);
            }
          }
        }
      } else {
        chosen = chooseAIAction(state, deciderIdx, legal, rng);
        reason = `Heuristic (${state.players[deciderIdx].persona})`;
      }

      const actor = state.players[deciderIdx];
      seatMeta[deciderIdx].lastTaunt = taunt;
      seatMeta[deciderIdx].lastReason = reason;
      lastAction = {
        pIdx: deciderIdx,
        tag: actor.faction.tag,
        controller,
        label: chosen.label || chosen.type,
        taunt,
        reason,
        valid,
        fallbackUsed,
        latencyMs
      };

      if (controller === 'LLM' && reason && !reason.startsWith('Single legal') && quotes.length < 16) {
        quotes.push({
          gameIndex,
          round: state.round,
          tag: actor.faction.tag,
          action: chosen.label || chosen.type,
          reason: reason.slice(0, 140),
          taunt: taunt.slice(0, 120)
        });
      }

      if (taunt) {
        state.log.push(`  💬 [${actor.faction.tag} LLM]: "${taunt}"`);
      }

      writeJsonl({
        type: 'decision',
        runId,
        gameIndex,
        seed,
        round: state.round,
        phase: state.phase,
        playerIdx: deciderIdx,
        factionId: actor.faction.id,
        factionTag: actor.faction.tag,
        controller,
        model: controller === 'LLM' ? runtime.activeModel : 'heuristic',
        actionType: chosen.type,
        actionLabel: chosen.label || chosen.type,
        valid,
        fallbackUsed,
        latencyMs,
        taunt,
        reason
      });

      applyAction(state, deciderIdx, chosen, rng);
      advanceAutomatedPhases(state, rng);
      if (state.phase === 'REACTION' && state.pendingReaction) {
        maxNopeStack = Math.max(maxNopeStack, state.pendingReaction.stack.length);
      }

      emitSnapshot(state.finished ? 'finished' : 'running');

      if (stepDelayMs > 0 && !state.finished && !options.signal?.aborted) {
        await new Promise(r => setTimeout(r, stepDelayMs));
      }
    }

    if (!state.finished && !options.signal?.aborted) {
      const ranked = state.players.slice().sort((a, b) => (b.eliminated ? -1 : b.hp) - (a.eliminated ? -1 : a.hp) || b.stats.damageDealt - a.stats.damageDealt);
      state.finished = true;
      state.phase = 'FINISHED';
      state.winnerIdx = ranked[0].idx;
    }

    emitSnapshot(state.finished ? 'finished' : 'aborted');

    if (!state.finished) return;

    const ranked = state.players.slice().sort((a, b) => {
      if (a.idx === state.winnerIdx) return -1;
      if (b.idx === state.winnerIdx) return 1;
      if (a.eliminated !== b.eliminated) return a.eliminated ? 1 : -1;
      return b.hp - a.hp || b.stats.damageDealt - a.stats.damageDealt;
    });
    const winner = ranked[0];
    if (state.winnerIdx == null || state.winnerIdx < 0) state.winnerIdx = winner.idx;
    const record = {
      gameIndex,
      seed,
      rounds: state.round,
      nopes: state.totalNopes,
      maxNopeStack,
      baseBreaks: state.baseBreaks,
      detonations: state.baseBreaks,
      sectorId: state.bases?.[0]?.id || '',
      sectorName: state.lastBrokenBaseName || state.bases?.[0]?.name || '',
      winnerIdx: winner.idx,
      winnerId: winner.faction.id,
      winnerTag: winner.faction.tag,
      winnerHp: winner.hp,
      players: state.players.map(p => ({
        idx: p.idx,
        id: p.faction.id,
        tag: p.faction.tag,
        name: p.faction.name,
        controller: controllers[p.idx],
        hp: p.hp,
        eliminated: p.eliminated,
        damageDealt: p.stats.damageDealt,
        nopesPlayed: p.stats.nopesPlayed,
        cardsPlayed: p.stats.cardsPlayed.slice(),
        cardsHeldAtEnd: p.hand.map(c => c.name)
      })),
      quotes
    };

    writeJsonl({ type: 'game_end', runId, ...record });
    gameRecords.push(record);
    callbacks.onGameComplete?.(record, gameRecords.length, games);
  }

  const workers = Array.from({ length: concurrency }, (_, slot) => (async () => {
    while (!options.signal?.aborted) {
      const idx = nextGameIndex++;
      if (idx >= games) break;
      await runSingleGame(slot, idx);
    }
  })());

  await Promise.all(workers);

  if (jsonlStream) {
    await new Promise(resolve => jsonlStream.end(resolve));
  }

  // Aggregate summary
  const fMap = {};
  for (const fid of factionPool) {
    const f = (options.factionsData || DEFAULT_FACTIONS).find(x => x.id === fid);
    fMap[fid] = {
      id: fid,
      name: f ? f.name : fid,
      tag: f ? f.tag : fid,
      color: f ? f.color : '#888',
      games: 0,
      wins: 0,
      totalHp: 0,
      totalDamage: 0,
      totalNopes: 0
    };
  }
  const seatStats = Array.from({ length: playerCount }, (_, i) => ({ seat: i + 1, games: 0, wins: 0, totalHp: 0 }));
  const cardStats = {};
  const heldStats = {};

  let totalRounds = 0, totalNopes = 0, totalDetonations = 0;
  for (const g of gameRecords) {
    totalRounds += g.rounds;
    totalNopes += g.nopes;
    totalDetonations += g.detonations;
    for (const p of g.players) {
      const fsEntry = fMap[p.id];
      const won = p.idx === g.winnerIdx ? 1 : 0;
      if (fsEntry) {
        fsEntry.games++;
        fsEntry.wins += won;
        fsEntry.totalHp += p.hp;
        fsEntry.totalDamage += p.damageDealt;
        fsEntry.totalNopes += p.nopesPlayed;
      }
      const ss = seatStats[p.idx];
      if (ss) {
        ss.games++;
        ss.wins += won;
        ss.totalHp += p.hp;
      }
      for (const cn of new Set(p.cardsPlayed)) {
        if (!cardStats[cn]) cardStats[cn] = { name: cn, plays: 0, wins: 0 };
        cardStats[cn].plays++;
        cardStats[cn].wins += won;
      }
      for (const cn of p.cardsHeldAtEnd) {
        heldStats[cn] = (heldStats[cn] || 0) + 1;
      }
    }
  }

  const completed = gameRecords.length;
  const targetWinRate = 100 / playerCount;
  const tol = CORE_RULES.balance.winRateTolerancePct;
  const fpaTol = CORE_RULES.balance.fpaMaxDeltaPct;

  const factionsReport = Object.values(fMap).map(s => {
    const winRate = s.games ? +(s.wins / s.games * 100).toFixed(1) : 0;
    const avgHp = s.games ? +(s.totalHp / s.games).toFixed(1) : 0;
    const delta = +(winRate - targetWinRate).toFixed(1);
    const status = s.games === 0 ? 'NO_DATA' : (Math.abs(delta) <= tol ? 'BALANCED' : (delta > tol ? 'OVERPOWERED' : 'UNDERPOWERED'));
    return { ...s, winRate, avgHp, delta, status };
  }).sort((a, b) => b.winRate - a.winRate);

  const seatReport = seatStats.map(s => {
    const winRate = s.games ? +(s.wins / s.games * 100).toFixed(1) : 0;
    const avgHp = s.games ? +(s.totalHp / s.games).toFixed(1) : 0;
    const delta = +(winRate - targetWinRate).toFixed(1);
    const status = s.games === 0 ? 'NO_DATA' : (Math.abs(delta) <= fpaTol ? 'BALANCED' : 'SKEWED');
    return { ...s, winRate, avgHp, delta, status };
  });

  const topCards = Object.values(cardStats)
    .map(c => ({ ...c, winRate: c.plays ? +(c.wins / c.plays * 100).toFixed(1) : 0 }))
    .sort((a, b) => b.winRate - a.winRate || b.plays - a.plays)
    .slice(0, 10);

  const unplayedHeldCards = Object.entries(heldStats)
    .map(([name, heldCount]) => ({ name, heldCount }))
    .sort((a, b) => b.heldCount - a.heldCount)
    .slice(0, 10);

  const summary = {
    meta: {
      runId,
      startedAt: nowIso,
      finishedAt: new Date().toISOString(),
      durationSec: +((Date.now() - startedAtMs) / 1000).toFixed(1),
      aborted: Boolean(options.signal?.aborted),
      preset: runtime.activePreset,
      endpointUsed: runtime.activeEndpoint,
      modelUsed: runtime.activeModel,
      seatMode,
      gamesRequested: games,
      gamesCompleted: completed,
      concurrency,
      playerCount,
      pack,
      targetWinRate: +targetWinRate.toFixed(1),
      avgRoundsPerGame: completed ? +(totalRounds / completed).toFixed(1) : 0,
      avgNopesPerGame: completed ? +(totalNopes / completed).toFixed(2) : 0,
      avgDetonationsPerGame: completed ? +(totalDetonations / completed).toFixed(2) : 0,
      fallbackNotice: runtime.fallbackNotice
    },
    llmStats: {
      ...runtime.llmStats,
      fallbackCount: runtime.fallbackCount,
      avgLatencyMs: runtime.llmStats.calls ? Math.round(runtime.llmStats.totalLatencyMs / runtime.llmStats.calls) : 0
    },
    factions: factionsReport,
    seatStats: seatReport,
    topCards,
    unplayedHeldCards
  };

  const highlightsMd = buildHighlightsMarkdown(summary, gameRecords);

  if (writeLogs) {
    fs.writeFileSync(path.join(outputDir, 'summary.json'), JSON.stringify(summary, null, 2) + '\n', 'utf8');
    fs.writeFileSync(path.join(outputDir, 'highlights.md'), highlightsMd, 'utf8');
  }

  return {
    runId,
    outputDir: writeLogs ? outputDir : null,
    summary,
    highlightsMd,
    games: gameRecords
  };
}
