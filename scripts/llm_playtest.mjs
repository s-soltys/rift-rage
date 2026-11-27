#!/usr/bin/env node
// RIFT RAGE V2 — Parallel LLM Playtest CLI (OpenCode Zen Free / OpenCode Go / Ollama / Heuristic)
// Usage: node scripts/llm_playtest.mjs [--games 8] [--concurrency 4] [--players 4] [--preset opencode-zen-free] [--model deepseek-v4.1-flash-free] [--seat-mode ALL_LLM]

import { PROVIDER_PRESETS, runPlaytestBatch } from '../engine/llm_playtest_runner.mjs';
import { loadDotEnv } from './playtest_server.mjs';

loadDotEnv();

const args = process.argv.slice(2);
const getArg = (flag, def) => {
  const i = args.indexOf(flag);
  return i >= 0 && args[i + 1] ? args[i + 1] : def;
};

const preset = getArg('--preset', 'opencode-zen-free');
const presetCfg = PROVIDER_PRESETS[preset] || PROVIDER_PRESETS['opencode-zen-free'];
const games = parseInt(getArg('--games', '8'), 10);
const concurrency = parseInt(getArg('--concurrency', '4'), 10);
const playerCount = parseInt(getArg('--players', '4'), 10);
const pack = getArg('--pack', 'MIXED');
const seatMode = getArg('--seat-mode', presetCfg.isLLM ? 'ALL_LLM' : 'HEURISTIC_ONLY');
const endpoint = getArg('--endpoint', presetCfg.endpoint);
const model = getArg('--model', presetCfg.model);
const apiKey = process.env.OPENCODE_API_KEY || process.env.OPENCODE_ZEN_API_KEY || process.env.OPENAI_API_KEY || '';

console.log(`\n=== RIFT RAGE V2 PARALLEL LLM PLAYTEST ===`);
console.log(`Preset: ${preset} | Model: ${model} | Games: ${games} | Concurrency: ${concurrency} | Players: ${playerCount}P | Seat Mode: ${seatMode}\n`);

const result = await runPlaytestBatch(
  {
    games,
    concurrency,
    playerCount,
    pack,
    preset,
    endpoint,
    model,
    apiKey,
    seatMode,
    skipTrivialDecisions: !args.includes('--no-skip-trivial'),
    autoFallbackToGo: !args.includes('--no-fallback')
  },
  {
    onNotice(n) {
      console.log(`[NOTICE/${n.level.toUpperCase()}] ${n.message}`);
    },
    onGameComplete(rec, done, total) {
      console.log(`  [${done}/${total}] Game #${rec.gameIndex + 1} finished in ${rec.rounds}r | Winner: ${rec.winnerTag} (${rec.winnerHp} HP) | Sector: ${rec.sectorName} | NOPEs: ${rec.nopes} (max stack ${rec.maxNopeStack})`);
    }
  }
);

const { summary } = result;
console.log(`\nDone in ${summary.meta.durationSec}s | Model used: ${summary.meta.modelUsed}`);
console.log(`LLM calls: ${summary.llmStats.calls} (skipped trivial: ${summary.llmStats.skippedTrivial}, fallbacks: ${summary.llmStats.invalidJsonFallbacks + summary.llmStats.errorFallbacks}, avg latency: ${summary.llmStats.avgLatencyMs}ms)\n`);
console.log('FACTION'.padEnd(28) + 'GAMES'.padStart(7) + 'WIN%'.padStart(8) + 'DELTA'.padStart(8) + 'AVG HP'.padStart(8) + '  STATUS');
console.log('-'.repeat(72));
for (const f of summary.factions) {
  console.log(
    `${f.name} (${f.tag})`.padEnd(28) +
    String(f.games).padStart(7) +
    `${f.winRate}%`.padStart(8) +
    `${f.delta >= 0 ? '+' : ''}${f.delta}%`.padStart(8) +
    String(f.avgHp).padStart(8) +
    `  ${f.status}`
  );
}
console.log(`\nLogs written to:\n  - ${result.outputDir}/summary.json\n  - ${result.outputDir}/highlights.md\n  - ${result.outputDir}/games.jsonl\n`);
