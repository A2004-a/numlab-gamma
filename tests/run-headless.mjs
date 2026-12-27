// Runs the built-in Scilab-language tests in Node, spread over several worker threads.
//   node tests/run-headless.mjs [text to match in the group or code]
import os from 'node:os';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { fileURLToPath } from 'node:url';
import { createEngine } from '../server/engine.mjs';

// these draw to pixels or read XML, which needs a real browser: tests/run-browser.mjs covers them
const NEEDS_CANVAS = /\.(png|jpe?g|pdf)\\?"|getframe|imwrite|frame2im/;
const TEST_MS = os.availableParallelism() >= 8 ? 8000 : 60000; // small build machines are slow

if (isMainThread) {
  const filter = process.argv[2] || '', t0 = Date.now(), boot = [];
  const all = JSON.parse(createEngine({ onError: e => boot.push(e) }).js('JSON.stringify(NLTests)')).map((t, i) => ({ ...t, i }));
  const tests = all.filter(t => !filter || t.g.includes(filter) || t.c.includes(filter));
  const groups = Object.values(Object.groupBy(tests, t => t.g)).sort((a, b) => b.length - a.length);
  const n = Math.min(Math.max(1, Math.floor(os.availableParallelism() / 2)), 6, groups.length || 1);
  const shards = Array.from({ length: n }, () => []);
  groups.forEach(g => shards.reduce((a, b) => (a.length <= b.length ? a : b)).push(...g));
  const out = (await Promise.all(shards.map(s => new Promise((res, rej) => { const w = new Worker(fileURLToPath(import.meta.url), { workerData: s }); w.once('message', res); w.once('error', rej); })))).flat();
  const bad = out.filter(r => r.state === 'fail'), skip = out.filter(r => r.state === 'canvas').length;
  boot.forEach(e => console.log('BOOT ERROR ' + e.slice(0, 600)));
  bad.forEach(r => console.log(`FAIL [${r.g}] ${r.c}\n   expected ${JSON.stringify(r.e)}\n   got      ${JSON.stringify(r.o.slice(0, 300))}`));
  console.log(`${out.length - bad.length - skip} passed, ${bad.length} failed, ${skip} need a browser (${n} workers, ${((Date.now() - t0) / 1000).toFixed(1)} s)`);
  process.exit(bad.length || boot.length ? 1 : 0);
} else {
  const eng = createEngine();
  eng.js(`window.__t1=function(c){let o='';const w=window.wr;const w2=wr;wr=window.wr=s=>{o+=s;};scope=globalScope;scope.clear();funcs.clear();F.format([STR('v'),S(10)]);ECHO_ALL=false;TIME_LIMIT=/limit/.test(c)?10000:120000;RUN_T0=Date.now();opCount=0;callDepth=0;
    try{execText(c);}catch(e){o+='EXC '+(e&&e.message||e);}finally{wr=w2;window.wr=w;}return o;}`);
  parentPort.postMessage(workerData.map(t => {
    let o; const t0 = Date.now();
    try { o = eng.js(`__t1(${JSON.stringify(t.c)})`, TEST_MS); } catch (e) { o = 'STOPPED ' + e.message; }
    const ok = eng.js(`nlMatch(${JSON.stringify(t)},${JSON.stringify(o)})`);
    return { ...t, o, ms: Date.now() - t0, state: ok ? 'pass' : NEEDS_CANVAS.test(t.c) || /DOMParser is not defined|xmlDocument: Wrong type|needs? a browser window/.test(o) ? 'canvas' : 'fail' };
  }));
}
