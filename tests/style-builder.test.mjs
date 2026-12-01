import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
require('../src/shared/jbm-core.js');
const fontRegistry = require('../src/content/font-registry.js');
const styleBuilder = require('../src/content/style-builder.js');

test('fontRegistry declares all 16 weights/styles and builds @font-face rules', () => {
  assert.equal(fontRegistry.FONT_FACES.length, 16);
  const css = fontRegistry.buildFontFaceCss((f) => `chrome-extension://id/${f}`);
  assert.match(css, /font-family: "JetBrains Mono";/);
  assert.match(css, /JetBrainsMono-Regular\.woff2/);
  assert.match(css, /JetBrainsMono-BoldItalic\.woff2/);
  assert.match(css, /font-display: swap;/);
});

test('buildExtensionStylesheet applies document vs shadow scoping cleanly', () => {
  const docCss = styleBuilder.buildExtensionStylesheet(
    { ligatures: true, slashedZero: true, fontWeight: '500', customSelectors: ['.term'] },
    '/* faces */',
    { isShadow: false }
  );

  assert.match(docCss, /^\/\* faces \*\//);
  assert.match(docCss, /:root \{/);
  assert.match(docCss, /--font-mono: "JetBrains Mono"/);
  assert.match(docCss, /html:root :is\(code, pre, kbd, samp, tt\)/);
  assert.match(docCss, /html:root \.term/);
  assert.match(docCss, /div\[style\*="-50000px"\]\[style\*="50000px"\]/);
  assert.match(docCss, /\.monaco-editor/);
  assert.match(docCss, /\.CodeMirror-measure/);
  assert.match(docCss, /\.cm-scroller/);
  assert.match(docCss, /\.ace_text-input/);
  assert.match(docCss, /:not\(\[style\*="bold"\], \[style\*="bold"\] \*\)/);
  assert.match(docCss, /font-weight: 500 !important;/);
  assert.match(docCss, /"calt" 1, "liga" 1, "zero" 1, "ss01" 0/);
  assert.match(docCss, /:not\(\.codicon/);

  const shadowCss = styleBuilder.buildExtensionStylesheet(
    { ligatures: false, fontWeight: 'auto' },
    '',
    { isShadow: true }
  );
  assert.match(shadowCss, /:host \{/);
  assert.match(shadowCss, /:host :is\(code, pre, kbd, samp, tt\)/);
  assert.doesNotMatch(shadowCss, /html:root/);
  assert.doesNotMatch(shadowCss, /font-weight:/);
  assert.match(shadowCss, /font-variant-ligatures: none !important;/);
});
