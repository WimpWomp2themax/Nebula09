/*
 * Builds release/nebula09_<version>_all.deb — a Debian/Ubuntu package.
 *
 *   npm run build:deb
 *
 * The package installs the built game under /opt/nebula09, adds a
 * `nebula09` command, and registers a desktop entry with the galaxy icon.
 */

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const dist = path.join(root, 'dist');
const release = path.join(root, 'release');
const workspace = path.join(root, 'build', 'deb');
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const version = pkg.version;
const packageName = 'nebula09';
const stage = path.join(workspace, `${packageName}_${version}_all`);
const debFile = path.join(release, `${packageName}_${version}_all.deb`);

function run(command, args, options = {}) {
  const result = spawnSync(command, args, { stdio: 'inherit', cwd: root, ...options });
  if (result.status !== 0) {
    console.error(`\nFailed: ${command} ${args.join(' ')}`);
    process.exit(result.status ?? 1);
  }
}

function copyTree(from, to) {
  fs.mkdirSync(to, { recursive: true });
  for (const name of fs.readdirSync(from)) {
    const source = path.join(from, name);
    const target = path.join(to, name);
    const info = fs.statSync(source);
    if (info.isDirectory()) copyTree(source, target);
    else fs.copyFileSync(source, target);
  }
}

function write(file, contents, mode = 0o644) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, contents);
  fs.chmodSync(file, mode);
}

function installedSize(dir) {
  let bytes = 0;
  for (const entry of fs.readdirSync(dir, { recursive: true, withFileTypes: true })) {
    if (entry.isFile()) bytes += fs.statSync(path.join(entry.parentPath ?? entry.path, entry.name)).size;
  }
  return Math.ceil(bytes / 1024);
}

if (!fs.existsSync(path.join(dist, 'index.html'))) {
  console.error('dist/ is missing. Run `npm run build` first.');
  process.exit(1);
}

console.log('\nBuilding NEBULA 09 for Debian/Ubuntu…\n');

// Fresh icon (also needed by the Windows build).
run(process.execPath, [path.join(here, 'make-icon.cjs')]);

fs.rmSync(stage, { recursive: true, force: true });
fs.mkdirSync(path.join(release), { recursive: true });

// The game itself.
copyTree(dist, path.join(stage, 'opt', packageName, 'dist'));
write(
  path.join(stage, 'opt', packageName, 'launch.py'),
  fs
    .readFileSync(path.join(here, 'launch.py'), 'utf8')
    .replaceAll('__NEBULA_VERSION__', version)
    .replaceAll('__NEBULA_REPO__', 'WimpWomp2themax/Nebula09'),
  0o755,
);

// `nebula09` command.
write(
  path.join(stage, 'usr', 'bin', packageName),
  '#!/bin/sh\nexec python3 /opt/nebula09/launch.py "$@"\n',
  0o755,
);

// Desktop entry.
write(
  path.join(stage, 'usr', 'share', 'applications', `${packageName}.desktop`),
  `[Desktop Entry]
Type=Application
Name=NEBULA 09
GenericName=Interactive Galaxy
Comment=An interactive galaxy you can poke
Exec=${packageName}
Icon=${packageName}
Terminal=true
Categories=Game;ArcadeGame;
Keywords=galaxy;space;nebula;stars;threejs;
StartupNotify=true
`,
);

// Icon.
const iconSource = path.join(here, 'nebula.png');
if (!fs.existsSync(iconSource)) {
  console.error('desktop/nebula.png is missing.');
  process.exit(1);
}
write(
  path.join(stage, 'usr', 'share', 'icons', 'hicolor', '256x256', 'apps', `${packageName}.png`),
  fs.readFileSync(iconSource),
);

// Package metadata.
const size = installedSize(stage);
write(
  path.join(stage, 'DEBIAN', 'control'),
  `Package: ${packageName}
Version: ${version}
Architecture: all
Maintainer: NEBULA 09 <noreply@example.com>
Installed-Size: ${size}
Depends: python3, xdg-utils
Section: games
Priority: optional
Homepage: https://github.com/WimpWomp2themax/Nebula09
Description: interactive 3D galaxy you can poke
 NEBULA 09 is a procedurally generated spiral galaxy built with three.js.
 Spin it, recolor it, fire gravity waves, trigger a supernova, and fly a
 cinematic tour. Every star, glow, ring, and synth note is generated in
 code — no image or audio assets.
`,
);

write(
  path.join(stage, 'DEBIAN', 'postinst'),
  `#!/bin/sh
set -e
if command -v update-desktop-database >/dev/null 2>&1; then
  update-desktop-database -q /usr/share/applications || true
fi
if command -v gtk-update-icon-cache >/dev/null 2>&1; then
  gtk-update-icon-cache -q /usr/share/icons/hicolor || true
fi
exit 0
`,
  0o755,
);

run('dpkg-deb', ['--build', '--root-owner-group', stage, debFile]);

const outputSize = fs.statSync(debFile).size;
console.log(`\nDone: ${debFile} (${(outputSize / 1024 / 1024).toFixed(1)} MB)\n`);
console.log('Install with: sudo apt install ./' + path.relative(root, debFile) + '\n');
