// Drives the real desktop app: node test.mjs [path to the installed or unpacked program]. Uses throwaway storage and its own port.
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { builtIn } from '../tests/in-page.mjs';

const QUICK = !!process.env.QUICK; // fewer built-in tests, for a machine that only imitates the processor
const HERE = import.meta.dirname, exe = process.argv[2] || process.env.ELECTRON || createRequire(import.meta.url)('electron'), dev = !process.argv[2];
const tmp = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'nlg-app-'))), PORT = 4500 + process.pid % 200, DBG = PORT + 4000, bad = []; let n = 0;
const env = { ...process.env, NUMLAB_HOME: path.join(tmp, 'home'), NUMLAB_PORT: String(PORT), ELECTRON_RUN_AS_NODE: undefined }, sleep = ms => new Promise(r => setTimeout(r, ms));
const check = (name, ok, d) => { n++; if (!ok) bad.push(name); console.log((ok ? 'ok   ' : 'FAIL ') + name + (ok ? '' : ': ' + JSON.stringify(d === undefined ? ok : d)?.slice(0, 400))); };
const until = async (f, s = 25) => { const end = Date.now() + s * 1000; while (Date.now() < end) { try { const v = await f(); if (v) return v; } catch { /* not yet */ } await sleep(150); } return null; };
const pages = async () => (await fetch(`http://127.0.0.1:${DBG}/json`)).json();
async function tab(re) {
  const t = await until(async () => (await pages()).find(x => x.type === 'page' && re.test(x.url)), 45); if (!t) throw Error('No window: ' + re);
  const ws = new WebSocket(t.webSocketDebuggerUrl), wait = {}, log = []; let id = 0; await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = no; });
  ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id) wait[m.id]?.(m); else if (m.method === 'Runtime.exceptionThrown') log.push(m.params.exceptionDetails.exception?.description); };
  const send = (method, params = {}) => new Promise(ok => { wait[++id] = ok; ws.send(JSON.stringify({ id, method, params })); });
  const js = async code => { const r = (await send('Runtime.evaluate', { expression: code, awaitPromise: true, returnByValue: true, userGesture: true })).result; if (r?.exceptionDetails) throw Error(r.exceptionDetails.exception?.description); return r?.result?.value; };
  await send('Runtime.enable'); await until(() => js('document.readyState==="complete"')); return { send, js, log, close: () => ws.close() };
}
let p, err = '';
async function start() {
  p = spawn(exe, [...(dev ? [HERE] : []), `--user-data-dir=${path.join(tmp, 'user')}`, `--remote-debugging-port=${DBG}`, ...(process.platform === 'linux' ? ['--no-sandbox'] : [])], { env, stdio: ['ignore', 'ignore', 'pipe'] }); p.stderr.on('data', d => { err += d; });
  const t = await tab(/numlab\.localhost/); await until(() => t.js('typeof NLagent==="object"&&document.readyState==="complete"')); return t;
}
async function quit(t) { const gone = new Promise(r => p.once('exit', r)); t.js('setTimeout(()=>window.close(),50);1').catch(() => {}); const ok = await Promise.race([gone.then(() => true), sleep(8000).then(() => false)]); if (!ok) p.kill(); return ok; }
/** An agent that starts the server with the app's own program, as the app tells people to do. */
function agent() {
  const web = dev ? path.join(HERE, '..') : process.platform === 'darwin' ? path.join(path.dirname(exe), '../Resources/numlab') : path.join(path.dirname(exe), 'resources/numlab');
  const c = spawn(exe, [path.join(web, 'server/bin.mjs')], { env: { ...env, ELECTRON_RUN_AS_NODE: '1', NUMLAB_NO_BROWSER: '1' }, cwd: tmp, stdio: ['pipe', 'pipe', 'inherit'] }), wait = {}; let id = 0, rest = '';
  c.stdout.on('data', d => { rest += d; let i; while ((i = rest.indexOf('\n')) >= 0) { const m = JSON.parse(rest.slice(0, i)); rest = rest.slice(i + 1); wait[m.id]?.(m); } });
  const rpc = (method, params) => new Promise((ok, no) => { wait[++id] = ok; setTimeout(() => no(Error(method + ' did not answer')), 60000).unref(); c.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n'); });
  return { rpc, tool: async (name, args = {}) => (await rpc('tools/call', { name, arguments: args })).result, end: () => c.kill() };
}

setTimeout(() => { console.log('FAIL the test took more than eight minutes'); p?.kill('SIGKILL'); process.exit(1); }, 480000).unref();
try {
  let t = await start();
  const version = JSON.parse(fs.readFileSync(path.join(HERE, '../package.json'), 'utf8')).version;
  check('runs as the app', await t.js('nlShell+location.origin') === 'desktophttp://numlab.localhost'); check('shows version ' + version, await t.js('VERSION') === version && (await t.js('document.body.innerText')).includes(version));
  check('the page cannot reach the computer directly', await t.js('typeof require+typeof process') === 'undefinedundefined');
  check('calculates', JSON.parse(await t.js('JSON.stringify(NLagent.call("run_code",{code:"disp(inv([2 0;0 4]))"}))')).output.includes('0.25'));
  await t.js('NLagent.call("run_code",{code:"clf();surf(peaks(25))"});1'); check('draws', (await t.js('NLagent.call("get_figure",{}).png')).length > 5000);
  const s = await builtIn(t.js, QUICK ? 400 : undefined);
  check(`built-in tests: ${s.pass} of ${s.total}`, s.pass === s.total && s.total > (QUICK ? 399 : 3500), s.bad);

  // input() waits for the person: answer it in its own window
  const asked = t.js('(()=>{execUI("nn=input(\\"How many?\\")*2");return globalScope.get("nn").d[0]})()'), q = await tab(/prompt\.html/);
  check('the question is shown', (await q.js('document.getElementById("q").textContent')).includes('How many?')); await q.js('document.getElementById("v").value="21";setTimeout(()=>document.getElementById("ok").click(),30);1'); check('input() gets the answer', await Promise.race([asked, sleep(20000)]) === 42); q.close();
  const no = t.js('window.prompt("Again?","x")===null'), q2 = await tab(/prompt\.html/); await q2.js('setTimeout(()=>document.getElementById("no").click(),30);1'); check('Cancel gives no answer', await Promise.race([no, sleep(20000)]) === true); q2.close();

  const a = agent(); await a.rpc('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'test', version: '1' } });
  check('an agent sees the tools', (await a.rpc('tools/list', {})).result.tools.length >= 25);
  const r = await a.tool('run_code', { code: 'from_agent=6*7' }); check('an agent works in this window', JSON.parse(r.content[0].text).mode === 'window' && await t.js('globalScope.get("from_agent").d[0]') === 42, r);
  await a.tool('run_code', { code: 'clf();plot(1:5)' }); check('an agent gets the figure', (await a.tool('get_figure')).content.some(x => x.type === 'image')); const rt = await a.tool('run_tests', { filter: 'limits' }); check('an agent can run the tests', /"ok": ?true/.test(rt.content[0].text), rt); a.end();

  if (process.env.OUT) fs.writeFileSync(path.join(process.env.OUT, 'desktop.png'), Buffer.from((await t.send('Page.captureScreenshot', { format: 'png' })).result.data, 'base64'));
  check('no page errors', !t.log.length, t.log);
  await t.js('NLagent.call("write_file",{name:"keep.sce",content:"x=1"});newDoc();ta.value="// typed last";ta.dispatchEvent(new Event("input",{bubbles:true}));1');
  check('closes with unsaved text', await quit(t)); await sleep(500);

  // another agent holds the bridge first; the app joins it, and takes over when that agent ends
  const b = agent(); await b.rpc('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'test', version: '1' } }); await b.tool('status');
  t = await start(); check('files are kept', await t.js('files["keep.sce"]') === 'x=1'); check('unsaved text comes back', await until(() => t.js('docs.some((d,i)=>(i===act?ta.value:d.text).includes("typed last"))'), 5));
  check('joins the bridge of an agent', JSON.parse((await b.tool('status')).content[0].text).mode === 'window'); b.end(); await sleep(5000);
  const c = agent(); await c.rpc('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'test', version: '1' } }); check('stays reachable when that agent ends', await until(async () => JSON.parse((await c.tool('status')).content[0].text).mode === 'window', 12)); c.end();
  await quit(t);
} catch (e) { check('the test finished', false, String(e.stack || e) + '\n' + err.slice(-1500)); p?.kill(); }
await sleep(400); fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 5 });
console.log(`${n - bad.length} of ${n} desktop checks passed`); process.exit(bad.length ? 1 : 0);
