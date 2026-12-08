// The desktop window. The server runs on its own, so closing this never stops the game.
import {
  app, BrowserWindow, dialog, Menu, nativeImage, powerMonitor, powerSaveBlocker, safeStorage, screen, session, shell, Tray,
} from 'electron';
import { appendFileSync, mkdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startApp, stopApp } from '../server/app.js';
import { COOKIE, createSession } from '../server/auth.js';
import { isSecondary, setDesktopHooks } from '../server/desktop.js';
import { onEvent } from '../server/events.js';
import { APP_PORT, LOG_DIR } from '../server/paths.js';
import { describeOwner, portOwner } from '../server/processes.js';
import { markStarted } from '../server/updates.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const iconPath = path.join(here, '..', 'build', 'icon.png');
const PROBLEM_PAGE = path.join(here, 'problem.html');
const EXTERNAL = /^(https?:|fivem:)/i;
const AUTOSTART_FLAG = '--autostart';

let win = null;
let tray = null;
let baseUrl = null;
let quitting = false;
let trayHintShown = false;

const startedHidden = () => process.argv.includes(AUTOSTART_FLAG);

function logError(...args) {
  try {
    mkdirSync(LOG_DIR, { recursive: true });
    appendFileSync(path.join(LOG_DIR, 'control-app.log'), `${new Date().toISOString()} ${args.join(' ')}\n`);
  } catch { /* logging must never crash the app */ }
}
const originalError = console.error;
console.error = (...args) => { logError(...args.map(String)); originalError(...args); };
process.on('uncaughtException', (err) => logError('uncaught', err.stack || err));
process.on('unhandledRejection', (err) => logError('unhandled', err?.stack || err));

async function signIn() {
  await session.defaultSession.cookies.set({
    url: baseUrl,
    name: COOKIE,
    value: createSession(),
    httpOnly: true,
    sameSite: 'strict',
    expirationDate: Date.now() / 1000 + 30 * 24 * 60 * 60,
  });
}

function showWindow() {
  // Opening the app a second time during startup: the first window is about to appear anyway.
  if (!baseUrl) return undefined;
  if (!win) return createWindow();
  if (win.isMinimized()) win.restore();
  win.show();
  win.focus();
  return undefined;
}

/**
 * The window must fit the screen it opens on. Laptops with display scaling (200% on a
 * 2560 x 1600 screen works like 1280 x 800) are smaller than the size the app prefers.
 */
function windowSize() {
  const area = screen.getPrimaryDisplay().workAreaSize;
  const width = Math.min(1320, area.width);
  const height = Math.min(860, area.height);
  // On a small screen, use all of it rather than leaving a sliver of desktop around the edges.
  const fill = area.width <= 1440 || area.height <= 900;
  return {
    width, height, fill, minWidth: Math.min(420, area.width), minHeight: Math.min(560, area.height),
  };
}

function createWindow() {
  const size = windowSize();
  win = new BrowserWindow({
    width: size.width,
    height: size.height,
    minWidth: size.minWidth,
    minHeight: size.minHeight,
    center: true,
    title: 'CityHQ',
    backgroundColor: '#0b0b0d',
    autoHideMenuBar: true,
    // CityHQ draws its own title bar (server tab, search, Simple/Pro); Windows keeps its own
    // minimise, maximise and close buttons, drawn on top in CityHQ's colours.
    titleBarStyle: 'hidden',
    // One pixel shorter than the bar, so its bottom line runs under the buttons too.
    titleBarOverlay: { color: '#08080a', symbolColor: '#a0a0ab', height: 39 },
    icon: iconPath,
    show: false,
    webPreferences: { contextIsolation: true, sandbox: true, nodeIntegration: false },
  });
  win.once('ready-to-show', () => {
    if (size.fill && !isSecondary()) win.maximize();
    if (startedHidden()) return;
    // A test copy must never pull focus away from someone playing the game.
    if (isSecondary()) win.showInactive();
    else win.show();
  });
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (EXTERNAL.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (event, url) => {
    if (url.startsWith(baseUrl)) return;
    event.preventDefault();
    if (EXTERNAL.test(url)) shell.openExternal(url);
  });
  win.on('close', (event) => {
    // Stay in the tray so backups, scheduled restarts, alerts and phone access keep working.
    if (!quitting) {
      event.preventDefault();
      win.hide();
      if (!trayHintShown) {
        trayHintShown = true;
        tray?.displayBalloon?.({
          title: 'CityHQ is still running',
          content: 'Backups, restarts and alerts keep working. Right-click the tray icon to quit.',
        });
      }
    }
  });
  win.on('closed', () => { win = null; });
  // A page that can't load, or a screen process that stops, would otherwise leave the window blank.
  win.webContents.on('did-fail-load', (_event, code, description, url, isMainFrame) => {
    // -3 is a load that a newer one replaced, which is normal.
    if (!isMainFrame || code === -3 || !String(url).startsWith(baseUrl)) return;
    showProblem(`The page didn't load: ${description} (${code}).`);
  });
  win.webContents.on('render-process-gone', (_event, details) => {
    if (details.reason === 'clean-exit') return;
    showProblem(`The window's screen process stopped (${details.reason}, exit code ${details.exitCode}).`);
  });
  win.loadURL(baseUrl).catch(() => { /* did-fail-load shows what happened */ });
}

/** Says what happened, with Reload CityHQ, in place of a blank window (see problem.html). */
function showProblem(reason) {
  if (!win || win.isDestroyed()) return;
  logError('window', reason);
  win.loadFile(PROBLEM_PAGE, { query: { app: baseUrl, reason } }).catch(() => {});
}

function createTray() {
  // A simpler drawing made for 16 pixels, plus a sharper one for high-resolution screens.
  const image = nativeImage.createFromPath(path.join(here, '..', 'build', 'tray-16.png'));
  image.addRepresentation({ scaleFactor: 2, buffer: readFileSync(path.join(here, '..', 'build', 'tray-32.png')) });
  tray = new Tray(image);
  tray.setToolTip('CityHQ');
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: 'Open CityHQ', click: showWindow },
    { type: 'separator' },
    { label: 'Quit (the game server keeps running)', click: () => { quitting = true; app.quit(); } },
  ]));
  tray.on('click', showWindow);
  tray.on('balloon-click', showWindow);
}

// Windows "stay awake" requests: 'system' lets the screen turn off; 'display' keeps it on as well.
// Microsoft: a display request only stops sleep when a system request is held alongside it.
let awakeBlockers = [];
let awakeKind = 'off';
function setKeepAwake(mode) {
  if (mode === awakeKind) return;
  for (const id of awakeBlockers) if (powerSaveBlocker.isStarted(id)) powerSaveBlocker.stop(id);
  awakeBlockers = [];
  if (mode === 'system' || mode === 'display') awakeBlockers.push(powerSaveBlocker.start('prevent-app-suspension'));
  if (mode === 'display') awakeBlockers.push(powerSaveBlocker.start('prevent-display-sleep'));
  awakeKind = mode;
}

/** Why CityHQ couldn't start listening, in words someone can act on. */
async function startupMessage(err) {
  if (err.code === 'EACCES') {
    return `Windows is keeping port ${APP_PORT}, which CityHQ uses, for another feature (Hyper-V, WSL and Docker reserve blocks of ports). Restarting the PC usually frees it.`;
  }
  if (err.code === 'EADDRINUSE') {
    const owner = await portOwner(APP_PORT);
    if (owner && /cityhq|electron/i.test(owner.name || '')) {
      return `Another copy of CityHQ is already running${owner.path ? ` (from ${path.dirname(owner.path)})` : ''}. Quit it from its tray icon, then open this one again.`;
    }
    return `Port ${APP_PORT}, which CityHQ uses, is taken by ${describeOwner(owner)}. Close that program, then open CityHQ again.`;
  }
  return String(err.message || err);
}

/** Closes CityHQ for good, and with restart, opens it again. */
function leave(restart) {
  quitting = true;
  if (restart) app.relaunch();
  // Stop the process watcher, timers and web server first; a running PowerShell watcher can
  // keep the old copy from exiting, and then the new one never takes its place.
  const exit = () => { app.exit(0); setTimeout(() => process.exit(0), 1500); };
  setTimeout(exit, 5000);
  stopApp().catch(() => {}).finally(exit);
}

function installDesktopHooks() {
  const loginOptions = { path: process.execPath, args: [AUTOSTART_FLAG] };
  setDesktopHooks({
    setKeepAwake,
    onBattery: () => powerMonitor.isOnBatteryPower(),
    isKeepingAwake: () => awakeBlockers.some((id) => powerSaveBlocker.isStarted(id)),
    getOpenAtLogin: () => (app.isPackaged ? app.getLoginItemSettings(loginOptions).openAtLogin : false),
    setOpenAtLogin(enabled) {
      // A development copy must never register itself to run at startup.
      if (!app.isPackaged) return;
      app.setLoginItemSettings({ ...loginOptions, openAtLogin: enabled });
    },
    openFolder: (folder) => shell.openPath(folder),
    // Windows' own network settings, where a network can be set to Private.
    openNetworkSettings: (page) => shell.openExternal(page === 'wifi' ? 'ms-settings:network-wifi' : page === 'ethernet' ? 'ms-settings:network-ethernet' : 'ms-settings:network-status'),
    // A hosted server's panel key or SFTP password, locked with Windows' own protection for this
    // Windows account, so the file on disk is useless anywhere else.
    canProtect: () => safeStorage.isEncryptionAvailable(),
    protect: (text) => safeStorage.encryptString(String(text)).toString('base64'),
    unprotect: (sealed) => safeStorage.decryptString(Buffer.from(String(sealed), 'base64')),
    // Picking a server on the Welcome screen: every path is read once at start, so start again.
    relaunch: () => leave(true),
    // Installing an update: the updater opens the new version once this one has closed.
    exit: () => leave(false),
    // Only the ready-made app can replace its own folder; a copy run from the source code can't.
    installFolder: () => (app.isPackaged ? path.dirname(process.execPath) : null),
    // Options to open the new version with. Not --autostart: someone just pressed Update.
    launchArgs: () => process.argv.slice(1).filter((a) => a !== AUTOSTART_FLAG),
    async pickInstallSource(type) {
      const options = type === 'server'
        ? { title: 'Choose your server folder (the one with FXServer.exe, or the folder above it)', properties: ['openDirectory'] }
        : type === 'folder'
          ? { title: 'Choose a resource folder', properties: ['openDirectory'] }
          : { title: 'Choose a resource file', properties: ['openFile'], filters: [{ name: 'Archives', extensions: ['zip', 'rar', '7z'] }] };
      const parent = win && !win.isDestroyed() ? win : undefined;
      const result = parent ? await dialog.showOpenDialog(parent, options) : await dialog.showOpenDialog(options);
      return result.canceled ? null : result.filePaths[0];
    },
  });
  if (!isSecondary()) {
    onEvent((event) => {
      if (event.level === 'alert') tray?.displayBalloon?.({ title: event.title, content: event.detail || 'Open CityHQ for details.' });
    });
  }
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  Menu.setApplicationMenu(null);
  app.on('second-instance', showWindow);
  app.on('before-quit', () => { quitting = true; });
  app.on('window-all-closed', () => {
    if (quitting) app.quit();
  });
  app.on('will-quit', () => { stopApp().catch(() => {}); });

  app.whenReady().then(async () => {
    installDesktopHooks();
    try {
      ({ url: baseUrl } = await startApp());
    } catch (err) {
      logError('startup', err.stack || err);
      dialog.showErrorBox('CityHQ could not start', await startupMessage(err));
      quitting = true;
      app.quit();
      return;
    }
    // The page comes from this PC, so there is nothing to gain from keeping an old copy.
    await session.defaultSession.clearCache().catch(() => {});
    await signIn();
    createTray();
    createWindow();
    // Opened by the updater: tell it this version works, so it keeps it. Only CityHQ's own page
    // counts, not the problem page shown when it couldn't load.
    const started = () => {
      if (!win || !win.webContents.getURL().startsWith(baseUrl)) return;
      win.webContents.removeListener('did-finish-load', started);
      markStarted();
    };
    win?.webContents.on('did-finish-load', started);
  });
}
