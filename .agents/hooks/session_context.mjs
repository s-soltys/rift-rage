#!/usr/bin/env node
// Antigravity SessionStart Hook — injects current V2 SSOT rules & baseline summary
import fs from 'node:fs';
import path from 'node:path';

async function main() {
  let raw = '';
  for await (const chunk of process.stdin) raw += chunk;
  try { JSON.parse(raw || '{}'); } catch (_) {}

  const root = path.resolve(import.meta.dirname, '../..');
  let msg = '[Rift Rage SSOT Harness Active] Upstream truth: spec/core_rules.json + engine/game_data.mjs + engine/rules_engine.mjs. Always run `npm run generate` and `npm run harness:verify` after edits.';
  try {
    const rules = JSON.parse(fs.readFileSync(path.join(root, 'spec/core_rules.json'), 'utf8'));
    msg = `[Rift Rage V2 SSOT Harness v${rules.version}] Start HP: ${rules.hp.starting}/${rules.hp.max}, Tolerance: ±${rules.balance.winRateTolerancePct}%, Max Words: ${rules.designGuardrails.maxAbilityWords}. Edit ONLY spec/core_rules.json + engine/*.mjs, then run \`npm run generate\` and \`npm run harness:verify\`.`;
  } catch (_) {}

  process.stdout.write(JSON.stringify({
    injectSteps: [
      { systemMessage: { systemMessage: msg } }
    ]
  }));
}

main();
