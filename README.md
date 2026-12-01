<div align="center">
  <img src="store-assets/promo-marquee-1400x560.png" alt="JetBrains Mono for Chrome" width="100%" />

  <h1>JetBrains Mono for Chrome</h1>
  <p>
    <strong>A clean Manifest V3 Chrome extension that automatically replaces monospace and code fonts across websites with JetBrains Mono.</strong>
  </p>

  <p>
    <img src="https://img.shields.io/badge/Manifest-V3-4C8BF5?style=flat-square" alt="Manifest V3" />
    <img src="https://img.shields.io/badge/Fonts-Bundled_Offline_(v2.304)-34D399?style=flat-square" alt="Offline Bundled Fonts" />
    <img src="https://img.shields.io/badge/Privacy-Zero_Data_Collection-7DD3FC?style=flat-square" alt="Zero Data Collection" />
    <img src="https://img.shields.io/badge/License-MIT_%2B_OFL--1.1-9CA3AF?style=flat-square" alt="MIT and OFL-1.1" />
  </p>
</div>

---

## Goal of This Project

Websites, documentation portals, issue trackers, and online sandboxes use dozens of inconsistent fallback monospace fonts (`Courier New`, `Consolas`, `Menlo`, etc.).

**JetBrains Mono for Chrome** solves that cleanly: it upgrades every monospace and code block on the web to **[JetBrains Mono](https://www.jetbrains.com/lp/mono/)** automatically — **100% offline**, **zero tracking**, and **ready for the Chrome Web Store**.

---

## Key Features

- **100% Offline Bundled Fonts** — Includes all 16 official JetBrains Mono v2.304 `.woff2` weights (`100` Thin to `800` ExtraBold, upright & italic). No external CDN requests, no Google Fonts lag, and works on strict-CSP sites like GitHub.
- **Smart Code & Editor Detection** — Replaces:
  - Semantic code elements (`<code>`, `<pre>`, `<kbd>`, `<samp>`, `<tt>`)
  - Common CSS monospace variables (`--font-mono`, `--fontStack-monospace`, `--bs-font-monospace`, etc.)
  - Popular web code editors (Monaco, CodeMirror, Ace, Highlight.js, Prism, Shiki)
  - Utility-classed monospace blocks (e.g. `.font-mono`, `div` code viewers), **open Shadow DOMs**, and **iframes**
- **Icon & Math Safe** — Automatically leaves icon fonts (`codicon`, Font Awesome, Material Icons, Octicons) and math renderers (`KaTeX`, `MathJax`) untouched.
- **OpenType Controls & Live Preview** — Toggle coding ligatures (`->`, `=>`, `!==`, `===`, `>=`), slashed zero (`0` vs `O`), classic glyph construction (`ss01`), or preferred base weight right from the popup or full Workbench.
- **Per-Site Filtering & Custom Selectors** — Pause or allow specific domains in one click from the toolbar popup, manage wildcard rules (`*.internal.dev`), add custom CSS selectors, and export/import JSON backups.
- **Non-Destructive Injection** — Uses `document.adoptedStyleSheets` at `document_start` to prevent flash of unstyled text without polluting the page DOM or breaking React/Next.js hydration.

---

## Screenshots

| Live Font Replacement & Ligatures | Popup Quick Controls |
| :---: | :---: |
| ![Live font replacement across code blocks, Shadow DOM, and iframes](store-assets/screenshots/01-live-page-replacement.png) | ![Extension popup with one-click site pause and live specimen](store-assets/screenshots/03-popup-controls.png) |

| Full OpenType Workbench & Site Rules |
| :---: |
| ![Options workbench with live typography playground](store-assets/screenshots/02-options-workbench.png) |

---

## Installation

### Option 1: Load Directly in Chrome (Developer Mode)

1. Download or clone this repository:
   ```bash
   git clone https://github.com/a-abuzar/JetBrains-Mono-For-Chrome.git
   ```
2. Open Chrome and go to `chrome://extensions`.
3. Enable **Developer mode** (top-right toggle).
4. Click **Load unpacked** and select the cloned `JetBrains Mono For Chrome` folder.

### Option 2: Build the Chrome Web Store Release Package

Requires Node.js 20+ and Python 3:

```bash
npm run build
```

This validates `manifest.json`, builds `dist/unpacked/`, and outputs the upload-ready archive at `dist/jetbrains-mono-for-chrome-v1.0.2.zip`.

---

## Project Structure

```text
├── manifest.json                   # Manifest V3 configuration (storage + activeTab only)
├── assets/
│   ├── fonts/                      # Official JetBrains Mono v2.304 WOFF2 fonts + OFL.txt
│   └── icons/                      # Extension icons (16, 32, 48, 128 px)
├── src/
│   ├── shared/
│   │   ├── jbm-core.js             # Host matching, font-stack heuristics, OpenType helpers
│   │   └── storage.js              # chrome.storage.sync wrapper with live change listener
│   ├── background/
│   │   └── service-worker.js       # MV3 initialization & per-tab paused/off badge state
│   ├── content/
│   │   ├── editor-bridge.js        # MAIN-world recalibration for Monaco, CodeMirror & Ace
│   │   ├── font-registry.js        # Shared @font-face declarations for all 16 weights
│   │   ├── style-builder.js        # Scoped CSS & OpenType rule builder (Light + Shadow DOM)
│   │   └── content.js              # document_start injector & batched MutationObserver
│   ├── popup/                      # Compact toolbar popup with live code specimen
│   └── options/                    # Full OpenType workbench, domain rules & JSON backup
├── scripts/
│   ├── validate-manifest.mjs       # MV3 & Chrome Web Store manifest compliance check
│   ├── build.mjs                   # Clean ZIP packager for Chrome Web Store upload
│   └── generate-assets.py          # Extension icon & promo tile generator
├── store-assets/                   # Chrome Web Store listing copy, tiles & screenshots
├── tests/                          # Unit tests & real Google Chrome CDP E2E suite
├── PRIVACY.md                      # Chrome Web Store privacy policy
└── LICENSE                         # MIT License (code) + SIL OFL 1.1 (fonts)
```

---

## Verification & Testing

```bash
npm run validate   # Check MV3 manifest, permissions hygiene, icons, and bundled fonts
npm test           # Run unit tests (host matching, font heuristics, CSS generation)
npm run test:e2e   # Launch real Chrome via CDP to verify strict CSP, Shadow DOM, iframes, and UI
```

---

## Privacy & Permissions

- **Zero data collection, zero analytics, zero remote scripts.** See [PRIVACY.md](PRIVACY.md).
- Uses only `storage` (save your preferences) and `activeTab` (read the current domain *only* when you open the popup).
- For Chrome Web Store submission instructions and review notes, see [store-assets/STORE_LISTING.md](store-assets/STORE_LISTING.md).

---

## License

- Extension source code: [MIT License](LICENSE)
- Bundled JetBrains Mono font files: [SIL Open Font License 1.1](assets/fonts/OFL.txt) by [JetBrains](assets/fonts/AUTHORS.txt)
