// The hand-in is a pure copy of this repository's playable files and browser renders.
import * as fs from 'node:fs';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = path.dirname(fileURLToPath(import.meta.url));
const output = path.resolve(process.env.MAKEFUN_OUTPUT_DIR || '/output');
const caps = {
  text_max_bytes: 163840, screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993, game_max_bytes: 50331648, game_path_max_bytes: 1000,
};

function copyPlainTree(from: string, into: string): void {
  fs.mkdirSync(into, { recursive: true, mode: 0o755 });
  fs.chmodSync(into, 0o755);
  for (const entry of fs.readdirSync(from).sort()) {
    const source = path.join(from, entry), target = path.join(into, entry);
    const info = fs.lstatSync(source);
    if (info.isDirectory()) copyPlainTree(source, target);
    else if (info.isFile()) {
      fs.writeFileSync(target, fs.readFileSync(source), { mode: 0o644 });
      fs.chmodSync(target, 0o644);
    } else throw new Error('Only plain files may ship: ' + source);
  }
}

for (const input of ['game', 'screenshots', 'vendor']) {
  const protectedPath = path.join(here, input);
  if (output === protectedPath || output.startsWith(protectedPath + path.sep)) {
    throw new Error('The output directory must be outside the input trees.');
  }
}
if (output === here || here.startsWith(output + path.sep)) throw new Error('Output must not contain the repository.');
const images = fs.readdirSync(path.join(here, 'screenshots')).filter(name => !name.startsWith('.'));
if (images.length < 3 || images.length > 4) throw new Error('Provide three or four browser screenshots.');
fs.mkdirSync(output, { recursive: true, mode: 0o755 });
// /output can be a mount point owned by the grader, while its contents are writable.
try { fs.chmodSync(output, 0o755); }
catch (error) { if (!['EPERM', 'EACCES'].includes((error as NodeJS.ErrnoException).code || '')) throw error; }
// A hand-in owns these two generated trees. Replace them so a renamed or
// removed capture cannot survive from an earlier successful local run.
for (const tree of ['game', 'screenshots']) {
  fs.rmSync(path.join(output, tree), { recursive: true, force: true });
}
copyPlainTree(path.join(here, 'game'), path.join(output, 'game'));
copyPlainTree(path.join(here, 'screenshots'), path.join(output, 'screenshots'));
const canonical = buildDossier(output, caps);
if (canonical.byteLength > 1572864) throw new Error('Dossier exceeds 1.5 MiB.');
fs.writeFileSync(path.join(output, 'dossier.json'), canonical, { mode: 0o644 });
fs.chmodSync(path.join(output, 'dossier.json'), 0o644);
console.log('ROOFLIGHT RALLY: static game, screenshots and canonical dossier written.');
