(function initOptionsPage() {
  'use strict';

  const core = globalThis.JBMCore;
  const storage = globalThis.JBMStorage;
  const fontRegistry = globalThis.JBMFontRegistry;

  const SAMPLES = {
    ts: [
      { cls: 'tok-cm', text: '// TypeScript — arrows, operators & zero clarity\n' },
      { cls: 'tok-kw', text: 'type ' },
      { cls: '', text: 'Result<T> ' },
      { cls: 'tok-op', text: '= ' },
      { cls: '', text: '{ ok: ' },
      { cls: 'tok-num', text: 'true' },
      { cls: '', text: '; val: T }\n  | { ok: ' },
      { cls: 'tok-num', text: 'false' },
      { cls: '', text: '; err: string };\n\n' },
      { cls: 'tok-kw', text: 'const ' },
      { cls: 'tok-fn', text: 'parsePort' },
      { cls: 'tok-op', text: ' = ' },
      { cls: '', text: '(s: string): Result<number> ' },
      { cls: 'tok-op', text: '=> ' },
      { cls: '', text: '{\n' },
      { cls: '', text: '  const n ' },
      { cls: 'tok-op', text: '= ' },
      { cls: '', text: 'Number(s);\n' },
      { cls: 'tok-kw', text: '  return ' },
      { cls: '', text: 'n ' },
      { cls: 'tok-op', text: '!== ' },
      { cls: 'tok-num', text: '0' },
      { cls: 'tok-op', text: ' && ' },
      { cls: '', text: 'n ' },
      { cls: 'tok-op', text: '>= ' },
      { cls: 'tok-num', text: '1024' },
      { cls: 'tok-op', text: ' && ' },
      { cls: '', text: 'n ' },
      { cls: 'tok-op', text: '<= ' },
      { cls: 'tok-num', text: '65535\n' },
      { cls: '', text: '    ? { ok: ' },
      { cls: 'tok-num', text: 'true' },
      { cls: '', text: ', val: n }\n' },
      { cls: '', text: '    : { ok: ' },
      { cls: 'tok-num', text: 'false' },
      { cls: '', text: ', err: ' },
      { cls: 'tok-str', text: '"Bad port: 0O1lI"' },
      { cls: '', text: ' };\n};' }
    ],
    rust: [
      { cls: 'tok-cm', text: '// Rust — lifetimes, turbofish & classic glyphs (f r y l)\n' },
      { cls: 'tok-kw', text: 'fn ' },
      { cls: 'tok-fn', text: 'classify' },
      { cls: '', text: '(score: u32) ' },
      { cls: 'tok-op', text: '-> ' },
      { cls: '', text: '&' },
      { cls: 'tok-str', text: "'static " },
      { cls: '', text: 'str {\n' },
      { cls: 'tok-kw', text: '    match ' },
      { cls: '', text: 'score {\n' },
      { cls: 'tok-num', text: '        0 ' },
      { cls: 'tok-op', text: '=> ' },
      { cls: 'tok-str', text: '"empty"' },
      { cls: '', text: ',\n' },
      { cls: 'tok-num', text: '        1..=99 ' },
      { cls: 'tok-op', text: '=> ' },
      { cls: 'tok-str', text: '"flying-ready"' },
      { cls: '', text: ',\n' },
      { cls: '', text: '        _ ' },
      { cls: 'tok-op', text: '=> ' },
      { cls: 'tok-str', text: '"overflow"' },
      { cls: '', text: ',\n' },
      { cls: '', text: '    }\n}' }
    ],
    css: [
      { cls: 'tok-cm', text: '/* CSS Custom Properties */\n' },
      { cls: 'tok-kw', text: ':root ' },
      { cls: '', text: '{\n' },
      { cls: 'tok-fn', text: '  --font-mono' },
      { cls: 'tok-op', text: ': ' },
      { cls: 'tok-str', text: '"JetBrains Mono"' },
      { cls: '', text: ', monospace;\n' },
      { cls: 'tok-fn', text: '  --font-feature' },
      { cls: 'tok-op', text: ': ' },
      { cls: 'tok-str', text: '"calt" 1, "zero" 0' },
      { cls: '', text: ';\n}\n\n' },
      { cls: 'tok-kw', text: 'pre > code ' },
      { cls: '', text: '{\n' },
      { cls: '', text: '  font-family: var(--font-mono);\n' },
      { cls: '', text: '  line-height: ' },
      { cls: 'tok-num', text: '1.60' },
      { cls: '', text: ';\n}' }
    ],
    ligatures: [
      { cls: 'tok-cm', text: '// Ligature & Glyph Distinction Matrix\n' },
      { cls: 'tok-op', text: '->  -->  <-  <--  =>  ==>  <=>\n' },
      { cls: 'tok-op', text: '==  ===  !=  !==  <=  >=  <>\n' },
      { cls: 'tok-op', text: '::  :::  :=  /*  */  //  ///\n' },
      { cls: 'tok-op', text: '&&  ||  ??  ?.  |>  <|  ..\n' },
      { cls: 'tok-str', text: 'Zero/Letter: 0O0o  |  One/Ell: 1lI|\n' },
      { cls: 'tok-fn', text: 'Classic ss01: fly quickly & clearly' }
    ]
  };

  const els = {
    versionBadge: document.getElementById('version-badge'),
    enabled: document.getElementById('opt-enabled'),
    ligatures: document.getElementById('opt-ligatures'),
    zero: document.getElementById('opt-zero'),
    ss01: document.getElementById('opt-ss01'),
    forceMono: document.getElementById('opt-force-mono'),
    weightButtons: Array.from(document.querySelectorAll('.seg-btn[data-weight]')),
    modeButtons: Array.from(document.querySelectorAll('.mode-btn[data-site-mode]')),
    siteForm: document.getElementById('site-form'),
    siteInput: document.getElementById('site-input'),
    siteError: document.getElementById('site-error'),
    siteChips: document.getElementById('site-chips'),
    customSelectors: document.getElementById('custom-selectors'),
    selectorFeedback: document.getElementById('selector-feedback'),
    saveSelectorsBtn: document.getElementById('save-selectors-btn'),
    exportBtn: document.getElementById('export-btn'),
    importInput: document.getElementById('import-input'),
    resetBtn: document.getElementById('reset-btn'),
    statusMsg: document.getElementById('status-message'),
    tabButtons: Array.from(document.querySelectorAll('.tab-btn[data-sample]')),
    playgroundPre: document.getElementById('playground-pre'),
    playgroundCode: document.getElementById('playground-code'),
    scratchpad: document.getElementById('scratchpad'),
    featureCssTag: document.getElementById('feature-css-tag')
  };

  let currentSettings = core.normalizeSettings(core.DEFAULT_SETTINGS);
  let activeSample = 'ts';
  let resetArmed = false;
  let resetArmTimer = null;

  function setStatus(msg) {
    els.statusMsg.textContent = msg;
  }

  function renderSampleTokens() {
    const tokens = SAMPLES[activeSample] || SAMPLES.ts;
    els.playgroundCode.replaceChildren();
    for (const tok of tokens) {
      if (tok.cls) {
        const span = document.createElement('span');
        span.className = tok.cls;
        span.textContent = tok.text;
        els.playgroundCode.appendChild(span);
      } else {
        els.playgroundCode.appendChild(document.createTextNode(tok.text));
      }
    }
  }

  function renderPreviewStyles(settings) {
    const features = core.buildFontFeatureSettings(settings);
    const ligatures = settings.ligatures ? 'contextual common-ligatures' : 'none';
    const weight = settings.fontWeight === 'auto' ? '400' : settings.fontWeight;

    for (const target of [els.playgroundPre, els.scratchpad]) {
      target.style.fontFeatureSettings = features;
      target.style.fontVariantLigatures = ligatures;
      target.style.fontWeight = weight;
    }

    els.featureCssTag.textContent = `font-feature-settings: ${features}`;
  }

  function renderSiteChips(settings) {
    els.siteChips.replaceChildren();

    if (settings.siteList.length === 0) {
      const p = document.createElement('p');
      p.className = 'chip-empty';
      p.textContent = settings.siteMode === 'exclude'
        ? 'No excluded sites. JetBrains Mono is active across all websites.'
        : 'Allowlist is currently empty. Add at least one domain to activate.';
      els.siteChips.appendChild(p);
      return;
    }

    for (const domain of settings.siteList) {
      const chip = document.createElement('span');
      chip.className = 'site-chip';

      const label = document.createElement('span');
      label.textContent = domain;

      const removeBtn = document.createElement('button');
      removeBtn.type = 'button';
      removeBtn.className = 'chip-remove';
      removeBtn.setAttribute('aria-label', `Remove ${domain}`);
      removeBtn.textContent = '×';
      removeBtn.addEventListener('click', () => {
        const nextList = currentSettings.siteList.filter((d) => d !== domain);
        persist({ siteList: nextList }, `Removed ${domain}`);
      });

      chip.append(label, removeBtn);
      els.siteChips.appendChild(chip);
    }
  }

  function renderAll(settings) {
    els.enabled.checked = settings.enabled;
    els.ligatures.checked = settings.ligatures;
    els.zero.checked = settings.slashedZero;
    els.ss01.checked = settings.classicConstruction;
    els.forceMono.checked = settings.forceMonospaceElements;

    for (const btn of els.weightButtons) {
      btn.setAttribute('aria-pressed', String(btn.dataset.weight === settings.fontWeight));
    }

    for (const btn of els.modeButtons) {
      btn.setAttribute('aria-pressed', String(btn.dataset.siteMode === settings.siteMode));
    }

    if (document.activeElement !== els.customSelectors) {
      els.customSelectors.value = settings.customSelectors.join('\n');
    }

    renderSiteChips(settings);
    renderPreviewStyles(settings);
  }

  async function persist(partial, statusText = 'Changes saved & synced') {
    currentSettings = await storage.saveSettings(partial);
    renderAll(currentSettings);
    setStatus(statusText);
  }

  function bindEvents() {
    els.enabled.addEventListener('change', () => persist({ enabled: els.enabled.checked }));
    els.ligatures.addEventListener('change', () => persist({ ligatures: els.ligatures.checked }));
    els.zero.addEventListener('change', () => persist({ slashedZero: els.zero.checked }));
    els.ss01.addEventListener('change', () => persist({ classicConstruction: els.ss01.checked }));
    els.forceMono.addEventListener('change', () => persist({ forceMonospaceElements: els.forceMono.checked }));

    for (const btn of els.weightButtons) {
      btn.addEventListener('click', () => persist({ fontWeight: btn.dataset.weight }));
    }

    for (const btn of els.modeButtons) {
      btn.addEventListener('click', () => persist({ siteMode: btn.dataset.siteMode }));
    }

    els.siteForm.addEventListener('submit', (ev) => {
      ev.preventDefault();
      els.siteError.hidden = true;

      const normalized = core.normalizeHost(els.siteInput.value);
      if (!normalized) {
        els.siteError.textContent = 'Enter a valid domain like github.com or *.example.com.';
        els.siteError.hidden = false;
        return;
      }

      if (currentSettings.siteList.includes(normalized)) {
        els.siteError.textContent = `${normalized} is already in your list.`;
        els.siteError.hidden = false;
        return;
      }

      els.siteInput.value = '';
      persist({ siteList: [...currentSettings.siteList, normalized] }, `Added ${normalized}`);
    });

    els.saveSelectorsBtn.addEventListener('click', () => {
      const sanitized = core.sanitizeCustomSelectors(els.customSelectors.value);
      els.customSelectors.value = sanitized.join('\n');
      els.selectorFeedback.textContent = sanitized.length > 0
        ? `Applied ${sanitized.length} custom selector${sanitized.length === 1 ? '' : 's'}.`
        : 'No custom selectors configured.';
      persist({ customSelectors: sanitized }, 'Updated custom selectors');
    });

    for (const tab of els.tabButtons) {
      tab.addEventListener('click', () => {
        activeSample = tab.dataset.sample;
        for (const t of els.tabButtons) {
          t.setAttribute('aria-selected', String(t === tab));
        }
        renderSampleTokens();
      });
    }

    els.exportBtn.addEventListener('click', () => {
      const blob = new Blob([JSON.stringify(currentSettings, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'jetbrains-mono-chrome-settings.json';
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 500);
      setStatus('Exported settings JSON');
    });

    els.importInput.addEventListener('change', async () => {
      const file = els.importInput.files && els.importInput.files[0];
      if (!file) return;
      try {
        const text = await file.text();
        const parsed = JSON.parse(text);
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          throw new Error('Invalid configuration payload');
        }
        await persist(parsed, 'Imported configuration');
      } catch {
        setStatus('Import failed: invalid JSON file');
      } finally {
        els.importInput.value = '';
      }
    });

    els.resetBtn.addEventListener('click', async () => {
      if (!resetArmed) {
        resetArmed = true;
        els.resetBtn.textContent = 'Click again to confirm';
        resetArmTimer = setTimeout(() => {
          resetArmed = false;
          els.resetBtn.textContent = 'Reset Defaults';
        }, 3000);
        return;
      }

      if (resetArmTimer) clearTimeout(resetArmTimer);
      resetArmed = false;
      els.resetBtn.textContent = 'Reset Defaults';
      currentSettings = await storage.resetSettings();
      els.customSelectors.value = '';
      renderAll(currentSettings);
      setStatus('Restored default settings');
    });
  }

  async function init() {
    if (els.versionBadge && typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.getManifest) {
      els.versionBadge.textContent = `v${chrome.runtime.getManifest().version} · MV3`;
    }
    fontRegistry.attachDocumentFonts(document);
    renderSampleTokens();
    bindEvents();

    currentSettings = await storage.getSettings();
    renderAll(currentSettings);

    storage.onSettingsChanged((next) => {
      currentSettings = next;
      renderAll(currentSettings);
    });
  }

  init();
})();
