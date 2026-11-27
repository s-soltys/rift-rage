#!/usr/bin/env node
// RIFT RAGE V2 — Comprehensive Multi-Persona, FPA & Regression Balance Audit
// Usage: node scripts/balance_audit.mjs [--gate] [--markdown] [--update-baseline]

import fs from 'node:fs';
import path from 'node:path';
import { CORE_RULES } from '../engine/core_rules.mjs';
import { runBalanceBatch, suggestTuning } from '../engine/rules_engine.mjs';

const args = process.argv.slice(2);
const gate = args.includes('--gate');
const asMarkdown = args.includes('--markdown');
const updateBaseline = args.includes('--update-baseline');

const root = path.resolve(import.meta.dirname, '..');
const baselinePath = path.join(root, 'spec/balance_baseline.json');

const fourP = runBalanceBatch({ games: CORE_RULES.balance.auditGames, playerCount: 4, pack: 'MIXED', seedBase: 1337, usePersonas: false });
const fourPPersonas = runBalanceBatch({ games: CORE_RULES.balance.auditGames, playerCount: 4, pack: 'MIXED', seedBase: 2026, usePersonas: true });
const threeP = runBalanceBatch({ games: 300, playerCount: 3, pack: 'MIXED', seedBase: 303 });
const fiveP = runBalanceBatch({ games: 300, playerCount: 5, pack: 'MIXED', seedBase: 505 });

if (updateBaseline) {
  const payload = {
    generatedAt: new Date().toISOString(),
    coreVersion: CORE_RULES.version,
    fourPlayer: fourP,
    fourPlayerPersonas: fourPPersonas
  };
  fs.writeFileSync(baselinePath, JSON.stringify(payload, null, 2) + '\n', 'utf8');
}

let prevBaseline = null;
if (fs.existsSync(baselinePath)) {
  prevBaseline = JSON.parse(fs.readFileSync(baselinePath, 'utf8'));
}

const tuning = suggestTuning(fourPPersonas);

if (asMarkdown) {
  console.log(`## RIFT RAGE V2 — Automated Balance & FPA Audit (\`v${CORE_RULES.version}\`)`);
  console.log(`- **4P Standard (${fourP.meta.games} games):** ${fourP.alerts.length ? fourP.alerts.join(' | ') : '0 faction alerts'} | FPA: ${fourP.fpaAlerts.length ? fourP.fpaAlerts.join(' | ') : '0 seat alerts'} | Avg Rounds: ${fourP.meta.avgRoundsPerGame} | Avg NOPEs: ${fourP.meta.avgNopesPerGame}`);
  console.log(`- **4P Multi-Persona (${fourPPersonas.meta.games} games):** ${fourPPersonas.alerts.length ? fourPPersonas.alerts.join(' | ') : '0 faction alerts'} | FPA: ${fourPPersonas.fpaAlerts.length ? fourPPersonas.fpaAlerts.join(' | ') : '0 seat alerts'}`);
  console.log('\n| Faction | Tag | 4P Standard | 4P Multi-Persona | Avg End HP | Status |');
  console.log('| :--- | :--- | :---: | :---: | :---: | :--- |');
  const pMap = new Map(fourPPersonas.factions.map(f => [f.id, f]));
  for (const f of fourP.factions) {
    const pf = pMap.get(f.id);
    console.log(`| ${f.name} | \`${f.tag}\` | ${f.winRate}% (${f.delta >= 0 ? '+' : ''}${f.delta}%) | ${pf ? `${pf.winRate}%` : '—'} | ${f.avgHp} | ${f.status} |`);
  }
  console.log('\n**3P / 5P Telemetry (Informational):**');
  console.log(`- 3P (300g): ${threeP.alerts.length ? threeP.alerts.join(' | ') : '0 alerts'}`);
  console.log(`- 5P (300g): ${fiveP.alerts.length ? fiveP.alerts.join(' | ') : '0 alerts'}`);
} else {
  console.log(`\n=== RIFT RAGE V3 BALANCE AUDIT (Core v${CORE_RULES.version}) ===`);
  console.log(`\n[1] 4P Standard Heuristic (${fourP.meta.games}g | Avg Rounds: ${fourP.meta.avgRoundsPerGame} | Avg Specials: ${fourP.meta.avgNopesPerGame} | Avg Base Breaks: ${fourP.meta.avgBaseBreaksPerGame} | Avg Elims: ${fourP.meta.avgEliminationsPerGame}):`);
  for (const f of fourP.factions) console.log(`  ${f.tag.padEnd(7)} ${String(f.winRate).padStart(5)}% (${f.delta >= 0 ? '+' : ''}${f.delta}%) | Avg ${f.avgHp} HP | ${f.status}`);
  console.log(`  FPA Seats: ${fourP.seatStats.map(s => `S${s.seat}:${s.winRate}%`).join(' | ')}`);
  console.log(`  Dead Cards (<${CORE_RULES.balance.deadCardMinPlayRatePct}%): ${fourP.deadCards.length ? fourP.deadCards.map(c => c.name).join(', ') : 'None'}`);
  console.log(`  Auto-Includes (>=${CORE_RULES.balance.autoIncludeMaxWinRatePct}% WR): ${fourP.autoIncludes.length ? fourP.autoIncludes.map(c => `${c.name}(${c.winRate}%)`).join(', ') : 'None'}`);

  console.log(`\n[2] 4P Multi-Persona Stress Test (${fourPPersonas.meta.games}g | Avg Rounds: ${fourPPersonas.meta.avgRoundsPerGame} | Avg Specials: ${fourPPersonas.meta.avgNopesPerGame}):`);
  for (const f of fourPPersonas.factions) console.log(`  ${f.tag.padEnd(7)} ${String(f.winRate).padStart(5)}% (${f.delta >= 0 ? '+' : ''}${f.delta}%) | Avg ${f.avgHp} HP | ${f.status}`);
  console.log(`  FPA Seats: ${fourPPersonas.seatStats.map(s => `S${s.seat}:${s.winRate}%`).join(' | ')}`);
  console.log(`  Dead Cards (<${CORE_RULES.balance.deadCardMinPlayRatePct}%): ${fourPPersonas.deadCards.length ? fourPPersonas.deadCards.map(c => c.name).join(', ') : 'None'}`);
  console.log(`  Auto-Includes (>=${CORE_RULES.balance.autoIncludeMaxWinRatePct}% WR): ${fourPPersonas.autoIncludes.length ? fourPPersonas.autoIncludes.map(c => `${c.name}(${c.winRate}%)`).join(', ') : 'None'}`);

  console.log(`\n[3] 3P & 5P Informational Telemetry:`);
  console.log(`  3P Alerts (${threeP.alerts.length}): ${threeP.alerts.join(' | ') || 'None'}`);
  console.log(`  5P Alerts (${fiveP.alerts.length}): ${fiveP.alerts.join(' | ') || 'None'}`);

  if (prevBaseline && !updateBaseline) {
    const bMap = new Map((prevBaseline.fourPlayer?.factions || []).map(f => [f.id, f]));
    console.log('\n[4] Delta vs Saved Baseline:');
    for (const f of fourP.factions) {
      const bf = bMap.get(f.id);
      if (bf) {
        const d = +(f.winRate - bf.winRate).toFixed(1);
        console.log(`  ${f.tag.padEnd(7)} ${d >= 0 ? '+' : ''}${d}%`);
      }
    }
  }
  if (tuning.length) {
    console.log('\n[5] Suggested Tuning:');
    tuning.forEach(t => console.log(`  * ${t}`));
  }
}

if (gate) {
  const failures = [...fourP.alerts, ...fourP.fpaAlerts, ...fourPPersonas.alerts, ...fourPPersonas.fpaAlerts];
  if (failures.length) {
    console.error(`\nBALANCE GATE FAILED:\n  - ${failures.join('\n  - ')}`);
    process.exit(1);
  }
  console.log('\nBALANCE GATE PASSED: 4P Standard + Multi-Persona factions and Seat-Order FPA within tolerance.');
}
