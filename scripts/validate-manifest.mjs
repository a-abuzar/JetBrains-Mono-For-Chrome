import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const manifestPath = path.join(root, 'manifest.json');
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

const errors = [];

function assert(cond, msg) {
  if (!cond) errors.push(msg);
}

function readPngDimensions(filePath) {
  const buf = fs.readFileSync(filePath);
  const pngSig = '89504e470d0a1a0a';
  if (buf.subarray(0, 8).toString('hex') !== pngSig) {
    throw new Error(`Not a valid PNG: ${filePath}`);
  }
  return {
    width: buf.readUInt32BE(16),
    height: buf.readUInt32BE(20)
  };
}

assert(manifest.manifest_version === 3, 'manifest_version must be numeric 3');
assert(typeof manifest.name === 'string' && manifest.name.length > 0 && manifest.name.length <= 45,
  'name must be 1..45 chars');
assert(typeof manifest.version === 'string' && /^\d+(\.\d+){0,3}$/.test(manifest.version),
  'version must follow Chrome dotted integer format');
assert(typeof manifest.description === 'string' && manifest.description.length > 0 && manifest.description.length <= 132,
  'description must be 1..132 chars for Chrome Web Store');

// Permissions hygiene
const forbiddenPerms = new Set(['tabs', 'history', 'bookmarks', 'cookies', 'webRequest', 'webRequestBlocking']);
for (const perm of manifest.permissions || []) {
  assert(!forbiddenPerms.has(perm), `Unnecessary sensitive permission detected: ${perm}`);
}

// Check icons and dimensions
for (const [sizeStr, relPath] of Object.entries(manifest.icons || {})) {
  const abs = path.join(root, relPath);
  assert(fs.existsSync(abs), `Missing icon file: ${relPath}`);
  if (fs.existsSync(abs)) {
    const expected = Number(sizeStr);
    const dims = readPngDimensions(abs);
    assert(dims.width === expected && dims.height === expected,
      `Icon ${relPath} dimensions ${dims.width}x${dims.height} != ${expected}x${expected}`);
  }
}

for (const [sizeStr, relPath] of Object.entries(manifest.action?.default_icon || {})) {
  const abs = path.join(root, relPath);
  assert(fs.existsSync(abs), `Missing action icon file: ${relPath}`);
}

const singleFiles = [
  manifest.action?.default_popup,
  manifest.options_ui?.page,
  manifest.background?.service_worker
].filter(Boolean);

for (const rel of singleFiles) {
  assert(fs.existsSync(path.join(root, rel)), `Missing referenced file: ${rel}`);
}

for (const cs of manifest.content_scripts || []) {
  for (const jsFile of cs.js || []) {
    assert(fs.existsSync(path.join(root, jsFile)), `Missing content script: ${jsFile}`);
  }
  for (const cssFile of cs.css || []) {
    assert(fs.existsSync(path.join(root, cssFile)), `Missing content CSS: ${cssFile}`);
  }
}

// Verify WOFF2 fonts exist
const fontDir = path.join(root, 'assets', 'fonts');
const woff2Files = fs.existsSync(fontDir)
  ? fs.readdirSync(fontDir).filter((f) => f.endsWith('.woff2'))
  : [];
assert(woff2Files.length === 16, `Expected 16 WOFF2 font files, found ${woff2Files.length}`);
assert(fs.existsSync(path.join(fontDir, 'OFL.txt')), 'Missing OFL.txt font license notice');

if (errors.length > 0) {
  console.error('Manifest validation failed:\n' + errors.map((e) => `  - ${e}`).join('\n'));
  process.exit(1);
}

console.log(`Manifest v${manifest.version} validated cleanly (${woff2Files.length} WOFF2 fonts, ${Object.keys(manifest.icons).length} icons).`);
