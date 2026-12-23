'use strict';
const { app, BrowserWindow, Menu, session } = require('electron');
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');

const PAGE = path.join(__dirname, 'www', 'index.html');
const PAGE_URL = pathToFileURL(PAGE).href;

// Account files (export and eject) go straight to Downloads, never over an existing file.
function freePath(name) {
  const dir = app.getPath('downloads'), ext = path.extname(name), stem = path.basename(name, ext);
  let file = path.join(dir, stem + ext);
  for (let n = 2; fs.existsSync(file); n++) file = path.join(dir, `${stem}-${n}${ext}`);
  return file;
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1200, height: 820, minWidth: 360, backgroundColor: '#100e0b', title: 'Screech', icon: path.join(__dirname, 'icon.png'),
    webPreferences: { contextIsolation: true, sandbox: true, nodeIntegration: false, spellcheck: false },
  });
  // The app never opens another window or leaves its own page.
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', e => e.preventDefault());
  win.loadFile(PAGE);
}

if (!app.requestSingleInstanceLock()) app.quit();       // one window, so two copies never overwrite each other's accounts
else {
  app.on('second-instance', () => { const w = BrowserWindow.getAllWindows()[0]; if (w) { if (w.isMinimized()) w.restore(); w.focus(); } });
  app.whenReady().then(() => {
    const s = session.defaultSession;
    // Chromium would download a spelling dictionary from Google: no languages, no download.
    s.setSpellCheckerLanguages([]);
    s.setSpellCheckerEnabled(false);
    // Camera and mic for the app's own page, and nothing else.
    s.setPermissionRequestHandler((wc, permission, done) => done(permission === 'media' && wc.getURL() === PAGE_URL));
    s.setPermissionCheckHandler((wc, permission) => permission === 'media' && !!wc && wc.getURL() === PAGE_URL);
    // Offline: every network request is cancelled, on top of the page's own policy.
    s.webRequest.onBeforeRequest({ urls: ['http://*/*', 'https://*/*', 'ws://*/*', 'wss://*/*'] }, (_d, done) => done({ cancel: true }));
    s.on('will-download', (_e, item) => item.setSavePath(freePath(path.basename(item.getFilename()))));
    Menu.setApplicationMenu(null);
    createWindow();
  });
  app.on('window-all-closed', () => app.quit());
}
