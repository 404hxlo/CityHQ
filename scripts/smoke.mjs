// Opens CityHQ for real and fails if a screen comes up broken. This is the kind of mistake that
// left the window blank from 1.8.0 to 1.9.4. It runs CityHQ twice:
// - with no server chosen: the Welcome screen and each of its three choices
// - on a made-up server: every page, in Simple and in Pro
// Checks runs it on every push, and Release runs it on the packaged app before publishing.
//
// Everything it makes is in a temporary folder. The made-up server's ports are ones no real
// server uses, so this never reaches a real server or the installed CityHQ.
//
//   node scripts/smoke.mjs                 this folder's code (run npm run build first)
//   node scripts/smoke.mjs <CityHQ.exe>    a packaged app
//   node scripts/smoke.mjs <app folder>    an app folder that can find node_modules
import { execFileSync, spawn } from 'node:child_process';
import {
  cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmdirSync, rmSync, symlinkSync, unlinkSync, writeFileSync,
} from 'node:fs';
import { createRequire } from 'node:module';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// A test copy's port, never the installed app's (40125).
const APP_PORT = Number(process.env.SMOKE_APP_PORT) || 40126;
const DEBUG_PORT = Number(process.env.SMOKE_DEBUG_PORT) || 9390;
const MADE_UP = { gamePort: 30997, txAdminPort: 40997, databasePort: 3397 };
const PAGES = ['home', 'players', 'city', 'resources', 'files', 'backups', 'health', 'overview', 'console', 'settings', 'learn', 'move'];
const sleep = (ms) => new Promise((r) => { setTimeout(r, ms); });

let failures = 0;
const ok = (text) => console.log(`ok    ${text}`);
// On GitHub, each failure is also an error note on the run's summary, which anyone can read.
const onGithub = process.env.GITHUB_ACTIONS === 'true';
const note = (text) => { if (onGithub) console.log(`::error title=Smoke test::${String(text).replace(/%/g, '%25').replace(/\r/g, '%0D').replace(/\n/g, '%0A')}`); };
const fail = (text) => { failures += 1; console.log(`FAIL  ${text}`); note(text); };
const check = (passed, text, detail = '') => (passed ? ok(text) : fail(detail ? `${text} (${detail})` : text));

// ---------------------------------------------------------------- what to open
// Asking the electron package for its program downloads it if it's missing. npm ci doesn't in this
// Electron version, so a fresh checkout (like GitHub's) has no electron.exe until something asks.
const electronExe = () => createRequire(import.meta.url)('electron');

function launcher(arg, scratch) {
  if (arg && /\.exe$/i.test(arg)) return { exe: path.resolve(arg), args: [] };
  if (arg) return { exe: electronExe(), args: [path.resolve(arg)] };
  if (!existsSync(path.join(ROOT, 'dist', 'index.html'))) throw new Error('Build the screens first: npm run build');
  // A copy outside this folder: a qbcontrol.json in a folder above the app (a developer's own
  // server) would otherwise attach the run to that server.
  const app = path.join(scratch, 'app');
  for (const part of ['electron', 'server', 'dist', 'agent-resource', 'build', 'setup']) {
    if (existsSync(path.join(ROOT, part))) cpSync(path.join(ROOT, part), path.join(app, part), { recursive: true });
  }
  cpSync(path.join(ROOT, 'package.json'), path.join(app, 'package.json'));
  symlinkSync(path.join(ROOT, 'node_modules'), path.join(app, 'node_modules'), 'junction');
  return { exe: electronExe(), args: [app] };
}

/** A server folder with just enough in it for CityHQ to treat it as one. */
function madeUpServer(dir) {
  const data = path.join(dir, 'txData', 'smoke.base');
  const script = path.join(data, 'resources', '[standalone]', 'smoke-script');
  mkdirSync(script, { recursive: true });
  mkdirSync(path.join(dir, 'server'), { recursive: true });
  mkdirSync(path.join(dir, 'db', 'mariadb', 'bin'), { recursive: true });
  writeFileSync(path.join(dir, 'server', 'FXServer.exe'), 'placeholder, not a real program');
  // With a database of its own, CityHQ doesn't download database tools.
  writeFileSync(path.join(dir, 'db', 'mariadb', 'bin', 'mariadbd.exe'), '');
  writeFileSync(path.join(dir, 'qbcontrol.json'), JSON.stringify(MADE_UP));
  writeFileSync(path.join(data, 'server.cfg'), [
    `endpoint_add_tcp "0.0.0.0:${MADE_UP.gamePort}"`,
    `endpoint_add_udp "0.0.0.0:${MADE_UP.gamePort}"`,
    'sv_hostname "Smoke test"',
    'ensure smoke-script',
    '',
  ].join('\n'));
  writeFileSync(path.join(script, 'fxmanifest.lua'), "fx_version 'cerulean'\ngame 'gta5'\n");
  writeFileSync(path.join(script, 'config.lua'), 'Config = {}\nConfig.Enabled = true\n');
}

// ---------------------------------------------------------------- driving the window
const portTaken = (port) => new Promise((resolve) => {
  const socket = net.connect({ port, host: '127.0.0.1' });
  socket.once('connect', () => { socket.destroy(); resolve(true); });
  socket.once('error', () => resolve(false));
});

async function waitPortsFree() {
  for (let i = 0; i < 40; i++) {
    if (!(await portTaken(APP_PORT)) && !(await portTaken(DEBUG_PORT))) return true;
    await sleep(500);
  }
  return false;
}

/** Connects to CityHQ's window over the DevTools protocol, keeping every error the page throws. */
async function connect(timeoutMs) {
  const end = Date.now() + timeoutMs;
  let target = null;
  while (!target && Date.now() < end) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${DEBUG_PORT}/json`, { signal: AbortSignal.timeout(2000) })).json();
      target = list.find((t) => t.type === 'page' && t.url.startsWith(`http://127.0.0.1:${APP_PORT}`));
    } catch { /* not up yet */ }
    if (!target) await sleep(500);
  }
  if (!target) throw new Error(`CityHQ's window didn't open within ${timeoutMs / 1000} seconds`);
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = () => reject(new Error('Could not connect to the window')); });
  let id = 0;
  const pending = new Map();
  const errors = [];
  const listeners = new Map();
  ws.onmessage = (m) => {
    const msg = JSON.parse(m.data);
    if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); }
    if (msg.method === 'Runtime.exceptionThrown') {
      const d = msg.params.exceptionDetails;
      errors.push((d.exception?.description || d.text || 'an error').split('\n').slice(0, 3).join(' | '));
    }
    listeners.get(msg.method)?.(msg.params);
  };
  ws.onclose = () => { for (const done of pending.values()) done({}); pending.clear(); };
  const send = (method, params = {}) => new Promise((resolve) => {
    if (ws.readyState !== WebSocket.OPEN) { resolve({}); return; }
    const n = ++id;
    pending.set(n, resolve);
    ws.send(JSON.stringify({ id: n, method, params }));
  });
  const on = (method, fn) => listeners.set(method, fn);
  const js = async (expression) => (await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })).result?.result?.value;
  const waitFor = async (expression, ms) => {
    const stop = Date.now() + ms;
    while (Date.now() < stop) {
      try { if (await js(expression)) return true; } catch { /* the page is changing */ }
      await sleep(300);
    }
    return false;
  };
  // Waits for the button to be there (a screen can still be loading), then presses it once.
  const click = (label, ms = 15000) => waitFor(`(() => { const b = [...document.querySelectorAll('button')].find((x) => x.innerText.trim().startsWith(${JSON.stringify(label)}) && !x.disabled); if (!b) return false; b.click(); return true; })()`, ms);
  await send('Runtime.enable');
  return {
    send, on, js, waitFor, click, errors, close: () => ws.close(), open: () => ws.readyState === WebSocket.OPEN,
  };
}

/** Any CityHQ window, the problem page included (after its screen process was replaced). */
async function connectAny(timeoutMs) {
  const end = Date.now() + timeoutMs;
  while (Date.now() < end) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${DEBUG_PORT}/json`, { signal: AbortSignal.timeout(2000) })).json();
      const target = list.find((t) => t.type === 'page');
      if (target) {
        const ws = new WebSocket(target.webSocketDebuggerUrl);
        await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
        let id = 0;
        const pending = new Map();
        ws.onmessage = (m) => { const msg = JSON.parse(m.data); if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); } };
        const send = (method, params = {}) => new Promise((resolve) => { const n = ++id; pending.set(n, resolve); ws.send(JSON.stringify({ id: n, method, params })); });
        const js = async (expression) => (await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })).result?.result?.value;
        const waitFor = async (expression, ms) => {
          const stop = Date.now() + ms;
          while (Date.now() < stop) { try { if (await js(expression)) return true; } catch { /* changing */ } await sleep(300); }
          return false;
        };
        return { js, waitFor, close: () => ws.close() };
      }
    } catch { /* not up yet */ }
    await sleep(500);
  }
  throw new Error('No CityHQ window to check');
}

function stopTree(pid) {
  try { execFileSync('taskkill', ['/PID', String(pid), '/T', '/F'], { stdio: 'ignore' }); } catch { /* already gone */ }
}

/** The last lines CityHQ wrote: its own output, and its log file. Shown when a run goes wrong. */
function whatTheAppSaid(output, logDir) {
  const parts = [];
  if (output.length) parts.push(`CityHQ's output (last lines):\n${output.slice(-25).join('\n')}`);
  const logFile = path.join(logDir, 'control-app.log');
  if (existsSync(logFile)) parts.push(`CityHQ's log (last lines):\n${readFileSync(logFile, 'utf8').trimEnd().split(/\r?\n/).slice(-25).join('\n')}`);
  return parts.join('\n\n') || 'CityHQ wrote nothing.';
}

/** Opens CityHQ with these settings, runs the steps against its window, then closes it. */
async function session(label, launch, env, scratch, steps) {
  if (!(await waitPortsFree())) throw new Error(`Port ${APP_PORT} or ${DEBUG_PORT} is in use. Close any test copy of CityHQ first.`);
  if (!existsSync(launch.exe)) throw new Error(`${launch.exe} isn't there`);
  const clean = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^QBC_/i.test(k) && k !== 'ELECTRON_RUN_AS_NODE'));
  // CityHQ writes its log beside the server, or in its own folder when no server is chosen.
  const logDir = path.join(env.QBC_ROOT || env.QBC_HOME, 'logs');
  const output = [];
  const keep = (chunk) => { for (const line of String(chunk).split(/\r?\n/)) if (line.trim()) output.push(line); if (output.length > 200) output.splice(0, output.length - 200); };
  let spawnError = null;
  const child = spawn(launch.exe, [
    ...launch.args,
    `--user-data-dir=${path.join(scratch, `profile-${label}`)}`,
    `--remote-debugging-port=${DEBUG_PORT}`,
    '--disable-gpu',
    '--disable-backgrounding-occluded-windows',
    '--disable-features=CalculateNativeWinOcclusion',
  ], {
    env: {
      ...clean, QBC_PORT: String(APP_PORT), QBC_SECONDARY: '1', ...env,
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  child.on('error', (err) => { spawnError = err; });
  child.stdout.on('data', keep);
  child.stderr.on('data', keep);
  let page = null;
  const before = failures;
  try {
    page = await connect(90000);
    await steps(page);
  } catch (err) {
    throw new Error(`${label} run: ${spawnError ? `CityHQ couldn't start (${spawnError.message})` : err.message}\n\n${whatTheAppSaid(output, logDir)}`);
  } finally {
    page?.close();
    if (child.pid) stopTree(child.pid);
    await waitPortsFree();
  }
  // A check failed without the run itself going wrong: what CityHQ said may still explain it.
  if (failures > before) note(`${label} run, after its failed checks:\n${whatTheAppSaid(output, logDir)}`);
}

// Something on screen, and it isn't the crash screen.
const notBlank = "document.getElementById('root')?.children.length > 0 && !document.querySelector('[data-crash]')";
const onApp = `${notBlank} && Boolean(document.querySelector('.sidenav'))`;
const PROBLEM = "location.protocol === 'file:' && document.body.innerText.includes('CityHQ hit a problem') && /^http:\\/\\/127\\.0\\.0\\.1:\\d+\\/$/.test(document.getElementById('reload')?.href || '')";

// ---------------------------------------------------------------- the two runs
async function welcomeRun(page) {
  // The choices appear once the Welcome screen has its answer from CityHQ, a moment after its title.
  check(await page.waitFor("document.body.innerText.includes('Welcome to CityHQ') && document.body.innerText.includes('Do you already have a FiveM server?')", 45000), 'no server chosen: the Welcome screen shows');
  for (const [choice, heading] of [['Yes, I have one', 'Which server is yours?'], ['No, make me one', 'Make a new server'], ["It's hosted", 'Connect your hosted server']]) {
    const pressed = await page.click(choice);
    check(pressed && await page.waitFor(`document.body.innerText.includes(${JSON.stringify(heading)})`, 15000), `Welcome: "${choice}" opens "${heading}"`, pressed ? '' : 'the button never appeared');
    await page.click('Back');
    await page.waitFor("document.body.innerText.includes('Do you already have a FiveM server?')", 15000);
  }
  check(await page.js(notBlank), 'Welcome: the window is not blank at the end');
  check(page.errors.length === 0, 'Welcome: no errors on the page', page.errors.join(' || '));
}

async function serverRun(page) {
  check(await page.waitFor("Boolean(document.querySelector('.sidenav'))", 60000), 'on a server: the app opens with its menu');
  for (const mode of ['simple', 'pro']) {
    await page.js(`(() => { localStorage.setItem('cityhq-mode', '${mode}'); window.dispatchEvent(new CustomEvent('cityhq-stored', { detail: 'cityhq-mode' })); return true; })()`);
    for (const name of PAGES) {
      const before = page.errors.length;
      await page.js(`window.location.hash = '${name}'`);
      // Long enough for the page's first answers from CityHQ to arrive and be shown.
      await sleep(1500);
      const shown = await page.waitFor(`${notBlank} && Boolean(document.querySelector('.sidenav')) && Boolean(document.querySelector('main'))`, 10000);
      const thrown = page.errors.slice(before);
      check(shown && thrown.length === 0, `${mode}: the ${name} page shows`, thrown.join(' || ') || (shown ? '' : 'the window went blank or showed the crash screen'));
    }
  }
  await safetyNets(page);
}

/** Sets off each of the things that stop a blank window, and checks the app comes back after each. */
async function safetyNets(page) {
  await page.send('Page.enable');
  await page.send('Network.enable');

  // A screen that breaks: the crash screen, and Reload CityHQ brings the app back.
  await page.js("window.location.hash = 'crash-check'");
  check(await page.waitFor("Boolean(document.querySelector('[data-crash]')) && document.body.innerText.includes('CityHQ hit a problem') && document.body.innerText.includes('Reload CityHQ')", 10000), 'a screen that breaks shows the crash screen, not a blank window');
  await page.click('Reload CityHQ');
  check(await page.waitFor(onApp, 30000), '...and Reload CityHQ brings the app back');

  // The screens' code can't load: "Starting CityHQ" stays up instead of a blank window.
  await page.send('Network.setCacheDisabled', { cacheDisabled: true });
  page.on('Fetch.requestPaused', (p) => { page.send('Fetch.failRequest', { requestId: p.requestId, errorReason: 'Failed' }); });
  await page.send('Fetch.enable', { patterns: [{ urlPattern: '*/assets/*.js' }] });
  await page.send('Page.reload', { ignoreCache: true });
  check(await page.waitFor("(document.querySelector('.boot-title')?.innerText || '').includes('Starting CityHQ')", 15000), 'when the screens can\'t load, it says "Starting CityHQ" instead of going blank');
  await page.send('Fetch.disable');
  await page.send('Page.reload', { ignoreCache: true });
  check(await page.waitFor(onApp, 30000), '...and the app comes back once they can');

  // The page can't be reached: the problem page, whose Reload CityHQ brings the app back.
  const network = (offline) => page.send('Network.emulateNetworkConditions', {
    offline, latency: 0, downloadThroughput: -1, uploadThroughput: -1,
  });
  await network(true);
  await page.send('Page.reload', { ignoreCache: true });
  check(await page.waitFor(PROBLEM, 20000), 'a page that can\'t load shows the problem page, not a blank window');
  await network(false);
  await page.js("document.getElementById('reload')?.click()");
  check(await page.waitFor(onApp, 30000), '...and its Reload CityHQ brings the app back');

  // The window's screen process crashes: the problem page again.
  page.send('Page.crash');
  await sleep(2000);
  let after = page;
  if (!(await page.waitFor(PROBLEM, 8000))) after = await connectAny(15000);
  check(await after.waitFor(PROBLEM, 20000), 'a crashed screen process shows the problem page, not a blank window');
  await after.js("document.getElementById('reload')?.click()");
  check(await after.waitFor(onApp, 30000), '...and its Reload CityHQ brings the app back');
  if (after !== page) after.close();
}

const arg = process.argv[2];
const scratch = mkdtempSync(path.join(os.tmpdir(), 'cityhq-smoke-'));
try {
  const launch = launcher(arg, scratch);
  console.log(`Opening ${launch.args[0] || launch.exe}`);
  await session('welcome', launch, { QBC_HOME: path.join(scratch, 'home-welcome') }, scratch, welcomeRun);
  const server = path.join(scratch, 'server');
  madeUpServer(server);
  await session('server', launch, { QBC_HOME: path.join(scratch, 'home-server'), QBC_ROOT: server }, scratch, serverRun);
} catch (err) {
  fail(err.message);
} finally {
  await cleanUp();
}

/** Removes the temporary folder, but only once the link to the real node_modules is gone. */
async function cleanUp() {
  const link = path.join(scratch, 'app', 'node_modules');
  try { unlinkSync(link); } catch { try { rmdirSync(link); } catch { /* not there, or checked below */ } }
  if (existsSync(link)) {
    console.log(`Left ${scratch} in place: its link to node_modules couldn't be removed, and deleting through it would delete the real one.`);
    return;
  }
  // Windows can hold a file for a moment after the app has closed.
  for (let i = 0; i < 5; i++) {
    try { rmSync(scratch, { recursive: true, force: true }); return; } catch { await sleep(1000); }
  }
}
console.log(failures ? `\n${failures} check${failures === 1 ? '' : 's'} failed` : '\nAll checks passed');
process.exit(failures ? 1 : 0);
