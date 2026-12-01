(function initJBMStorage(root) {
  'use strict';

  const core = root.JBMCore;
  if (!core) {
    throw new Error('JBMCore must be loaded before JBMStorage.');
  }

  function getArea() {
    if (typeof chrome !== 'undefined' && chrome.storage) {
      return chrome.storage.sync || chrome.storage.local;
    }
    return null;
  }

  function getSettings() {
    const area = getArea();
    if (!area) {
      return Promise.resolve(core.normalizeSettings(core.DEFAULT_SETTINGS));
    }

    return new Promise((resolve) => {
      area.get(core.DEFAULT_SETTINGS, (items) => {
        if (chrome.runtime && chrome.runtime.lastError) {
          resolve(core.normalizeSettings(core.DEFAULT_SETTINGS));
          return;
        }
        resolve(core.normalizeSettings(items));
      });
    });
  }

  async function saveSettings(partial) {
    const current = await getSettings();
    const next = core.normalizeSettings({ ...current, ...partial });
    const area = getArea();
    if (!area) return next;

    return new Promise((resolve, reject) => {
      area.set(next, () => {
        if (chrome.runtime && chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
          return;
        }
        resolve(next);
      });
    });
  }

  function resetSettings() {
    const defaults = core.normalizeSettings(core.DEFAULT_SETTINGS);
    const area = getArea();
    if (!area) return Promise.resolve(defaults);

    return new Promise((resolve, reject) => {
      area.set(defaults, () => {
        if (chrome.runtime && chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
          return;
        }
        resolve(defaults);
      });
    });
  }

  function onSettingsChanged(callback) {
    if (typeof chrome === 'undefined' || !chrome.storage || !chrome.storage.onChanged) {
      return () => {};
    }

    const listener = (changes, areaName) => {
      if (areaName !== 'sync' && areaName !== 'local') return;
      getSettings().then(callback);
    };

    chrome.storage.onChanged.addListener(listener);
    return () => chrome.storage.onChanged.removeListener(listener);
  }

  const api = {
    getSettings,
    saveSettings,
    resetSettings,
    onSettingsChanged
  };

  root.JBMStorage = api;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
