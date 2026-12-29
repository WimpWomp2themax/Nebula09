import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { readFileSync } from 'node:fs';
import { get } from 'node:http';
import { createServer } from 'node:net';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const packageFile = readFileSync(new URL('../package.json', import.meta.url), 'utf8');
let server;
let port;

async function freePort() {
  const holder = createServer().listen(0, '127.0.0.1');
  await once(holder, 'listening');
  const { port: free } = holder.address();
  holder.close();
  await once(holder, 'close');
  return free;
}

function startServer() {
  server = spawn(process.execPath, [fileURLToPath(new URL('../server.js', import.meta.url))], {
    env: { ...process.env, PORT: String(port), HOST: '127.0.0.1' },
  });
  return new Promise((ready, fail) => {
    let output = '';
    const listen = (chunk) => {
      output += chunk;
      if (output.includes('NEBULA 09 is live')) ready();
    };
    server.stdout.on('data', listen);
    server.stderr.on('data', listen);
    server.on('error', fail);
    server.on('exit', () => fail(new Error(`server.js stopped before it was ready:\n${output}`)));
  });
}

async function askExactly(path) {
  const [response] = await once(get({ host: '127.0.0.1', port, path }), 'response');
  response.setEncoding('utf8');
  let body = '';
  for await (const chunk of response) body += chunk;
  return { status: response.statusCode, body };
}

before(async () => {
  port = await freePort();
  await startServer();
}, { timeout: 15000 });

after(async () => {
  if (server.exitCode !== null || server.signalCode !== null) return;
  server.kill();
  await once(server, 'exit');
});

test('the server answers /__nebula09 with its version', async () => {
  assert.deepEqual(await askExactly('/__nebula09'), { status: 200, body: JSON.parse(packageFile).version });
});

test('the server gives out no file from outside dist/', async () => {
  for (const path of ['/..%2fpackage.json', '/assets/..%2f..%2fpackage.json']) {
    assert.deepEqual(await askExactly(path), { status: 403, body: 'Forbidden' }, path);
  }
  for (const path of ['/package.json', '/../package.json', '/%2e%2e/package.json', '/..%5cpackage.json']) {
    assert.notEqual((await askExactly(path)).body, packageFile, path);
  }
});
