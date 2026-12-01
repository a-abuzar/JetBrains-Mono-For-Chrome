import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const core = require('../src/shared/jbm-core.js');

test('normalizeHost parses URLs, ports, paths, and wildcards cleanly', () => {
  assert.equal(core.normalizeHost('https://GitHub.com/owner/repo?tab=1'), 'github.com');
  assert.equal(core.normalizeHost('  localhost:3000/app  '), 'localhost');
  assert.equal(core.normalizeHost('*.Internal.DEV'), '*.internal.dev');
  assert.equal(core.normalizeHost('invalid host!'), '');
  assert.equal(core.normalizeHost('bad..domain.com'), '');
  assert.equal(core.normalizeHost(''), '');
});

test('matchesHostPattern handles exact domains and subdomain wildcards', () => {
  assert.equal(core.matchesHostPattern('github.com', 'github.com'), true);
  assert.equal(core.matchesHostPattern('gist.github.com', 'github.com'), false);
  assert.equal(core.matchesHostPattern('gist.github.com', '*.github.com'), true);
  assert.equal(core.matchesHostPattern('github.com', '*.github.com'), true);
  assert.equal(core.matchesHostPattern('notgithub.com', '*.github.com'), false);
});

test('isSiteActive respects global toggle, exclude mode, and include mode', () => {
  assert.equal(core.isSiteActive('github.com', { enabled: false }), false);
  assert.equal(core.isSiteActive('github.com', { enabled: true, siteMode: 'exclude', siteList: [] }), true);
  assert.equal(core.isSiteActive('github.com', { enabled: true, siteMode: 'exclude', siteList: ['github.com'] }), false);
  assert.equal(core.isSiteActive('gist.github.com', { enabled: true, siteMode: 'exclude', siteList: ['*.github.com'] }), false);

  assert.equal(core.isSiteActive('github.com', { enabled: true, siteMode: 'include', siteList: [] }), false);
  assert.equal(core.isSiteActive('github.com', { enabled: true, siteMode: 'include', siteList: ['github.com'] }), true);
});

test('isMonospaceFontStack detects monospace stacks and rejects prose/icon/math fonts', () => {
  assert.equal(core.isMonospaceFontStack('monospace'), true);
  assert.equal(core.isMonospaceFontStack('ui-monospace, SFMono-Regular, Menlo, Consolas, monospace'), true);
  assert.equal(core.isMonospaceFontStack('"Fira Code", "Courier New"'), true);
  assert.equal(core.isMonospaceFontStack('"Source Code Pro"'), true);

  assert.equal(core.isMonospaceFontStack('Inter, -apple-system, sans-serif'), false);
  assert.equal(core.isMonospaceFontStack('Georgia, serif'), false);
  assert.equal(core.isMonospaceFontStack('codicon'), false);
  assert.equal(core.isMonospaceFontStack('"Font Awesome 6 Free", monospace'), false);
  assert.equal(core.isMonospaceFontStack('KaTeX_Main, Times New Roman, serif'), false);
  assert.equal(core.isMonospaceFontStack('"Material Symbols Outlined"'), false);
});

test('startsWithJetBrainsMono accurately checks first font family', () => {
  assert.equal(core.startsWithJetBrainsMono('"JetBrains Mono", ui-monospace, monospace'), true);
  assert.equal(core.startsWithJetBrainsMono('JetBrains Mono'), true);
  assert.equal(core.startsWithJetBrainsMono('Consolas, "JetBrains Mono", monospace'), false);
});

test('sanitizeCustomSelectors filters unsafe strings and duplicates', () => {
  const result = core.sanitizeCustomSelectors([
    ' .code-block ',
    '.code-block',
    '[data-editor="true"]',
    'bad { color: red }',
    '<script>',
    '   '
  ]);
  assert.deepEqual(result, ['.code-block', '[data-editor="true"]']);
});

test('normalizeSettings enforces valid enums and builds OpenType features', () => {
  const normalized = core.normalizeSettings({
    enabled: true,
    ligatures: false,
    slashedZero: true,
    classicConstruction: true,
    fontWeight: '999',
    siteMode: 'bogus',
    siteList: ['https://Example.COM/path', 'example.com']
  });

  assert.equal(normalized.fontWeight, 'auto');
  assert.equal(normalized.siteMode, 'exclude');
  assert.deepEqual(normalized.siteList, ['example.com']);
  assert.equal(
    core.buildFontFeatureSettings(normalized),
    '"calt" 0, "liga" 0, "zero" 1, "ss01" 1'
  );
});
