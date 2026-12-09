/*
 * NEBULA 09 — Windows launcher.
 *
 * This is the entry point that gets bundled into NEBULA09.exe. It serves the
 * built game from memory (no loose files to lose) and opens the default
 * browser at the local address.
 *
 * Build with: npm run build:exe
 */

const http = require('node:http');
const https = require('node:https');
const { spawn } = require('node:child_process');
const { networkInterfaces } = require('node:os');
const assets = require('./assets.cjs');

// Written by build-exe.mjs so the executable knows what it is.
let APP = { version: '0.0.0', repo: 'WimpWomp2themax/Nebula09' };
try {
  APP = require('./version.cjs');
} catch {
  // Running unpackaged; the console still works without a version stamp.
}

const MIME = {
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

const files = new Map();
for (const [pathname, base64] of Object.entries(assets.files)) {
  files.set(pathname, Buffer.from(base64, 'base64'));
}

const index = files.get('/index.html');
const lan = process.argv.includes('--lan');
const host = lan ? '0.0.0.0' : '127.0.0.1';
const basePort = Number(process.env.PORT) || 4173;

function mimeFor(pathname) {
  const dot = pathname.lastIndexOf('.');
  return MIME[dot === -1 ? '' : pathname.slice(dot).toLowerCase()] || 'application/octet-stream';
}

function pathnameCache(pathname) {
  return pathname.startsWith('/assets/')
    ? 'public, max-age=31536000, immutable'
    : 'no-cache';
}

function versionParts(value) {
  return String(value)
    .replace(/^v/i, '')
    .split(/[.+-]/)
    .map((part) => Number.parseInt(part, 10) || 0);
}

function isNewerVersion(remote, local) {
  const a = versionParts(remote);
  const b = versionParts(local);
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const x = a[i] || 0;
    const y = b[i] || 0;
    if (x !== y) return x > y;
  }
  return false;
}

// Quietly ask GitHub for the latest release. Offline or rate-limited runs
// simply print nothing.
function checkForUpdates() {
  if (!APP.repo || process.env.NEBULA09_NO_UPDATE_CHECK) return;

  const request = https.get(
    `https://api.github.com/repos/${APP.repo}/releases/latest`,
    {
      headers: {
        'User-Agent': `NEBULA09/${APP.version}`,
        Accept: 'application/vnd.github+json',
      },
      timeout: 5000,
    },
    (response) => {
      if (response.statusCode !== 200) {
        response.resume();
        return;
      }

      let body = '';
      response.setEncoding('utf8');
      response.on('data', (chunk) => {
        body += chunk;
        if (body.length > 262144) request.destroy();
      });
      response.on('end', () => {
        try {
          const release = JSON.parse(body);
          const latest = String(release.tag_name || '').replace(/^v/i, '');
          if (!latest || !isNewerVersion(latest, APP.version)) return;
          const url =
            typeof release.html_url === 'string'
              ? release.html_url
              : `https://github.com/${APP.repo}/releases/latest`;
          console.log('');
          console.log(`  ✦ Update available: v${latest}   (you have v${APP.version})`);
          console.log(`    ${url}`);
          console.log('');
        } catch {
          // Malformed response; ignore it.
        }
      });
    },
  );

  request.on('timeout', () => request.destroy());
  request.on('error', () => {});
}

function start(port, attempt = 0) {
  const server = http.createServer((req, res) => {
    const headOnly = req.method === 'HEAD';

    if (req.method !== 'GET' && !headOnly) {
      res.writeHead(405, { Allow: 'GET, HEAD' });
      res.end('Method not allowed');
      return;
    }

    let pathname;
    try {
      const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
      pathname = decodeURIComponent(url.pathname);
    } catch {
      res.writeHead(400);
      res.end('Bad request');
      return;
    }

    if (pathname.endsWith('/')) pathname += 'index.html';

    let body = files.get(pathname);

    // The audio upload page and other client routes fall back to the game.
    if (!body && !pathname.includes('.')) body = index;

    if (!body) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not found');
      return;
    }

    res.writeHead(200, {
      'Content-Type': mimeFor(pathname),
      'Content-Length': body.byteLength,
      'Cache-Control': pathnameCache(pathname),
    });
    res.end(headOnly ? undefined : body);
  });

  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE' && attempt < 20 && !process.env.PORT) {
      start(port + 1, attempt + 1);
      return;
    }
    console.error(`\n  Could not start NEBULA 09: ${err.message}`);
    console.error('  Close this window and try again.\n');
    process.exitCode = 1;
  });

  server.listen(port, host, () => {
    const url = `http://localhost:${port}`;

    console.log('');
    console.log('  ███╗   ██╗███████╗██████╗ ██╗   ██╗██╗      █████╗    ██████╗  █████╗');
    console.log('  ████╗  ██║██╔════╝██╔══██╗██║   ██║██║     ██╔══██╗  ██╔═████╗██╔══██╗');
    console.log('  ██╔██╗ ██║█████╗  ██████╔╝██║   ██║██║     ███████║  ██║██╔██║╚██████║');
    console.log('  ██║╚██╗██║██╔══╝  ██╔══██╗██║   ██║██║     ██╔══██║  ████╔╝██║ ╚═══██║');
    console.log('  ██║ ╚████║███████╗██████╔╝╚██████╔╝███████╗██║  ██║  ╚██████╔╝ █████╔╝');
    console.log('  ╚═╝  ╚═══╝╚══════╝╚═════╝  ╚═════╝ ╚══════╝╚═╝  ╚═╝   ╚═════╝  ╚════╝');
    console.log('');
    console.log('  An interactive galaxy you can poke.');
    console.log(`  v${APP.version}`);
    console.log('');
    console.log(`  Opening ${url}`);

    if (lan) {
      for (const entries of Object.values(networkInterfaces())) {
        for (const entry of entries || []) {
          if (entry.family === 'IPv4' && !entry.internal) {
            console.log(`  On your network: http://${entry.address}:${port}`);
          }
        }
      }
    }

    console.log('');
    console.log('  Keep this window open while you play.');
    console.log('  Close it (or press Ctrl+C) to stop NEBULA 09.');
    console.log('');

    const opener =
      process.platform === 'win32'
        ? ['cmd', ['/c', 'start', '', url]]
        : process.platform === 'darwin'
          ? ['open', [url]]
          : ['xdg-open', [url]];

    try {
      const child = spawn(opener[0], opener[1], { detached: true, stdio: 'ignore' });
      // Some systems have no default-browser helper; the URL above still works.
      child.on('error', () => {});
      child.unref();
    } catch {
      // If the browser cannot be opened automatically, the URL above still works.
    }

    checkForUpdates();
  });
}

start(basePort);
