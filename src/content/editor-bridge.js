(function initJBMEditorBridge() {
  'use strict';

  const SYNC_EVENT = 'jbm-chrome:sync';
  const READY_EVENT = 'jbm-chrome:bridge-ready';
  const JBM_STACK = '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace';
  const EDITOR_SELECTOR = '.monaco-editor, .CodeMirror, .cm-editor, .ace_editor';

  let state = { active: false, ligatures: true, fontWeight: 'auto' };
  let recalibrateTimer = null;
  let followUpTimer = null;
  const monacoOriginals = new WeakMap();

  function recalibrateMonaco(cfg) {
    try {
      const monacoEditorNs = window.monaco && window.monaco.editor;
      if (!monacoEditorNs) return;

      if (typeof monacoEditorNs.getEditors === 'function') {
        const editors = monacoEditorNs.getEditors();
        for (let i = 0; i < editors.length; i += 1) {
          const ed = editors[i];
          if (!ed || typeof ed.updateOptions !== 'function') continue;

          if (cfg.active) {
            const raw = typeof ed.getRawOptions === 'function' ? ed.getRawOptions() : {};
            if (!monacoOriginals.has(ed)) {
              monacoOriginals.set(ed, {
                fontFamily: raw.fontFamily,
                fontLigatures: raw.fontLigatures,
                fontWeight: raw.fontWeight
              });
            }
            const orig = monacoOriginals.get(ed);
            const nextOpts = {
              fontFamily: JBM_STACK,
              fontLigatures: Boolean(cfg.ligatures)
            };
            if (cfg.fontWeight && cfg.fontWeight !== 'auto') {
              nextOpts.fontWeight = cfg.fontWeight;
            } else if (orig && orig.fontWeight !== undefined) {
              nextOpts.fontWeight = orig.fontWeight;
            }
            const changed = raw.fontFamily !== nextOpts.fontFamily ||
              Boolean(raw.fontLigatures) !== nextOpts.fontLigatures ||
              (nextOpts.fontWeight !== undefined && raw.fontWeight !== nextOpts.fontWeight);
            if (changed) {
              ed.updateOptions(nextOpts);
            }
          } else if (monacoOriginals.has(ed)) {
            const orig = monacoOriginals.get(ed);
            monacoOriginals.delete(ed);
            ed.updateOptions({
              fontFamily: orig.fontFamily,
              fontLigatures: orig.fontLigatures,
              fontWeight: orig.fontWeight
            });
          }
        }
      }

      if (typeof monacoEditorNs.remeasureFonts === 'function') {
        monacoEditorNs.remeasureFonts();
      }
    } catch {
      // Ignore host-page Monaco errors
    }
  }

  function recalibrateCodeMirror5() {
    try {
      const nodes = document.querySelectorAll('.CodeMirror');
      for (let i = 0; i < nodes.length; i += 1) {
        const cm = nodes[i].CodeMirror;
        if (cm && typeof cm.refresh === 'function') {
          cm.refresh();
        }
      }
    } catch {
      // Ignore
    }
  }

  function recalibrateCodeMirror6() {
    try {
      const editors = document.querySelectorAll('.cm-editor');
      for (let i = 0; i < editors.length; i += 1) {
        const ed = editors[i];
        const content = ed.querySelector('.cm-content');
        const view = (content && content.cmView && content.cmView.view) ||
          (ed.cmView && ed.cmView.view);
        if (view && typeof view.requestMeasure === 'function') {
          view.requestMeasure();
        }
      }
    } catch {
      // Ignore
    }
  }

  function recalibrateAce() {
    try {
      const nodes = document.querySelectorAll('.ace_editor');
      for (let i = 0; i < nodes.length; i += 1) {
        const ed = nodes[i].env && nodes[i].env.editor;
        if (!ed) continue;
        if (ed.renderer && ed.renderer.$fontMetrics &&
            typeof ed.renderer.$fontMetrics.checkForSizeChanges === 'function') {
          ed.renderer.$fontMetrics.checkForSizeChanges();
        }
        if (typeof ed.resize === 'function') {
          ed.resize(true);
        }
      }
    } catch {
      // Ignore
    }
  }

  function runRecalibration() {
    recalibrateMonaco(state);
    recalibrateCodeMirror5();
    recalibrateCodeMirror6();
    recalibrateAce();
  }

  function scheduleRecalibration(withFollowUp) {
    if (recalibrateTimer !== null) clearTimeout(recalibrateTimer);
    recalibrateTimer = setTimeout(() => {
      recalibrateTimer = null;
      const run = () => runRecalibration();
      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(run).catch(run);
      } else {
        run();
      }
    }, 30);

    if (withFollowUp) {
      if (followUpTimer !== null) clearTimeout(followUpTimer);
      followUpTimer = setTimeout(() => {
        followUpTimer = null;
        runRecalibration();
      }, 300);
    }
  }

  function nodeContainsEditor(node) {
    if (!node || node.nodeType !== 1) return false;
    if (typeof node.matches === 'function' && node.matches(EDITOR_SELECTOR)) return true;
    return typeof node.querySelector === 'function' && Boolean(node.querySelector(EDITOR_SELECTOR));
  }

  document.addEventListener(SYNC_EVENT, (ev) => {
    try {
      const next = typeof ev.detail === 'string' ? JSON.parse(ev.detail) : ev.detail;
      if (!next || typeof next !== 'object') return;
      state = {
        active: Boolean(next.active),
        ligatures: Boolean(next.ligatures),
        fontWeight: typeof next.fontWeight === 'string' ? next.fontWeight : 'auto'
      };
      scheduleRecalibration(true);
    } catch {
      // Ignore malformed payloads
    }
  });

  if (document.fonts && typeof document.fonts.addEventListener === 'function') {
    document.fonts.addEventListener('loadingdone', () => {
      if (state.active) {
        scheduleRecalibration(false);
      }
    });
  }

  const observer = new MutationObserver((mutations) => {
    if (!state.active) return;
    for (let i = 0; i < mutations.length; i += 1) {
      const added = mutations[i].addedNodes;
      for (let j = 0; j < added.length; j += 1) {
        if (nodeContainsEditor(added[j])) {
          scheduleRecalibration(true);
          return;
        }
      }
    }
  });

  observer.observe(document.documentElement || document, {
    childList: true,
    subtree: true
  });

  document.dispatchEvent(new CustomEvent(READY_EVENT));
})();
