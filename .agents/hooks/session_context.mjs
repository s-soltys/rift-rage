#!/usr/bin/env node
// Antigravity SessionStart Hook — injects current V2 SSOT rules & baseline summary
import fs from 'node:fs';
import path from 'node:path';

async function main() {
  let raw = '';
  for await (const chunk of process.stdin) raw += chunk;
  try { JSON.parse(raw || '{}'); } catch (_) {}

  const root = path.resolve(import.meta.dirname, '../..');
  let msg = '[Rift Rage SSOT Harness Active] Upstream truth: spec/core_rules.json + engine/game_data.mjs + engine/rules_engine.mjs. Always run `npm run generate` and `npm run harness:verify` after edits. Parallel LLM playtest: npm run playtest:ui (logs/playtests/<run-id>/{summary.json,highlights.md}).';
  try {
    const rules = JSON.parse(fs.readFileSync(path.join(root, 'spec/core_rules.json'), 'utf8'));
    let latestRunNote = '';
    const logsDir = path.join(root, 'logs/playtests');
    if (fs.existsSync(logsDir)) {
      const runs = fs.readdirSync(logsDir, { withFileTypes: true })
        .filter(d => d.isDirectory() && fs.existsSync(path.join(logsDir, d.name, 'highlights.md')))
        .map(d => d.name)
        .sort();
      if (runs.length > 0) {
        latestRunNote = ` Latest LLM playtest log: logs/playtests/${runs[runs.length - 1]}/highlights.md.`;
      }
    }
    msg = `[Rift Rage V2 SSOT Harness v${rules.version}] Start HP: ${rules.hp.starting}/${rules.hp.max}, Tolerance: ±${rules.balance.winRateTolerancePct}%, Max Words: ${rules.designGuardrails.maxAbilityWords}. Edit ONLY spec/core_rules.json + engine/*.mjs, then run \`npm run generate\` and \`npm run harness:verify\`. Parallel LLM playtest: npm run playtest:ui (logs/playtests/<run-id>/{summary.json,highlights.md}).${latestRunNote}`;
  } catch (_) {}

  process.stdout.write(JSON.stringify({
    injectSteps: [
      { systemMessage: { systemMessage: msg } }
    ]
  }));
}

main();
