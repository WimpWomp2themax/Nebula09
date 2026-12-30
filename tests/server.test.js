import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { readFileSync } from 'node:fs';
import { get } from 'node:http';
import { createServer } from 'node:net';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const packageFile = readFileSync(new URL('../package.json', import.meta.url), 'utf8');
const serverFile = fileURLToPath(new URL('../server.js', import.meta.url));
const ANOTHER_PROGRAM = `
  require('node:http')
    .createServer((request, response) => response.end('hello from another program'))
    .listen(0, '127.0.0.1', function () { console.log(this.address().port); });
`;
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
  server = spawn(process.execPath, [serverFile], {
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

async function startAnotherProgram(t) {
  const program = spawn(process.execPath, ['--eval', ANOTHER_PROGRAM]);
  t.after(() => program.kill());
  const [line] = await once(program.stdout, 'data');
  return Number(line);
}

async function runServerOnTakenPort(takenPort) {
  const run = spawn(process.execPath, [serverFile], {
    env: { ...process.env, PORT: String(takenPort), HOST: '127.0.0.1' },
    timeout: 10000,
  });
  let output = '';
  for (const stream of [run.stdout, run.stderr]) stream.on('data', (chunk) => { output += chunk; });
  const [exitCode] = await once(run, 'close');
  return { exitCode, output };
}

async function askExactly(path, askedPort = port) {
  const [response] = await once(get({ host: '127.0.0.1', port: askedPort, path }), 'response');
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

test('a program that answers every address is not taken for NEBULA 09, and keeps its port', async (t) => {
  const takenPort = await startAnotherProgram(t);
  const { output } = await runServerOnTakenPort(takenPort);
  assert.doesNotMatch(output, /older NEBULA 09/i);
  assert.equal((await askExactly('/', takenPort)).body, 'hello from another program');
});

test('npm start says in plain words that another program holds the port', async (t) => {
  const takenPort = await startAnotherProgram(t);
  const { exitCode, output } = await runServerOnTakenPort(takenPort);
  assert.match(output, new RegExp(`Port ${takenPort} is already in use by another program`));
  assert.doesNotMatch(output, /EADDRINUSE|not found|^\s+at /m);
  assert.equal(exitCode, 1);
});
