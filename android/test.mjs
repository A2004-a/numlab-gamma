// Drives the installed debug app on a connected device or emulator: node android/test.mjs <folder for pictures>
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
const APP = 'io.github.a2004a.numlabgamma', OUT = process.argv[2] || '.', bad = []; let n = 0;
const adb = (...a) => execFileSync('adb', a, { encoding: 'utf8', maxBuffer: 5e7 }), sh = c => adb('shell', c), sleep = ms => new Promise(r => setTimeout(r, ms));
const check = (name, ok, d) => { n++; if (!ok) bad.push(name); console.log((ok ? 'ok   ' : 'FAIL ') + name + (ok ? '' : ': ' + JSON.stringify(d === undefined ? ok : d)?.slice(0, 400))); };
const shot = f => fs.writeFileSync(`${OUT}/${f}.png`, execFileSync('adb', ['exec-out', 'screencap', '-p'], { maxBuffer: 5e7 }));
const until = async (f, s = 20) => { for (let i = 0; i < s * 2; i++) { try { const v = await f(); if (v) return v; } catch { /* not yet */ } await sleep(500); } return null; };
async function attach() {
  const pid = await until(() => sh(`pidof ${APP}`).trim()); adb('forward', 'tcp:9333', `localabstract:webview_devtools_remote_${pid}`);
  const t = await until(async () => (await (await fetch('http://127.0.0.1:9333/json')).json()).find(x => /index\.html/.test(x.url)), 40);
  const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = no; }); let id = 0; const wait = {};
  ws.onmessage = e => { const m = JSON.parse(e.data); wait[m.id]?.(m); };
  const js = (code, ms = 180000) => new Promise((ok, no) => { const k = ++id; wait[k] = m => m.result?.exceptionDetails ? no(Error(m.result.exceptionDetails.exception?.description || 'error')) : ok(m.result?.result?.value); setTimeout(() => no(Error('no answer: ' + code.slice(0, 60))), ms).unref(); ws.send(JSON.stringify({ id: k, method: 'Runtime.evaluate', params: { expression: code, awaitPromise: true, returnByValue: true, userGesture: true } })); });
  await until(() => js('typeof NLagent==="object"&&document.readyState==="complete"')); await sleep(1000); return js;
}
/* presses a button of a window that Android itself shows */
const press = re => until(() => { sh('uiautomator dump /sdcard/ui.xml'); const m = [...sh('cat /sdcard/ui.xml').matchAll(/text="([^"]*)"[^>]*?content-desc="([^"]*)"[^>]*?bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/g)].find(x => re.test(x[1]) || re.test(x[2])); if (!m) return false; sh(`input tap ${(+m[3] + +m[5]) / 2 | 0} ${(+m[4] + +m[6]) / 2 | 0}`); return true; });
const run = code => `JSON.stringify(NLagent.call("run_code",{code:${JSON.stringify(code)}}))`;

try {
  adb('logcat', '-c'); sh(`am start -W -n ${APP}/.MainActivity`); let js = await attach(); await js('window.__e=[];addEventListener("error",e=>__e.push(e.message));1');
  check('runs as the app', await js('nlShell+location.origin') === 'androidhttps://appassets.androidplatform.net');
  const w = JSON.parse(await js('JSON.stringify({w:innerWidth,sw:document.documentElement.scrollWidth})')); check('fits the screen', w.sw <= w.w + 1 && w.w < 600, w); shot('android-start');
  check('calculates', JSON.parse(await js(run('disp(inv([2 0;0 4]))'))).output.includes('0.25'));
  await js(run('clf();surf(peaks(25))')); check('draws', (await js('NLagent.call("get_figure",{}).png')).length > 5000); await sleep(800); shot('android-plot');

  await js('dl("phone file.txt","hello phone");1'); check('Android asks where to save', await press(/^save$/i));
  check('saves a file', await until(() => sh("cat '/sdcard/Download/phone file.txt'").trim() === 'hello phone'), sh('ls /sdcard/Download'));
  const q = js('(()=>{execUI("nn=input(\\"How many?\\")*2");return globalScope.get("nn").d[0]})()'); await sleep(2500); shot('android-input'); sh('input text 21'); await sleep(500);
  check('input() shows a question', await press(/^ok$/i)); check('input() gets the answer', await q === 42);
  await js('modal("Test","text",[["OK","pri"]]);1'); sh('input keyevent 4'); await sleep(800); check('Back closes a dialog', !await js('document.querySelector("#mask").classList.contains("on")'));

  const t = JSON.parse(await js(`(async()=>{const l=NLTests.slice(),bad=[];let pass=0;for(let i=0;i<l.length;i+=100){NLTests.length=0;NLTests.push(...l.slice(i,i+100));const r=nlTestRun();pass+=r.pass;bad.push(...r.list);await new Promise(q=>setTimeout(q));}NLTests.length=0;NLTests.push(...l);return JSON.stringify({pass,total:l.length,bad:bad.slice(0,20)})})()`));
  check(`built-in tests: ${t.pass} of ${t.total}`, t.pass === t.total && t.total > 3000, t.bad); check('no page errors', await js('__e.join("|")') === '', await js('__e.join("|")'));

  await js('NLagent.call("write_file",{name:"keep.sce",content:"x=1"});newDoc();ta.value="// typed last";ta.dispatchEvent(new Event("input",{bubbles:true}));1'); await sleep(3500); // tabs are stored every 2.5 s
  sh('input keyevent 3'); await sleep(2500); sh(`am force-stop ${APP}`); sh(`am start -W -n ${APP}/.MainActivity`); js = await attach();
  check('files are kept', await js('files["keep.sce"]') === 'x=1'); check('unsaved text comes back', await js('docs.some((d,i)=>(i===act?ta.value:d.text).includes("typed last"))'));
  const crash = adb('logcat', '-d', '-b', 'crash'); check('no crashes', !crash.includes(APP), crash);
} catch (e) { check('the test finished', false, String(e.stack || e)); shot('android-failed'); }
console.log(`${n - bad.length} of ${n} Android checks passed`); process.exit(bad.length ? 1 : 0);
