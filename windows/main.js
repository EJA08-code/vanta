// Vanta for Windows: a small window around the same page the Mac app shows.
'use strict';
const { app, BrowserWindow, WebContentsView, Menu, dialog, ipcMain, net, protocol, safeStorage, shell } = require('electron');
const fs = require('fs'), path = require('path'), { pathToFileURL } = require('url');
const gate = require('./gate'), { Store } = require('./store');
const PAGE = path.join(__dirname, 'vanta.html'), PAGE_URL = pathToFileURL(PAGE).href;
protocol.registerSchemesAsPrivileged([{ scheme: 'vanta-img', privileges: { standard: true, secure: true, supportFetchAPI: true } }]);
/* its own folder, named so it can never be mistaken for a journal */
app.setPath('userData', process.env.VANTA_DATA ? path.join(process.env.VANTA_DATA, 'app') : path.join(app.getPath('appData'), 'Vanta App'));
if (!app.requestSingleInstanceLock()) app.quit();

let win = null, store = null, player = null, closing = false;
const own = f => path.join(app.getPath('userData'), f);
const prefs = { all() { try { return JSON.parse(fs.readFileSync(own('window.json'), 'utf8')); } catch { return {}; } }, set(o) { fs.mkdirSync(app.getPath('userData'), { recursive: true }); fs.writeFileSync(own('window.json'), JSON.stringify({ ...this.all(), ...o })); } };
const home = () => process.env.VANTA_DATA || path.join(app.getPath('appData'), 'Vanta Journal');

/* The Notion key is encrypted by Windows for this person's account. The page can set it, never read it. */
const key = {
  get() { try { return safeStorage.decryptString(fs.readFileSync(own('notion.key'))); } catch { return null; } },
  set(k) { if (!safeStorage.isEncryptionAvailable()) return false; fs.mkdirSync(app.getPath('userData'), { recursive: true }); fs.writeFileSync(own('notion.key'), safeStorage.encryptString(k)); return true; },
  forget() { fs.rmSync(own('notion.key'), { force: true }); },
};
async function notion(method, route, body, k) {
  if (!gate.allows(method, route, body)) return { status: -1, retryAfter: 0, body: '' };
  try {
    const r = await net.fetch(gate.API + route, { method, headers: { Authorization: 'Bearer ' + k, 'Notion-Version': gate.VERSION, ...(method === 'POST' ? { 'Content-Type': 'application/json' } : {}) }, body: method === 'POST' ? body : undefined, signal: AbortSignal.timeout(30000), credentials: 'omit' });
    const text = await r.text(); gate.noteCreated(route, r.status, text); return { status: r.status, retryAfter: Number(r.headers.get('retry-after')) || 0, body: text };
  } catch (e) { return { status: 0, retryAfter: 0, body: e.name === 'TimeoutError' ? 'it took too long' : 'no connection' }; }
}
async function get(url) { try { const r = await net.fetch(url, { signal: AbortSignal.timeout(30000), credentials: 'omit' }); if (r.status !== 200) return null; return { type: (r.headers.get('content-type') || '').split(';')[0], data: Buffer.from(await r.arrayBuffer()) }; } catch { return null; } }

/* ---------- videos: YouTube plays in its own view over the page, with nothing kept afterwards ---------- */
const VIDEO = /^[A-Za-z0-9_-]{11}$/, box = r => Array.isArray(r) && r.length === 4 && r.every(Number.isFinite) && r[2] > 0 && r[3] > 0 ? { x: Math.round(r[0]), y: Math.round(r[1]), width: Math.round(r[2]), height: Math.round(r[3]) } : null;
const outside = u => { try { const l = new URL(u); if (l.protocol === 'https:' && /(^|\.)youtube\.com$|^youtu\.be$/.test(l.hostname)) shell.openExternal(u); } catch {} };
const stopVideo = () => { if (!player) return; const p = player; player = null; win.contentView.removeChildView(p); p.webContents.close(); if (win.isFullScreen()) win.setFullScreen(false); win.webContents.focus(); };
function playVideo(id, start, at) {
  stopVideo(); player = new WebContentsView({ webPreferences: { partition: 'video', sandbox: true, contextIsolation: true, nodeIntegration: false, autoplayPolicy: 'no-user-gesture-required' } }); const p = player, w = p.webContents;
  p.setBounds(at); p.setBackgroundColor('#000000'); let full = null;
  w.setWindowOpenHandler(({ url }) => { outside(url); return { action: 'deny' }; }); w.on('will-navigate', (e, u) => { e.preventDefault(); outside(u); });
  w.on('before-input-event', (e, i) => { if (i.type === 'keyDown' && i.key === 'Escape' && !full) { e.preventDefault(); win.webContents.executeJavaScript('window.vantaCloseVideo()'); } });
  w.on('enter-html-full-screen', () => { full = p.getBounds(); win.setFullScreen(true); const [width, height] = win.getContentSize(); p.setBounds({ x: 0, y: 0, width, height }); }); w.on('leave-html-full-screen', () => { win.setFullScreen(false); if (full) p.setBounds(full); full = null; });
  p.isFull = () => !!full; win.contentView.addChildView(p);
  w.loadURL(`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&playsinline=1&rel=0&start=${Math.max(0, start | 0)}${process.env.VANTA_MUTE ? '&mute=1' : ''}`, { httpReferrer: 'https://eja08-code.github.io/' }); w.focus();
}

/* ---------- what the page can ask for ---------- */
const actions = {
  load() { setTimeout(() => { try { store.collect(); } catch {} }, 8000); return store.load(); },
  save(m) { if (typeof m.json !== 'string') throw new Error('nothing to save'); store.save(m.json); return true; },
  info: () => ({ path: store.dir, custom: !!prefs.all().folder }),
  imageSave(m) { const r = store.saveImage(m.data); if (!r) throw new Error('That screenshot could not be saved.'); return r; },
  theme(m) { const dark = m.dark !== false; win.setBackgroundColor(dark ? '#000000' : '#FFFFFF'); try { win.setTitleBarOverlay({ color: dark ? '#000000' : '#FFFFFF', symbolColor: dark ? '#F5F5F7' : '#1D1D1F', height: 32 }); } catch {} return true; },
  noDrag: () => true,
  notionStatus: () => ({ connected: key.get() !== null }),
  async notionSetKey(m) { const k = String(m.key || '').trim(); if (!k) return { ok: false, error: 'Paste your Notion key first.' }; if (/[^\x21-\x7e]/.test(k)) return { ok: false, error: 'Notion did not accept that key. Copy it again and paste it here.' }; const { status } = await notion('GET', '/v1/users/me', '', k);
    if (status === 200) return key.set(k) ? { ok: true } : { ok: false, error: 'The key works, but Windows would not save it.' };
    return { ok: false, error: status === 0 ? 'Notion could not be reached. Check your internet and try again.' : 'Notion did not accept that key. Copy it again and paste it here.' }; },
  notionForget() { key.forget(); return true; },
  async notionRequest(m) { const method = String(m.method || ''), route = String(m.path || ''), body = String(m.body || ''); if (!gate.allows(method, route, body)) throw new Error('Vanta never edits or deletes anything in Notion.'); const k = key.get(); return k ? notion(method, route, body, k) : { status: 401, retryAfter: 0, body: '{}' }; },
  async notionImage(m) { if (!/^https:\/\//.test(String(m.url))) throw new Error('That image address is not allowed.'); const r = await get(m.url); if (!r || r.data.length > 25e6 || r.type.startsWith('text/')) throw new Error('A screenshot could not be downloaded.'); return { base64: r.data.toString('base64'), type: r.type.startsWith('image/') ? r.type : 'image/png' }; },
  async videoInfo(m) { if (!VIDEO.test(m.id)) throw new Error('That video is not supported.'); const out = {}, o = await get(`https://www.youtube.com/oembed?format=json&url=https://youtu.be/${m.id}`); try { out.title = JSON.parse(o.data).title; } catch {} const p = await get(`https://i.ytimg.com/vi/${m.id}/maxresdefault.jpg`) || await get(`https://i.ytimg.com/vi/${m.id}/hqdefault.jpg`); if (p) { out.base64 = p.data.toString('base64'); out.type = 'image/jpeg'; } return out; },
  videoPlay(m) { const r = box(m.rect); if (!VIDEO.test(m.id) || !r) throw new Error('That video is not supported.'); playVideo(m.id, Number(m.start) || 0, r); return true; },
  videoMove(m) { const r = box(m.rect); if (r && player && !player.isFull()) player.setBounds(r); return true; },
  videoStop() { stopVideo(); return true; },
  openURL(m) { const u = new URL(String(m.url)); if (u.protocol !== 'https:' || !/(^|\.)notion\.(so|com)$/.test(u.hostname)) throw new Error('That link is not allowed.'); shell.openExternal(u.href); return true; },
  reveal() { fs.mkdirSync(store.dir, { recursive: true }); fs.existsSync(store.journal) ? shell.showItemInFolder(store.journal) : shell.openPath(store.dir); return true; },
  async chooseFolder() { const r = await dialog.showOpenDialog(win, { properties: ['openDirectory', 'createDirectory'], buttonLabel: 'Use this folder' }); if (r.canceled) return null; const to = r.filePaths[0]; store.copyImagesTo(to); prefs.set({ folder: to }); store = new Store(to); return { path: to, existing: fs.existsSync(store.journal) }; },
  async saveAs(m) { const r = await dialog.showSaveDialog(win, { defaultPath: m.name || 'vanta-export' }); if (r.canceled) return null; fs.writeFileSync(r.filePath, String(m.text || '')); return r.filePath; },
  async exportBackup(m) { const r = await dialog.showSaveDialog(win, { defaultPath: m.name || 'vanta-backup.json' }); if (r.canceled) return null; store.exportTo(r.filePath); return r.filePath; },
};
ipcMain.handle('vanta', async (e, m) => {
  if (!win || e.sender !== win.webContents || !e.senderFrame || !e.senderFrame.url.startsWith(PAGE_URL)) return { error: 'not allowed' };
  const f = m && Object.hasOwn(actions, m.action) && actions[m.action]; if (!f) return { error: 'unknown action' };
  try { return { value: await f(m) }; } catch (x) { return { error: x.message || 'Something went wrong.' }; }
});

function open() {
  const b = prefs.all().bounds || {};
  win = new BrowserWindow({ width: b.width || 1320, height: b.height || 880, minWidth: 420, minHeight: 600, backgroundColor: '#000000', title: 'Vanta', icon: path.join(__dirname, 'icon.png'), titleBarStyle: 'hidden', titleBarOverlay: { color: '#000000', symbolColor: '#F5F5F7', height: 32 }, show: !process.env.VANTA_HIDDEN,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true, nodeIntegration: false, spellcheck: false, backgroundThrottling: !process.env.VANTA_HIDDEN } });
  const w = win.webContents; w.session.setPermissionRequestHandler((_, p, done) => done(p === 'fullscreen')); w.setWindowOpenHandler(() => ({ action: 'deny' })); w.on('will-navigate', e => e.preventDefault());
  /* the last edit reaches the disk before the window goes away */
  win.on('close', e => { if (closing) return; e.preventDefault(); closing = true; prefs.set({ bounds: win.getNormalBounds() }); stopVideo(); Promise.race([w.executeJavaScript('persist()').catch(() => {}), new Promise(r => setTimeout(r, 3000))]).then(() => win.destroy()); });
  win.on('closed', () => { win = null; app.quit(); }); win.loadFile(PAGE);
}
app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
app.on('window-all-closed', () => app.quit());
app.whenReady().then(() => {
  Menu.setApplicationMenu(null); store = new Store(prefs.all().folder || home());
  protocol.handle('vanta-img', r => { const i = store.image(new URL(r.url).pathname.slice(1)); return i ? new Response(i.data, { headers: { 'Content-Type': i.type, 'Cache-Control': 'max-age=31536000, immutable' } }) : new Response('', { status: 404 }); });
  open();
});
