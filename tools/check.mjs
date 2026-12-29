import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { isBuiltin } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { stripVTControlCharacters } from 'node:util';

const root = fileURLToPath(new URL('..', import.meta.url));

const ALLOWED_PICTURES = ['preview.jpg', 'public/favicon.svg'];
const SHIPPED_PACKAGES = ['three', '@fontsource/orbitron', '@fontsource/space-grotesk'];
const AGENTS_LINE_LIMIT = 100;

const PICTURE = /\.(png|jpe?g|gif|webp|avif|bmp|ico|svg|tiff?|heic)$/i;
const SOUND = /\.(mp3|wav|ogg|oga|opus|m4a|aac|flac|aiff?|midi?|weba)$/i;
const TYPESCRIPT = /\.[mc]?tsx?$/i;
const MARKDOWN = /\.(md|markdown)$/i;
const MARKDOWN_PLACES = /^(okf\/.+\.md|AGENTS\.md|CLAUDE\.md|README\.md|\.claude\/skills\/[^/]+\/SKILL\.md)$/;
const SKILL = /^\.claude\/skills\/[^/]+\/SKILL\.md$/;
const VERSION_NUMBER = /(?<![\d.])\d+\.\d+\.\d+(?!\.?\d)/;

// --- Reading the repository ---

const read = (file) => readFileSync(path.join(root, file), 'utf8').replaceAll('\r\n', '\n');

function listFiles() {
  const git = spawnSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], { cwd: root, encoding: 'utf8' });
  if (git.status !== 0) {
    throw new Error(`git could not list the files. Run this in a git checkout of the repository. ${git.stderr ?? git.error}`);
  }
  return [...new Set(git.stdout.split('\0'))].filter((file) => file && existsSync(path.join(root, file)));
}

function headerFields(text) {
  const header = text.match(/^---\n(.*?)\n---(\n|$)/s)?.[1] ?? '';
  return new Set([...header.matchAll(/^(\w+):[ \t]*\S/gm)].map((match) => match[1]));
}

function missingFields(file, wanted) {
  const fields = headerFields(read(file));
  return wanted.filter((field) => !fields.has(field));
}

const listed = (names) => names.map((name) => `\`${name}\``).join(', ');

function importedNames(file) {
  const names = read(file).matchAll(/(?:\bfrom\s*|\bimport\s*\(?\s*|\brequire\s*\(\s*)(['"])([^'"\n]+)\1/g);
  return [...names].map((match) => match[2]);
}

const packageOf = (name) => name.split('/').slice(0, name.startsWith('@') ? 2 : 1).join('/');

function markdownLinks(file) {
  const text = read(file).replace(/^ *(```|~~~).*?^ *\1/gms, '').replace(/`[^`\n]*`/g, '');
  const inText = [...text.matchAll(/\]\((?:<([^>]+)>|([^)\s]+))/g)].map((match) => match[1] ?? match[2]);
  const atTheEnd = [...text.matchAll(/^\[[^\]]+\]:\s*(\S+)/gm)].map((match) => match[1]);
  return [...inText, ...atTheEnd]
    .filter((link) => !/^([a-z][a-z\d+.-]*:|\/\/|#)/i.test(link))
    .map((link) => ({ link, target: linkTarget(file, link) }));
}

function linkTarget(file, link) {
  const address = decodeURI(link.replace(/[?#].*$/, ''));
  return address.startsWith('/')
    ? path.posix.normalize(address.slice(1))
    : path.posix.join(path.posix.dirname(file), address);
}

// --- The repository's rules ---

function picturesAndSounds(files) {
  const sounds = files.filter((file) => SOUND.test(file)).map((file) =>
    `${file}: NEBULA 09 makes every sound in code. Remove the file, and make the sound in src/audio.js.`);
  const pictures = files.filter((file) => PICTURE.test(file) && !ALLOWED_PICTURES.includes(file)).map((file) =>
    `${file}: NEBULA 09 draws every picture in code. Remove the file, and draw the picture in src/textures.js.`);
  return [...sounds, ...pictures];
}

function serverImports() {
  return importedNames('server.js').filter((name) => !isBuiltin(name)).map((name) =>
    `server.js imports "${name}". It uses only what Node has built in. Remove the import, and use a module of Node's, such as node:http or node:fs.`);
}

function typescriptFiles(files) {
  return files.filter((file) => TYPESCRIPT.test(file)).map((file) =>
    `${file}: NEBULA 09 is written in plain JavaScript. Write this file as a .js file, without types.`);
}

function shippedPackages(files) {
  const listedNames = Object.keys(JSON.parse(read('package.json')).dependencies ?? {})
    .map((name) => ({ name, where: 'package.json lists it under "dependencies"' }));
  const importedBySource = files.filter((file) => /^src\/.*\.js$/.test(file)).flatMap((file) =>
    importedNames(file).filter((name) => !name.startsWith('.')).map((name) => ({ name: packageOf(name), where: `${file} imports it` })));
  return [...listedNames, ...importedBySource].filter(({ name }) => !SHIPPED_PACKAGES.includes(name)).map(({ name, where }) =>
    `"${name}" would be a new package in the app: ${where}. Do without it, or ask the owner first. After a yes, add its name to SHIPPED_PACKAGES in tools/check.mjs. A package that only builds or checks the app goes under "devDependencies".`);
}

function markdownPlaces(files) {
  return files.filter((file) => MARKDOWN.test(file) && !MARKDOWN_PLACES.test(file)).map((file) =>
    `${file}: Markdown goes in four places only. Move what it says and remove the file: a fact, a decision or a reason goes on a page in okf/, the steps of one kind of work go in .claude/skills/<name>/SKILL.md, a rule for every session goes in AGENTS.md, and what a player needs goes in README.md.`);
}

function knowledgePages(files) {
  const pages = files.filter((file) => /^okf\/.+\.md$/.test(file));
  const isIndex = (file) => path.posix.basename(file) === 'index.md';
  const linked = new Set(pages.filter(isIndex).flatMap((index) =>
    markdownLinks(index).map(({ target }) => target).filter((target) => target !== index)));

  const headers = pages.filter((file) => !isIndex(file)).flatMap((file) => {
    const missing = missingFields(file, ['type', 'title', 'description']);
    return missing.length
      ? [`${file}: its header has no ${listed(missing)}. Start the page with a header between two lines of ---, like the pages beside it. .claude/skills/okf/SKILL.md shows one.`]
      : [];
  });
  const unlinked = pages.filter((file) => file !== 'okf/index.md' && !linked.has(file)).map((file) => {
    const index = path.posix.join(path.posix.dirname(file), isIndex(file) ? '../index.md' : 'index.md');
    return `${file}: no index.md links to it, so no agent will find it. Add a line to ${index} that links to it and says what it answers.`;
  });
  return [...headers, ...unlinked];
}

function brokenLinks(files) {
  const leadsSomewhere = (target) => {
    const plain = target.replace(/\/$/, '');
    return plain === '.' || files.some((file) => file === plain || file.startsWith(`${plain}/`));
  };
  return files.filter((file) => MARKDOWN.test(file)).flatMap((file) =>
    markdownLinks(file).filter(({ target }) => !leadsSomewhere(target)).map(({ link, target }) =>
      `${file}: the link "${link}" leads to ${target}, which is not in the repository. Correct the link (capital letters count), or remove it.`));
}

function agentsFile(files) {
  if (!files.includes('AGENTS.md')) return ['AGENTS.md is missing. It tells agents how to work here. Bring it back: git checkout HEAD -- AGENTS.md'];
  const problems = [];
  const lines = read('AGENTS.md').trimEnd().split('\n').length;
  if (lines >= AGENTS_LINE_LIMIT) {
    problems.push(`AGENTS.md has ${lines} lines, and every session reads all of them. Keep it under ${AGENTS_LINE_LIMIT}: move what matters for one kind of work to a skill, and delete what a check already refuses. .claude/skills/guidance/SKILL.md says where a rule goes.`);
  }
  if (!files.includes('CLAUDE.md') || read('CLAUDE.md').trim() !== '@AGENTS.md') {
    problems.push('CLAUDE.md must hold the one line @AGENTS.md and nothing else, so that every agent reads the same rules. Put any other text in AGENTS.md.');
  }
  return problems;
}

function skillHeaders(files) {
  return files.filter((file) => SKILL.test(file)).flatMap((file) => {
    const missing = missingFields(file, ['name', 'description']);
    return missing.length
      ? [`${file}: its header has no ${listed(missing)}. Start the file with a header between two lines of ---: "name" is the name of its folder, and "description" says when to use the skill.`]
      : [];
  });
}

function readmeVersion() {
  return read('README.md').split('\n').flatMap((line, i) => {
    const version = line.match(VERSION_NUMBER)?.[0];
    return version
      ? [`README.md, line ${i + 1}, holds the version number ${version}, which will be wrong after the next release. Link to https://github.com/WimpWomp2themax/Nebula09/releases/latest instead, or write * where a file's name has the number.`]
      : [];
  });
}

// --- The programs ---

function runNode(args, { advice, onlyFrom = '' }) {
  const run = spawnSync(process.execPath, args, { cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  if (run.status === 0) return [];
  const output = stripVTControlCharacters(`${run.stdout ?? ''}${run.stderr ?? ''}${run.error ?? ''}`).trim();
  return [output.slice(Math.max(0, output.indexOf(onlyFrom))), advice];
}

function runPackage(file, args, options) {
  const program = path.join('node_modules', file);
  if (!existsSync(path.join(root, program))) return [`${program} is not there. Run npm install, then npm run check again.`];
  return runNode([program, ...args], options);
}

const lint = () => runPackage('eslint/bin/eslint.js', ['.'], {
  advice: 'What to do: mend each line that is named above. Remove what nothing uses, correct a name that does not exist, and write a short reason inside a catch that ignores an error. If the code is right and the rule is wrong, turn that one rule off for that one line, with the reason beside it.',
});

const tests = () => runNode(['--test', '--test-reporter=spec'], {
  onlyFrom: '✖ failing tests:',
  advice: 'What to do: the name of each failing test says what must be true. Correct the code so that it is true again. Change a test only when the owner wants something else to be true now.',
});

const build = () => runPackage('vite/bin/vite.js', ['build'], {
  advice: 'What to do: the page cannot be built, so nothing can be published. The error above names the file and the line to correct.',
});

// --- Run every check ---

const CHECKS = [
  ['The linter finds no mistake', lint],
  ['Every picture and every sound is made in code', picturesAndSounds],
  ['server.js needs nothing but Node', serverImports],
  ['The code is plain JavaScript', typescriptFiles],
  ['The app has no new package', shippedPackages],
  ['Markdown is only in its four places', markdownPlaces],
  ['Every page in okf/ has a header and is in an index', knowledgePages],
  ['Every link in a Markdown file leads to a file', brokenLinks],
  ['AGENTS.md is short, and CLAUDE.md points to it', agentsFile],
  ['Every skill has a name and a description', skillHeaders],
  ['The README holds no version number', readmeVersion],
  ['The tests pass', tests],
  ['The page builds', build],
];

function problemsOf(check) {
  try {
    return check(listFiles());
  } catch (error) {
    return [`This check could not run: ${error.message}`];
  }
}

let failed = 0;
for (const [name, check] of CHECKS) {
  const problems = problemsOf(check);
  console.log(`${problems.length ? 'FAILED' : 'ok    '}  ${name}`);
  for (const problem of problems) console.log(`\n${problem.replace(/^(?=.)/gm, '        ')}\n`);
  if (problems.length) failed += 1;
}

console.log(failed
  ? `\n${failed} of ${CHECKS.length} checks failed. Do what is written under each one, then run npm run check again.`
  : `\nAll ${CHECKS.length} checks passed.`);
process.exitCode = failed ? 1 : 0;
