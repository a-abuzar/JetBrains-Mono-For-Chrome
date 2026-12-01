import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const ROOT = path.resolve(import.meta.dirname, '..');
const DIST_DIR = path.join(ROOT, 'dist');
const UNPACKED_DIR = path.join(DIST_DIR, 'unpacked');

const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'manifest.json'), 'utf8'));
const zipName = `jetbrains-mono-for-chrome-v${manifest.version}.zip`;
const zipPath = path.join(DIST_DIR, zipName);

const INCLUDE_PATHS = [
  'manifest.json',
  'LICENSE',
  'assets',
  'src'
];

function copyRecursive(src, dest) {
  const stat = fs.statSync(src);
  if (stat.isDirectory()) {
    fs.mkdirSync(dest, { recursive: true });
    for (const entry of fs.readdirSync(src)) {
      copyRecursive(path.join(src, entry), path.join(dest, entry));
    }
  } else {
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(src, dest);
  }
}

// Run manifest validation before packaging
execFileSync(process.execPath, [path.join(ROOT, 'scripts', 'validate-manifest.mjs')], {
  stdio: 'inherit'
});

fs.rmSync(DIST_DIR, { recursive: true, force: true });
fs.mkdirSync(UNPACKED_DIR, { recursive: true });

for (const rel of INCLUDE_PATHS) {
  copyRecursive(path.join(ROOT, rel), path.join(UNPACKED_DIR, rel));
}

// Use Python zipfile so archive entries always use POSIX '/' separators with manifest.json at root
const pyScript = `
import os, sys, zipfile
src_dir, out_zip = sys.argv[1], sys.argv[2]
with zipfile.ZipFile(out_zip, 'w', compression=zipfile.ZIP_DEFLATED, compresslevel=9) as zf:
    for root, _, files in os.walk(src_dir):
        for fname in sorted(files):
            full = os.path.join(root, fname)
            rel = os.path.relpath(full, src_dir).replace('\\\\', '/')
            zf.write(full, rel)
with zipfile.ZipFile(out_zip, 'r') as zf:
    names = zf.namelist()
    assert 'manifest.json' in names, 'manifest.json must be at ZIP root'
    print(f'Packaged {len(names)} files into {out_zip}')
`;

const pythonCmd = process.platform === 'win32' ? 'python' : 'python3';
execFileSync(pythonCmd, ['-c', pyScript, UNPACKED_DIR, zipPath], { stdio: 'inherit' });
const sizeKb = (fs.statSync(zipPath).size / 1024).toFixed(1);
console.log(`Chrome Web Store ZIP ready: dist/${zipName} (${sizeKb} KB)`);
