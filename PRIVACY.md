# Privacy Policy — JetBrains Mono for Chrome

**Last updated:** December 1, 2026

**JetBrains Mono for Chrome** is built to respect your privacy completely.

## Summary

- **No personal data is collected, transmitted, sold, or shared.**
- **Zero external network requests:** All 16 JetBrains Mono `.woff2` font files are bundled directly inside the extension package.
- **Zero analytics or tracking:** The extension contains no telemetry, crash reporters, ads, or third-party scripts.

## What Is Stored and Where

The extension stores only your configuration preferences using Chrome's built-in `chrome.storage.sync` API (falling back to `chrome.storage.local` if sync is unavailable):

- Global enable/pause state (`enabled`)
- OpenType font preferences (`ligatures`, `slashedZero`, `classicConstruction`, `fontWeight`, `forceMonospaceElements`)
- Domain filtering mode and user-entered site rules (`siteMode`, `siteList`)
- Optional user-entered CSS selectors (`customSelectors`)

All preferences remain inside your browser profile and (when Chrome Sync is enabled by you) your personal Google account sync storage. The developer never has access to your stored settings or browsing activity.

## Permissions Used

- **`storage`**: Saves and synchronizes your font and site-rule preferences.
- **`activeTab`**: Reads the hostname of the currently active tab *only* when you open the extension popup, enabling the one-click "Pause Site" / "Resume Site" control without requesting broad browsing history permissions.
- **Content script host access (`http://*/*`, `https://*/*`)**: Allows the extension to inject the bundled JetBrains Mono `@font-face` rules and style monospace/code elements on web pages according to your site rules. Page contents are never transmitted anywhere.

## Contact

If you have questions or privacy concerns, please open an issue in the [GitHub repository](https://github.com/a-abuzar/JetBrains-Mono-For-Chrome/issues).
