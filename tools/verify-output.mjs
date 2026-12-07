// Run: node --experimental-vm-modules tools/verify-output.mjs <output> [second-output]
// Local published-contract checks; the competition's own check remains separate.
import { readFileSync, readdirSync, lstatSync } from 'node:fs';
import { resolve, dirname, posix } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { SourceTextModule } from 'node:vm';
import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { buildDossier, readGameTree, htmlFacts } from '../vendor/makefun-game.ts';

const repo = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const output = resolve(process.argv[2] || 'out');
const second = process.argv[3] && resolve(process.argv[3]);
const caps = { text_max_bytes: 163840, screenshots: { max: 4, max_bytes: 262144 }, game_max_files: 993, game_max_bytes: 50331648, game_path_max_bytes: 1000 };
const sha = data => createHash('sha256').update(data).digest('hex');

function tree(root, prefix = '') {
  return readdirSync(resolve(root, prefix)).sort().flatMap(name => {
    const path = prefix ? prefix + '/' + name : name, stat = lstatSync(resolve(root, path));
    assert(stat.isFile() || stat.isDirectory(), 'Plain files and directories only: ' + path);
    const entry = { path, directory: stat.isDirectory(), mode: stat.mode & 0o777, bytes: stat.isFile() ? stat.size : 0 };
    if (stat.isFile()) entry.sha256 = sha(readFileSync(resolve(root, path)));
    return [entry, ...(stat.isDirectory() ? tree(root, path) : [])];
  });
}

function dimensions(bytes) {
  assert.equal(bytes.readUInt16BE(0), 0xffd8); assert.equal(bytes.readUInt16BE(bytes.length - 2), 0xffd9);
  let position = 2;
  while (position < bytes.length - 2) {
    assert.equal(bytes[position++], 0xff);
    while (bytes[position] === 0xff) position++;
    const marker = bytes[position++];
    if ([0xc0, 0xc1, 0xc2].includes(marker)) return { width: bytes.readUInt16BE(position + 5), height: bytes.readUInt16BE(position + 3) };
    if (marker === 0xda || marker === 0xd9) break;
    position += bytes.readUInt16BE(position);
  }
  throw new Error('JPEG frame header missing');
}

const game = readGameTree(resolve(output, 'game'), caps);
const sourceBytes = game.files.filter(f => f.cls === 'source').reduce((sum, f) => sum + f.bytes, 0);
assert(sourceBytes < caps.text_max_bytes);
const refs = [], visited = new Set(), parsed = [];
function checkReference(ref, importer) {
  if (ref.startsWith('data:')) { refs.push({ importer, ref: 'data:' }); return null; }
  assert(!/^[a-z][a-z\d+.-]*:|^\/\//i.test(ref), 'Local reference required: ' + ref);
  const clean = ref.split(/[?#]/)[0];
  const target = clean.startsWith('/') ? clean.slice(1) : posix.normalize(posix.join(posix.dirname(importer), clean));
  assert(target !== '..' && !target.startsWith('../'), 'Reference cannot escape game/');
  assert(lstatSync(resolve(output, 'game', target)).isFile(), 'Reference exists: ' + target);
  refs.push({ importer, ref, target }); return target;
}
function visit(path) {
  if (!path || visited.has(path) || !/\.m?js$/.test(path)) return;
  visited.add(path);
  const source = readFileSync(resolve(output, 'game', path), 'utf8');
  const module = new SourceTextModule(source, { identifier: path }); parsed.push(path);
  for (const dependency of module.dependencySpecifiers) {
    assert(dependency.startsWith('./') || dependency.startsWith('../'), 'Relative ES module import');
    visit(checkReference(dependency, path));
  }
  for (const dynamic of source.matchAll(/\bimport\s*\(\s*['"]([^'"]+)['"]/g)) visit(checkReference(dynamic[1], path));
  assert(!/https?:|\bfetch\s*\(|\bXMLHttpRequest\b|\bWebSocket\b|\bWorker\s*\(/.test(source), 'No runtime network loaders');
}
const facts = htmlFacts(readFileSync(resolve(output, 'game/index.html'), 'utf8'));
for (const link of facts.links) checkReference(link.href, 'index.html');
for (const resource of facts.resources) checkReference(resource.src, 'index.html');
for (const script of facts.scripts) { assert.equal(script.type, 'module'); visit(checkReference(script.src, 'index.html')); }
for (const f of game.files.filter(f => /\.m?js$/.test(f.path))) assert(visited.has(f.path), 'Every shipped JS module is reachable: ' + f.path);
const css = readFileSync(resolve(output, 'game/style.css'), 'utf8');
for (const url of css.matchAll(/url\(\s*['"]?([^'"\s)]+)/g)) checkReference(url[1], 'style.css');
const screenshots = readdirSync(resolve(output, 'screenshots')).sort().map(name => {
  assert(/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name));
  assert(lstatSync(resolve(output, 'screenshots', name)).isFile());
  const bytes = readFileSync(resolve(output, 'screenshots', name)), size = dimensions(bytes);
  assert(bytes.length <= 262144); assert(Math.max(size.width, size.height) <= 1280); assert(Math.min(size.width, size.height) >= 480);
  assert.deepEqual(size, { width: 1280, height: 720 });
  assert(bytes.equals(readFileSync(resolve(repo, 'screenshots', name))), 'Hand-in screenshots equal committed-source captures');
  return { name, bytes: bytes.length, ...size, sha256: sha(bytes) };
});
assert(screenshots.length >= 3 && screenshots.length <= 4);
const dossier = readFileSync(resolve(output, 'dossier.json'));
assert(dossier.equals(Buffer.from(buildDossier(output, caps)))); assert(dossier.length <= 1572864);
const document = JSON.parse(dossier);
assert(Buffer.byteLength(document.text) <= 163840); assert.equal(document.images.length, screenshots.length);
const libraryHash = sha(readFileSync(resolve(repo, 'vendor/makefun-game.ts')));
assert.equal(libraryHash, 'dc67187521b24025ff952f8c231485a6eb92d6d71d29edd2a08154ffb4376129');
assert(readFileSync(resolve(repo, 'LICENSE'), 'utf8').startsWith('MIT License'));
const readme = readFileSync(resolve(repo, 'README.md'), 'utf8');
const slug = 'best-soccer-game-20261207-1600', id = 'katsumitasachiko-afk/soccer-game-20261207';
for (const suffix of [slug + '.svg', `${slug}/${id}/rank.svg`, `${slug}/${id}/reward.svg`]) assert(readme.includes(`https://make.fun/badge/${suffix}`));
assert.equal((readme.match(/https:\/\/make\.fun\/badge\//g) || []).length, 3);
const manifest = tree(output);
for (const entry of manifest) assert.equal(entry.mode, entry.directory ? 0o755 : 0o644, 'Normalized file/directory mode');
assert.deepEqual(readdirSync(output).sort(), ['dossier.json', 'game', 'screenshots']);
assert(manifest.length <= 1000); assert(manifest.reduce((sum, e) => sum + e.bytes, 0) <= 67108864);
let diff = null;
if (second) {
  assert.deepEqual(manifest, tree(second), 'Recursive output bytes, paths and modes');
  const run = spawnSync('diff', ['-r', output, second], { encoding: 'utf8' });
  assert.equal(run.status, 0, run.stdout + run.stderr); diff = { exitCode: run.status, stdout: run.stdout, stderr: run.stderr, identicalBytesAndModes: true };
}
console.log(JSON.stringify({ passed: true, gameFiles: game.files.length, gameEntries: game.count, gameBytes: game.totalBytes, sourceBytes, longestPathBytes: Math.max(...game.files.map(f => Buffer.byteLength(f.path))), screenshots, dossierBytes: dossier.length, dossierTextBytes: Buffer.byteLength(document.text), canonicalDossierMatches: true, libraryHash, references: refs.length, parsedModules: parsed, readmeBadges: 3, license: 'MIT', outputEntries: manifest.length, outputBytes: manifest.reduce((sum, e) => sum + e.bytes, 0), diff }, null, 2));
