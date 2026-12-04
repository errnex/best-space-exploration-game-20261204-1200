// Takes Vela Drift's screenshots with headless Chrome over the DevTools
// protocol (Node 22+ has a built-in WebSocket client, so this needs nothing
// installed). It starts serve.ts, opens each shot in shots.json at exactly
// 1280x720, waits for the game's own window.__shotReady flag, collects any
// console error or page exception, and saves a JPEG per shot.
//
// Usage: node tools/shots.mjs [--live]   (--live also playtests the plain
// game URL for a few seconds and saves /tmp/vela-live.jpg)
import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const chrome = join(process.env.HOME, '.cache/ms-playwright/chromium-1255/chrome-linux64/chrome');
const SERVER_PORT = 8123;
const DEBUG_PORT = 9334;
const shots = JSON.parse(readFileSync(join(root, 'shots.json'), 'utf8'));
const live = process.argv.includes('--live');

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function waitFor(url, tries = 40) {
  for (let i = 0; i < tries; i += 1) {
    try {
      const res = await fetch(url);
      if (res.ok) return true;
    } catch {
      // Not up yet.
    }
    await sleep(250);
  }
  return false;
}

class Cdp {
  constructor(url) {
    this.socket = new WebSocket(url);
    this.nextId = 1;
    this.pending = new Map();
    this.errors = [];
    this.socket.addEventListener('message', (event) => {
      let msg;
      try {
        msg = JSON.parse(event.data);
      } catch {
        return;
      }
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message));
        else resolve(msg.result);
      }
      if (msg.method === 'Runtime.exceptionThrown') {
        this.errors.push(`exception: ${msg.params.exceptionDetails.text} ${msg.params.exceptionDetails.exception?.description ?? ''}`);
      }
      if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
        this.errors.push(`console.error: ${msg.params.args.map((a) => a.value ?? a.description ?? '').join(' ')}`);
      }
      if (msg.method === 'Log.entryAdded' && msg.params.entry.level === 'error') {
        // A missing favicon is not a game error; the page carries a data: icon.
        if (String(msg.params.entry.url ?? '').includes('favicon.ico')) return;
        this.errors.push(`log: ${msg.params.entry.text} ${msg.params.entry.url ?? ''}`);
      }
    });
  }

  ready() {
    return new Promise((resolve, reject) => {
      this.socket.addEventListener('open', resolve, { once: true });
      this.socket.addEventListener('error', reject, { once: true });
    });
  }

  send(method, params = {}) {
    const id = this.nextId;
    this.nextId += 1;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.socket.send(JSON.stringify({ id, method, params }));
    });
  }

  async evaluate(expression) {
    const result = await this.send('Runtime.evaluate', { expression, returnByValue: true });
    return result.result?.value;
  }
}

async function main() {
  const server = spawn('node', ['serve.ts', '--port', String(SERVER_PORT)], { cwd: root, stdio: 'ignore' });
  const chromeProc = spawn(chrome, [
    '--headless=new',
    '--no-sandbox',
    '--disable-gpu',
    `--remote-debugging-port=${DEBUG_PORT}`,
    '--window-size=1280,720',
    '--hide-scrollbars',
    '--force-device-scale-factor=1',
    'about:blank',
  ], { stdio: 'ignore' });

  let failures = 0;
  try {
    if (!await waitFor(`http://127.0.0.1:${SERVER_PORT}/`)) throw new Error('serve.ts did not come up');
    if (!await waitFor(`http://127.0.0.1:${DEBUG_PORT}/json/list`)) throw new Error('chrome did not come up');
    const targets = await (await fetch(`http://127.0.0.1:${DEBUG_PORT}/json/list`)).json();
    const page = targets.find((t) => t.type === 'page');
    if (!page) throw new Error('no page target');
    const cdp = new Cdp(page.webSocketDebuggerUrl);
    await cdp.ready();
    await cdp.send('Runtime.enable');
    await cdp.send('Page.enable');
    await cdp.send('Log.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });

    for (const shot of shots) {
      cdp.errors = [];
      await cdp.send('Page.navigate', { url: `http://127.0.0.1:${SERVER_PORT}/${shot.query}` });
      let ready = false;
      for (let i = 0; i < 100; i += 1) {
        await sleep(150);
        if (await cdp.evaluate('window.__shotReady === true')) {
          ready = true;
          break;
        }
      }
      if (!ready) {
        console.log(`SHOT ${shot.name}: __shotReady never set`);
        failures += 1;
        continue;
      }
      const title = await cdp.evaluate('document.title');
      if (String(title).startsWith('ERR:')) {
        console.log(`SHOT ${shot.name}: page error: ${title}`);
        failures += 1;
        continue;
      }
      const shotResult = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 85 });
      writeFileSync(join(root, 'screenshots', shot.name), Buffer.from(shotResult.data, 'base64'));
      console.log(`SHOT ${shot.name}: saved${cdp.errors.length ? ` — page errors: ${cdp.errors.join(' | ')}` : ''}`);
      if (cdp.errors.length > 0) failures += 1;
    }

    if (live) {
      cdp.errors = [];
      await cdp.send('Page.navigate', { url: `http://127.0.0.1:${SERVER_PORT}/` });
      await sleep(2500);
      const title = await cdp.evaluate('document.title');
      const hasCanvas = await cdp.evaluate('document.getElementById("game") !== null');
      console.log(`LIVE: title=${title} canvas=${hasCanvas} errors=${cdp.errors.join(' | ') || 'none'}`);
      if (String(title).startsWith('ERR:') || !hasCanvas || cdp.errors.length > 0) failures += 1;
      // Start the game and fly a little, to prove the loop runs without errors.
      await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', code: 'Space', key: ' ' });
      await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', code: 'Space', key: ' ' });
      await cdp.send('Input.dispatchKeyEvent', { type: 'rawKeyDown', code: 'KeyW', key: 'w' });
      await sleep(1800);
      await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', code: 'KeyW', key: 'w' });
      const state = await cdp.evaluate('window.__vela ? window.__vela() : "no-debug-handle"');
      console.log(`LIVE after flying: ${JSON.stringify(state)} errors=${cdp.errors.join(' | ') || 'none'}`);
      if (cdp.errors.length > 0) failures += 1;
      const liveShot = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 85 });
      writeFileSync('/tmp/vela-live.jpg', Buffer.from(liveShot.data, 'base64'));
      console.log('LIVE screenshot saved to /tmp/vela-live.jpg');
    }
  } finally {
    chromeProc.kill();
    server.kill();
  }
  if (failures > 0) {
    console.log(`DONE with ${failures} failure(s)`);
    process.exitCode = 1;
  } else {
    console.log('DONE: all shots clean');
  }
}

main().catch((err) => {
  console.error(`FATAL: ${err.message}`);
  process.exit(1);
});
