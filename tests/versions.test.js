import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';

const CASES = [
  { remote: '1.1.8', local: '1.1.7', newer: true },
  { remote: 'v1.1.8', local: '1.1.7', newer: true },
  { remote: '1.1.10', local: '1.1.9', newer: true },
  { remote: '1.10.0', local: '1.9.9', newer: true },
  { remote: '2.0.0', local: '1.9.9', newer: true },
  { remote: '1.1.7', local: '1.1.7', newer: false },
  { remote: 'v1.1.7', local: '1.1.7', newer: false },
  { remote: '1.1.6', local: '1.1.7', newer: false },
  { remote: '1.1.9', local: '1.1.10', newer: false },
  { remote: '1.9.9', local: '2.0.0', newer: false },
  { remote: '1.9.9', local: '1.10.0', newer: false },
  { remote: 'V1.1.8', local: 'v1.1.7', newer: true },
  { remote: 'V1.1.7', local: '1.1.7', newer: false },
  { remote: 'vv1.1.8', local: '1.1.7', newer: false },
  { remote: '1.2.0', local: '1.2', newer: false },
  { remote: '1.2', local: '1.2.0', newer: false },
  { remote: '1.2.1', local: '1.2', newer: true },
  { remote: '1.2', local: '1.2.1', newer: false },
  { remote: '1.1.7-beta2', local: '1.1.8', newer: false },
  { remote: '1.1.8', local: '1.1.7-beta2', newer: true },
  { remote: '1.1.7-beta2', local: '1.1.7', newer: false },
  { remote: '1.1.7', local: '1.1.7-beta2', newer: false },
  { remote: '1.1.7-2', local: '1.1.7', newer: true },
  { remote: '1.1.7rc2', local: '1.1.8', newer: false },
  { remote: '1.1.7+5', local: '1.1.8', newer: false },
  { remote: '1.1.7+5', local: '1.1.7', newer: true },
  { remote: '1.1.7', local: '1.1.7+5', newer: false },
  { remote: '', local: '1.1.7', newer: false },
  { remote: '1.1.7', local: '', newer: true },
  { remote: '', local: '', newer: false },
  { remote: 'latest', local: '1.1.7', newer: false },
  { remote: '1.1.7', local: 'dev', newer: true },
  { remote: 'latest', local: '0.0.0', newer: false },
];

const desktop = fileURLToPath(new URL('../desktop/', import.meta.url));

function assertAnswers(isNewer) {
  for (const { remote, local, newer } of CASES) {
    assert.equal(isNewer(remote, local), newer, `Is ${remote} newer than ${local}?`);
  }
}

function functionText(source, name) {
  const text = source.match(new RegExp(`^function ${name}\\(.*?^}`, 'ms'))?.[0];
  assert.ok(text, `desktop/launcher.cjs has no function named ${name}.`);
  return text;
}

test('the website knows which version is newer', async () => {
  globalThis.__APP_VERSION__ = '0.0.0';
  globalThis.__APP_REPO__ = '';
  const { isNewerVersion } = await import('../src/updateCheck.js');
  assertAnswers(isNewerVersion);
});

test('the Windows app knows which version is newer', () => {
  const source = readFileSync(`${desktop}launcher.cjs`, 'utf8');
  const functions = ['versionParts', 'isNewerVersion'].map((name) => functionText(source, name));
  assertAnswers(runInNewContext(`${functions.join('\n')}\nisNewerVersion`));
});

const hasPython = spawnSync('python3', ['--version']).status === 0;

test('the Debian package knows which version is newer', { skip: !hasPython && 'this computer has no python3' }, () => {
  const program = [
    'import json, sys',
    'sys.path.insert(0, sys.argv[1])',
    'import launch',
    'print(json.dumps([launch.newer_version(c["remote"], c["local"]) for c in json.loads(sys.argv[2])]))',
  ].join('\n');
  const run = spawnSync('python3', ['-B', '-c', program, desktop, JSON.stringify(CASES)], { encoding: 'utf8' });
  assert.equal(run.status, 0, run.stderr);
  const answers = JSON.parse(run.stdout);
  assertAnswers((remote, local) => answers[CASES.findIndex((c) => c.remote === remote && c.local === local)]);
});
