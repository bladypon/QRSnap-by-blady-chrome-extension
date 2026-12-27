# QRSnap — Chrome Extension

QRSnap is a lightweight Manifest V3 Chrome extension for capturing and decoding QR codes directly from the active browser tab or from an image file. It supports optional automatic opening of safe `http`/`https` links, local scan history with search, and built-in UI localization in Polish, English, and Russian.

## Features

- **Screen region capture (`Alt+Shift+Q`)**: Triggers an on-page selection overlay so you can drag a box around any QR code and cancel with `Esc`.
- **Image file scanning**: Decode QR codes from uploaded image files inside the extension popup.
- **Safe auto-open toggle**: Optionally opens decoded URLs in a new tab while keeping non-HTTP text safely in history.
- **Local scan history**: Persists scanned links and text entries in `chrome.storage.local` with live search, copy-to-clipboard, individual deletion, and bulk clear confirmation.
- **Multi-language UI**: Ships with `pl`, `en`, and `ru` strings (defaulting to `pl` via `QRSNAP_DEFAULT_LANG`).
- **Local decoding**: Uses a bundled `jsQR` library rather than external decoding APIs.

## Screenshot

<img width="435" height="511" alt="Zrzut ekranu 2026-12-27 155220" src="https://github.com/user-attachments/assets/706586de-3e9f-467f-a923-876ce173728c" />

## Installation

1. Download the latest release archive (`.zip`) from the [Releases](https://github.com/bladypon/QRSnap-by-blady-chrome-extension/releases) page and unpack it into a permanent folder.
2. Open Google Chrome and navigate to `chrome://extensions`.
3. Enable **Developer mode** using the toggle in the top-right corner.
4. Click **Load unpacked** and select the extracted folder containing the `manifest.json` file.
5. Pin **QRSnap** to your browser toolbar for quick access (or use the `Alt+Shift+Q` shortcut).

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



    
    





