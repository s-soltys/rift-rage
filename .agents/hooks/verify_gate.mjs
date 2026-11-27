#!/usr/bin/env node
// Antigravity Stop Hook — blocks premature completion if SSOT drift or tests fail
import { execFileSync } from 'node:child_process';
import path from 'node:path';

async function main() {
  let raw = '';
  for await (const chunk of process.stdin) raw += chunk;
  let input = {};
  try { input = JSON.parse(raw || '{}'); } catch (_) {}

  // Prevent infinite continuation loops and skip non-normal stops
  if (input.continuationActive === true || (input.terminationReason && input.terminationReason !== 'NO_TOOL_CALL')) {
    process.stdout.write(JSON.stringify({ decision: 'allow' }));
    return;
  }

  const root = path.resolve(import.meta.dirname, '../..');
  let dirty = '';
  try {
    dirty = execFileSync('git', ['status', '--porcelain'], { cwd: root, encoding: 'utf8' });
  } catch (_) {}

  const relevantDirty = dirty
    .split(/\r?\n/)
    .some(line => /(spec\/|engine\/|data\/|app\/|docs\/|print-and-play\/|scripts\/)/.test(line));

  if (!relevantDirty) {
    process.stdout.write(JSON.stringify({ decision: 'allow' }));
    return;
  }

  const failures = [];
  for (const script of ['scripts/generate_all.mjs', 'scripts/test.mjs']) {
    const args = script.includes('generate_all') ? [script, '--check'] : [script];
    try {
      execFileSync(process.execPath, args, { cwd: root, stdio: 'pipe', timeout: 20000 });
    } catch (err) {
      failures.push(`${script}: ${err.stderr?.toString()?.trim() || err.stdout?.toString()?.trim() || err.message}`);
    }
  }

  if (failures.length > 0) {
    process.stdout.write(JSON.stringify({
      decision: 'continue',
      reason: `[Rift Rage Harness Gate] Downstream SSOT drift or test failures detected. Run \`npm run generate\` and \`npm run harness:verify\` before stopping:\n${failures.join('\n')}`
    }));
    return;
  }

  process.stdout.write(JSON.stringify({ decision: 'allow' }));
}

main();
