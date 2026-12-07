// Reusable CDP browser utility: Node's WebSocket, no automation dependencies.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

export const repository = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const delay = ms => new Promise(done => setTimeout(done, ms));

export async function waitFor(test, label, budget = 12000) {
  const start = Date.now(); let problem;
  while (Date.now() - start < budget) {
    try { const result = await test(); if (result) return result; } catch (error) { problem = error; }
    await delay(25);
  }
  throw new Error(label + (problem ? ': ' + problem.message : ''));
}

export async function openBrowser(work) {
  const candidates = [process.env.CHROME_PATH, '/home/hatch/.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell', '/home/hatch/.cache/ms-playwright/chromium_headless_shell-1193/chrome-linux/headless_shell'].filter(Boolean);
  const executable = candidates.find(p => existsSync(p));
  if (!executable) throw new Error('Set CHROME_PATH to an installed Chrome headless executable.');
  mkdirSync(work, { recursive: true });
  const origin = 'http://127.0.0.1:8080', debug = 'http://127.0.0.1:9239';
  const report = { errors: [], failedRequests: [], externalRequests: [], httpErrors: [], requests: [] };
  let diagnostics = '', socket, serial = 0;
  const pending = new Map();
  const server = spawn(process.execPath, [resolve(repository, 'serve.ts')], { cwd: work, stdio: ['ignore', 'pipe', 'pipe'] });
  server.stdout.on('data', b => { diagnostics += b; }); server.stderr.on('data', b => { diagnostics += b; });
  let chrome;
  const close = () => { socket?.close(); chrome?.kill('SIGTERM'); server.kill('SIGTERM'); for (const task of pending.values()) clearTimeout(task.timer); };
  try {
    await waitFor(async () => (await fetch(origin)).ok, 'Static server');
    chrome = spawn(executable, ['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage', '--disable-background-networking', '--disable-component-update', '--disable-sync', '--no-first-run', '--hide-scrollbars', '--remote-debugging-port=9239', '--window-size=1280,720', '--user-data-dir=' + resolve(work, 'chrome-profile'), 'about:blank'], { cwd: work, stdio: ['ignore', 'pipe', 'pipe'] });
    chrome.stdout.on('data', b => { diagnostics += b; }); chrome.stderr.on('data', b => { diagnostics += b; });
    const page = await waitFor(async () => (await (await fetch(debug + '/json/list')).json()).find(p => p.type === 'page'), 'Browser CDP target');
    socket = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise((done, fail) => { socket.addEventListener('open', done, { once: true }); socket.addEventListener('error', fail, { once: true }); });
    socket.addEventListener('message', event => {
      const message = JSON.parse(event.data), waiting = pending.get(message.id), p = message.params;
      if (waiting) { clearTimeout(waiting.timer); pending.delete(message.id); message.error ? waiting.reject(new Error(JSON.stringify(message.error))) : waiting.resolve(message.result); }
      if (message.method === 'Runtime.exceptionThrown') report.errors.push(p.exceptionDetails.exception?.description || p.exceptionDetails.text);
      if (message.method === 'Runtime.consoleAPICalled' && p.type === 'error') report.errors.push(p.args.map(a => a.value || a.description).join(' '));
      if (message.method === 'Network.requestWillBeSent') {
        report.requests.push(p.request.url.startsWith('data:') ? 'data:(capture decode)' : p.request.url);
        if (!p.request.url.startsWith(origin + '/') && !p.request.url.startsWith('data:')) report.externalRequests.push(p.request.url);
      }
      if (message.method === 'Network.loadingFailed') report.failedRequests.push({ error: p.errorText, canceled: !!p.canceled });
      if (message.method === 'Network.responseReceived' && p.response.status >= 400) report.httpErrors.push({ url: p.response.url, status: p.response.status });
    });
    function cdp(method, params = {}) {
      const id = ++serial;
      return new Promise((done, fail) => {
        const timer = setTimeout(() => { pending.delete(id); fail(new Error('CDP timeout: ' + method)); }, 20000);
        pending.set(id, { resolve: done, reject: fail, timer }); socket.send(JSON.stringify({ id, method, params }));
      });
    }
    async function evaluate(expression) {
      const result = await cdp('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
      if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
      return result.result.value;
    }
    async function navigate(query = '') {
      await cdp('Page.navigate', { url: origin + '/' + query });
      await waitFor(() => evaluate(`location.search === ${JSON.stringify(query)} && !!window.__roof && document.readyState === 'complete'`), 'Game startup');
      await evaluate('new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)))');
    }
    async function keyDown(key, code, modifiers = 0) {
      const vk = { ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40, Escape: 27, Tab: 9, Space: 32, ShiftLeft: 16, KeyP: 80, KeyR: 82, KeyM: 77, KeyX: 88 }[code] || key.toUpperCase().charCodeAt(0);
      await cdp('Input.dispatchKeyEvent', { type: 'keyDown', key, code, modifiers, windowsVirtualKeyCode: vk });
    }
    async function keyUp(key, code) { await cdp('Input.dispatchKeyEvent', { type: 'keyUp', key, code }); }
    async function key(key, code) { await keyDown(key, code); await keyUp(key, code); }
    async function click(x, y) {
      await cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
      await cdp('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
      await cdp('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
    }
    async function screenshot() { return Buffer.from((await cdp('Page.captureScreenshot', { format: 'jpeg', quality: 91, fromSurface: true, captureBeyondViewport: false })).data, 'base64'); }
    await cdp('Page.enable'); await cdp('Runtime.enable'); await cdp('Network.enable');
    await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
    report.browser = await cdp('Browser.getVersion'); report.executable = executable;
    return { report, cdp, evaluate, navigate, keyDown, keyUp, key, click, screenshot, close, diagnostics: () => diagnostics };
  } catch (error) { close(); throw error; }
}
