(function initJBMFontRegistry(root) {
  'use strict';

  const FONT_FACES = Object.freeze([
    { weight: 100, style: 'normal', file: 'assets/fonts/JetBrainsMono-Thin.woff2' },
    { weight: 100, style: 'italic', file: 'assets/fonts/JetBrainsMono-ThinItalic.woff2' },
    { weight: 200, style: 'normal', file: 'assets/fonts/JetBrainsMono-ExtraLight.woff2' },
    { weight: 200, style: 'italic', file: 'assets/fonts/JetBrainsMono-ExtraLightItalic.woff2' },
    { weight: 300, style: 'normal', file: 'assets/fonts/JetBrainsMono-Light.woff2' },
    { weight: 300, style: 'italic', file: 'assets/fonts/JetBrainsMono-LightItalic.woff2' },
    { weight: 400, style: 'normal', file: 'assets/fonts/JetBrainsMono-Regular.woff2' },
    { weight: 400, style: 'italic', file: 'assets/fonts/JetBrainsMono-Italic.woff2' },
    { weight: 500, style: 'normal', file: 'assets/fonts/JetBrainsMono-Medium.woff2' },
    { weight: 500, style: 'italic', file: 'assets/fonts/JetBrainsMono-MediumItalic.woff2' },
    { weight: 600, style: 'normal', file: 'assets/fonts/JetBrainsMono-SemiBold.woff2' },
    { weight: 600, style: 'italic', file: 'assets/fonts/JetBrainsMono-SemiBoldItalic.woff2' },
    { weight: 700, style: 'normal', file: 'assets/fonts/JetBrainsMono-Bold.woff2' },
    { weight: 700, style: 'italic', file: 'assets/fonts/JetBrainsMono-BoldItalic.woff2' },
    { weight: 800, style: 'normal', file: 'assets/fonts/JetBrainsMono-ExtraBold.woff2' },
    { weight: 800, style: 'italic', file: 'assets/fonts/JetBrainsMono-ExtraBoldItalic.woff2' }
  ]);

  function buildFontFaceCss(resolveUrl) {
    return FONT_FACES.map((face) => {
      const url = resolveUrl(face.file);
      return [
        '@font-face {',
        '  font-family: "JetBrains Mono";',
        `  src: url("${url}") format("woff2");`,
        `  font-weight: ${face.weight};`,
        `  font-style: ${face.style};`,
        '  font-display: swap;',
        '}'
      ].join('\n');
    }).join('\n');
  }

  function resolveExtensionUrl(file) {
    if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.getURL) {
      return chrome.runtime.getURL(file);
    }
    return `../../${file}`;
  }

  function attachDocumentFonts(doc = document) {
    try {
      const sheet = new CSSStyleSheet();
      sheet.replaceSync(buildFontFaceCss(resolveExtensionUrl));
      doc.adoptedStyleSheets = [...doc.adoptedStyleSheets, sheet];
      return true;
    } catch {
      return false;
    }
  }

  const api = {
    FONT_FACES,
    buildFontFaceCss,
    resolveExtensionUrl,
    attachDocumentFonts
  };

  root.JBMFontRegistry = api;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
