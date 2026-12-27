const STORAGE_KEYS = {
  history: 'qrsnap_history',
  lang: 'qrsnap_lang',
  autoOpen: 'qrsnap_auto_open',
};

const MAX_HISTORY_ITEMS = 200;

function isSafeHttpUrl(raw) {
  if (typeof raw !== 'string') return false;
  try {
    const parsed = new URL(raw.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function extractDomain(raw) {
  if (!isSafeHttpUrl(raw)) return null;
  try {
    return new URL(raw.trim()).hostname.replace(/^www\./, '');
  } catch {
    return null;
  }
}

async function getSettings() {
  const data = await chrome.storage.local.get([
    STORAGE_KEYS.lang,
    STORAGE_KEYS.autoOpen,
  ]);
  const lang = ['pl', 'en', 'ru'].includes(data[STORAGE_KEYS.lang])
    ? data[STORAGE_KEYS.lang]
    : 'pl';
  const autoOpen = data[STORAGE_KEYS.autoOpen] !== false;
  return { lang, autoOpen };
}

async function saveHistoryEntry(content, source) {
  const clean = String(content || '').trim();
  if (!clean) return null;
  const isUrl = isSafeHttpUrl(clean);
  const entry = {
    id: Date.now() + '-' + Math.random().toString(36).slice(2, 8),
    content: clean,
    type: isUrl ? 'url' : 'text',
    domain: isUrl ? extractDomain(clean) : null,
    timestamp: Date.now(),
    source: source === 'upload' ? 'upload' : 'selection',
  };

  const data = await chrome.storage.local.get(STORAGE_KEYS.history);
  const existing = Array.isArray(data[STORAGE_KEYS.history])
    ? data[STORAGE_KEYS.history]
    : [];
  const next = [entry, ...existing.filter((item) => item.content !== clean)].slice(
    0,
    MAX_HISTORY_ITEMS
  );
  await chrome.storage.local.set({ [STORAGE_KEYS.history]: next });
  return entry;
}

async function startScreenSelection(tab) {
  if (!tab || typeof tab.id !== 'number') {
    throw new Error('NO_ACTIVE_TAB');
  }
  const url = tab.url || '';
  if (
    url.startsWith('chrome://') ||
    url.startsWith('chrome-extension://') ||
    url.startsWith('edge://') ||
    url.startsWith('about:') ||
    url.includes('chromewebstore.google.com') ||
    url.includes('chrome.google.com/webstore')
  ) {
    throw new Error('RESTRICTED_TAB');
  }

  // Wait briefly so the popup finishes closing before captureVisibleTab runs
  await new Promise((resolve) => setTimeout(resolve, 140));

  const screenshotDataUrl = await chrome.tabs.captureVisibleTab(tab.windowId, {
    format: 'png',
  });
  const settings = await getSettings();

  await chrome.scripting.executeScript({
    target: { tabId: tab.id },
    files: ['lib/jsQR.js', 'i18n.js', 'content.js'],
  });

  await chrome.tabs.sendMessage(tab.id, {
    action: 'QRSNAP_OPEN_OVERLAY',
    screenshotDataUrl,
    lang: settings.lang,
    autoOpen: settings.autoOpen,
  });
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message || !message.action) return false;

  if (message.action === 'QRSNAP_START_SCAN') {
    chrome.tabs
      .query({ active: true, currentWindow: true })
      .then((tabs) => startScreenSelection(tabs[0]))
      .then(() => sendResponse({ ok: true }))
      .catch((err) => sendResponse({ ok: false, error: err.message || 'FAILED' }));
    return true;
  }

  if (message.action === 'QRSNAP_DECODED') {
    const rawContent = String(message.content || '').trim();
    const isUrl = isSafeHttpUrl(rawContent);

    (async () => {
      const settings = await getSettings();
      const entry = await saveHistoryEntry(rawContent, message.source || 'selection');
      let opened = false;
      if (isUrl && settings.autoOpen) {
        await chrome.tabs.create({ url: rawContent, active: true });
        opened = true;
      }
      sendResponse({ ok: true, entry, isUrl, opened });
    })().catch((err) => sendResponse({ ok: false, error: err.message }));
    return true;
  }

  if (message.action === 'QRSNAP_OPEN_URL') {
    const targetUrl = String(message.url || '').trim();
    if (!isSafeHttpUrl(targetUrl)) {
      sendResponse({ ok: false, error: 'UNSAFE_URL' });
      return false;
    }
    chrome.tabs
      .create({ url: targetUrl, active: true })
      .then(() => sendResponse({ ok: true }))
      .catch((err) => sendResponse({ ok: false, error: err.message }));
    return true;
  }

  return false;
});

chrome.commands.onCommand.addListener((command) => {
  if (command !== 'scan-qr-area') return;
  chrome.tabs
    .query({ active: true, currentWindow: true })
    .then((tabs) => startScreenSelection(tabs[0]))
    .catch(() => {
      // Restricted tab (e.g. chrome://) cannot be captured
    });
});
