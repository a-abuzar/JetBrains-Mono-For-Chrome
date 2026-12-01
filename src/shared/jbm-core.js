(function initJBMCore(root) {
  'use strict';

  const FONT_FAMILY_NAME = 'JetBrains Mono';

  const DEFAULT_SETTINGS = Object.freeze({
    enabled: true,
    ligatures: true,
    slashedZero: false,
    classicConstruction: false,
    fontWeight: 'auto',
    forceMonospaceElements: true,
    siteMode: 'exclude',
    siteList: [],
    customSelectors: []
  });

  const ALLOWED_WEIGHTS = new Set(['auto', '300', '400', '500', '600']);
  const ALLOWED_SITE_MODES = new Set(['exclude', 'include']);

  const KNOWN_MONO_FAMILIES = [
    'monospace',
    'ui-monospace',
    'sfmono-regular',
    'sf mono',
    'menlo',
    'monaco',
    'consolas',
    'courier',
    'courier new',
    'lucida console',
    'liberation mono',
    'dejavu sans mono',
    'ubuntu mono',
    'droid sans mono',
    'noto sans mono',
    'fira code',
    'fira mono',
    'source code pro',
    'roboto mono',
    'ibm plex mono',
    'cascadia code',
    'cascadia mono',
    'hack',
    'inconsolata',
    'iosevka',
    'victor mono',
    'geist mono',
    'berkeley mono',
    'space mono',
    'overpass mono',
    'anonymous pro',
    'pt mono',
    'andale mono',
    'jetbrains mono',
    'jetbrainsmono',
    'meslo',
    'dank mono',
    'operator mono',
    'monaspace'
  ];

  const ICON_OR_MATH_FAMILY_HINTS = [
    'codicon',
    'fontawesome',
    'font awesome',
    'material icons',
    'material symbols',
    'octicon',
    'glyphicon',
    'icomoon',
    'ionicons',
    'feather',
    'lucide',
    'katex',
    'mathjax',
    'mjx',
    'segoe fluent',
    'segoe mdl2',
    'bootstrap-icons',
    'remixicon',
    'tabler-icons',
    'dashicons',
    'typicons',
    'weathericons',
    'emoji',
    'symbola'
  ];

  const EXCLUDED_TAG_NAMES = new Set([
    'SVG', 'PATH', 'CIRCLE', 'RECT', 'LINE', 'POLYGON', 'POLYLINE', 'G', 'USE',
    'DEFS', 'SYMBOL', 'IMG', 'VIDEO', 'AUDIO', 'CANVAS', 'PICTURE', 'SOURCE',
    'IFRAME', 'SCRIPT', 'STYLE', 'NOSCRIPT', 'LINK', 'META', 'TITLE', 'HEAD',
    'BR', 'HR', 'MJX-CONTAINER'
  ]);

  const EXCLUDED_CLASS_RE = /\b(?:codicon|fa|fas|far|fab|fal|fad|fa-solid|fa-regular|fa-brands|material-icons|material-icons-outlined|material-icons-round|material-symbols-outlined|material-symbols-rounded|material-symbols-sharp|glyphicon|octicon|icomoon|katex|MathJax|mjx-chtml|bi)\b/i;

  function normalizeHost(input) {
    if (typeof input !== 'string') return '';
    let value = input.trim().toLowerCase();
    if (!value) return '';

    value = value.replace(/^[a-z][a-z0-9+.-]*:\/\//i, '');
    value = value.split('/')[0].split('?')[0].split('#')[0];
    value = value.replace(/:\d+$/, '');
    value = value.replace(/^\.+|\.+$/g, '');

    if (!value) return '';

    const wildcard = value.startsWith('*.');
    const bare = wildcard ? value.slice(2) : value;
    if (!bare || !/^[a-z0-9.-]+$/.test(bare) || bare.includes('..')) {
      return '';
    }
    return wildcard ? `*.${bare}` : bare;
  }

  function matchesHostPattern(hostname, pattern) {
    const host = normalizeHost(hostname);
    const pat = normalizeHost(pattern);
    if (!host || !pat) return false;

    if (pat.startsWith('*.')) {
      const domain = pat.slice(2);
      return host === domain || host.endsWith(`.${domain}`);
    }
    return host === pat;
  }

  function isSiteActive(hostname, settings) {
    const normalized = normalizeSettings(settings);
    if (!normalized.enabled) return false;

    const host = normalizeHost(hostname);
    if (!host) return true;

    const matched = normalized.siteList.some((entry) => matchesHostPattern(host, entry));
    return normalized.siteMode === 'include' ? matched : !matched;
  }

  function sanitizeCustomSelectors(rawSelectors) {
    const list = Array.isArray(rawSelectors)
      ? rawSelectors
      : typeof rawSelectors === 'string'
        ? rawSelectors.split(/[\n,]/)
        : [];

    const valid = [];
    const seen = new Set();

    for (const item of list) {
      if (typeof item !== 'string') continue;
      const trimmed = item.trim();
      if (!trimmed || trimmed.length > 200) continue;
      if (/[{};<>]/.test(trimmed)) continue;

      if (typeof document !== 'undefined' && typeof document.createElement === 'function') {
        try {
          document.createDocumentFragment().querySelector(trimmed);
        } catch {
          continue;
        }
      }

      if (!seen.has(trimmed)) {
        seen.add(trimmed);
        valid.push(trimmed);
      }
    }

    return valid;
  }

  function normalizeSettings(raw) {
    const src = raw && typeof raw === 'object' ? raw : {};

    const siteMode = ALLOWED_SITE_MODES.has(src.siteMode)
      ? src.siteMode
      : DEFAULT_SETTINGS.siteMode;

    const fontWeight = ALLOWED_WEIGHTS.has(String(src.fontWeight))
      ? String(src.fontWeight)
      : DEFAULT_SETTINGS.fontWeight;

    const rawSites = Array.isArray(src.siteList) ? src.siteList : [];
    const siteSet = new Set();
    for (const entry of rawSites) {
      const host = normalizeHost(entry);
      if (host) siteSet.add(host);
    }

    return {
      enabled: typeof src.enabled === 'boolean' ? src.enabled : DEFAULT_SETTINGS.enabled,
      ligatures: typeof src.ligatures === 'boolean' ? src.ligatures : DEFAULT_SETTINGS.ligatures,
      slashedZero: typeof src.slashedZero === 'boolean' ? src.slashedZero : DEFAULT_SETTINGS.slashedZero,
      classicConstruction: typeof src.classicConstruction === 'boolean'
        ? src.classicConstruction
        : DEFAULT_SETTINGS.classicConstruction,
      fontWeight,
      forceMonospaceElements: typeof src.forceMonospaceElements === 'boolean'
        ? src.forceMonospaceElements
        : DEFAULT_SETTINGS.forceMonospaceElements,
      siteMode,
      siteList: Array.from(siteSet),
      customSelectors: sanitizeCustomSelectors(src.customSelectors)
    };
  }

  function parseFontFamilyList(fontFamilyValue) {
    if (typeof fontFamilyValue !== 'string' || !fontFamilyValue.trim()) return [];
    return fontFamilyValue
      .split(',')
      .map((part) => part.trim().replace(/^["']|["']$/g, '').toLowerCase())
      .filter(Boolean);
  }

  function startsWithJetBrainsMono(fontFamilyValue) {
    const families = parseFontFamilyList(fontFamilyValue);
    return families.length > 0 && families[0] === 'jetbrains mono';
  }

  function isIconOrMathFamily(families) {
    return families.some((fam) =>
      ICON_OR_MATH_FAMILY_HINTS.some((hint) => fam.includes(hint))
    );
  }

  function isMonospaceFontStack(fontFamilyValue) {
    const families = parseFontFamilyList(fontFamilyValue);
    if (families.length === 0) return false;

    // Never touch elements whose primary/declared stack includes icon or math fonts
    if (isIconOrMathFamily(families)) return false;

    return families.some((fam) =>
      KNOWN_MONO_FAMILIES.some((mono) => fam === mono || fam.includes(mono))
    );
  }

  function isExcludedElement(el) {
    if (!el || el.nodeType !== 1) return true;
    if (EXCLUDED_TAG_NAMES.has(el.tagName)) return true;

    const className = typeof el.className === 'string'
      ? el.className
      : el.getAttribute && (el.getAttribute('class') || '');
    if (className && EXCLUDED_CLASS_RE.test(className)) return true;

    if (el.hasAttribute && el.hasAttribute('data-icon')) return true;
    if (el.closest && el.closest('.katex, .MathJax, mjx-container, svg')) return true;

    return false;
  }

  function buildFontFeatureSettings(settings) {
    const cfg = normalizeSettings(settings);
    const calt = cfg.ligatures ? 1 : 0;
    const liga = cfg.ligatures ? 1 : 0;
    const zero = cfg.slashedZero ? 1 : 0;
    const ss01 = cfg.classicConstruction ? 1 : 0;
    return `"calt" ${calt}, "liga" ${liga}, "zero" ${zero}, "ss01" ${ss01}`;
  }

  function extractHostname(urlString) {
    if (typeof urlString !== 'string' || !urlString) return '';
    try {
      const parsed = new URL(urlString);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return '';
      return normalizeHost(parsed.hostname);
    } catch {
      return '';
    }
  }

  const api = {
    FONT_FAMILY_NAME,
    DEFAULT_SETTINGS,
    KNOWN_MONO_FAMILIES,
    normalizeHost,
    matchesHostPattern,
    isSiteActive,
    sanitizeCustomSelectors,
    normalizeSettings,
    parseFontFamilyList,
    startsWithJetBrainsMono,
    isMonospaceFontStack,
    isExcludedElement,
    buildFontFeatureSettings,
    extractHostname
  };

  root.JBMCore = api;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
