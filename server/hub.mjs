// The local bridge: serves the app on 127.0.0.1 and passes agent requests to the open NumLab Gamma window.
// Several agents can share it. The first one to need it starts it; the others find it through the state file.
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
import { ROOT } from './engine.mjs';

const DIST = path.join(ROOT, 'dist');
const PORT = Number(process.env.NUMLAB_PORT) || 4190;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.map': 'application/json', '.webmanifest': 'application/manifest+json' };
const MAX_BODY = 20e6;
/** The desktop app uses this name, which always means this computer, so that its files stay the same whatever port is free. */
export const APP_HOST = 'numlab.localhost';

/** The two secrets are created once and are readable only by this user. */
const home = () => process.env.NUMLAB_HOME || path.join(os.homedir(), '.numlab-gamma');
function secrets() {
  const HOME = home(), STATE = path.join(HOME, 'bridge.json');
  const get = () => { const s = JSON.parse(fs.readFileSync(STATE, 'utf8')); return s.agent && s.page ? s : null; };
  try { const s = get(); if (s) return s; } catch { /* first run */ }
  fs.mkdirSync(HOME, { recursive: true, mode: 0o700 });
  const s = { agent: crypto.randomBytes(24).toString('hex'), page: crypto.randomBytes(24).toString('hex') };
  const tmp = STATE + '.' + process.pid; fs.writeFileSync(tmp, JSON.stringify(s), { mode: 0o600 });
  try { fs.linkSync(tmp, STATE); } catch (e) { if (e.code !== 'EEXIST') throw e; } finally { fs.unlinkSync(tmp); }
  return get() || (() => { throw Error('Could not read ' + STATE); })();
}
/** A browser keeps separate files for 127.0.0.1 and localhost. The name of the last window is remembered, so that open_app shows the same files again. */
const hostFile = () => path.join(home(), 'address');
function pageUrl(port) { let h = ''; try { h = fs.readFileSync(hostFile(), 'utf8').trim(); } catch { /* no window yet */ } return `http://${h === 'localhost' ? h : '127.0.0.1'}:${port}/`; }
function remember(host) { const h = host.split(':')[0]; if (h === APP_HOST) return; try { if (!pageUrl(0).includes(`//${h}:`)) fs.writeFileSync(hostFile(), h, { mode: 0o600 }); } catch { /* only a convenience */ } }
const proof = (key, nonce) => crypto.createHmac('sha256', key).update(String(nonce)).digest('hex');
const same = (a, b) => { const x = Buffer.from(String(a || '')), y = Buffer.from(b); return x.length === y.length && crypto.timingSafeEqual(x, y); };

/** One JSON request to a hub. fetch() cannot be used: it refuses port 4190, which web standards block. */
function ask(port, target, { method = 'GET', headers = {}, body, timeout, signal } = {}) {
  return new Promise((ok, no) => {
    const r = http.request({ host: '127.0.0.1', port, path: target, method, headers, agent: false, signal }, res => { const b = []; res.on('data', d => b.push(d)); res.on('error', no); res.on('aborted', () => no(Error('The connection was lost.'))); res.on('end', () => { try { ok(JSON.parse(Buffer.concat(b))); } catch (e) { no(e); } }); });
    const t = setTimeout(() => r.destroy(Object.assign(Error('NumLab Gamma did not answer in time.'), { name: 'TimeoutError' })), timeout);
    r.on('error', no); r.on('close', () => clearTimeout(t)); r.end(body);
  });
}

/** Starts the HTTP server on the given port. Rejects when the port is taken. */
export function startHub(port = PORT) {
  const key = secrets(), windows = new Map(), waiting = new Map(), cache = new Map(); let seq = 0;
  const latest = () => [...windows.values()].sort((a, b) => b.seen - a.seen)[0];

  function call({ op, args, timeout = 30000 }, signal) {
    const w = latest(); if (!w) return Promise.resolve({ no_window: true });
    return new Promise(res => {
      const id = ++seq, done = r => { clearTimeout(t); waiting.delete(id); res(r); };
      const t = setTimeout(() => done({ error: 'The NumLab Gamma window did not answer in time. It may be busy, or a dialog may be open in it.' }), timeout);
      const entry = { done, window: w.id, stop: !!signal?.aborted }; waiting.set(id, entry); signal?.addEventListener('abort', () => { entry.stop = true; }, { once: true });
      w.res.write('data: ' + JSON.stringify({ id, op, args, sent: Date.now() }) + '\n\n');
    });
  }
  function file(req, res, name) {
    const full = path.join(DIST, name); let st;
    if (!full.startsWith(DIST + path.sep) || !(st = fs.statSync(full, { throwIfNoEntry: false })) || !st.isFile()) return send(res, 404, 'Not found', 'text/plain');
    let c = cache.get(name);
    if (!c || c.mtime !== st.mtimeMs) {
      let body = fs.readFileSync(full);
      if (name === 'index.html') body = Buffer.from(body.toString().replace('</head>', `<meta name="numlab-bridge" content="${key.page}">\n</head>`));
      c = { mtime: st.mtimeMs, body, gz: /\.(png)$/.test(name) ? null : zlib.gzipSync(body, { level: 6 }), etag: '"' + crypto.createHash('sha256').update(body).digest('hex').slice(0, 20) + '"' };
      cache.set(name, c);
    }
    const h = { 'content-type': TYPES[path.extname(name)] || 'application/octet-stream', etag: c.etag, 'cache-control': 'no-cache', vary: 'accept-encoding' };
    if (req.headers['if-none-match'] === c.etag) { res.writeHead(304, { ...SAFE, ...h }); return res.end(); }
    const gz = c.gz && /\bgzip\b/.test(req.headers['accept-encoding'] || '');
    res.writeHead(200, { ...SAFE, ...h, ...(gz && { 'content-encoding': 'gzip' }), 'content-length': (gz ? c.gz : c.body).length });
    res.end(req.method === 'HEAD' ? undefined : gz ? c.gz : c.body);
  }
  const SAFE = { 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer', 'content-security-policy': "frame-ancestors 'none'", 'cross-origin-resource-policy': 'same-origin' };
  const send = (res, code, body, type = 'application/json') => { res.writeHead(code, { ...SAFE, 'content-type': type, 'cache-control': 'no-store' }); res.end(typeof body === 'string' ? body : JSON.stringify(body)); };
  const read = req => new Promise((ok, no) => { const b = []; let n = 0; req.on('data', d => { if ((n += d.length) > MAX_BODY) { no(Error('too large')); req.destroy(); } else b.push(d); }); req.on('end', () => { try { ok(JSON.parse(Buffer.concat(b))); } catch (e) { no(e); } }); req.on('error', no); });

  const server = http.createServer(async (req, res) => {
    try {
      const own = server.address().port, hosts = [`127.0.0.1:${own}`, `localhost:${own}`, APP_HOST], u = new URL(req.url, 'http://' + hosts[0]);
      // another web site must not reach the bridge, not even through a DNS name that points here
      if (!hosts.includes(req.headers.host)) return send(res, 403, { error: 'Wrong host' });
      if (req.headers.origin && !hosts.some(h => req.headers.origin === 'http://' + h)) return send(res, 403, { error: 'Wrong origin' });
      const p = u.pathname;
      if (p === '/bridge/health') return send(res, 200, { app: 'numlab-gamma', windows: windows.size, proof: proof(key.agent, u.searchParams.get('nonce')) });
      if (p === '/bridge/events' && req.method === 'GET') {
        if (!same(u.searchParams.get('token'), key.page)) return send(res, 403, { error: 'Wrong token' });
        const id = String(u.searchParams.get('window')).slice(0, 40), w = { id, res, seen: Date.now() };
        res.writeHead(200, { ...SAFE, 'content-type': 'text/event-stream', 'cache-control': 'no-store' }); res.write('retry: 1000\n\n'); remember(req.headers.host);
        windows.set(id, w); const beat = setInterval(() => res.write(': \n\n'), 20000);
        res.on('close', () => { clearInterval(beat); if (windows.get(id) === w) windows.delete(id); for (const x of [...waiting.values()]) if (x.window === id) x.done({ error: 'The NumLab Gamma window was closed or reloaded.' }); });
        return;
      }
      if (p === '/bridge/reply' && req.method === 'POST') {
        if (!same(req.headers['x-numlab-token'], key.page)) return send(res, 403, { error: 'Wrong token' });
        const m = await read(req); if (m.focus) { const w = windows.get(m.window); if (w) w.seen = Date.now(); }
        const q = waiting.get(m.id); if (q && q.window === m.window) q.done(m.error !== undefined ? { error: m.error } : { result: m.result });
        return send(res, 200, {});
      }
      if (p === '/bridge/stopped' && req.method === 'GET') {
        if (!same(req.headers['x-numlab-token'], key.page)) return send(res, 403, { error: 'Wrong token' });
        const q = waiting.get(Number(u.searchParams.get('id'))); return send(res, 200, !q || q.stop ? '1' : '0', 'text/plain');
      }
      if (p === '/bridge/call' && req.method === 'POST') {
        if (!same((req.headers.authorization || '').replace(/^Bearer /, ''), key.agent)) return send(res, 403, { error: 'Wrong token' });
        const gone = new AbortController(); res.on('close', () => { if (!res.writableEnded) gone.abort(); }); // the agent cancelled or ended
        return send(res, 200, await call(await read(req), gone.signal));
      }
      if (p.startsWith('/bridge/')) return send(res, 404, { error: 'Not found' });
      if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, { error: 'Method not allowed' });
      file(req, res, p === '/' ? 'index.html' : decodeURIComponent(p.slice(1)));
    } catch (e) { if (!res.headersSent) send(res, 400, { error: 'Bad request' }); else res.end(); }
  });
  return new Promise((ok, no) => {
    server.once('error', no);
    server.listen(port, '127.0.0.1', () => ok({
      port: server.address().port, get url() { return pageUrl(server.address().port); }, own: true, call: async (m, signal) => call(m, signal), windows: async () => windows.size,
      close: () => { server.close(); server.closeAllConnections(); }
    }));
  });
}

/** A hub that another process runs on this port, or null. It must prove that it knows this user's secret. */
export async function joinHub(port) {
  const key = secrets(), nonce = crypto.randomBytes(12).toString('hex');
  const health = async () => { const j = await ask(port, '/bridge/health?nonce=' + nonce, { timeout: 1500 }); return j.app === 'numlab-gamma' && same(j.proof, proof(key.agent, nonce)) ? j : null; };
  try { if (!await health()) return null; } catch { return null; }
  return {
    port, get url() { return pageUrl(port); }, own: false, windows: async () => (await health())?.windows ?? 0, close() {},
    call: (m, signal) => ask(port, '/bridge/call', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + key.agent }, body: JSON.stringify(m), timeout: (m.timeout || 30000) + 5000, signal })
  };
}

/** Joins the running hub or starts one. Another program may hold a port, so a few are tried. */
export async function getHub() {
  for (let p = PORT; p < PORT + 10; p++) {
    for (let k = 0; k < 2; k++) {
      const h = await joinHub(p); if (h) return h;
      try { return await startHub(p); } catch (e) { if (e.code !== 'EADDRINUSE') throw e; }
    }
  }
  throw Error(`Ports ${PORT} to ${PORT + 9} are all in use. Set NUMLAB_PORT to a free port.`);
}
