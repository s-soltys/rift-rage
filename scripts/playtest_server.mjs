#!/usr/bin/env node
// RIFT RAGE V2 — Local Parallel LLM Playtest Server & Live SSE Arena Backend
// Usage: node scripts/playtest_server.mjs [--port 4173]

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CORE_RULES } from '../engine/core_rules.mjs';
import {
  PROVIDER_PRESETS,
  fetchAvailableModels,
  runPlaytestBatch
} from '../engine/llm_playtest_runner.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const LOGS_ROOT = path.join(ROOT, 'logs', 'playtests');

export function loadDotEnv(rootDir = ROOT) {
  const envPath = path.join(rootDir, '.env');
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq <= 0) continue;
    const key = line.slice(0, eq).trim();
    let val = line.slice(eq + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (process.env[key] === undefined) {
      process.env[key] = val;
    }
  }
}

function getServerEnvKeyInfo() {
  for (const name of ['OPENCODE_API_KEY', 'OPENCODE_ZEN_API_KEY', 'OPENAI_API_KEY']) {
    if (process.env[name] && process.env[name].trim()) {
      return { key: process.env[name].trim(), varName: name };
    }
  }
  return { key: '', varName: '' };
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.csv': 'text/csv; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.stl': 'model/stl',
  '.scad': 'text/plain; charset=utf-8'
};

const ALLOWED_STATIC_PREFIXES = ['app/', 'assets/', 'docs/', 'data/', 'models-3d/', 'print-and-play/'];

function sendJson(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(JSON.stringify(data));
}

async function readJsonBody(req) {
  const chunks = [];
  let total = 0;
  for await (const chunk of req) {
    total += chunk.length;
    if (total > 1024 * 1024) throw new Error('Request body too large');
    chunks.push(chunk);
  }
  const text = Buffer.concat(chunks).toString('utf8').trim();
  return text ? JSON.parse(text) : {};
}

function isSafeRunId(id) {
  return /^[a-zA-Z0-9_-]{3,80}$/.test(String(id || ''));
}

function listSavedRuns() {
  if (!fs.existsSync(LOGS_ROOT)) return [];
  const entries = fs.readdirSync(LOGS_ROOT, { withFileTypes: true }).filter(d => d.isDirectory());
  const runs = [];
  for (const dir of entries) {
    const sumPath = path.join(LOGS_ROOT, dir.name, 'summary.json');
    if (!fs.existsSync(sumPath)) continue;
    try {
      const s = JSON.parse(fs.readFileSync(sumPath, 'utf8'));
      runs.push({
        runId: s.meta?.runId || dir.name,
        startedAt: s.meta?.startedAt || '',
        durationSec: s.meta?.durationSec || 0,
        preset: s.meta?.preset || '',
        modelUsed: s.meta?.modelUsed || '',
        seatMode: s.meta?.seatMode || '',
        gamesCompleted: s.meta?.gamesCompleted || 0,
        gamesRequested: s.meta?.gamesRequested || 0,
        playerCount: s.meta?.playerCount || 4,
        fallbackNotice: s.meta?.fallbackNotice || '',
        llmStats: s.llmStats || {}
      });
    } catch (_) {}
  }
  return runs.sort((a, b) => String(b.startedAt).localeCompare(String(a.startedAt)));
}

export function startPlaytestServer({ port = 4173, host = '127.0.0.1' } = {}) {
  loadDotEnv(ROOT);
  const runsMap = new Map();
  let activeRunId = null;

  function broadcastSse(runEntry, eventName, payload) {
    const frame = `event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`;
    for (const client of runEntry.clients) {
      if (!client.writableEnded) {
        client.write(frame);
      }
    }
  }

  const server = http.createServer(async (req, res) => {
    const reqUrl = new URL(req.url || '/', `http://${req.headers.host || host}`);
    const pathname = decodeURIComponent(reqUrl.pathname);

    try {
      // --- API ROUTES ---
      if (pathname === '/api/health' && req.method === 'GET') {
        const envKey = getServerEnvKeyInfo();
        return sendJson(res, 200, {
          ok: true,
          version: CORE_RULES.version,
          presets: PROVIDER_PRESETS,
          hasEnvKey: Boolean(envKey.key),
          envKeyVar: envKey.varName,
          activeRunId,
          logsDir: 'logs/playtests'
        });
      }

      if (pathname === '/api/models' && req.method === 'POST') {
        const body = await readJsonBody(req);
        const envKey = getServerEnvKeyInfo();
        const result = await fetchAvailableModels({
          endpoint: body.endpoint,
          apiKey: String(body.apiKey || envKey.key || '').trim()
        });
        return sendJson(res, 200, result);
      }

      if (pathname === '/api/runs' && req.method === 'GET') {
        return sendJson(res, 200, { runs: listSavedRuns(), activeRunId });
      }

      if (pathname === '/api/runs' && req.method === 'POST') {
        if (activeRunId && runsMap.get(activeRunId)?.status === 'running') {
          return sendJson(res, 409, { error: `Run "${activeRunId}" is already in progress. Stop it first.` });
        }
        const body = await readJsonBody(req);
        const envKey = getServerEnvKeyInfo();
        const safeStamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
        const runId = `run-${safeStamp}-${Math.floor(Math.random() * 900 + 100)}`;
        const abortController = new AbortController();

        const runEntry = {
          runId,
          status: 'running',
          abortController,
          clients: new Set(),
          tables: new Map(),
          completedGames: 0,
          gamesRequested: Math.max(1, Math.min(40, parseInt(body.games, 10) || 8)),
          notices: [],
          summary: null,
          highlightsMd: ''
        };
        runsMap.set(runId, runEntry);
        activeRunId = runId;

        // Launch asynchronously without awaiting completion
        runPlaytestBatch(
          {
            runId,
            games: body.games,
            concurrency: body.concurrency,
            playerCount: body.playerCount,
            pack: body.pack,
            factionPool: body.factionPool,
            preset: body.preset,
            endpoint: body.endpoint,
            model: body.model,
            apiKey: String(body.apiKey || envKey.key || '').trim(),
            seatMode: body.seatMode,
            skipTrivialDecisions: body.skipTrivialDecisions,
            autoFallbackToGo: body.autoFallbackToGo,
            stepDelayMs: body.stepDelayMs,
            signal: abortController.signal
          },
          {
            onTableUpdate(slot, snapshot) {
              runEntry.tables.set(slot, snapshot);
              broadcastSse(runEntry, 'table', snapshot);
            },
            onGameComplete(record, completed, total) {
              runEntry.completedGames = completed;
              broadcastSse(runEntry, 'game_complete', { record, completed, total });
            },
            onNotice(notice) {
              runEntry.notices.push(notice);
              broadcastSse(runEntry, 'notice', notice);
            }
          }
        ).then((result) => {
          runEntry.status = runEntry.abortController.signal.aborted ? 'aborted' : 'completed';
          runEntry.summary = result.summary;
          runEntry.highlightsMd = result.highlightsMd;
          if (activeRunId === runId) activeRunId = null;
          broadcastSse(runEntry, 'run_complete', {
            runId,
            status: runEntry.status,
            summary: result.summary,
            highlightsMd: result.highlightsMd
          });
        }).catch((err) => {
          runEntry.status = 'error';
          if (activeRunId === runId) activeRunId = null;
          broadcastSse(runEntry, 'run_error', { runId, message: err.message || 'Playtest runner failed' });
        });

        return sendJson(res, 201, { runId, status: 'running', gamesRequested: runEntry.gamesRequested });
      }

      const stopMatch = pathname.match(/^\/api\/runs\/([^/]+)\/stop$/);
      if (stopMatch && req.method === 'POST') {
        const id = stopMatch[1];
        const entry = runsMap.get(id);
        if (!entry) return sendJson(res, 404, { error: 'Active run not found' });
        entry.abortController.abort();
        entry.status = 'aborted';
        if (activeRunId === id) activeRunId = null;
        return sendJson(res, 200, { ok: true, runId: id, status: 'aborted' });
      }

      const streamMatch = pathname.match(/^\/api\/runs\/([^/]+)\/stream$/);
      if (streamMatch && req.method === 'GET') {
        const id = streamMatch[1];
        const entry = runsMap.get(id);
        if (!entry) return sendJson(res, 404, { error: 'Run stream not found' });

        res.writeHead(200, {
          'Content-Type': 'text/event-stream; charset=utf-8',
          'Cache-Control': 'no-cache, no-transform',
          Connection: 'keep-alive'
        });

        entry.clients.add(res);
        const initPayload = {
          runId: entry.runId,
          status: entry.status,
          completedGames: entry.completedGames,
          gamesRequested: entry.gamesRequested,
          notices: entry.notices,
          tables: [...entry.tables.values()],
          summary: entry.summary,
          highlightsMd: entry.highlightsMd
        };
        res.write(`event: init\ndata: ${JSON.stringify(initPayload)}\n\n`);

        const pingTimer = setInterval(() => {
          if (!res.writableEnded) res.write(': ping\n\n');
        }, 15000);

        req.on('close', () => {
          clearInterval(pingTimer);
          entry.clients.delete(res);
        });
        return;
      }

      const runDetailMatch = pathname.match(/^\/api\/runs\/([^/]+)$/);
      if (runDetailMatch && req.method === 'GET') {
        const id = runDetailMatch[1];
        if (!isSafeRunId(id)) return sendJson(res, 400, { error: 'Invalid runId' });
        const dir = path.join(LOGS_ROOT, id);
        const sumPath = path.join(dir, 'summary.json');
        const hlPath = path.join(dir, 'highlights.md');
        if (!fs.existsSync(sumPath)) return sendJson(res, 404, { error: 'Run logs not found' });
        const summary = JSON.parse(fs.readFileSync(sumPath, 'utf8'));
        const highlightsMd = fs.existsSync(hlPath) ? fs.readFileSync(hlPath, 'utf8') : '';
        return sendJson(res, 200, {
          summary,
          highlightsMd,
          paths: {
            dir: `logs/playtests/${id}`,
            summary: `logs/playtests/${id}/summary.json`,
            highlights: `logs/playtests/${id}/highlights.md`,
            jsonl: `logs/playtests/${id}/games.jsonl`
          }
        });
      }

      // --- STATIC WORKSPACE FILES ---
      if (req.method !== 'GET' && req.method !== 'HEAD') {
        return sendJson(res, 405, { error: 'Method not allowed' });
      }

      let relPath = pathname === '/' ? 'app/index.html' : pathname.replace(/^\/+/, '');
      if (relPath === 'app' || relPath === 'app/') relPath = 'app/index.html';

      if (!ALLOWED_STATIC_PREFIXES.some(prefix => relPath.startsWith(prefix))) {
        res.writeHead(404);
        return res.end('Not found');
      }

      const resolved = path.resolve(ROOT, relPath);
      if (!resolved.startsWith(ROOT + path.sep) || !fs.existsSync(resolved) || fs.statSync(resolved).isDirectory()) {
        res.writeHead(404);
        return res.end('Not found');
      }

      const ext = path.extname(resolved).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
      if (req.method === 'HEAD') return res.end();
      fs.createReadStream(resolved).pipe(res);
    } catch (err) {
      if (!res.headersSent) {
        sendJson(res, 500, { error: err.message || 'Internal server error' });
      }
    }
  });

  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, host, () => {
      const addr = server.address();
      const actualPort = typeof addr === 'object' && addr ? addr.port : port;
      resolve({ server, port: actualPort, host, url: `http://${host}:${actualPort}/` });
    });
  });
}

const isCliEntry = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isCliEntry) {
  const args = process.argv.slice(2);
  const pIdx = args.indexOf('--port');
  const port = pIdx >= 0 && args[pIdx + 1] ? parseInt(args[pIdx + 1], 10) : (parseInt(process.env.PORT || '4173', 10) || 4173);
  const { url } = await startPlaytestServer({ port, host: '127.0.0.1' });
  const envKey = getServerEnvKeyInfo();
  console.log(`\n🔥 RIFT RAGE V2 — Visual Parallel LLM Playtest Server running!`);
  console.log(`   Open in browser: ${url}`);
  console.log(`   Default preset : OpenCode Zen Free (deepseek-v4.1-flash-free) -> auto-fallback OpenCode Go (deepseek-v4.1-flash)`);
  console.log(`   API Key (.env) : ${envKey.key ? `Loaded from ${envKey.varName}` : 'Not set in .env (you can paste it in the UI or use Offline Heuristic Bots)'}`);
  console.log(`   Logs directory : logs/playtests/\n`);
}
