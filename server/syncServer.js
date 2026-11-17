import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = parseInt(process.env.SYNC_PORT || '4101', 10);
const HOST = '0.0.0.0';
const DATA_DIR = path.join(__dirname, 'data');
const DATA_FILE = path.join(DATA_DIR, 'synced-data.json');

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// Initial in-memory state
let store = {
  version: 1,
  lastModified: Date.now(),
  tables: {
    mealLogs: [],
    dailyMetrics: [],
    profile: [],
    targets: [],
    settings: [],
    workouts: [],
    strengthPRs: [],
    foods: [],
    mealTemplates: [],
    activeUser: 'vaibhav',
  },
};

// Load saved data if exists
if (fs.existsSync(DATA_FILE)) {
  try {
    const raw = fs.readFileSync(DATA_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    if (parsed && parsed.tables) {
      store = {
        version: parsed.version || 1,
        lastModified: parsed.lastModified || Date.now(),
        tables: {
          mealLogs: parsed.tables.mealLogs || [],
          dailyMetrics: parsed.tables.dailyMetrics || [],
          profile: parsed.tables.profile || [],
          targets: parsed.tables.targets || [],
          settings: parsed.tables.settings || [],
          workouts: parsed.tables.workouts || [],
          strengthPRs: parsed.tables.strengthPRs || [],
          foods: parsed.tables.foods || [],
          mealTemplates: parsed.tables.mealTemplates || [],
          activeUser: parsed.tables.activeUser || 'vaibhav',
        },
      };
      console.log(`[SyncHub] Loaded existing sync database (version: ${store.version})`);
    }
  } catch (err) {
    console.error('[SyncHub] Failed reading saved data, starting fresh:', err);
  }
}

function persistStore() {
  try {
    const tempFile = `${DATA_FILE}.tmp`;
    fs.writeFileSync(tempFile, JSON.stringify(store, null, 2), 'utf-8');
    fs.renameSync(tempFile, DATA_FILE);
  } catch (err) {
    console.error('[SyncHub] Failed to persist data to disk:', err);
  }
}

// SSE Clients
const sseClients = new Set();

function broadcastSSE(data) {
  const payload = `data: ${JSON.stringify(data)}\n\n`;
  for (const res of sseClients) {
    try {
      res.write(payload);
    } catch {
      sseClients.delete(res);
    }
  }
}

// Keep-alive ping every 15s
setInterval(() => {
  for (const res of sseClients) {
    try {
      res.write(':keep-alive\n\n');
    } catch {
      sseClients.delete(res);
    }
  }
}, 15000);

// Merge logic for tables
function mergeTableRecords(existingList = [], incomingList = [], pkField = 'id', timestampField = 'updatedAt') {
  const map = new Map();
  for (const item of existingList) {
    if (item && item[pkField] !== undefined) {
      map.set(item[pkField], item);
    }
  }

  for (const item of incomingList) {
    if (!item || item[pkField] === undefined) continue;
    const pk = item[pkField];
    if (!map.has(pk)) {
      map.set(pk, item);
    } else {
      const existing = map.get(pk);
      // Compare timestamp or last modified if available
      const parseTimestamp = (obj) => {
        const val = obj[timestampField] || obj.loggedAt || obj.updatedAt;
        if (!val) return 0;
        if (typeof val === 'number') return val;
        const parsed = Date.parse(val);
        return isNaN(parsed) ? 0 : parsed;
      };
      const existingTs = parseTimestamp(existing);
      const incomingTs = parseTimestamp(item);
      if (incomingTs >= existingTs) {
        map.set(pk, { ...existing, ...item });
      }
    }
  }

  return Array.from(map.values());
}

function mergeStoreTables(incomingTables = {}, source = 'unknown') {
  let changed = false;

  const tableConfigs = [
    { name: 'mealLogs', pk: 'id', ts: 'loggedAt' },
    { name: 'dailyMetrics', pk: 'date', ts: 'updatedAt' },
    { name: 'profile', pk: 'id', ts: 'updatedAt' },
    { name: 'targets', pk: 'id', ts: 'updatedAt' },
    { name: 'settings', pk: 'id', ts: 'updatedAt' },
    { name: 'workouts', pk: 'id', ts: 'date' },
    { name: 'strengthPRs', pk: 'exerciseName', ts: 'date' },
    { name: 'foods', pk: 'id', ts: 'updatedAt' },
    { name: 'mealTemplates', pk: 'id', ts: 'updatedAt' },
  ];

  for (const config of tableConfigs) {
    if (Array.isArray(incomingTables[config.name])) {
      const merged = mergeTableRecords(
        store.tables[config.name],
        incomingTables[config.name],
        config.pk,
        config.ts
      );
      if (JSON.stringify(merged) !== JSON.stringify(store.tables[config.name])) {
        store.tables[config.name] = merged;
        changed = true;
      }
    }
  }

  if (incomingTables.activeUser && incomingTables.activeUser !== store.tables.activeUser) {
    store.tables.activeUser = incomingTables.activeUser;
    changed = true;
  }

  if (changed) {
    store.version += 1;
    store.lastModified = Date.now();
    persistStore();
    broadcastSSE({
      event: 'updated',
      version: store.version,
      lastModified: store.lastModified,
      source,
    });
    console.log(`[SyncHub] Database updated (v${store.version}) from source: ${source}`);
  }

  return changed;
}

// Find local IPv4 address
function getLocalIP() {
  const interfaces = os.networkInterfaces();
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name] || []) {
      if (iface.family === 'IPv4' && !iface.internal) {
        return iface.address;
      }
    }
  }
  return '127.0.0.1';
}

const localIP = getLocalIP();

const server = http.createServer(async (req, res) => {
  // Enable CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  const url = new URL(req.url, `http://${req.headers.host}`);

  // Health check
  if (url.pathname === '/api/sync/health' && req.method === 'GET') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      status: 'ok',
      version: store.version,
      lastModified: store.lastModified,
      localIP,
      serverTime: Date.now(),
      connectedClients: sseClients.size,
    }));
    return;
  }

  // Pull data
  if (url.pathname === '/api/sync/data' && req.method === 'GET') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(store));
    return;
  }

  // Push data
  if (url.pathname === '/api/sync/push' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => {
      body += chunk;
      // Protect against gigantic payloads (50MB max)
      if (body.length > 50 * 1024 * 1024) {
        req.destroy();
      }
    });

    req.on('end', () => {
      try {
        const payload = JSON.parse(body);
        const changed = mergeStoreTables(payload.tables || {}, payload.source || 'client');
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
          success: true,
          changed,
          version: store.version,
          lastModified: store.lastModified,
        }));
      } catch (err) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: err.message }));
      }
    });
    return;
  }

  // SSE stream for real-time live push updates
  if (url.pathname === '/api/sync/events' && req.method === 'GET') {
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
    });
    res.write(`data: ${JSON.stringify({ event: 'connected', version: store.version, localIP })}\n\n`);
    sseClients.add(res);

    req.on('close', () => {
      sseClients.delete(res);
    });
    return;
  }

  // 404
  res.writeHead(404, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ error: 'Endpoint not found' }));
});

server.listen(PORT, HOST, () => {
  console.log('╔═══════════════════════════════════════════════════════╗');
  console.log('║       HealthForge Mac ↔ Android Sync Hub Active       ║');
  console.log('╠═══════════════════════════════════════════════════════╣');
  console.log(`║  Local URL:   http://localhost:${PORT}                   ║`);
  console.log(`║  Network URL: http://${localIP}:${PORT}               ║`);
  console.log('╚═══════════════════════════════════════════════════════╝');
});
