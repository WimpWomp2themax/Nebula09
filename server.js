import { execSync } from 'node:child_process';
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { networkInterfaces } from 'node:os';
import { extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('./dist', import.meta.url)));
const port = Number(process.env.PORT) || 4173;
const host = process.env.HOST || '0.0.0.0';
const version = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')).version;
const base = `http://127.0.0.1:${port}`;
const VERSION_NUMBER = /^\d+\.\d+\.\d+([-+][\w.+-]+)?$/;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.map': 'application/json; charset=utf-8',
};

async function sendFile(res, filePath, { headOnly = false } = {}) {
  const body = await readFile(filePath);
  res.writeHead(200, {
    'Content-Type': MIME_TYPES[extname(filePath).toLowerCase()] || 'application/octet-stream',
    'Content-Length': body.byteLength,
    'Cache-Control': filePath.includes(`${sep}assets${sep}`)
      ? 'public, max-age=31536000, immutable'
      : 'no-cache',
  });
  res.end(headOnly ? undefined : body);
}

const server = createServer(async (req, res) => {
  const headOnly = req.method === 'HEAD';

  if (req.method !== 'GET' && !headOnly) {
    res.writeHead(405, { Allow: 'GET, HEAD' });
    res.end('Method not allowed');
    return;
  }

  let pathname;
  try {
    const url = new URL(req.url ?? '/', `http://${req.headers.host || 'localhost'}`);
    pathname = decodeURIComponent(url.pathname);
  } catch {
    res.writeHead(400);
    res.end('Bad request');
    return;
  }

  if (pathname === '/__nebula09') {
    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end(headOnly ? undefined : version);
    return;
  }

  if (pathname.endsWith('/')) pathname += 'index.html';

  const filePath = resolve(join(root, `.${pathname}`));
  if (filePath !== root && !filePath.startsWith(`${root}${sep}`)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  try {
    const info = await stat(filePath);
    const target = info.isDirectory() ? join(filePath, 'index.html') : filePath;
    await sendFile(res, target, { headOnly });
  } catch {
    try {
      await sendFile(res, join(root, 'index.html'), { headOnly });
    } catch {
      res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Run `npm run build` first — dist/ is missing.');
    }
  }
});

function portHolder() {
  try {
    const out = execSync(`ss -tlnpH 'sport = :${port}'`, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
    return Number(out.match(/pid=(\d+)/)?.[1]) || null;
  } catch {
    return null;
  }
}

async function probeHolder() {
  try {
    const r = await fetch(`${base}/__nebula09`, { signal: AbortSignal.timeout(1500) });
    const answer = r.ok ? (await r.text()).trim() : '';
    if (answer === version) return 'same';
    if (VERSION_NUMBER.test(answer)) return 'older';
  } catch {
    // Nothing on the port answers this address. Ask for the page next.
  }
  try {
    const r = await fetch(`${base}/`, { signal: AbortSignal.timeout(1500) });
    if (r.ok && (await r.text()).includes('NEBULA 09')) return 'older';
  } catch {
    // Nothing on the port answers as NEBULA 09.
  }
  return null;
}

function stopBecausePortIsTaken(pid) {
  const program = pid ? `another program (pid ${pid})` : 'another program';
  console.error(`\n  Port ${port} is already in use by ${program}.\n  Stop it or set PORT, e.g. PORT=8080 npm start.\n`);
  process.exit(1);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const holder = await probeHolder();
if (holder === 'same') {
  console.log(`\n  NEBULA 09 v${version} is already live:\n`);
  console.log(`    http://localhost:${port}\n`);
  process.exit(0);
}

if (holder === 'older') {
  const pid = portHolder();
  if (!pid) {
    console.error(`\n  An older NEBULA 09 is on port ${port}, but I can't find its process to stop it.\n  Kill it manually, then start again.\n`);
    process.exit(1);
  }
  console.log(`  Stopping older NEBULA 09 (pid ${pid})…`);
  process.kill(pid, 'SIGTERM');
  let alive = true;
  for (let i = 0; i < 30 && (alive = portHolder()); i++) await sleep(100);
  if (alive) {
    process.kill(pid, 'SIGKILL');
    await sleep(200);
  }
}

if (holder !== 'older' && portHolder()) stopBecausePortIsTaken(portHolder());

server.on('error', (error) => {
  if (error.code !== 'EADDRINUSE') throw error;
  stopBecausePortIsTaken();
});

server.listen(port, host, () => {
  console.log(`\n  NEBULA 09 is live:\n`);
  console.log(`    http://localhost:${port}`);

  for (const entries of Object.values(networkInterfaces())) {
    for (const entry of entries ?? []) {
      if (entry.family === 'IPv4' && !entry.internal) {
        console.log(`    http://${entry.address}:${port}`);
      }
    }
  }

  console.log('\n  Ctrl+C to stop.\n');
});
