import { spawn } from 'child_process';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..');
const logsDir = path.join(__dirname, 'logs');

if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir, { recursive: true });
}

console.log(`[${new Date().toISOString()}] HealthForge background daemon starting...`);

// 1. Launch Sync Server on 4101
const syncServer = spawn(process.execPath, [path.join(__dirname, 'syncServer.js')], {
  cwd: projectRoot,
  stdio: 'inherit',
  env: { ...process.env, SYNC_PORT: '4101' },
});

// 2. Launch Vite Dev Server on 4100
const viteBin = path.join(projectRoot, 'node_modules', '.bin', 'vite');
const viteServer = spawn(viteBin, ['--host', '0.0.0.0', '--port', '4100'], {
  cwd: projectRoot,
  stdio: 'inherit',
  env: process.env,
});

syncServer.on('error', (err) => {
  console.error('[HealthForge] Sync server error:', err);
});

viteServer.on('error', (err) => {
  console.error('[HealthForge] Vite server error:', err);
});

const cleanup = () => {
  console.log(`[${new Date().toISOString()}] Shutting down HealthForge services...`);
  try { syncServer.kill('SIGTERM'); } catch (_) {}
  try { viteServer.kill('SIGTERM'); } catch (_) {}
  process.exit(0);
};

process.on('SIGINT', cleanup);
process.on('SIGTERM', cleanup);
