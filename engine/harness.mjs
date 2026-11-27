#!/usr/bin/env node
// RIFT RAGE v2.0 — CLI AI Playtest & Balance Harness
// Usage: node engine/harness.mjs --games 300 --players 4 --pack MIXED [--json]

import { runBalanceBatch, runFullGame } from './rules_engine.mjs';

const args = process.argv.slice(2);
const getArg = (flag, def) => {
  const i = args.indexOf(flag);
  return i >= 0 && args[i + 1] ? args[i + 1] : def;
};

const games = parseInt(getArg('--games', '300'), 10);
const playerCount = parseInt(getArg('--players', '4'), 10);
const pack = getArg('--pack', 'MIXED');
const factions = getArg('--factions', 'F01,F02,F03,F04,F05,F06').split(',');
const asJson = args.includes('--json');
const sampleLog = args.includes('--sample-log');

const report = runBalanceBatch({ games, playerCount, factionPool: factions, pack });

if (asJson) {
  console.log(JSON.stringify(report, null, 2));
} else {
  console.log(`\n=== RIFT RAGE AI BALANCE HARNESS (${report.meta.games} games, ${report.meta.playerCount}p, Pack: ${report.meta.pack}) ===`);
  console.log(`Target Win Rate: ${report.meta.targetWinRate}% | Avg Collapses/Game: ${report.meta.avgCollapsesPerGame} | Avg Actions/Game: ${report.meta.avgActionsPerGame}\n`);
  console.log('FACTION'.padEnd(26) + 'GAMES'.padStart(7) + 'WIN%'.padStart(8) + 'DELTA'.padStart(8) + 'AVG VP'.padStart(8) + '  STATUS');
  console.log('-'.repeat(72));
  for (const f of report.factions) {
    console.log(
      `${f.name} (${f.tag})`.padEnd(26) +
      String(f.games).padStart(7) +
      `${f.winRate}%`.padStart(8) +
      `${f.delta >= 0 ? '+' : ''}${f.delta}%`.padStart(8) +
      String(f.avgGlory).padStart(8) +
      `  ${f.status}`
    );
  }
  console.log('\nAlerts:', report.alerts.length ? report.alerts.join(' | ') : 'ALL FACTIONS WITHIN ±6% BALANCE BAND!');
  console.log('\nTop Win-Correlation Cards:');
  for (const c of report.topCards.slice(0, 5)) {
    console.log(`  - ${c.name}: ${c.winRate}% win rate across ${c.plays} plays`);
  }
  if (sampleLog) {
    const sample = runFullGame({ factionIds: factions.slice(0, playerCount), pack, seed: 42 });
    console.log('\n=== SAMPLE GAME TRANSCRIPT ===');
    console.log(sample.state.log.slice(0, 45).join('\n'));
  }
}
