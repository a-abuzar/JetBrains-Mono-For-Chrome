# Chrome Web Store Submission Guide

Use this checklist and copy when submitting **JetBrains Mono for Chrome** to the Chrome Web Store Developer Dashboard.

## 1. Upload Package

Build the clean store-ready archive (with `manifest.json` at root):

```bash
npm run build
```

Upload: `dist/jetbrains-mono-for-chrome-v1.0.1.zip`

## 2. Store Listing Copy

- **Extension Name:** `JetBrains Mono for Chrome`
- **Summary (127 / 132 chars):**
  `Replace monospace and code font families across websites with JetBrains Mono, with coding ligatures and per-site controls.`
- **Category:** `Developer Tools`
- **Language:** `English`
- **Homepage / Support URL:** `https://github.com/a-abuzar/JetBrains-Mono-For-Chrome`
- **Privacy Policy URL:** `https://github.com/a-abuzar/JetBrains-Mono-For-Chrome/blob/main/PRIVACY.md`

### Detailed Description

```text
Make every code snippet, documentation page, and web editor effortless to read with JetBrains Mono.

JetBrains Mono for Chrome automatically replaces default monospace and code font families across websites with the official JetBrains Mono typeface — completely offline with zero external network requests.

KEY FEATURES
• Full Offline Font Family: Bundles all 16 official JetBrains Mono v2.304 WOFF2 weights (Thin 100 through ExtraBold 800, upright & italic).
• Coding Ligatures & OpenType Controls: Toggle programming ligatures (-> => === !== >=), slashed zero (0 vs O), classic construction (ss01), or lock a preferred base weight.
• Smart Monospace Detection: Targets semantic code tags (<code>, <pre>, <kbd>, <samp>, <tt>), CSS monospace variables (--font-mono, --fontStack-monospace), popular web editors (Monaco, CodeMirror, Ace), Shadow DOMs, and embedded iframes — while safely leaving icon fonts (Codicons, Font Awesome, Material Icons) and math engines (KaTeX, MathJax) untouched.
• Per-Site Rules & One-Click Popup: Pause or allow specific domains right from the toolbar popup, or configure wildcard rules (*.example.com) and custom CSS selectors in the Workbench.
• Live Preview Playground: Test TypeScript, Rust, CSS, and ligatures live in both the popup and full options page.
• Zero Tracking, Zero Bloat: Manifest V3 native, uses Shadow-DOM-friendly adoptedStyleSheets with no external CDN calls or analytics.
```

## 3. Graphic Assets to Upload

- **Store Icon (`128x128`):** `assets/icons/icon-128.png`
- **Small Promo Tile (`440x280`):** `store-assets/promo-small-440x280.png`
- **Marquee Promo Tile (`1400x560`):** `store-assets/promo-marquee-1400x560.png`
- **Screenshots (`1280x800`):**
  1. `store-assets/screenshots/01-live-page-replacement.png`
  2. `store-assets/screenshots/02-options-workbench.png`
  3. `store-assets/screenshots/03-popup-controls.png`

## 4. Reviewer Permission Justifications

- **Single Purpose Description:**
  `Replaces monospace and code font families on web pages with the bundled JetBrains Mono typeface.`
- **`storage` Justification:**
  `Used to store and synchronize the user's typography preferences (ligatures, slashed zero, weight), domain exclusion/allowlist rules, and optional custom CSS selectors.`
- **`activeTab` Justification:**
  `Used exclusively when the user opens the toolbar popup to read the active tab's hostname and enable one-click per-domain pause/resume without requesting the broad "tabs" permission.`
- **Host Permission (`http://*/*`, `https://*/*`) Justification:**
  `Required so the content script can inject bundled @font-face declarations and style monospace/code elements across arbitrary developer documentation, repositories, and web editors chosen by the user.`
- **Remote Code:**
  `No remote code is used. All JavaScript and WOFF2 font binaries are packaged directly inside the extension archive.`

## 5. Privacy Practices Tab

- **Data collection:** Does NOT collect or transmit any user data.
- **Website content / browsing history:** Checked only transiently in-browser to match user-configured domain rules and style monospace DOM elements; never stored or sent off-device.
