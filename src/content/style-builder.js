(function initJBMStyleBuilder(root) {
  'use strict';

  const core = root.JBMCore;
  if (!core) {
    throw new Error('JBMCore must be loaded before JBMStyleBuilder.');
  }

  const MONO_CSS_VARIABLES = Object.freeze([
    '--font-mono',
    '--default-mono-font-family',
    '--tw-font-mono',
    '--bs-font-monospace',
    '--fontStack-monospace',
    '--fontStack-code',
    '--code-font',
    '--code-font-family',
    '--mono-font',
    '--font-monospace',
    '--font-family-mono',
    '--font-family-monospace',
    '--ifm-font-family-monospace',
    '--vp-font-family-mono',
    '--nextra-font-mono',
    '--shiki-font-family',
    '--sl-font-mono',
    '--md-code-font',
    '--vscode-editor-font-family',
    '--monaco-monospace-font'
  ]);

  const ICON_EXCLUDE_PSEUDO =
    ':not(.codicon, .fa, .fas, .far, .fab, .fal, .fad, .fa-solid, .fa-regular, .fa-brands, .material-icons, .material-icons-outlined, .material-icons-round, .material-symbols-outlined, .material-symbols-rounded, .material-symbols-sharp, .glyphicon, .octicon, .icomoon, .bi, .katex, .MathJax, [data-icon])';

  function buildSelectors(customSelectors, isShadow) {
    const scope = isShadow ? ':host' : 'html:root';
    const selectors = [
      `${scope} :is(code, pre, kbd, samp, tt)${ICON_EXCLUDE_PSEUDO}`,
      `${scope} :is(pre[class*="language-"], code[class*="language-"], .hljs, .prism-code, .shiki)${ICON_EXCLUDE_PSEUDO}`,
      `${scope} :is(.blob-code, .blob-code-inner, .react-code-lines, .react-file-line)${ICON_EXCLUDE_PSEUDO}`,
      `${scope} :is(.monaco-editor, .monaco-editor .view-lines, .monaco-editor .view-line, .monaco-editor .inputarea, .cm-editor, .cm-editor .cm-scroller, .cm-editor .cm-content, .cm-editor .cm-line, .CodeMirror, .CodeMirror-lines, .CodeMirror-measure, .ace_editor, .ace_content, .ace_text-input, .xterm, .xterm-rows, .xterm-char-measure-element)${ICON_EXCLUDE_PSEUDO}`,
      `${scope} [data-jbm-mono="1"]${ICON_EXCLUDE_PSEUDO}`
    ];

    if (!isShadow) {
      // Monaco's DomCharWidthReader mounts a temporary off-screen probe container directly on document.body
      selectors.push(
        'html:root div[style*="-50000px"][style*="50000px"]',
        'html:root div[style*="-50000px"][style*="50000px"] :is(div, span)'
      );
    }

    for (const sel of customSelectors) {
      selectors.push(`${scope} ${sel}`);
    }
    return selectors;
  }

  function buildExtensionStylesheet(settings, fontFaceCss, options = {}) {
    const isShadow = Boolean(options && options.isShadow);
    const cfg = core.normalizeSettings(settings);
    const fontStack = `"${core.FONT_FAMILY_NAME}", ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace`;
    const featureSettings = core.buildFontFeatureSettings(cfg);
    const ligaturesValue = cfg.ligatures ? 'contextual common-ligatures' : 'none';
    const scope = isShadow ? ':host' : 'html:root';

    const varOverrides = MONO_CSS_VARIABLES
      .map((name) => `  ${name}: ${fontStack} !important;`)
      .join('\n');

    const selectors = buildSelectors(cfg.customSelectors, isShadow);

    const rulesBlock = [
      `${selectors.join(',\n')} {`,
      `  font-family: ${fontStack} !important;`,
      `  font-variant-ligatures: ${ligaturesValue} !important;`,
      `  font-feature-settings: ${featureSettings} !important;`,
      '}'
    ].join('\n');

    let weightBlock = '';
    if (cfg.fontWeight !== 'auto') {
      const weightSelectors = selectors.map((sel) => `${sel}:not([style*="bold"], [style*="bold"] *)`);
      weightBlock = [
        `${weightSelectors.join(',\n')} {`,
        `  font-weight: ${cfg.fontWeight} !important;`,
        '}'
      ].join('\n');
    }

    // Keep child code tokens inheriting JetBrains Mono ligatures cleanly without overriding icon fonts
    const tokenFeatureBlock = [
      `${scope} :is(pre, code, .hljs, .prism-code, .shiki, .cm-line, .view-line, [data-jbm-mono="1"]) :is(span, a)${ICON_EXCLUDE_PSEUDO} {`,
      `  font-variant-ligatures: ${ligaturesValue};`,
      `  font-feature-settings: ${featureSettings};`,
      '}'
    ].join('\n');

    return [
      fontFaceCss || '',
      `${isShadow ? ':host' : ':root'} {`,
      varOverrides,
      '}',
      rulesBlock,
      weightBlock,
      tokenFeatureBlock
    ].filter(Boolean).join('\n\n');
  }

  const api = {
    MONO_CSS_VARIABLES,
    ICON_EXCLUDE_PSEUDO,
    buildSelectors,
    buildExtensionStylesheet
  };

  root.JBMStyleBuilder = api;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
