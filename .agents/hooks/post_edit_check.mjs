#!/usr/bin/env node
// Antigravity PostToolUse Hook — fast syntax sanity check on edited SSOT files
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

async function main() {
  let raw = '';
  for await (const chunk of process.stdin) raw += chunk;
  let input = {};
  try { input = JSON.parse(raw || '{}'); } catch (_) {}

  const targetPath = input?.toolCall?.args?.Path || '';
  if (targetPath && fs.existsSync(targetPath)) {
    if (targetPath.endsWith('spec/core_rules.json')) {
      try {
        JSON.parse(fs.readFileSync(targetPath, 'utf8'));
      } catch (err) {
        process.stderr.write(`Invalid JSON in spec/core_rules.json: ${err.message}\n`);
        process.exit(2);
      }
    } else if (targetPath.endsWith('.mjs') && (targetPath.includes(`${path.sep}engine${path.sep}`) || targetPath.includes(`${path.sep}scripts${path.sep}`))) {
      try {
        execFileSync(process.execPath, ['--check', targetPath], { stdio: 'pipe' });
      } catch (err) {
        process.stderr.write(`Syntax error in ${targetPath}: ${err.stderr?.toString() || err.message}\n`);
        process.exit(2);
      }
    }
  }

  process.stdout.write('{}');
}

main();
