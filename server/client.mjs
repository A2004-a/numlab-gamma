// Sends an operation to the open window, or to the headless engine when no window is open.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { Worker } from 'node:worker_threads';
import { getHub } from './hub.mjs';

const run = promisify(execFile);

export class NumLab {
  #hub; #hadWindow = false; #mode; #stop = new Int32Array(new SharedArrayBuffer(4)); #worker; #ready; #wait = new Map(); #seq = 0;

  async hub() {
    if (this.#hub && !this.#hub.own) { try { await this.#hub.windows(); } catch { this.#hub = null; } }
    if (this.#hub) return this.#hub;
    const h = this.#hub = await getHub();
    // The agent that served the window has ended and this one took over: the window comes back within a few seconds.
    if (this.#hadWindow) { this.#hadWindow = false; for (let k = 0; k < 20 && !await h.windows(); k++) await new Promise(r => setTimeout(r, 200)); }
    return h;
  }
  #headless(op, args, timeout, signal) {
    if (!this.#worker) {
      const w = this.#worker = new Worker(new URL('./headless-worker.mjs', import.meta.url), { workerData: { stop: this.#stop.buffer } }); w.unref();
      this.#ready = new Promise((ok, no) => { w.on('message', m => { if (m.ready) return ok(); this.#wait.get(m.id)?.(m); this.#wait.delete(m.id); }); w.once('error', no); });
      const lost = () => { if (this.#worker === w) this.#worker = null; for (const f of this.#wait.values()) f({ error: 'The headless engine stopped. Its variables are lost.' }); this.#wait.clear(); };
      w.on('error', lost); w.on('exit', lost);
    }
    return this.#ready.then(() => new Promise(ok => { const id = ++this.#seq, halt = () => Atomics.store(this.#stop, 0, id); this.#wait.set(id, ok); if (signal?.aborted) halt(); else signal?.addEventListener('abort', halt, { once: true }); this.#worker.ref(); this.#worker.postMessage({ id, op, args, timeout }); })).finally(() => { if (!this.#wait.size) this.#worker?.unref(); });
  }
  /** Returns { result, mode } or throws. */
  async call(op, args = {}, signal) {
    const timeout = ((op === 'run_code' || op === 'run_file') ? (args.timeout_seconds || 60) + 5 : 30) * 1000;
    let r = null, mode = 'window';
    if (process.env.NUMLAB_HEADLESS !== '1') {
      try { r = await (await this.hub()).call({ op, args, timeout }, signal); }
      catch (e) {
        if (e.name === 'TimeoutError' || signal?.aborted) throw e;
        this.#hub = null; if (e.code !== 'ECONNREFUSED') throw Error('The connection to the NumLab Gamma window was lost during this call. It may have run in part; check before you repeat it.');
        r = await (await this.hub()).call({ op, args, timeout }, signal);
      }
    }
    if (!r || r.no_window) {
      mode = 'headless'; r = await this.#headless(op, args, timeout, signal);
    }
    this.#hadWindow = mode === 'window'; const before = this.#mode; this.#mode = mode;
    if (r.error !== undefined) throw Error(r.error);
    const note = before && before !== mode && (mode === 'window' ? 'Now working in the open window. Variables from the headless session are not here.' : 'The window is gone, so this ran headless. Variables from the window are not here.');
    return { result: note && typeof r.result === 'object' ? { ...r.result, note } : r.result, mode };
  }
  /** Opens the app in the default browser and waits for the window to connect. */
  async open() {
    if (process.env.NUMLAB_HEADLESS === '1') throw Error('NUMLAB_HEADLESS=1 is set, so no window can be opened.');
    const hub = await this.hub(); let opened = false;
    if (!await hub.windows()) {
      opened = true;
      if (process.env.NUMLAB_NO_BROWSER !== '1') {
        const [cmd, args] = process.versions.electron ? [process.execPath, []] : process.platform === 'darwin' ? ['open', [hub.url]] : process.platform === 'win32' ? ['cmd', ['/c', 'start', '', hub.url]] : ['xdg-open', [hub.url]];
        const p = spawn(cmd, args, { stdio: 'ignore', detached: true, env: { ...process.env, ELECTRON_RUN_AS_NODE: undefined } }); p.on('error', () => {}); p.unref();
      }
      for (let k = 0; k < 80 && !await hub.windows(); k++) await new Promise(r => setTimeout(r, 250));
      if (!await hub.windows()) throw Error(`The window did not connect. Ask the user to open ${hub.url} in a browser. Firefox and Safari may block port 4190; then use Chrome, Edge or Brave, or set NUMLAB_PORT=4820.`);
    }
    const copied = [], kept = [], failed = [];
    // everything made while no window was open, by a tool or by a script; new_files lists each version once
    const made = this.#worker ? (await this.#headless('new_files', {}, 5000)).result?.files ?? [] : [];
    for (const { name, content } of made) {
      const have = await hub.call({ op: 'file_text', args: { name, exact: true } });
      if (have.result) { if (have.result.content !== content) kept.push(name); continue; }
      const w = await hub.call({ op: 'write_file', args: { name, content } }); (w.error ? failed : copied).push(name);
    }
    return { url: hub.url, opened, ...(copied.length && { files_copied_from_headless_session: copied }), ...(kept.length && { files_not_copied_because_the_window_has_another_version: kept }), ...(failed.length && { files_that_could_not_be_copied: failed }) };
  }
  async status() {
    if (process.env.NUMLAB_HEADLESS === '1') return { mode: 'headless', windows: 0 };
    const hub = await this.hub(), windows = await hub.windows();
    return { mode: windows ? 'window' : 'headless', windows, url: hub.url };
  }
  /** The current figure as { mime, data (Buffer) }. */
  async figure(format = 'png', scale, signal, figure) {
    const { result: r, mode } = await this.call('get_figure', { format, scale, figure }, signal);
    if (r.png) return { mode, mime: 'image/png', data: Buffer.from(r.png, 'base64') };
    if (format === 'svg') return { mode, mime: 'image/svg+xml', data: Buffer.from(r.svg) };
    if (process.platform !== 'darwin') throw Error('PNG needs the NumLab Gamma window on this system. Call open_app, or ask for format "svg".');
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'numlab-fig-')), svg = path.join(dir, 'f.svg'), png = path.join(dir, 'f.png');
    // sips draws at the size the picture states, so the pixel density goes in there
    const k = scale || 1.5, big = r.svg.replace(/<svg[^>]*>/, t => t.replace(/ (width|height)="([\d.]+)"/g, (_, a, v) => ' ' + a + '="' + Math.round(v * k) + '"'));
    try { fs.writeFileSync(svg, big); await run('/usr/bin/sips', ['-s', 'format', 'png', svg, '--out', png], { timeout: 20000 }); return { mode, mime: 'image/png', data: fs.readFileSync(png) }; }
    finally { fs.rmSync(dir, { recursive: true, force: true }); }
  }
  close() { this.#hub?.close(); this.#worker?.terminate(); }
}
