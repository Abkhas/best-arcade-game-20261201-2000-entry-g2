// Render the four authored frames from the LIVE canvas with headless Chrome.
// Local static server + Chrome DevTools Protocol, JPEG under 256 KiB each.
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { readFile, mkdir, writeFile, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import os from 'node:os';

const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));
const GAME_DIR = join(ROOT, 'game');
const OUT_DIR = join(ROOT, 'screenshots');
const CHROME = process.env.CHROME_PATH
  || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT = 8123;
const CDP_PORT = 9333;
const W = 1280;
const H = 720;
const MAX_BYTES = 262144;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.json': 'application/json',
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function serve() {
  const server = createServer(async (req, res) => {
    const url = new URL(req.url, 'http://127.0.0.1');
    let path = decodeURIComponent(url.pathname);
    if (path === '/') path = '/index.html';
    const file = join(GAME_DIR, path);
    if (!file.startsWith(GAME_DIR) || !existsSync(file)) {
      res.writeHead(404).end('not found');
      return;
    }
    const body = await readFile(file);
    res.writeHead(200, {
      'content-type': MIME[extname(file)] || 'application/octet-stream',
      'cache-control': 'no-store',
    });
    res.end(body);
  });
  await new Promise((r) => server.listen(PORT, '127.0.0.1', r));
  return server;
}

async function waitForJson(path, tries = 80) {
  for (let i = 0; i < tries; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${CDP_PORT}${path}`);
      if (res.ok) return await res.json();
    } catch {
      // not up yet
    }
    await sleep(125);
  }
  throw new Error(`CDP not reachable at ${path}`);
}

class Cdp {
  constructor(ws) {
    this.ws = ws;
    this.id = 0;
    this.pending = new Map();
    ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.method === 'Runtime.exceptionThrown') {
        const d = msg.params.exceptionDetails;
        console.error('PAGE ERROR:', d.exception?.description || d.text);
      }
      if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
        console.error('PAGE CONSOLE:', msg.params.args.map((a) => a.value ?? a.description).join(' '));
      }
      const p = this.pending.get(msg.id);
      if (!p) return;
      this.pending.delete(msg.id);
      if (msg.error) p.reject(new Error(msg.error.message));
      else p.resolve(msg.result);
    });
  }

  send(method, params = {}) {
    const id = ++this.id;
    this.ws.send(JSON.stringify({ id, method, params }));
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      setTimeout(() => {
        if (this.pending.delete(id)) reject(new Error(`${method} timed out`));
      }, 20000);
    });
  }
}

async function connect(url) {
  const ws = new WebSocket(url);
  await new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve, { once: true });
    ws.addEventListener('error', () => reject(new Error('ws error')), { once: true });
  });
  return new Cdp(ws);
}

async function launch(userDir) {
  const args = [
    '--headless=new',
    '--hide-scrollbars',
    '--mute-audio',
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-background-timer-throttling',
    '--disable-renderer-backgrounding',
    '--force-device-scale-factor=1',
    `--remote-debugging-port=${CDP_PORT}`,
    `--user-data-dir=${userDir}`,
    'about:blank',
  ];
  const child = spawn(CHROME, args, { stdio: 'ignore' });
  return child;
}

async function capture(cdp, shot) {
  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width: W, height: H, deviceScaleFactor: 1, mobile: false,
  });
  await cdp.send('Page.navigate', {
    url: `http://127.0.0.1:${PORT}/index.html?shot=${shot}`,
  });
  const deadline = Date.now() + 15000;
  let ready = false;
  while (Date.now() < deadline) {
    const res = await cdp.send('Runtime.evaluate', {
      expression: 'window.__SHOT_READY__ === true',
      returnByValue: true,
    });
    if (res.result?.value === true) {
      ready = true;
      break;
    }
    await sleep(120);
  }
  if (!ready) throw new Error(`shot ${shot} never signalled ready`);

  for (const quality of [86, 80, 74, 68, 60]) {
    const res = await cdp.send('Page.captureScreenshot', {
      format: 'jpeg',
      quality,
      fromSurface: true,
      captureBeyondViewport: false,
      clip: { x: 0, y: 0, width: W, height: H, scale: 1 },
    });
    const buf = Buffer.from(res.data, 'base64');
    if (buf.length <= MAX_BYTES) {
      return { buf, quality };
    }
  }
  throw new Error(`shot ${shot} could not fit under ${MAX_BYTES} bytes`);
}

async function main() {
  const wanted = process.argv.slice(2).map((a) => Number(a)).filter((n) => n >= 1 && n <= 4);
  const shots = wanted.length ? wanted : [1, 2, 3, 4];
  await mkdir(OUT_DIR, { recursive: true });

  const server = await serve();
  const userDir = await (async () => {
    const dir = join(os.tmpdir(), `last-oasis-cdp-${process.pid}`);
    await mkdir(dir, { recursive: true });
    return dir;
  })();

  let chrome;
  try {
    chrome = await launch(userDir);
    const version = await waitForJson('/json/version');
    const pages = await waitForJson('/json/list');
    const target = pages.find((p) => p.type === 'page') || pages[0];
    if (!target?.webSocketDebuggerUrl) throw new Error('no page target');
    const cdp = await connect(target.webSocketDebuggerUrl);
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');

    for (const shot of shots) {
      const { buf, quality } = await capture(cdp, shot);
      const name = `shot-${shot}.jpg`;
      await writeFile(join(OUT_DIR, name), buf, { mode: 0o644 });
      const sha = createHash('sha256').update(buf).digest('hex');
      console.log(`${name}  ${(buf.length / 1024).toFixed(1)} KiB  q${quality}  ${sha}`);
    }
    console.log(`browser ${version.Browser}`);
  } finally {
    chrome?.kill();
    server.close();
    await sleep(400);
    await rm(userDir, { recursive: true, force: true }).catch(() => {});
  }
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
