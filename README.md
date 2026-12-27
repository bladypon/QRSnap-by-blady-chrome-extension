# QRSnap — Chrome Extension

QRSnap is a lightweight Manifest V3 Chrome extension for capturing and decoding QR codes directly from the active browser tab or from an image file[cite: 1, 2, 3, 5, 6, 11]. It supports optional automatic opening of safe `http`/`https` links, local scan history with search, and built-in UI localization in Polish, English, and Russian[cite: 1, 5, 6, 11].

## Features

- **Screen region capture (`Alt+Shift+Q`)**: Triggers an on-page selection overlay so you can drag a box around any QR code and cancel with `Esc`.
- **Image file scanning**: Decode QR codes from uploaded image files inside the extension popup.
- **Safe auto-open toggle**: Optionally opens decoded `http`/`https` URLs in a new tab while keeping non-HTTP text safely in history[cite: 1, 5, 6, 11].
- **Local scan history**: Persists scanned links and text entries in `chrome.storage.local` with live search, copy-to-clipboard, individual deletion, and bulk clear confirmation[cite: 1, 5, 6, 11].
- **Multi-language UI (`i18n`)**: Ships with `pl`, `en`, and `ru` strings (defaulting to `pl` via `QRSNAP_DEFAULT_LANG`).
- **Local decoding**: Uses a bundled `jsQR` library rather than external decoding APIs[cite: 1, 5, 6, 7, 10].

## Project Structure

```text
.
├── manifest.json
├── background.js
├── content.js
├── i18n.js
├── popup.html
├── popup.css
├── popup.js
├── README.md
├── lib/
│   └── jsQR.js
└── icons/
    ├── icon16.png
    ├── icon48.png
    └── icon128.png
<img width="440" height="512" alt="Zrzut ekranu 2026-12-27 151049" src="https://github.com/user-attachments/assets/bff8024b-5b5a-4728-a13e-24918bb15d18" />
