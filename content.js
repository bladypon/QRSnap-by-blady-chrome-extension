(() => {
  if (window.__QRSNAP_CONTENT_BOUND__) {
    return;
  }
  window.__QRSNAP_CONTENT_BOUND__ = true;

  let activeOverlay = null;
  let toastTimer = null;

  function removeOverlay() {
    if (activeOverlay && activeOverlay.parentNode) {
      activeOverlay.parentNode.removeChild(activeOverlay);
    }
    activeOverlay = null;
    document.removeEventListener('keydown', onKeyDown, true);
  }

  function showToast(text, tone) {
    const existing = document.getElementById('qrsnap-toast');
    if (existing && existing.parentNode) {
      existing.parentNode.removeChild(existing);
    }
    if (toastTimer) {
      clearTimeout(toastTimer);
    }

    const toast = document.createElement('div');
    toast.id = 'qrsnap-toast';
    toast.textContent = text;
    Object.assign(toast.style, {
      position: 'fixed',
      bottom: '24px',
      left: '50%',
      transform: 'translateX(-50%)',
      zIndex: '2147483647',
      maxWidth: '90vw',
      padding: '10px 16px',
      borderRadius: '8px',
      fontFamily: 'system-ui, -apple-system, sans-serif',
      fontSize: '13px',
      fontWeight: '500',
      lineHeight: '1.4',
      color: '#FFFFFF',
      background:
        tone === 'error' ? '#B91C1C' : tone === 'success' ? '#15803D' : '#111827',
      boxShadow: '0 10px 25px rgba(15, 23, 42, 0.25)',
      pointerEvents: 'none',
      whiteSpace: 'nowrap',
      overflow: 'hidden',
      textOverflow: 'ellipsis',
    });
    document.documentElement.appendChild(toast);
    toastTimer = setTimeout(() => {
      if (toast.parentNode) toast.parentNode.removeChild(toast);
    }, 3400);
  }

  function onKeyDown(e) {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      removeOverlay();
    }
  }

  function decodeRegionFromDataUrl(dataUrl, rect) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const scaleX = img.naturalWidth / window.innerWidth;
        const scaleY = img.naturalHeight / window.innerHeight;
        const sx = Math.max(0, Math.round(rect.left * scaleX));
        const sy = Math.max(0, Math.round(rect.top * scaleY));
        const sw = Math.max(1, Math.round(rect.width * scaleX));
        const sh = Math.max(1, Math.round(rect.height * scaleY));

        const canvas = document.createElement('canvas');
        canvas.width = sw;
        canvas.height = sh;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
        const imageData = ctx.getImageData(0, 0, sw, sh);

        if (typeof globalThis.jsQR !== 'function') {
          reject(new Error('JSQR_MISSING'));
          return;
        }

        const result = globalThis.jsQR(imageData.data, sw, sh, {
          inversionAttempts: 'attemptBoth',
        });
        resolve(result ? result.data : null);
      };
      img.onerror = () => reject(new Error('IMAGE_LOAD_FAILED'));
      img.src = dataUrl;
    });
  }

  function openSelectionOverlay(screenshotDataUrl, lang, autoOpen) {
    removeOverlay();
    const dict =
      (globalThis.QRSNAP_I18N && globalThis.QRSNAP_I18N[lang]) ||
      globalThis.QRSNAP_I18N.pl;

    const overlay = document.createElement('div');
    overlay.id = 'qrsnap-selection-overlay';
    Object.assign(overlay.style, {
      position: 'fixed',
      inset: '0',
      zIndex: '2147483646',
      cursor: 'crosshair',
      background: 'rgba(15, 23, 42, 0.38)',
      userSelect: 'none',
      touchAction: 'none',
    });

    const hint = document.createElement('div');
    hint.textContent = dict.overlayHint;
    Object.assign(hint.style, {
      position: 'fixed',
      top: '20px',
      left: '50%',
      transform: 'translateX(-50%)',
      padding: '8px 14px',
      borderRadius: '8px',
      background: '#111827',
      color: '#F9FAFB',
      fontFamily: 'system-ui, -apple-system, sans-serif',
      fontSize: '13px',
      fontWeight: '500',
      boxShadow: '0 8px 20px rgba(0,0,0,0.28)',
      pointerEvents: 'none',
      whiteSpace: 'nowrap',
    });

    const box = document.createElement('div');
    Object.assign(box.style, {
      position: 'fixed',
      display: 'none',
      border: '2px solid #2563EB',
      background: 'rgba(37, 99, 235, 0.12)',
      boxShadow: '0 0 0 9999px rgba(15, 23, 42, 0.38)',
      pointerEvents: 'none',
    });

    const sizeBadge = document.createElement('div');
    Object.assign(sizeBadge.style, {
      position: 'absolute',
      right: '0',
      bottom: '-26px',
      padding: '2px 7px',
      borderRadius: '4px',
      background: '#111827',
      color: '#FFFFFF',
      fontFamily: 'ui-monospace, SFMono-Regular, monospace',
      fontSize: '11px',
      whiteSpace: 'nowrap',
    });
    box.appendChild(sizeBadge);

    overlay.appendChild(hint);
    overlay.appendChild(box);
    document.documentElement.appendChild(overlay);
    activeOverlay = overlay;

    let dragging = false;
    let startX = 0;
    let startY = 0;
    let currentRect = null;

    overlay.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      removeOverlay();
    });

    overlay.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      e.preventDefault();
      dragging = true;
      startX = e.clientX;
      startY = e.clientY;
      currentRect = { left: startX, top: startY, width: 0, height: 0 };
      overlay.style.background = 'transparent';
      box.style.display = 'block';
      box.style.left = startX + 'px';
      box.style.top = startY + 'px';
      box.style.width = '0px';
      box.style.height = '0px';
      sizeBadge.textContent = '0 × 0 px';
      overlay.setPointerCapture(e.pointerId);
    });

    overlay.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const left = Math.min(startX, e.clientX);
      const top = Math.min(startY, e.clientY);
      const width = Math.abs(e.clientX - startX);
      const height = Math.abs(e.clientY - startY);
      currentRect = { left, top, width, height };
      box.style.left = left + 'px';
      box.style.top = top + 'px';
      box.style.width = width + 'px';
      box.style.height = height + 'px';
      sizeBadge.textContent = Math.round(width) + ' × ' + Math.round(height) + ' px';
    });

    overlay.addEventListener('pointerup', async () => {
      if (!dragging) return;
      dragging = false;
      const rect = currentRect;
      removeOverlay();

      if (!rect || rect.width < 16 || rect.height < 16) {
        showToast(dict.overlayTooSmall, 'error');
        return;
      }

      try {
        const decoded = await decodeRegionFromDataUrl(screenshotDataUrl, rect);
        if (!decoded) {
          showToast(dict.overlayNotFound, 'error');
          return;
        }

        chrome.runtime.sendMessage(
          {
            action: 'QRSNAP_DECODED',
            content: decoded,
            source: 'selection',
          },
          (resp) => {
            if (!resp || !resp.ok) {
              showToast(dict.overlayNotFound, 'error');
              return;
            }
            const preview =
              decoded.length > 56 ? decoded.slice(0, 56) + '…' : decoded;
            if (resp.isUrl) {
              const prefix =
                autoOpen && resp.opened ? dict.overlayOpened : dict.overlaySaved;
              showToast(prefix + ' ' + preview, 'success');
            } else {
              showToast(dict.overlayTextFound + ' ' + preview, 'info');
            }
          }
        );
      } catch {
        showToast(dict.overlayNotFound, 'error');
      }
    });

    document.addEventListener('keydown', onKeyDown, true);
  }

  chrome.runtime.onMessage.addListener((message) => {
    if (message && message.action === 'QRSNAP_OPEN_OVERLAY') {
      openSelectionOverlay(
        message.screenshotDataUrl,
        message.lang || globalThis.QRSNAP_DEFAULT_LANG || 'pl',
        message.autoOpen !== false
      );
    }
  });
})();
