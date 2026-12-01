(function initJBMContentScript() {
  'use strict';

  const core = globalThis.JBMCore;
  const storage = globalThis.JBMStorage;
  const fontRegistry = globalThis.JBMFontRegistry;
  const styleBuilder = globalThis.JBMStyleBuilder;

  if (!core || !storage || !fontRegistry || !styleBuilder) {
    return;
  }

  const MAX_ELEMENTS_PER_FRAME = 400;
  const MARKER_ATTR = 'data-jbm-mono';
  const PREV_FONT_ATTR = 'data-jbm-prev-font';
  const PREV_PRIO_ATTR = 'data-jbm-prev-prio';
  const isTopFrame = window === window.top;

  let currentSettings = core.normalizeSettings(core.DEFAULT_SETTINGS);
  let isCurrentlyActive = false;
  let fontFaceCss = '';

  let docSheet = null;
  let shadowSheet = null;
  let preloadFontSheet = null;
  let fallbackStyleEl = null;
  const loadedWeightKeys = new Set();

  let docObserver = null;
  const observedShadowRoots = new WeakSet();
  const shadowRootRefs = new Set();
  const pendingRoots = new Set();
  let scanFrameId = null;

  const BRIDGE_SYNC_EVENT = 'jbm-chrome:sync';
  const BRIDGE_READY_EVENT = 'jbm-chrome:bridge-ready';

  function resolveExtensionAsset(path) {
    return chrome.runtime.getURL(path);
  }

  function warmCoreFontWeights(extraWeight) {
    if (!fontFaceCss) {
      fontFaceCss = fontRegistry.buildFontFaceCss(resolveExtensionAsset);
    }
    if (!docSheet || !document.adoptedStyleSheets.includes(docSheet)) {
      try {
        if (!preloadFontSheet) {
          preloadFontSheet = new CSSStyleSheet();
          preloadFontSheet.replaceSync(fontFaceCss);
        }
        attachSheetToTarget(document, preloadFontSheet);
      } catch {
        // Ignore if adoptedStyleSheets is unavailable
      }
    }

    if (!document.fonts || typeof document.fonts.load !== 'function') {
      return Promise.resolve();
    }

    const descriptors = ['400', '700', 'italic 400', 'italic 700'];
    if (extraWeight && extraWeight !== 'auto') {
      descriptors.push(extraWeight, `italic ${extraWeight}`);
    }

    const pending = [];
    for (const desc of descriptors) {
      if (loadedWeightKeys.has(desc)) continue;
      loadedWeightKeys.add(desc);
      pending.push(document.fonts.load(`${desc} 14px "${core.FONT_FAMILY_NAME}"`));
    }
    return pending.length > 0 ? Promise.allSettled(pending) : Promise.resolve();
  }

  function syncEditorBridge() {
    const detail = JSON.stringify({
      active: isCurrentlyActive,
      ligatures: currentSettings.ligatures,
      fontWeight: currentSettings.fontWeight
    });
    document.dispatchEvent(new CustomEvent(BRIDGE_SYNC_EVENT, { detail }));
  }

  function getEffectiveHostname() {
    if (location.hostname) {
      return core.normalizeHost(location.hostname);
    }
    try {
      const origins = location.ancestorOrigins;
      if (origins && origins.length > 0) {
        return core.extractHostname(origins[origins.length - 1]);
      }
    } catch {
      // Ignore restricted ancestorOrigins access
    }
    if (document.referrer) {
      return core.extractHostname(document.referrer);
    }
    return '';
  }

  function ensureSheetsInitialized() {
    if (!fontFaceCss) {
      fontFaceCss = fontRegistry.buildFontFaceCss(resolveExtensionAsset);
    }

    if (docSheet && shadowSheet) return true;

    try {
      docSheet = new CSSStyleSheet();
      shadowSheet = new CSSStyleSheet();
      return true;
    } catch {
      return false;
    }
  }

  function attachSheetToTarget(target, sheet) {
    if (!target || !sheet || !('adoptedStyleSheets' in target)) return false;
    try {
      if (!target.adoptedStyleSheets.includes(sheet)) {
        target.adoptedStyleSheets = [...target.adoptedStyleSheets, sheet];
      }
      return true;
    } catch {
      return false;
    }
  }

  function detachSheetFromTarget(target, sheet) {
    if (!target || !sheet || !('adoptedStyleSheets' in target)) return;
    try {
      if (target.adoptedStyleSheets.includes(sheet)) {
        target.adoptedStyleSheets = target.adoptedStyleSheets.filter((s) => s !== sheet);
      }
    } catch {
      // Ignore errors on detached documents
    }
  }

  function applyFallbackStyleElement(cssText) {
    if (!cssText) {
      if (fallbackStyleEl) {
        fallbackStyleEl.remove();
        fallbackStyleEl = null;
      }
      return;
    }
    const parent = document.head || document.documentElement;
    if (!parent) return;

    if (!fallbackStyleEl) {
      fallbackStyleEl = document.createElement('style');
      fallbackStyleEl.id = 'jbm-chrome-fallback-style';
    }
    if (fallbackStyleEl.textContent !== cssText) {
      fallbackStyleEl.textContent = cssText;
    }
    if (!fallbackStyleEl.isConnected) {
      parent.appendChild(fallbackStyleEl);
    }
  }

  function applyStylesheets(settings) {
    const canUseAdopted = ensureSheetsInitialized();
    const docCss = styleBuilder.buildExtensionStylesheet(settings, fontFaceCss, { isShadow: false });
    const shadowCss = styleBuilder.buildExtensionStylesheet(settings, fontFaceCss, { isShadow: true });

    if (canUseAdopted && attachSheetToTarget(document, docSheet)) {
      docSheet.replaceSync(docCss);
      shadowSheet.replaceSync(shadowCss);
      if (preloadFontSheet) {
        detachSheetFromTarget(document, preloadFontSheet);
      }
      for (const ref of shadowRootRefs) {
        const sr = ref.deref();
        if (sr) {
          attachSheetToTarget(sr, shadowSheet);
        } else {
          shadowRootRefs.delete(ref);
        }
      }
      applyFallbackStyleElement('');
    } else {
      applyFallbackStyleElement(docCss);
    }
  }

  function clearStylesheets() {
    if (docSheet) {
      try {
        docSheet.replaceSync('');
      } catch {
        // Ignore
      }
      detachSheetFromTarget(document, docSheet);
    }
    if (shadowSheet) {
      try {
        shadowSheet.replaceSync('');
      } catch {
        // Ignore
      }
      for (const ref of shadowRootRefs) {
        const sr = ref.deref();
        if (sr) {
          detachSheetFromTarget(sr, shadowSheet);
        } else {
          shadowRootRefs.delete(ref);
        }
      }
    }
    applyFallbackStyleElement('');
  }

  function clearDomMarkersInRoot(rootNode) {
    if (!rootNode || typeof rootNode.querySelectorAll !== 'function') return;
    const marked = rootNode.querySelectorAll(`[${MARKER_ATTR}], [${PREV_FONT_ATTR}]`);
    for (const el of marked) {
      el.removeAttribute(MARKER_ATTR);
      if (el.hasAttribute(PREV_FONT_ATTR)) {
        const prevFont = el.getAttribute(PREV_FONT_ATTR);
        const prevPrio = el.getAttribute(PREV_PRIO_ATTR) || '';
        if (prevFont) {
          el.style.setProperty('font-family', prevFont, prevPrio);
        } else {
          el.style.removeProperty('font-family');
        }
        el.removeAttribute(PREV_FONT_ATTR);
        el.removeAttribute(PREV_PRIO_ATTR);
      }
    }
  }

  function clearAllDomMarkers() {
    clearDomMarkersInRoot(document);
    for (const ref of shadowRootRefs) {
      const sr = ref.deref();
      if (sr) {
        clearDomMarkersInRoot(sr);
      } else {
        shadowRootRefs.delete(ref);
      }
    }
  }

  function hookShadowRoot(shadowRoot) {
    if (!shadowRoot || observedShadowRoots.has(shadowRoot)) return;
    observedShadowRoots.add(shadowRoot);
    shadowRootRefs.add(new WeakRef(shadowRoot));

    if (isCurrentlyActive && shadowSheet) {
      attachSheetToTarget(shadowRoot, shadowSheet);
    }

    const observer = new MutationObserver(handleMutations);
    observer.observe(shadowRoot, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['class', 'style']
    });

    enqueueScan(shadowRoot);
  }

  function collectElementsFromRoot(rootNode) {
    const elements = [];
    if (!rootNode) return elements;

    if (rootNode.nodeType === 1) {
      elements.push(rootNode);
    }

    if (typeof rootNode.querySelectorAll === 'function') {
      const descendants = rootNode.querySelectorAll('*');
      for (let i = 0; i < descendants.length; i += 1) {
        elements.push(descendants[i]);
      }
    }
    return elements;
  }

  const scanQueue = [];

  function flushScanQueue() {
    scanFrameId = null;
    if (!isCurrentlyActive) {
      pendingRoots.clear();
      scanQueue.length = 0;
      return;
    }

    if (pendingRoots.size > 0) {
      for (const rootNode of pendingRoots) {
        const list = collectElementsFromRoot(rootNode);
        for (let i = 0; i < list.length; i += 1) {
          scanQueue.push(list[i]);
        }
      }
      pendingRoots.clear();
    }

    if (scanQueue.length === 0) return;

    // Ensure site scripts haven't wiped document.adoptedStyleSheets
    if (docSheet && 'adoptedStyleSheets' in document && !document.adoptedStyleSheets.includes(docSheet)) {
      attachSheetToTarget(document, docSheet);
    }

    const batchEnd = Math.min(scanQueue.length, MAX_ELEMENTS_PER_FRAME);
    const toMark = [];
    const toForceInline = [];

    // Phase 1: Batch style reads (zero layout thrashing)
    for (let i = 0; i < batchEnd; i += 1) {
      const el = scanQueue[i];
      if (!el || !el.isConnected) continue;

      if (el.shadowRoot && !observedShadowRoots.has(el.shadowRoot)) {
        hookShadowRoot(el.shadowRoot);
      }

      if (!currentSettings.forceMonospaceElements) continue;
      if (core.isExcludedElement(el)) continue;

      const computed = getComputedStyle(el);
      const fontFamily = computed && computed.fontFamily;
      if (!fontFamily) continue;

      if (core.startsWithJetBrainsMono(fontFamily)) continue;

      if (core.isMonospaceFontStack(fontFamily)) {
        toMark.push(el);
        if (el.style && el.style.getPropertyPriority('font-family') === 'important') {
          toForceInline.push(el);
        }
      }
    }

    scanQueue.splice(0, batchEnd);

    // Phase 2: Batch DOM writes
    for (let i = 0; i < toMark.length; i += 1) {
      const el = toMark[i];
      if (el.getAttribute(MARKER_ATTR) !== '1') {
        el.setAttribute(MARKER_ATTR, '1');
      }
    }

    for (let i = 0; i < toForceInline.length; i += 1) {
      const el = toForceInline[i];
      if (!el.hasAttribute(PREV_FONT_ATTR)) {
        el.setAttribute(PREV_FONT_ATTR, el.style.getPropertyValue('font-family'));
        el.setAttribute(PREV_PRIO_ATTR, el.style.getPropertyPriority('font-family'));
      }
      el.style.setProperty(
        'font-family',
        `"${core.FONT_FAMILY_NAME}", ui-monospace, monospace`,
        'important'
      );
    }

    if (scanQueue.length > 0 || pendingRoots.size > 0) {
      scheduleScan();
    }
  }

  function scheduleScan() {
    if (scanFrameId !== null) return;
    scanFrameId = requestAnimationFrame(flushScanQueue);
  }

  function enqueueScan(rootNode) {
    if (!isCurrentlyActive || !rootNode) return;
    pendingRoots.add(rootNode);
    scheduleScan();
  }

  function handleMutations(mutations) {
    if (!isCurrentlyActive) return;

    for (let i = 0; i < mutations.length; i += 1) {
      const m = mutations[i];
      if (m.type === 'childList') {
        for (let j = 0; j < m.addedNodes.length; j += 1) {
          const node = m.addedNodes[j];
          if (node.nodeType === 1) {
            enqueueScan(node);
          }
        }
      } else if (m.type === 'attributes' && m.target && m.target.nodeType === 1) {
        // Re-evaluate underlying font stack when an SPA mutates classes or inline styles
        if (m.target.hasAttribute(MARKER_ATTR)) {
          m.target.removeAttribute(MARKER_ATTR);
        }
        enqueueScan(m.target);
      }
    }
  }

  function startObserver() {
    if (docObserver) return;
    const target = document.documentElement || document;
    docObserver = new MutationObserver(handleMutations);
    docObserver.observe(target, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['class', 'style']
    });
  }

  function stopObserver() {
    if (docObserver) {
      docObserver.disconnect();
      docObserver = null;
    }
    if (scanFrameId !== null) {
      cancelAnimationFrame(scanFrameId);
      scanFrameId = null;
    }
    pendingRoots.clear();
    scanQueue.length = 0;
  }

  function notifyBackgroundStatus(active, hostname, settings) {
    if (!isTopFrame) return;
    try {
      chrome.runtime.sendMessage(
        {
          type: 'JBM_SITE_STATUS',
          active,
          hostname,
          enabled: settings.enabled
        },
        () => {
          void chrome.runtime.lastError;
        }
      );
    } catch {
      // Ignore if extension context was invalidated
    }
  }

  function applySettings(nextSettings) {
    currentSettings = core.normalizeSettings(nextSettings);
    const hostname = getEffectiveHostname();
    const shouldBeActive = core.isSiteActive(hostname, currentSettings);

    isCurrentlyActive = shouldBeActive;

    if (shouldBeActive) {
      const ready = warmCoreFontWeights(currentSettings.fontWeight);
      applyStylesheets(currentSettings);
      startObserver();
      if (document.documentElement) {
        enqueueScan(document.documentElement);
      }
      syncEditorBridge();
      ready.then(() => {
        if (isCurrentlyActive) syncEditorBridge();
      });
    } else {
      stopObserver();
      if (preloadFontSheet) {
        detachSheetFromTarget(document, preloadFontSheet);
      }
      clearStylesheets();
      clearAllDomMarkers();
      syncEditorBridge();
    }

    notifyBackgroundStatus(shouldBeActive, hostname, currentSettings);
  }

  function bootstrap() {
    // Begin loading core WOFF2 faces immediately so code editors measure JetBrains Mono on mount
    warmCoreFontWeights();

    document.addEventListener(BRIDGE_READY_EVENT, () => {
      syncEditorBridge();
    });

    storage.getSettings().then((settings) => {
      applySettings(settings);
    });

    if (document.readyState === 'loading') {
      document.addEventListener(
        'DOMContentLoaded',
        () => {
          if (isCurrentlyActive && document.documentElement) {
            enqueueScan(document.documentElement);
          }
        },
        { once: true }
      );
    }

    storage.onSettingsChanged((nextSettings) => {
      applySettings(nextSettings);
    });

    if (isTopFrame) {
      chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
        if (message && message.type === 'JBM_GET_TAB_STATE') {
          const markedCount = document.querySelectorAll(`[${MARKER_ATTR}="1"]`).length;
          const semanticCount = document.querySelectorAll('code, pre, kbd, samp, tt').length;
          sendResponse({
            active: isCurrentlyActive,
            hostname: getEffectiveHostname(),
            markedCount,
            semanticCount
          });
        }
        return false;
      });
    }
  }

  bootstrap();
})();
