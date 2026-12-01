# Contributing to JetBrains Mono for Chrome

Thank you for helping improve **JetBrains Mono for Chrome**!

## Local Development

1. Clone the repository:
   ```bash
   git clone https://github.com/a-abuzar/JetBrains-Mono-For-Chrome.git
   cd "JetBrains Mono For Chrome"
   ```
2. Open `chrome://extensions` in Google Chrome, enable **Developer mode**, click **Load unpacked**, and select the repository root folder.
3. Make changes and reload the extension in `chrome://extensions`.

## Running Verification Checks

Requires Node.js 20+ (and Google Chrome for E2E verification):

```bash
npm run validate   # Validate manifest.json, icons, and font files
npm test           # Run unit tests
npm run test:e2e   # Run real headless Chrome CDP E2E test suite
npm run build      # Build dist/unpacked and Chrome Web Store ZIP
```

## Commit Style

We follow [Conventional Commits](https://www.conventionalcommits.org/):
- `feat(scope): ...` for new features
- `fix(scope): ...` for bug fixes
- `docs: ...` for documentation updates
- `test(scope): ...` for test additions or updates
- `chore: ...` / `build: ...` / `ref: ...` for maintenance and refactors
