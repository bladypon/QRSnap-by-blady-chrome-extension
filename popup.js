const STORAGE_KEYS = {
  history: 'qrsnap_history',
  lang: 'qrsnap_lang',
  autoOpen: 'qrsnap_auto_open',
};

let currentLang = globalThis.QRSNAP_DEFAULT_LANG || 'pl';
let allHistory = [];
let confirmingClear = false;

function t(key) {
  const dict = globalThis.QRSNAP_I18N[currentLang] || globalThis.QRSNAP_I18N.pl;
  return dict[key] || key;
}

function isSafeHttpUrl(raw) {
  try {
    const parsed = new URL(String(raw || '').trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function formatTime(ts) {
  const localeMap = { pl: 'pl-PL', en: 'en-US', ru: 'ru-RU' };
  return new Intl.DateTimeFormat(localeMap[currentLang] || 'pl-PL', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(ts));
}

function showStatus(text, isOk) {
  const el = document.getElementById('statusMsg');
  el.textContent = text;
  el.className = isOk ? 'status-msg ok' : 'status-msg';
  el.hidden = !text;
}

function renderClearControls() {
  const wrap = document.getElementById('clearControls');
  wrap.replaceChildren();
  if (allHistory.length === 0) return;

  if (!confirmingClear) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'link-btn';
    btn.textContent = t('clearAll');
    btn.addEventListener('click', () => {
      confirmingClear = true;
      renderClearControls();
    });
    wrap.appendChild(btn);
    return;
  }

  const box = document.createElement('div');
  box.className = 'confirm-wrap';
  const label = document.createElement('span');
  label.textContent = t('confirmClear');
  const yes = document.createElement('button');
  yes.type = 'button';
  yes.className = 'history-action danger';
  yes.textContent = t('yes');
  yes.addEventListener('click', async () => {
    confirmingClear = false;
    await chrome.storage.local.set({ [STORAGE_KEYS.history]: [] });
    allHistory = [];
    renderClearControls();
    renderHistory();
  });
  const no = document.createElement('button');
  no.type = 'button';
  no.className = 'link-btn';
  no.textContent = t('no');
  no.addEventListener('click', () => {
    confirmingClear = false;
    renderClearControls();
  });
  box.append(label, yes, no);
  wrap.appendChild(box);
}

function renderHistory() {
  const query = document.getElementById('searchInput').value.trim().toLowerCase();
  const list = document.getElementById('historyList');
  const empty = document.getElementById('emptyState');
  list.replaceChildren();

  const filtered = allHistory.filter((item) => {
    if (!query) return true;
    return (
      String(item.content || '').toLowerCase().includes(query) ||
      String(item.domain || '').toLowerCase().includes(query)
    );
  });

  if (filtered.length === 0) {
    empty.textContent = allHistory.length === 0 ? t('emptyHistory') : t('noMatches');
    empty.hidden = false;
    return;
  }
  empty.hidden = true;

  for (const item of filtered) {
    const li = document.createElement('li');
    li.className = 'history-item';

    const top = document.createElement('div');
    top.className = 'history-top';

    const domain = document.createElement('span');
    domain.className = 'history-domain';
    domain.textContent = item.domain || t('textType');

    const time = document.createElement('span');
    time.className = 'history-time';
    time.textContent = formatTime(item.timestamp);
    top.append(domain, time);

    const url = document.createElement('div');
    url.className = 'history-url';
    url.textContent = item.content;

    const actions = document.createElement('div');
    actions.className = 'history-actions';

    if (isSafeHttpUrl(item.content)) {
      const openBtn = document.createElement('button');
      openBtn.type = 'button';
      openBtn.className = 'history-action';
      openBtn.textContent = t('openTab');
      openBtn.addEventListener('click', () => {
        chrome.runtime.sendMessage({
          action: 'QRSNAP_OPEN_URL',
          url: item.content,
        });
      });
      actions.appendChild(openBtn);
    }

    const copyBtn = document.createElement('button');
    copyBtn.type = 'button';
    copyBtn.className = 'history-action';
    copyBtn.textContent = t('copy');
    copyBtn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(item.content);
        copyBtn.textContent = t('copied');
        setTimeout(() => {
          copyBtn.textContent = t('copy');
        }, 1200);
      } catch {
        // Clipboard permission unavailable
      }
    });
    actions.appendChild(copyBtn);

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'history-action danger';
    delBtn.textContent = t('deleteItem');
    delBtn.addEventListener('click', async () => {
      allHistory = allHistory.filter((entry) => entry.id !== item.id);
      await chrome.storage.local.set({ [STORAGE_KEYS.history]: allHistory });
      renderClearControls();
      renderHistory();
    });
    actions.appendChild(delBtn);

    li.append(top, url, actions);
    list.appendChild(li);
  }
}

function renderTexts() {
  document.documentElement.lang = currentLang;
  document.getElementById('tagline').textContent = t('tagline');
  document.getElementById('scanBtn').textContent = t('scanButton');
  document.getElementById('uploadLabel').textContent = t('uploadButton');
  document.getElementById('autoOpenLabel').textContent = t('autoOpenLabel');
  document.getElementById('autoOpenHint').textContent = t('autoOpenHint');
  document.getElementById('historyTitle').textContent = t('historyTitle');
  document.getElementById('searchInput').placeholder = t('searchPlaceholder');
  document.getElementById('shortcutLabel').textContent = t('shortcutLabel');

  document.querySelectorAll('.lang-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.lang === currentLang);
  });

  renderClearControls();
  renderHistory();
}

async function init() {
  const data = await chrome.storage.local.get([
    STORAGE_KEYS.lang,
    STORAGE_KEYS.history,
    STORAGE_KEYS.autoOpen,
  ]);
  if (['pl', 'en', 'ru'].includes(data[STORAGE_KEYS.lang])) {
    currentLang = data[STORAGE_KEYS.lang];
  }
  allHistory = Array.isArray(data[STORAGE_KEYS.history])
    ? data[STORAGE_KEYS.history]
    : [];
  document.getElementById('autoOpenToggle').checked =
    data[STORAGE_KEYS.autoOpen] !== false;

  renderTexts();

  document.querySelectorAll('.lang-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      currentLang = btn.dataset.lang;
      await chrome.storage.local.set({ [STORAGE_KEYS.lang]: currentLang });
      renderTexts();
    });
  });

  document.getElementById('autoOpenToggle').addEventListener('change', async (e) => {
    await chrome.storage.local.set({ [STORAGE_KEYS.autoOpen]: e.target.checked });
  });

  document.getElementById('searchInput').addEventListener('input', renderHistory);

  document.getElementById('scanBtn').addEventListener('click', () => {
    showStatus('', false);
    chrome.runtime.sendMessage({ action: 'QRSNAP_START_SCAN' }, (resp) => {
      if (resp && resp.ok) {
        window.close();
        return;
      }
      showStatus(t('restrictedTab'), false);
    });
  });

  document.getElementById('uploadInput').addEventListener('change', async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    showStatus('', false);

    try {
      const bitmap = await createImageBitmap(file);
      const canvas = document.createElement('canvas');
      canvas.width = bitmap.width;
      canvas.height = bitmap.height;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(bitmap, 0, 0);
      const imageData = ctx.getImageData(0, 0, bitmap.width, bitmap.height);
      const result = globalThis.jsQR(imageData.data, bitmap.width, bitmap.height, {
        inversionAttempts: 'attemptBoth',
      });
      if (!result || !result.data) {
        showStatus(t('overlayNotFound'), false);
        return;
      }
      chrome.runtime.sendMessage(
        { action: 'QRSNAP_DECODED', content: result.data, source: 'upload' },
        async (resp) => {
          const fresh = await chrome.storage.local.get(STORAGE_KEYS.history);
          allHistory = Array.isArray(fresh[STORAGE_KEYS.history])
            ? fresh[STORAGE_KEYS.history]
            : [];
          renderClearControls();
          renderHistory();
          if (resp && resp.ok) {
            showStatus(
              resp.opened ? t('overlayOpened') + ' ' + result.data : t('overlaySaved') + ' ' + result.data,
              true
            );
          }
        }
      );
    } catch {
      showStatus(t('uploadError'), false);
    } finally {
      e.target.value = '';
    }
  });
}

init();
