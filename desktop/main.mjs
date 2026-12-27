// The desktop app: a window for the same page that "npm start" serves, with the agent bridge inside.
import { app, BrowserWindow, Menu, clipboard, dialog, ipcMain, screen, session, shell } from 'electron';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const HERE = import.meta.dirname, WEB = app.isPackaged ? path.join(process.resourcesPath, 'numlab') : path.join(HERE, '..');
const load = f => import(pathToFileURL(path.join(WEB, f)));
const { getHub, joinHub, startHub, APP_HOST } = await load('server/hub.mjs');
const ORIGIN = 'http://' + APP_HOST;
let win = null, hub = null;

if (!app.requestSingleInstanceLock()) app.exit(0);
else {
  // The page always has the same address, whatever port is free. Its files belong to that address.
  try { hub = await getHub(); } catch (e) { dialog.showErrorBox('NumLab Gamma', e.message); app.exit(1); }
  if (hub) {
    app.commandLine.appendSwitch('host-resolver-rules', `MAP ${APP_HOST} 127.0.0.1:${hub.port}`);
    app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
    app.on('window-all-closed', () => app.quit());
    app.whenReady().then(open);
  }
}

/** An agent may have started the bridge. When that agent ends, the app takes over on the same port. */
async function keepBridge() {
  if (!hub.own && !await joinHub(hub.port)) try { hub = await startHub(hub.port); } catch { /* another agent was faster */ }
}

const placeFile = () => path.join(app.getPath('userData'), 'window.json');
function place() {
  try {
    const p = JSON.parse(fs.readFileSync(placeFile(), 'utf8')), a = screen.getDisplayMatching(p).workArea;
    if (p.width >= 400 && p.x < a.x + a.width - 80 && p.x + p.width > a.x + 80 && p.y >= a.y - 5 && p.y < a.y + a.height - 80) return p;
  } catch { /* first start */ }
  return { width: 1360, height: 860 };
}

function open() {
  const mac = process.platform === 'darwin', view = [{ role: 'resetZoom' }, { role: 'zoomIn' }, { role: 'zoomOut' }, { type: 'separator' }, { role: 'togglefullscreen' }];
  Menu.setApplicationMenu(mac ? Menu.buildFromTemplate([{ role: 'appMenu' }, { role: 'editMenu' }, { label: 'View', submenu: view }, { role: 'windowMenu' }, { role: 'help', submenu: [{ label: 'Connect AI agents…', click: agents }] }]) : null);
  const ok = p => ['clipboard-read', 'clipboard-sanitized-write', 'fullscreen', 'notifications'].includes(p);
  session.defaultSession.setPermissionRequestHandler((w, p, done) => done(ok(p) && w.getURL().startsWith(ORIGIN + '/')));
  session.defaultSession.setPermissionCheckHandler((w, p, origin) => ok(p) && origin.startsWith(ORIGIN));

  const p = place();
  win = new BrowserWindow({ ...p, minWidth: 380, minHeight: 420, show: false, title: 'NumLab Gamma', backgroundColor: '#e9ebee', ...(process.platform === 'linux' && { icon: path.join(WEB, 'dist/icons/icon-512.png') }), webPreferences: { preload: path.join(HERE, 'preload.cjs'), contextIsolation: true, sandbox: true, nodeIntegration: false, spellcheck: false } });
  if (p.max) win.maximize();
  win.once('ready-to-show', () => win.show());
  win.on('close', () => { try { fs.writeFileSync(placeFile(), JSON.stringify({ ...win.getNormalBounds(), max: win.isMaximized() })); } catch { /* only a convenience */ } });
  win.on('closed', () => { win = null; });
  const web = (u) => { if (/^https?:\/\//.test(u)) shell.openExternal(u); };
  win.webContents.setWindowOpenHandler(({ url }) => { web(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith(ORIGIN + '/')) { e.preventDefault(); web(url); } });
  win.webContents.on('will-prevent-unload', e => e.preventDefault()); // unsaved tabs come back at the next start
  win.webContents.on('render-process-gone', () => win?.reload());
  setInterval(keepBridge, 3000);
  win.loadURL(ORIGIN + '/');
}

const own = e => e.senderFrame?.url.startsWith(ORIGIN + '/');
/* prompt(): the page waits for returnValue, as it does in a browser */
ipcMain.on('prompt', (e, question, value) => {
  if (!own(e) || !win) { e.returnValue = null; return; }
  const text = String(question).slice(0, 20000), lines = text.split('\n').reduce((n, l) => n + 1 + Math.floor(l.length / 62), 0);
  const box = new BrowserWindow({ parent: win, modal: true, width: 480, height: Math.min(560, 150 + lines * 19), resizable: true, minimizable: false, maximizable: false, show: false, title: 'NumLab Gamma', webPreferences: { preload: path.join(HERE, 'preload.cjs'), contextIsolation: true, sandbox: true } });
  // the page gets its answer first; closing the window may take macOS a moment
  let done = false;
  const finish = v => { if (done) return; done = true; ipcMain.off('prompt-text', ask); ipcMain.off('prompt-reply', reply); e.returnValue = v; if (!box.isDestroyed()) box.destroy(); win?.focus(); };
  const ask = ev => { if (ev.sender === box.webContents) ev.returnValue = { text, value: String(value) }; }, reply = (ev, v) => { if (!done && ev.sender === box.webContents) finish(v); };
  ipcMain.on('prompt-text', ask); ipcMain.on('prompt-reply', reply);
  box.once('ready-to-show', () => box.show());
  box.on('closed', () => finish(null));
  box.loadFile(path.join(HERE, 'prompt.html'));
});
ipcMain.on('agents', e => { if (own(e)) agents(); });

async function agents() {
  if (process.env.APPIMAGE || process.env.PORTABLE_EXECUTABLE_FILE) return dialog.showMessageBox(win, { message: 'Agents need the installed app', detail: 'This copy runs from a temporary folder, which changes at every start. Install NumLab Gamma with the setup program (Windows) or the .deb package (Linux), then connect the agents.' });
  const text = (await load('tools/agent-setup.mjs')).setupText();
  const r = await dialog.showMessageBox(win, { message: 'Connect AI agents', detail: 'Run one of these commands in a terminal. Keep this app open to watch the agent work.\n\n' + text, buttons: ['Copy', 'Close'], defaultId: 0, cancelId: 1 });
  if (r.response === 0) clipboard.writeText(text);
}
