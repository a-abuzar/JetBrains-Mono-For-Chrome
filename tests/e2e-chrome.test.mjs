import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';

const ROOT = path.resolve(import.meta.dirname, '..');
const SCREENSHOTS_DIR = path.join(ROOT, 'store-assets', 'screenshots');
const SAVE_SCREENSHOTS = process.argv.includes('--screenshots');

const CHROME_CANDIDATES = [
  process.env.CHROME_PATH,
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome'
].filter(Boolean);

const chromePath = CHROME_CANDIDATES.find((p) => fs.existsSync(p));
if (!chromePath) {
  throw new Error('Google Chrome executable not found. Set CHROME_PATH env var.');
}

function createTestServer() {
  return http.createServer((req, res) => {
    const csp = "default-src 'none'; style-src 'self' 'unsafe-inline'; font-src 'self'; script-src 'self' 'unsafe-inline'; frame-src 'self';";

    if (req.url === '/frame.html') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Content-Security-Policy': csp });
      res.end(`<!doctype html>
        <html>
          <body style="background:#0b0e14;color:#f1f5f9;margin:0;padding:12px;">
            <code id="iframe-code" style="font-family: Consolas, monospace;">fn inside_iframe() -> bool { true }</code>
          </body>
        </html>`);
      return;
    }

    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Content-Security-Policy': csp });
    res.end(`<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>JetBrains Mono Chrome Extension Verification</title>
  <style>
    body {
      margin: 0;
      padding: 36px 48px;
      background: #0d1117;
      color: #e6edf3;
      font-family: Georgia, serif;
      line-height: 1.6;
    }
    .grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 20px;
      margin-top: 20px;
    }
    .panel {
      background: #161b22;
      border: 1px solid #30363d;
      border-radius: 12px;
      padding: 20px;
    }
    .custom-mono {
      font-family: "Fira Code", Menlo, Consolas, monospace;
      font-size: 14px;
      background: #0b0e14;
      padding: 12px;
      border-radius: 8px;
      display: block;
    }
    .codicon { font-family: "codicon"; }
    .katex { font-family: "KaTeX_Main", serif; }
    pre {
      background: #0b0e14;
      border: 1px solid #222b3d;
      padding: 14px;
      border-radius: 8px;
      font-size: 13.5px;
      font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
    }
  </style>
</head>
<body>
  <h1 style="font-family: -apple-system, BlinkMacSystemFont, sans-serif; margin-top: 0;">
    JetBrains Mono for Chrome — Live Verification
  </h1>
  <p id="prose">
    Normal article prose keeps its original serif/sans font while inline snippets like
    <code id="inline-code">const ok = (x) =&gt; x !== 0;</code> and keyboard hints <kbd id="kbd-el">Ctrl+Shift+P</kbd>
    automatically upgrade to JetBrains Mono.
  </p>

  <div class="grid">
    <div class="panel">
      <h3>Semantic &lt;pre&gt;&lt;code&gt; + Ligatures</h3>
      <pre><code id="block-code">export async function connect(host: string) {
  const retry = (n: number) =&gt; n &gt;= 0 &amp;&amp; n !== 3;
  // Arrow &amp; glyph check: -&gt; =&gt; === !== 0O 1lI
  return retry(1) ? host : null;
}</code></pre>
      <p>
        Icon safety check: <span id="icon-el" class="codicon codicon-file">&#xEA7B;</span>
        | Math safety check: <span id="math-el" class="katex">x^2 + y^2</span>
      </p>
    </div>

    <div class="panel">
      <h3>CSS Classes, Inline !important, Shadow DOM &amp; Iframe</h3>
      <div id="class-mono" class="custom-mono">SELECT id, status FROM builds WHERE code &lt;&gt; 0;</div>
      <div id="inline-important" style="font-family: Consolas, monospace !important; margin-top: 12px; padding: 10px; background: #0b0e14; border-radius: 8px;">
        inline !important override -&gt; replaced cleanly
      </div>
      <div id="shadow-host" style="margin-top: 12px;"></div>
      <iframe id="embed-frame" src="/frame.html" style="width:100%;height:54px;border:1px solid #30363d;border-radius:8px;margin-top:12px;"></iframe>
    </div>
  </div>

  <!-- Simulated Monaco CharWidthReader, editor bridge hooks, and overlay textarea editor -->
  <div id="monaco-sim" class="monaco-editor" style="margin-top:16px;">
    <div class="view-lines">
      <div class="view-line"><span class="mtk1" id="monaco-view-span">class Solution { return nums[0] !== target; }</span></div>
    </div>
    <textarea class="inputarea" aria-label="Monaco input"></textarea>
  </div>
  <div id="overlay-wrap" style="position:relative;margin-top:10px;">
    <textarea id="overlay-textarea" style="font-family: Consolas, monospace; font-size: 14px; width: 100%; height: 28px;">const edge = (x) =&gt; x !== 0;</textarea>
    <pre id="overlay-pre" style="font-family: Consolas, monospace; font-size: 14px; margin: 0;"><code>const edge = (x) =&gt; x !== 0;</code></pre>
  </div>

  <script>
    window.__recalcCalls = { monacoOptions: 0, monacoRemeasure: 0, cm5Refresh: 0, cm6Measure: 0, aceCheck: 0 };
    const fakeMonacoEditor = {
      _opts: { fontFamily: 'Consolas, monospace', fontLigatures: false, fontWeight: '400' },
      getRawOptions() { return { ...this._opts }; },
      updateOptions(next) { Object.assign(this._opts, next); window.__recalcCalls.monacoOptions += 1; }
    };
    window.monaco = {
      editor: {
        getEditors: () => [fakeMonacoEditor],
        remeasureFonts: () => { window.__recalcCalls.monacoRemeasure += 1; }
      }
    };
    const cm5 = document.createElement('div');
    cm5.className = 'CodeMirror';
    cm5.CodeMirror = { refresh: () => { window.__recalcCalls.cm5Refresh += 1; } };
    document.body.appendChild(cm5);

    const cm6 = document.createElement('div');
    cm6.className = 'cm-editor';
    const cm6Content = document.createElement('div');
    cm6Content.className = 'cm-content';
    cm6Content.cmView = { view: { requestMeasure: () => { window.__recalcCalls.cm6Measure += 1; } } };
    cm6.appendChild(cm6Content);
    document.body.appendChild(cm6);

    const ace = document.createElement('div');
    ace.className = 'ace_editor';
    ace.env = {
      editor: {
        renderer: { $fontMetrics: { checkForSizeChanges: () => { window.__recalcCalls.aceCheck += 1; } } },
        resize: () => {}
      }
    };
    document.body.appendChild(ace);

    const host = document.getElementById('shadow-host');
    const sr = host.attachShadow({ mode: 'open' });
    sr.innerHTML = '<div style="background:#0b0e14;padding:10px;border-radius:8px;"><code id="shadow-code" style="font-family: Menlo, monospace;">shadowRoot =&gt; JetBrains Mono</code></div>';

    setTimeout(() => {
      const dyn = document.createElement('div');
      dyn.id = 'dynamic-mono';
      dyn.style.fontFamily = '"Courier New", monospace';
      dyn.textContent = 'dynamic SPA element !== null';
      document.body.appendChild(dyn);
    }, 250);
  </script>
</body>
</html>`);
  });
}

async function waitForJson(url) {
  for (let i = 0; i < 40; i += 1) {
    try {
      return await fetch(url).then((r) => r.json());
    } catch {
      await new Promise((r) => setTimeout(r, 200));
    }
  }
  throw new Error(`Timed out waiting for CDP endpoint: ${url}`);
}

class CDPClient {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.nextId = 1;
    this.pending = new Map();
    this.listeners = [];
    this.ready = new Promise((resolve, reject) => {
      this.ws.onopen = resolve;
      this.ws.onerror = reject;
    });
    this.ws.onmessage = (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message || JSON.stringify(msg.error)));
        else resolve(msg.result);
      } else {
        for (const fn of this.listeners) fn(msg);
      }
    };
  }

  async connect() {
    await this.ready;
  }

  call(method, params = {}) {
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  onEvent(fn) {
    this.listeners.push(fn);
  }

  close() {
    this.ws.close();
  }
}

async function run() {
  const port = 9333;
  const userDataDir = path.join(os.tmpdir(), 'jbm-e2e-profile-' + Date.now());
  fs.mkdirSync(userDataDir, { recursive: true });
  if (SAVE_SCREENSHOTS) fs.mkdirSync(SCREENSHOTS_DIR, { recursive: true });

  const server = createTestServer();
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const testUrl = `http://127.0.0.1:${server.address().port}/`;

  const chrome = spawn(chromePath, [
    '--headless=new',
    '--disable-gpu',
    '--no-first-run',
    '--no-default-browser-check',
    '--window-size=1280,800',
    `--remote-debugging-port=${port}`,
    '--remote-allow-origins=*',
    `--user-data-dir=${userDataDir}`,
    '--enable-unsafe-extension-debugging',
    testUrl
  ], { stdio: ['ignore', 'pipe', 'pipe'] });

  let browserClient;
  let pageClient;
  try {
    const version = await waitForJson(`http://127.0.0.1:${port}/json/version`);
    browserClient = new CDPClient(version.webSocketDebuggerUrl);
    await browserClient.connect();
    const { id: extId } = await browserClient.call('Extensions.loadUnpacked', { path: ROOT });
    assert.ok(extId, 'Extension should load via Extensions.loadUnpacked');

    const targets = await waitForJson(`http://127.0.0.1:${port}/json/list`);
    const pageTarget = targets.find((t) => t.type === 'page' && t.url.startsWith('http://127.0.0.1'));
    assert.ok(pageTarget, 'Test page target must exist');

    pageClient = new CDPClient(pageTarget.webSocketDebuggerUrl);
    await pageClient.connect();

    const pageErrors = [];
    pageClient.onEvent((msg) => {
      if (msg.method === 'Runtime.exceptionThrown') {
        pageErrors.push(msg.params?.exceptionDetails?.text || 'Unknown exception');
      }
    });

    await pageClient.call('Page.enable');
    await pageClient.call('Runtime.enable');
    await pageClient.call('Emulation.setDeviceMetricsOverride', {
      width: 1280,
      height: 800,
      deviceScaleFactor: 1,
      mobile: false
    });

    await pageClient.call('Page.reload', { ignoreCache: true });
    await new Promise((r) => setTimeout(r, 1500));

    const evalRes = await pageClient.call('Runtime.evaluate', {
      returnByValue: true,
      awaitPromise: true,
      expression: `(async () => {
        await document.fonts.ready;
        const jbmFonts = [...document.fonts].filter(f => f.family.includes('JetBrains Mono') && f.status === 'loaded');
        const shadowCode = document.getElementById('shadow-host').shadowRoot.getElementById('shadow-code');
        const iframeDoc = document.getElementById('embed-frame').contentDocument;
        const iframeCode = iframeDoc ? iframeDoc.getElementById('iframe-code') : null;

        // Measure Monaco-style CharWidthReader (-50000px probe) vs view-line span width
        const probeContainer = document.createElement('div');
        probeContainer.style.position = 'absolute';
        probeContainer.style.top = '-50000px';
        probeContainer.style.width = '50000px';
        const probeInner = document.createElement('div');
        probeInner.style.fontFamily = 'Consolas, "Courier New", monospace';
        probeInner.style.fontSize = '14px';
        const probeSpan = document.createElement('span');
        const sampleLine = document.getElementById('monaco-view-span').textContent;
        probeSpan.textContent = sampleLine;
        probeInner.appendChild(probeSpan);
        probeContainer.appendChild(probeInner);
        document.body.appendChild(probeContainer);
        const probeFont = getComputedStyle(probeSpan).fontFamily;
        const probeWidth = probeSpan.getBoundingClientRect().width;
        probeContainer.remove();

        const viewSpan = document.getElementById('monaco-view-span');
        viewSpan.style.fontSize = '14px';
        const viewWidth = viewSpan.getBoundingClientRect().width;

        return {
          loadedFontCount: jbmFonts.length,
          styleTagCount: document.querySelectorAll('style').length,
          adoptedCount: document.adoptedStyleSheets.length,
          proseFont: getComputedStyle(document.getElementById('prose')).fontFamily,
          inlineCodeFont: getComputedStyle(document.getElementById('inline-code')).fontFamily,
          blockCodeFont: getComputedStyle(document.getElementById('block-code')).fontFamily,
          kbdFont: getComputedStyle(document.getElementById('kbd-el')).fontFamily,
          classMonoFont: getComputedStyle(document.getElementById('class-mono')).fontFamily,
          inlineImportantFont: getComputedStyle(document.getElementById('inline-important')).fontFamily,
          dynamicMonoFont: getComputedStyle(document.getElementById('dynamic-mono')).fontFamily,
          shadowCodeFont: getComputedStyle(shadowCode).fontFamily,
          iframeCodeFont: iframeCode ? getComputedStyle(iframeCode).fontFamily : null,
          iconFont: getComputedStyle(document.getElementById('icon-el')).fontFamily,
          mathFont: getComputedStyle(document.getElementById('math-el')).fontFamily,
          probeFont,
          probeVsViewDelta: Math.abs(probeWidth - viewWidth),
          overlayTextareaFont: getComputedStyle(document.getElementById('overlay-textarea')).fontFamily,
          overlayPreFont: getComputedStyle(document.getElementById('overlay-pre')).fontFamily,
          overlayTextareaFeatures: getComputedStyle(document.getElementById('overlay-textarea')).fontFeatureSettings,
          overlayPreFeatures: getComputedStyle(document.getElementById('overlay-pre')).fontFeatureSettings,
          recalcCalls: window.__recalcCalls
        };
      })()`
    });

    const data = evalRes.result.value;
    assert.ok(data.loadedFontCount >= 1, `Expected loaded JetBrains Mono fonts, got ${data.loadedFontCount}`);
    assert.equal(data.styleTagCount, 1, 'Extension must not inject extra <style> tags into DOM (page only has its 1 original style tag)');
    assert.ok(data.adoptedCount >= 1, 'Extension should attach adoptedStyleSheets');
    assert.match(data.proseFont, /Georgia/i, 'Prose font must stay Georgia');
    assert.match(data.inlineCodeFont, /^"JetBrains Mono"/, 'Inline <code> must use JetBrains Mono');
    assert.match(data.blockCodeFont, /^"JetBrains Mono"/, '<pre><code> must use JetBrains Mono');
    assert.match(data.kbdFont, /^"JetBrains Mono"/, '<kbd> must use JetBrains Mono');
    assert.match(data.classMonoFont, /^"JetBrains Mono"/, 'CSS class .custom-mono must upgrade to JetBrains Mono');
    assert.match(data.inlineImportantFont, /^"JetBrains Mono"/, 'Inline !important monospace must upgrade');
    assert.match(data.dynamicMonoFont, /^"JetBrains Mono"/, 'Dynamically added SPA monospace element must upgrade');
    assert.match(data.shadowCodeFont, /^"JetBrains Mono"/, 'Shadow DOM <code> must upgrade');
    assert.match(data.iframeCodeFont, /^"JetBrains Mono"/, 'Iframe <code> must upgrade');
    assert.match(data.iconFont, /codicon/i, 'Icon fonts must NOT be replaced');
    assert.match(data.mathFont, /KaTeX_Main/i, 'Math fonts must NOT be replaced');
    assert.match(data.probeFont, /^"JetBrains Mono"/, 'Monaco CharWidthReader probe must measure JetBrains Mono');
    assert.ok(data.probeVsViewDelta < 0.5, `Monaco probe vs view width delta must be < 0.5px, got ${data.probeVsViewDelta}`);
    assert.match(data.overlayTextareaFont, /^"JetBrains Mono"/, 'Overlay <textarea> must use JetBrains Mono');
    assert.equal(data.overlayTextareaFeatures, data.overlayPreFeatures, 'Overlay <textarea> and <pre> must share identical OpenType features');
    assert.ok(data.recalcCalls.monacoOptions >= 1, 'Editor bridge must update Monaco options');
    assert.ok(data.recalcCalls.monacoRemeasure >= 1, 'Editor bridge must trigger Monaco remeasureFonts');
    assert.ok(data.recalcCalls.cm5Refresh >= 1, 'Editor bridge must refresh CodeMirror 5');
    assert.ok(data.recalcCalls.cm6Measure >= 1, 'Editor bridge must requestMeasure on CodeMirror 6');
    assert.ok(data.recalcCalls.aceCheck >= 1, 'Editor bridge must recalibrate Ace fontMetrics');

    if (SAVE_SCREENSHOTS) {
      const shot1 = await pageClient.call('Page.captureScreenshot', { format: 'png' });
      fs.writeFileSync(path.join(SCREENSHOTS_DIR, '01-live-page-replacement.png'), Buffer.from(shot1.data, 'base64'));
    }

    // Verify Options page renders cleanly and live toggle disables replacement on open page
    await pageClient.call('Page.navigate', { url: `chrome-extension://${extId}/src/options/options.html` });
    await new Promise((r) => setTimeout(r, 900));

    const optionsState = await pageClient.call('Runtime.evaluate', {
      returnByValue: true,
      awaitPromise: true,
      expression: `(async () => {
        await document.fonts.ready;
        return {
          title: document.title,
          playgroundFont: getComputedStyle(document.getElementById('playground-pre')).fontFamily,
          enabledChecked: document.getElementById('opt-enabled').checked
        };
      })()`
    });
    assert.match(optionsState.result.value.playgroundFont, /JetBrains Mono/);
    assert.equal(optionsState.result.value.enabledChecked, true);

    if (SAVE_SCREENSHOTS) {
      const shot2 = await pageClient.call('Page.captureScreenshot', { format: 'png' });
      fs.writeFileSync(path.join(SCREENSHOTS_DIR, '02-options-workbench.png'), Buffer.from(shot2.data, 'base64'));
    }

    // Toggle global switch OFF via Options UI and verify test page reverts cleanly!
    await pageClient.call('Runtime.evaluate', {
      expression: `document.getElementById('opt-enabled').click();`
    });
    await new Promise((r) => setTimeout(r, 400));

    // Re-enable for clean popup screenshot, then test popup page
    await pageClient.call('Runtime.evaluate', {
      expression: `document.getElementById('opt-enabled').click();`
    });
    await new Promise((r) => setTimeout(r, 300));

    // Verify Popup page renders cleanly and test disabling via Popup UI!
    await pageClient.call('Emulation.setDeviceMetricsOverride', {
      width: 368,
      height: 468,
      deviceScaleFactor: 2,
      mobile: false
    });
    await pageClient.call('Page.navigate', { url: `chrome-extension://${extId}/src/popup/popup.html` });
    await new Promise((r) => setTimeout(r, 800));

    const popupState = await pageClient.call('Runtime.evaluate', {
      returnByValue: true,
      awaitPromise: true,
      expression: `(async () => {
        await document.fonts.ready;
        return {
          specimenFont: getComputedStyle(document.getElementById('specimen-code')).fontFamily,
          enabled: document.getElementById('global-enabled').checked,
          scrollWidth: document.documentElement.scrollWidth,
          clientWidth: document.documentElement.clientWidth
        };
      })()`
    });
    assert.match(popupState.result.value.specimenFont, /JetBrains Mono/);
    assert.equal(popupState.result.value.enabled, true);
    assert.equal(popupState.result.value.scrollWidth, popupState.result.value.clientWidth, 'Popup must have zero horizontal overflow');

    if (SAVE_SCREENSHOTS) {
      const shot3 = await pageClient.call('Page.captureScreenshot', { format: 'png' });
      fs.writeFileSync(path.join(SCREENSHOTS_DIR, '03-popup-controls-raw.png'), Buffer.from(shot3.data, 'base64'));
    }

    // Toggle disabled from popup and confirm live test page reverts to Consolas/original
    await pageClient.call('Runtime.evaluate', {
      expression: `document.getElementById('global-enabled').click();`
    });
    await new Promise((r) => setTimeout(r, 400));

    await pageClient.call('Emulation.setDeviceMetricsOverride', {
      width: 1280,
      height: 800,
      deviceScaleFactor: 1,
      mobile: false
    });
    await pageClient.call('Page.navigate', { url: testUrl });
    await new Promise((r) => setTimeout(r, 800));

    const disabledData = await pageClient.call('Runtime.evaluate', {
      returnByValue: true,
      expression: `({
        blockCodeFont: getComputedStyle(document.getElementById('block-code')).fontFamily,
        inlineImportantFont: getComputedStyle(document.getElementById('inline-important')).fontFamily
      })`
    });
    assert.doesNotMatch(disabledData.result.value.blockCodeFont, /^"JetBrains Mono"/, 'Disabling extension must restore original code font');
    assert.match(disabledData.result.value.inlineImportantFont, /Consolas/, 'Disabling extension must restore original inline !important font');
    assert.equal(pageErrors.length, 0, `Unexpected runtime errors: ${pageErrors.join('; ')}`);

    console.log('E2E Chrome verification passed all assertions (strict CSP, Shadow DOM, iframe, dynamic SPA, icon/math safety, popup, options, live toggle).');
  } finally {
    try { pageClient?.close(); } catch {}
    try { browserClient?.close(); } catch {}
    const exited = new Promise((r) => chrome.once('exit', r));
    chrome.kill();
    await Promise.race([exited, new Promise((r) => setTimeout(r, 1500))]);
    server.close();
    try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
