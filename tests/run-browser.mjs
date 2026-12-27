// Runs in a real browser: every built-in test in both builds, and agents working in a live window.
//   node tests/run-browser.mjs [folder for screenshots]
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { launch } from './browser.mjs';
import { examples } from './examples.mjs';
import { connect } from './mcp-client.mjs';
import { startHub } from '../server/hub.mjs';
import { ROOT } from '../server/engine.mjs';

const shots = process.argv[2]; if (shots) fs.mkdirSync(shots, { recursive: true });
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'numlab-browser-')); let failed = 0;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const until = async (f, what) => { for (let k = 0; k < 60; k++) { if (await f()) return; await sleep(100); } throw Error('Timed out: ' + what); };

async function suite(name, url) {
  const b = await launch(url);
  try {
    const nav = JSON.parse(await b.ev(`JSON.stringify((n=>({load:Math.round(n.loadEventEnd)}))(performance.getEntriesByType('navigation')[0]))`));
    const r = JSON.parse(await b.ev(`(async()=>{const l=NLTests.slice(),bad=[];let pass=0;for(let i=0;i<l.length;i+=150){NLTests.length=0;NLTests.push(...l.slice(i,i+150));const r=nlTestRun();pass+=r.pass;bad.push(...r.list);await new Promise(q=>setTimeout(q));}NLTests.length=0;NLTests.push(...l);return JSON.stringify({pass,total:l.length,bad:bad.slice(0,20)})})()`));
    const errs = b.logs.filter(l => /^(EXC|error)/.test(l)); if (r.pass !== r.total || errs.length) failed++;
    console.log(`${name}: ${r.pass} of ${r.total} passed, loaded in ${nav.load} ms, ${errs.length} console errors`); r.bad.forEach(x => console.log('  FAIL ' + JSON.stringify(x).slice(0, 400))); errs.slice(0, 5).forEach(x => console.log('  ' + x.slice(0, 300)));
  } finally { b.close(); }
}
async function live() {
  const env = { NUMLAB_HOME: path.join(tmp, 'agents'), NUMLAB_PORT: String(4800 + process.pid % 400), NUMLAB_NO_BROWSER: '1' };
  const a = connect(env, tmp), z = connect(env, tmp); await a.init(); await z.init();
  const url = (await a.tool('status')).json.url; await a.tool('write_file', { name: 'early.sce', content: 'disp("early")' }); await a.tool('rename_file', { name: 'early.sce', new_name: 'first.sce' }); await a.tool('run_code', { code: 'mputl("made by a script","made.txt")' });
  const b = await launch(url), ok = async (c, n, x) => { const r = await c.tool(n, x); assert.ok(!r.error, n + ': ' + r.text); return r; };
  try {
    await until(async () => (await a.tool('status')).json.mode === 'window', 'window connects');
    assert.deepEqual((await ok(a, 'open_app')).json.files_copied_from_headless_session, ['first.sce', 'made.txt']);
    await ok(a, 'run_code', { code: 'shared=[1 2;3 4]; disp(det(shared))' }); assert.deepEqual((await ok(z, 'get_variable', { name: 'shared' })).json.json, [[1, 2], [3, 4]]);
    assert.match(await b.ev('out.textContent'), /agent --> shared/);
    const e = await a.tool('run_code', { code: 'nope_x' }); assert.ok(e.error); assert.match(e.text, /Undefined variable/);
    await ok(a, 'write_file', { name: 'wave.sce', content: '// Damped wave\nt=0:0.05:12;\ny=exp(-t/4).*sin(2*t);\nclf(); plot(t,y);\ntitle("Damped wave"); xlabel("t"); xgrid();\nm=max(y)\n', open: true });
    assert.equal((await ok(a, 'run_file', { name: 'wave.sce' })).json.figure_has_content, true);
    const f = await ok(z, 'get_figure'); assert.equal(f.image.subarray(1, 4).toString(), 'PNG'); if (shots) fs.writeFileSync(path.join(shots, 'figure.png'), f.image);
    await ok(a, 'save_figure', { path: 'wave.png' }); assert.ok(fs.statSync(path.join(tmp, 'wave.png')).size > 5000);
    // the user's unsaved edits are protected
    await b.ev(`ta.value+='// mine';ta.dispatchEvent(new InputEvent('input',{bubbles:true}));1`);
    assert.match((await a.tool('write_file', { name: 'wave.sce', content: 'x' })).text, /unsaved changes/); assert.match((await ok(a, 'read_file', { name: 'wave.sce' })).json.unsaved_editor_content, /mine/);
    await ok(a, 'edit_file', { name: 'wave.sce', old_text: 't/4', new_text: 't/5', overwrite_unsaved: true }); assert.match(await b.ev('ta.value'), /t\/5/);
    await ok(a, 'open_in_editor', { name: 'wave.sce', line: 3 }); const s = (await ok(a, 'get_app_state')).json; assert.equal(s.editor.cursor_line, 3); assert.ok(s.panels.console);
    await ok(a, 'set_panel', { panel: 'news', visible: false }); assert.equal((await ok(a, 'get_app_state')).json.panels.news, false);
    const cmds = (await ok(a, 'list_commands')).json.commands; assert.ok(cmds.length > 40); await ok(a, 'run_command', { command: cmds.find(c => /clear console/i.test(c.command)).command });
    await ok(a, 'run_code', { code: 'clf(); [X,Y]=meshgrid(-3:0.2:3,-3:0.2:3); surf(X,Y,X.*exp(-X.^2-Y.^2)); title("3-D surface");' }); const g = await ok(a, 'get_figure'); assert.ok(g.image.length > 20000); if (shots) fs.writeFileSync(path.join(shots, 'surface.png'), g.image);
    if (shots) { await sleep(500); await b.shot(path.join(shots, 'app.png')); }
    // Windows line ends are no unsaved change
    await ok(a, 'write_file', { name: 'crlf.sce', content: 'a=1;\r\nb=2;\r\n', open: true }); await ok(a, 'write_file', { name: 'crlf.sce', content: 'a=2;' });
    // a call that waited behind a long run and was cancelled meanwhile must not change anything
    { const r = a.start('run_code', { code: 'tic(); while toc()<1.5, end' }); await sleep(300); z.start('write_file', { name: 'late.sce', content: 'x' }).cancel(); await sleep(200); const q = z.start('write_file', { name: 'late.sce', content: 'x' }); await sleep(200); q.cancel(); await r.done; await sleep(300); assert.doesNotMatch((await ok(a, 'list_files')).text, /late\.sce/); }
    // a dialog must not lock the window while an agent works
    await ok(a, 'run_code', { code: 'pause' }); assert.match((await a.tool('run_code', { code: 'xclick()' })).text, /answers/); assert.match((await ok(a, 'run_code', { code: 'disp(input("n?")*2)', answers: ['21'] })).text, /42\./);
    // the user can pause agents
    await b.ev(`document.getElementById('agentChip').click();1`); assert.match((await a.tool('run_code', { code: '1' })).text, /paused/); await b.ev(`document.getElementById('agentChip').click();1`); await ok(a, 'run_code', { code: '1' });
    // a cancelled run stops in the window too, whichever agent started it, and also when that agent is killed
    const loop = { code: 'n=0; while %t, n=n+1; end', timeout_seconds: 25 }, quick = async what => { const t = Date.now(); await ok(z, 'run_code', { code: 'free=1;' }); assert.ok(Date.now() - t < 3000, what + ' took ' + (Date.now() - t) + ' ms'); };
    for (const c of [a, z]) { const r = c.start('run_code', loop); await sleep(700); r.cancel(); await quick('after a cancel'); }
    const k = connect(env, tmp); await k.init(); await ok(k, 'status'); k.start('run_code', loop); await sleep(700); k.p.kill('SIGKILL'); await quick('after a killed agent');
    // the agent that runs the bridge quits; the other takes over and the window reconnects by itself
    await a.close(); assert.deepEqual((await ok(z, 'get_variable', { name: 'shared' })).json.json, [[1, 2], [3, 4]]);
    const errs = b.logs.filter(l => /^(EXC|error)/.test(l)); assert.deepEqual(errs, []);
    console.log('Live window with two agents: passed');
  } catch (e) { failed++; console.log('Live window: FAILED\n' + e.stack); if (shots) await b.shot(path.join(shots, 'app.png')); }
  finally { b.close(); await Promise.race([Promise.all([a.close(), z.close()]), sleep(1500)]); a.p.kill(); z.p.kill(); }
}
async function allExamples(url) {
  const r = await Promise.all([0, 1].map(i => examples(url, i, 2))), bad = r.flatMap(x => x.bad); if (bad.length) failed++;
  console.log(`Help examples and demos: ${r.reduce((n, x) => n + x.count, 0)} run, ${bad.length} failed`); bad.slice(0, 40).forEach(x => console.log('  ' + x.slice(0, 300)));
}
process.env.NUMLAB_HOME ||= path.join(tmp, 'home');
const hub = await startHub(0);
const jobs = await Promise.allSettled([suite('Served app', hub.url), suite('Single file', pathToFileURL(path.join(ROOT, 'dist', 'numlab-gamma.html')).href), live(), allExamples(pathToFileURL(path.join(ROOT, 'dist', 'numlab-gamma.html')).href)]);
jobs.filter(j => j.status === 'rejected').forEach(j => { failed++; console.log('FAILED ' + j.reason.stack); });
hub.close(); await sleep(400); fs.rmSync(tmp, { recursive: true, force: true }); process.exit(failed ? 1 : 0);
