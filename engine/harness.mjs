#!/usr/bin/env node
// RIFT RAGE V2 — CLI AI Playtest, Multi-Persona, FPA & Balance Harness
// Usage: node engine/harness.mjs --games 600 --players 4 --pack MIXED [--personas] [--fpa] [--dead-cards] [--suggest-tuning] [--save-baseline] [--compare-baseline] [--json]

import fs from 'node:fs';
import path from 'node:path';
import { CORE_RULES } from './core_rules.mjs';
import { runBalanceBatch, runFullGame, suggestTuning } from './rules_engine.mjs';

const args = process.argv.slice(2);
const getArg = (flag, def) => {
  const i = args.indexOf(flag);
  return i >= 0 && args[i + 1] ? args[i + 1] : def;
};

const games = parseInt(getArg('--games', String(CORE_RULES.balance.smokeGames)), 10);
const playerCount = parseInt(getArg('--players', String(CORE_RULES.players.primary)), 10);
const pack = getArg('--pack', 'MIXED');
const factions = getArg('--factions', 'F01,F02,F03,F04,F05,F06').split(',');
const usePersonas = args.includes('--personas');
const showFpa = args.includes('--fpa');
const showDeadCards = args.includes('--dead-cards');
const showTuning = args.includes('--suggest-tuning');
const saveBaseline = args.includes('--save-baseline');
const compareBaseline = args.includes('--compare-baseline');
const asJson = args.includes('--json');
const sampleLog = args.includes('--sample-log');

const root = path.resolve(import.meta.dirname, '..');
const baselinePath = path.join(root, 'spec/balance_baseline.json');

const report = runBalanceBatch({ games, playerCount, factionPool: factions, pack, usePersonas });

if (saveBaseline) {
  const payload = {
    generatedAt: new Date().toISOString(),
    coreVersion: CORE_RULES.version,
    fourPlayer: report
  };
  fs.writeFileSync(baselinePath, JSON.stringify(payload, null, 2) + '\n', 'utf8');
}

if (asJson) {
  console.log(JSON.stringify(report, null, 2));
} else {
  const modeLabel = usePersonas ? 'Multi-Persona' : 'Standard Heuristic';
  console.log(`\n=== RIFT RAGE V2 AI BALANCE HARNESS (${report.meta.games} games, ${report.meta.playerCount}p, Pack: ${report.meta.pack}, Mode: ${modeLabel}) ===`);
  console.log(`Target Win Rate: ${report.meta.targetWinRate}% (±${report.meta.tolerancePct}%) | Avg Rounds: ${report.meta.avgRoundsPerGame} | Avg NOPEs: ${report.meta.avgNopesPerGame} | Avg Detonations: ${report.meta.avgDetonationsPerGame} | Avg Elims: ${report.meta.avgEliminationsPerGame}\n`);
  console.log('FACTION'.padEnd(28) + 'GAMES'.padStart(7) + 'WIN%'.padStart(8) + 'DELTA'.padStart(8) + 'AVG HP'.padStart(8) + '  STATUS');
  console.log('-'.repeat(74));
  for (const f of report.factions) {
    console.log(
      `${f.name} (${f.tag})`.padEnd(28) +
      String(f.games).padStart(7) +
      `${f.winRate}%`.padStart(8) +
      `${f.delta >= 0 ? '+' : ''}${f.delta}%`.padStart(8) +
      String(f.avgHp).padStart(8) +
      `  ${f.status}`
    );
  }
  console.log('\nAlerts:', report.alerts.length ? report.alerts.join(' | ') : `ALL FACTIONS WITHIN ±${report.meta.tolerancePct}% BALANCE BAND!`);

  if (showFpa) {
    console.log('\nSeat-Order Equity (First-Player Advantage Check):');
    for (const s of report.seatStats) {
      console.log(`  Seat ${s.seat}: ${s.winRate}% (${s.delta >= 0 ? '+' : ''}${s.delta}% vs ${report.meta.targetWinRate}%) | Avg ${s.avgHp} HP | ${s.status}`);
    }
    if (report.fpaAlerts.length) console.log('  FPA Alerts:', report.fpaAlerts.join(' | '));
  }

  console.log('\nTop Win-Correlation Cards:');
  for (const c of report.topCards.slice(0, 5)) {
    console.log(`  - ${c.name}: ${c.winRate}% win rate across ${c.plays} plays (${c.playRatePct}% play rate)`);
  }

  if (showDeadCards) {
    console.log('\nCard Health Check:');
    console.log(`  Auto-Include Warnings (>=${CORE_RULES.balance.autoIncludeMaxWinRatePct}% WR): ${report.autoIncludes.length ? report.autoIncludes.map(c => `${c.name} (${c.winRate}%)`).join(', ') : 'None'}`);
    console.log(`  Low-Play / Dead Cards (<${CORE_RULES.balance.deadCardMinPlayRatePct}% rate): ${report.deadCards.length ? report.deadCards.map(c => `${c.name} (${c.playRatePct}%)`).join(', ') : 'None'}`);
  }

  if (compareBaseline && fs.existsSync(baselinePath)) {
    const base = JSON.parse(fs.readFileSync(baselinePath, 'utf8'));
    const bMap = new Map((base.fourPlayer?.factions || []).map(f => [f.id, f]));
    console.log(`\nRegression Diff vs spec/balance_baseline.json (${base.generatedAt || 'saved'}):`);
    for (const f of report.factions) {
      const bf = bMap.get(f.id);
      if (bf) {
        const dWr = +(f.winRate - bf.winRate).toFixed(1);
        const dHp = +(f.avgHp - (bf.avgHp ?? 0)).toFixed(1);
        console.log(`  ${f.tag.padEnd(7)} ΔWin: ${dWr >= 0 ? '+' : ''}${dWr}% | ΔHP: ${dHp >= 0 ? '+' : ''}${dHp}`);
      }
    }
  }

  if (showTuning) {
    const suggestions = suggestTuning(report);
    console.log('\nAutomated Tuning Suggestions:');
    if (suggestions.length) suggestions.forEach(s => console.log(`  * ${s}`));
    else console.log('  * None required — all factions, seats, and cards within healthy thresholds.');
  }

  if (sampleLog) {
    const sample = runFullGame({ factionIds: factions.slice(0, playerCount), pack, seed: 42 });
    console.log('\n=== SAMPLE GAME TRANSCRIPT ===');
    console.log(sample.state.log.slice(0, 45).join('\n'));
  }
}
