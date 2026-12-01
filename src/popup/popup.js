(function initPopup() {
  'use strict';

  const core = globalThis.JBMCore;
  const storage = globalThis.JBMStorage;
  const fontRegistry = globalThis.JBMFontRegistry;

  const els = {
    globalEnabled: document.getElementById('global-enabled'),
    statusDot: document.getElementById('status-dot'),
    siteHostname: document.getElementById('site-hostname'),
    siteDetail: document.getElementById('site-status-detail'),
    toggleSiteBtn: document.getElementById('toggle-site-btn'),
    specimenCode: document.getElementById('specimen-code'),
    featureReadout: document.getElementById('feature-readout'),
    ligatures: document.getElementById('opt-ligatures'),
    slashedZero: document.getElementById('opt-slashed-zero'),
    weightLabel: document.getElementById('weight-label'),
    weightButtons: Array.from(document.querySelectorAll('.seg-btn[data-weight]')),
    openOptionsBtn: document.getElementById('open-options-btn'),
    saveToast: document.getElementById('save-toast')
  };

  let currentSettings = core.normalizeSettings(core.DEFAULT_SETTINGS);
  let activeTabHostname = '';
  let activeTabId = null;
  let toastTimer = null;

  function loadExtensionFonts() {
    try {
      const resolveUrl = (file) =>
        typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.getURL
          ? chrome.runtime.getURL(file)
          : `../../${file}`;

      const sheet = new CSSStyleSheet();
      sheet.replaceSync(fontRegistry.buildFontFaceCss(resolveUrl));
      document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
    } catch {
      // Non-critical fallback
    }
  }

  function showSavedToast(label = 'Saved') {
    els.saveToast.textContent = label;
    els.saveToast.classList.add('visible');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      els.saveToast.classList.remove('visible');
    }, 1200);
  }

  function renderSpecimen(settings) {
    const features = core.buildFontFeatureSettings(settings);
    els.specimenCode.style.fontFeatureSettings = features;
    els.specimenCode.style.fontVariantLigatures = settings.ligatures
      ? 'contextual common-ligatures'
      : 'none';
    els.specimenCode.style.fontWeight = settings.fontWeight === 'auto' ? '400' : settings.fontWeight;

    const tags = [];
    if (settings.ligatures) tags.push('calt', 'liga');
    if (settings.slashedZero) tags.push('zero');
    if (settings.classicConstruction) tags.push('ss01');
    els.featureReadout.textContent = tags.length > 0 ? tags.join(' · ') : 'ligatures off';
  }

  function renderSiteState(settings, tabDiagnostics) {
    if (!activeTabHostname) {
      els.siteHostname.textContent = 'Browser internal page';
      els.siteDetail.textContent = 'Chrome restricts extensions on system pages';
      els.statusDot.dataset.state = settings.enabled ? 'paused' : 'off';
      els.toggleSiteBtn.disabled = true;
      els.toggleSiteBtn.textContent = 'Unavailable';
      return;
    }

    els.siteHostname.textContent = activeTabHostname;
    els.toggleSiteBtn.disabled = false;

    const siteActive = core.isSiteActive(activeTabHostname, settings);
    const listed = settings.siteList.some((entry) => core.matchesHostPattern(activeTabHostname, entry));

    if (!settings.enabled) {
      els.statusDot.dataset.state = 'off';
      els.siteDetail.textContent = 'Extension is globally paused';
      els.toggleSiteBtn.textContent = settings.siteMode === 'exclude'
        ? (listed ? 'Resume Site' : 'Pause Site')
        : (listed ? 'Remove Site' : 'Allow Site');
      return;
    }

    if (siteActive) {
      els.statusDot.dataset.state = 'active';
      if (tabDiagnostics && typeof tabDiagnostics.semanticCount === 'number') {
        const total = tabDiagnostics.semanticCount + (tabDiagnostics.markedCount || 0);
        els.siteDetail.textContent = total > 0
          ? `Active · ${total} code/mono block${total === 1 ? '' : 's'} styled`
          : 'Active · Watching page for code blocks';
      } else {
        els.siteDetail.textContent = 'Active on this domain';
      }
      els.toggleSiteBtn.textContent = settings.siteMode === 'exclude' ? 'Pause Site' : 'Remove Site';
    } else {
      els.statusDot.dataset.state = 'paused';
      els.siteDetail.textContent = settings.siteMode === 'exclude'
        ? 'Paused on this domain'
        : 'Not in allowed-sites list';
      els.toggleSiteBtn.textContent = settings.siteMode === 'exclude' ? 'Resume Site' : 'Allow Site';
    }
  }

  function renderControls(settings) {
    els.globalEnabled.checked = settings.enabled;
    els.ligatures.checked = settings.ligatures;
    els.slashedZero.checked = settings.slashedZero;

    const weightNames = {
      auto: 'Auto (Preserve page)',
      300: '300 Light',
      400: '400 Regular',
      500: '500 Medium',
      600: '600 SemiBold'
    };
    els.weightLabel.textContent = weightNames[settings.fontWeight] || 'Auto';

    for (const btn of els.weightButtons) {
      btn.setAttribute('aria-pressed', String(btn.dataset.weight === settings.fontWeight));
    }
  }

  async function queryActiveTab() {
    if (typeof chrome === 'undefined' || !chrome.tabs || !chrome.tabs.query) {
      return null;
    }

    try {
      const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
      const tab = tabs && tabs[0];
      if (!tab) return null;

      activeTabId = tab.id;
      activeTabHostname = core.extractHostname(tab.url || '');

      if (!activeTabHostname || activeTabId == null) return null;

      return await new Promise((resolve) => {
        chrome.tabs.sendMessage(activeTabId, { type: 'JBM_GET_TAB_STATE' }, (response) => {
          if (chrome.runtime && chrome.runtime.lastError) {
            resolve(null);
            return;
          }
          resolve(response || null);
        });
      });
    } catch {
      return null;
    }
  }

  async function updateAndRender(partial, toastMessage = 'Saved') {
    currentSettings = await storage.saveSettings(partial);
    renderControls(currentSettings);
    renderSpecimen(currentSettings);
    const diag = await queryActiveTab();
    renderSiteState(currentSettings, diag);
    showSavedToast(toastMessage);
  }

  function bindEvents() {
    els.globalEnabled.addEventListener('change', () => {
      updateAndRender({ enabled: els.globalEnabled.checked }, els.globalEnabled.checked ? 'Enabled' : 'Paused');
    });

    els.ligatures.addEventListener('change', () => {
      updateAndRender({ ligatures: els.ligatures.checked });
    });

    els.slashedZero.addEventListener('change', () => {
      updateAndRender({ slashedZero: els.slashedZero.checked });
    });

    for (const btn of els.weightButtons) {
      btn.addEventListener('click', () => {
        updateAndRender({ fontWeight: btn.dataset.weight });
      });
    }

    els.toggleSiteBtn.addEventListener('click', () => {
      if (!activeTabHostname) return;
      const list = [...currentSettings.siteList];
      const existingIdx = list.findIndex((entry) => core.matchesHostPattern(activeTabHostname, entry));

      if (existingIdx >= 0) {
        list.splice(existingIdx, 1);
      } else {
        list.push(activeTabHostname);
      }
      updateAndRender({ siteList: list });
    });

    els.openOptionsBtn.addEventListener('click', () => {
      if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.openOptionsPage) {
        chrome.runtime.openOptionsPage();
      } else {
        window.open('../options/options.html', '_blank', 'noopener');
      }
    });
  }

  async function init() {
    loadExtensionFonts();
    bindEvents();

    const [settings, diag] = await Promise.all([
      storage.getSettings(),
      queryActiveTab()
    ]);

    currentSettings = settings;
    renderControls(currentSettings);
    renderSpecimen(currentSettings);
    renderSiteState(currentSettings, diag);

    storage.onSettingsChanged(async (next) => {
      currentSettings = next;
      renderControls(currentSettings);
      renderSpecimen(currentSettings);
      const latestDiag = await queryActiveTab();
      renderSiteState(currentSettings, latestDiag);
    });
  }

  init();
})();
