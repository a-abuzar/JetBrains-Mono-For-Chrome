'use strict';

importScripts('../shared/jbm-core.js', '../shared/storage.js');

const storage = globalThis.JBMStorage;

function setBadgeColors(color, tabId) {
  const target = tabId != null ? { tabId, color } : { color };
  chrome.action.setBadgeBackgroundColor(target);
  if (typeof chrome.action.setBadgeTextColor === 'function') {
    const textTarget = tabId != null ? { tabId, color: '#FFFFFF' } : { color: '#FFFFFF' };
    chrome.action.setBadgeTextColor(textTarget);
  }
}

function updateBadgeForTab(tabId, enabled, active) {
  if (!enabled) {
    chrome.action.setBadgeText({ tabId, text: 'OFF' });
    setBadgeColors('#475569', tabId);
    return;
  }

  if (!active) {
    chrome.action.setBadgeText({ tabId, text: 'II' });
    setBadgeColors('#B45309', tabId);
    return;
  }

  chrome.action.setBadgeText({ tabId, text: '' });
}

function updateGlobalBadge(settings) {
  if (!settings.enabled) {
    chrome.action.setBadgeText({ text: 'OFF' });
    setBadgeColors('#475569');
  } else {
    chrome.action.setBadgeText({ text: '' });
  }
}

chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === 'install') {
    chrome.storage.sync.get(null, (existing) => {
      if (!existing || Object.keys(existing).length === 0) {
        storage.resetSettings().then(updateGlobalBadge);
      } else {
        storage.getSettings().then(updateGlobalBadge);
      }
    });
  } else {
    storage.getSettings().then(updateGlobalBadge);
  }
});

chrome.runtime.onStartup.addListener(() => {
  storage.getSettings().then(updateGlobalBadge);
});

storage.onSettingsChanged((settings) => {
  updateGlobalBadge(settings);
});

chrome.runtime.onMessage.addListener((message, sender) => {
  if (message && message.type === 'JBM_SITE_STATUS' && sender.tab && sender.tab.id != null) {
    updateBadgeForTab(sender.tab.id, Boolean(message.enabled), Boolean(message.active));
  }
  return false;
});
