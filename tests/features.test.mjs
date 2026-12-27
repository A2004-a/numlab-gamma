// Whole features used the way a person does: real files, downloads, mouse, keyboard and reloads in a real browser.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url'; import { launch } from './browser.mjs'; import { startHub } from '../server/hub.mjs';
const page = pathToFileURL(path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist', 'numlab-gamma.html')).href, wait = ms => new Promise(r => setTimeout(r, ms));
const VK = { Enter: 13, Tab: 9, Escape: 27, ArrowUp: 38, ArrowDown: 40, ArrowLeft: 37, ArrowRight: 39, Backspace: 8, Delete: 46, Home: 36, End: 35 };
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'nlg-files-')), file = (n, t) => { const f = path.join(dir, n); fs.writeFileSync(f, t); return f; };
async function open(t, w = 1280, h = 800) {
  const b = await launch(page, { w, h }); t.after(() => b.close()); await b.files(dir); await wait(400);
  const js = x => b.ev(x), box = s => js(`(e=>{e.scrollIntoView({block:'center'});const r=e.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2,l:r.left,t:r.top,w:r.width,h:r.height}})(${s.startsWith('(') ? s : `document.querySelector(${JSON.stringify(s)})`})`);
  const mouse = (type, x, y, o = {}) => b.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1, ...o });
  const u = { b, js, box, mouse, wait,
    click: async (s, o = {}) => { const p = await box(s); for (let n = 1; n <= (o.n || 1); n++) { await mouse('mousePressed', p.x, p.y, { clickCount: n, button: o.button || 'left' }); await mouse('mouseReleased', p.x, p.y, { clickCount: n, button: o.button || 'left' }); } await wait(60); },
    drag: async (x0, y0, x1, y1) => { await mouse('mouseMoved', x0, y0, { button: 'none', buttons: 0 }); await mouse('mousePressed', x0, y0); for (let i = 1; i <= 5; i++) await mouse('mouseMoved', x0 + (x1 - x0) * i / 5, y0 + (y1 - y0) * i / 5); await mouse('mouseReleased', x1, y1); await wait(80); },
    type: async s => { for (const c of s) { if (c === '\n') await u.key('Enter'); else { await b.send('Input.dispatchKeyEvent', { type: 'keyDown', text: c, key: c }); await b.send('Input.dispatchKeyEvent', { type: 'keyUp', key: c }); } } await wait(40); },
    key: async (k, mod = 0) => { const base = { key: k, code: /^[a-z]$/i.test(k) ? 'Key' + k.toUpperCase() : k, modifiers: mod, windowsVirtualKeyCode: VK[k] || k.toUpperCase().charCodeAt(0) }; await b.send('Input.dispatchKeyEvent', { type: k === 'Enter' ? 'keyDown' : 'rawKeyDown', ...(k === 'Enter' ? { text: '\r' } : {}), ...base }); await b.send('Input.dispatchKeyEvent', { type: 'keyUp', ...base }); await wait(30); },
    menu: async (m, n) => { await u.click(`([...document.querySelectorAll('#menus .mi>button')].find(b=>b.textContent===${JSON.stringify(m)}))`); await u.click(`([...document.querySelectorAll('#menus .mi.open .dd button')].find(b=>b.firstChild.textContent===${JSON.stringify(n)}))`); },
    btn: n => u.click(`([...document.querySelectorAll('#mfoot button')].find(b=>b.textContent===${JSON.stringify(n)}))`), dlg: () => js(`document.querySelector('#mask').classList.contains('on')?document.querySelector('#mt').textContent:''`),
    pick: async (m, n, ...f) => { b.pick = f; await u.menu(m, n); await wait(250); }, script: x => js(`newDoc();ta.value=${JSON.stringify(x)};ta.dispatchEvent(new Event('input',{bubbles:true}));ta.focus();ta.setSelectionRange(0,0)`),
    download: async (re, act) => { for (const f of fs.readdirSync(dir)) if (re.test(f)) fs.rmSync(path.join(dir, f)); await act(); for (let i = 0; i < 40; i++) { const f = fs.readdirSync(dir).find(x => re.test(x) && !/crdownload/.test(x)); if (f) return path.join(dir, f); await wait(50); } throw Error('nothing was downloaded: ' + re); },
    cmd: async s => { await js(`cmd.focus()`); await u.type(s + '\n'); }, con: () => js(`out.textContent`), val: n => js(`(v=>v?JSON.stringify({r:v.r,c:v.c,d:v.d,it:v.it,b:v.b,s:v.str}):null)(globalScope.get(${JSON.stringify(n)}))`).then(JSON.parse) };
  return u;
}
test.after(() => fs.rmSync(dir, { recursive: true, force: true }));

test('Files', { concurrency: false }, async t => {
  const u = await open(t), { js } = u;
  await t.test('open a script from disk', async () => { await u.pick('File', 'Open from computer…', file('mine.sce', 'k = 41 + 1;')); assert.equal(await js('ta.value'), 'k = 41 + 1;'); assert.equal(await js('docs[act].name'), 'mine.sce'); });
  await t.test('importing a file that exists asks first; both answers do what they say, also in the open tab', async () => {
    const f = file('mine.sce', 'k = 100;'); await u.pick('File', 'Open from computer…', f); assert.match(await u.dlg(), /exist/i); await u.btn('Keep both'); assert.equal(await js(`files['mine.sce']`), 'k = 41 + 1;'); assert.equal(await js('ta.value'), 'k = 100;'); assert.notEqual(await js('docs[act].name'), 'mine.sce');
    await u.pick('File', 'Open from computer…', f); await u.btn('Replace'); assert.equal(await js(`files['mine.sce']`), 'k = 100;'); assert.equal(await js('docs[act].name+ta.value'), 'mine.scek = 100;');
  });
  await t.test('"Save as" with the name of another file asks first', async () => {
    await u.script('other = 1;'); await u.menu('File', 'Save as…'); await js(`document.querySelector('#mbody input').value='mine.sce'`); await u.btn('OK'); await wait(60); assert.match(await u.dlg(), /exist/i); await u.btn('Cancel'); assert.equal(await js(`files['mine.sce']`), 'k = 100;');
    await u.menu('File', 'Save as…'); await js(`document.querySelector('#mbody input').value='mine.sce'`); await u.btn('OK'); await wait(60); await u.btn('Replace'); assert.equal(await js(`files['mine.sce']`), 'other = 1;'); assert.equal(await js(`docs.filter(d=>d.name==='mine.sce').length`), 1);
  });
  await t.test('CSV import: commas, semicolons with decimal commas, tabs, header, quotes, gaps', async () => {
    const T = async (n, text, d, r, c) => { await u.pick('File', 'Import CSV as variable…', file(n, text)); await u.btn('OK'); const v = await u.val(n.replace(/\..*/, '')); assert.deepEqual([v && v.r, v && v.c, v && v.d], [r, c, d], n); };
    await T('c1.csv', 'a,b\r\n1,2\r\n3,4.5\r\n', [1, 2, 3, 4.5], 2, 2); await T('c2.csv', 'x;y\n1,5;2,25\n3;4\n', [1.5, 2.25, 3, 4], 2, 2); await T('c3.tsv', '1\t2\n3\t4\n', [1, 2, 3, 4], 2, 2); await T('c4.csv', '"Speed, km/h","T"\n"10","20"\n30,\n', [10, 20, 30, null], 2, 2); await T('c5.txt', '  1   2\n 10  20\n', [1, 2, 10, 20], 2, 2);
  });
  await t.test('workspace: download, clear, load again', async () => {
    await u.cmd('A=[1 2;3 4]; s="hé"; i8=int8([1 -2]); st=struct("q",5); z=1+2*%i;'); const f = await u.download(/^workspace.*json$/, () => u.menu('File', 'Save workspace…'));
    await u.menu('Edit', 'Clear variables'); assert.equal(await js('globalScope.size'), 0); u.b.pick = [f]; await u.click('#varLoad'); await wait(250);
    await u.cmd('ok=isequal(A,[1 2;3 4]) & s=="hé" & typeof(i8)=="int8" & st.q==5 & imag(z)==2'); assert.deepEqual((await u.val('ok')).d.map(Number), [1]);
  });
  await t.test('drop files on the window', async () => { await js(`(()=>{const d=new DataTransfer();d.items.add(new File(['dropped=1;'],'dropped.sce'));document.dispatchEvent(new DragEvent('drop',{dataTransfer:d,bubbles:true,cancelable:true}))})()`); await wait(200); assert.equal(await js('ta.value'), 'dropped=1;'); });
  await t.test('delete asks, then removes', async () => { await js(`document.querySelector('[data-del="dropped.sce"]').click()`); await u.btn('Cancel'); assert.ok(await js(`'dropped.sce' in files`)); await js(`document.querySelector('[data-del="dropped.sce"]').click()`); await u.btn('Delete'); assert.ok(!await js(`'dropped.sce' in files||docs.some(d=>d.name==='dropped.sce')`)); });
  await t.test('search in the contents of files opens the line', async () => { await js(`files['find_me.sce']='a=1;\\nneedle_9=2;';saveFS();const q=document.querySelector('#fsq');q.value='needle_9';q.dispatchEvent(new Event('input'))`); await u.click('.fh'); assert.equal(await js(`docs[act].name+ta.value.slice(0,ta.selectionStart).split('\\n').length`), 'find_me.sce2'); await js(`document.querySelector('#fsq').value='';renderFiles()`); });
  await t.test('a script that writes a file updates its open tab', async () => { await js(`openDoc('find_me.sce')`); await u.cmd('mputl("fresh=3;","find_me.sce")'); assert.match(await js(`docs.find(d=>d.name==='find_me.sce').text||''`) + await js('ta.value'), /fresh=3/); });
  await t.test('unsaved text, tabs and files survive a reload', async () => {
    await js(`openDoc('mine.sce');ta.value='edited but not saved';ta.dispatchEvent(new Event('input',{bubbles:true}))`); await u.b.go(page); await wait(500);
    assert.equal(await js(`docs.find(d=>d.name==='mine.sce').text`), 'edited but not saved'); assert.equal(await js(`files['mine.sce']`), 'other = 1;'); assert.equal(await js(`docs.find(d=>d.name==='mine.sce').dirty`), true);
  });
  await t.test('backup brings back files, tabs and settings, after asking', async () => {
    await js(`saveSession()`); const f = await u.download(/backup.*json$/, () => u.menu('File', 'Back up workspace…')); await js(`files={...files}`).catch(() => {}); await js(`delete files['mine.sce'];files['later.sce']='x';saveFS();docs.length=1;act=0;ta.value='gone';`);
    await u.pick('File', 'Restore workspace backup…', f); assert.match(await u.dlg(), /Restore/); await u.btn('Restore'); await wait(900);
    assert.equal(await js(`files['mine.sce']`), 'other = 1;'); assert.equal(await js(`(docs.find(d=>d.name==='mine.sce')||{}).text`), 'edited but not saved');
  });
  await t.test('a full browser storage is reported, not called "Saved"', async () => {
    await js(`(()=>{const o=Storage.prototype.setItem;window.__o=o;Storage.prototype.setItem=function(){throw new DOMException('full','QuotaExceededError')}})()`); await js(`openDoc('mine.sce')`); await u.menu('File', 'Save'); await wait(50);
    assert.match(await u.dlg() + await js(`document.querySelector('#mbody').textContent`), /storage/i); assert.equal(await js(`docs[act].dirty`), true); await js(`Storage.prototype.setItem=window.__o;document.querySelector('#mask').classList.remove('on')`); await u.menu('File', 'Save'); assert.equal(await js(`docs[act].dirty`), false);
  });
});

test('Editor', async t => {
  const u = await open(t), { js } = u;
  await t.test('typing: brackets close, completion is taken with Enter, undo goes back', async () => {
    await u.script(''); await u.type('y=linspa'); assert.equal(await js(`document.querySelector('#acpop').hidden`), false); await u.key('Enter'); assert.match(await js('ta.value'), /^y=linspace/); await js(`ta.value='';ta.dispatchEvent(new Event('input'))`); await u.type('f(1'); assert.equal(await js('ta.value'), 'f(1)');
    await u.script('abc'); await js(`document.querySelector('#menus');toggleComment()`); assert.equal(await js('ta.value'), '// abc'); await u.key('z', process.platform === 'darwin' ? 4 : 2); await js(`document.execCommand('undo')`); assert.equal(await js('ta.value'), 'abc');
  });
  await t.test('find and replace', async () => {
    await u.script('foo=1;\nFoo=2;\nfoo=foo+1;'); await u.menu('Edit', 'Replace…'); await js(`document.querySelector('#fq').value=''`); await js(`document.querySelector('#fq').focus()`); await u.type('foo'); assert.equal(await js(`document.querySelector('#fcount').textContent`), '1 of 4'); await u.key('Enter'); assert.match(await js(`document.querySelector('#fcount').textContent`), /^2 of 4/);
    await u.click('#fcase'); assert.match(await js(`document.querySelector('#fcount').textContent`), /of 3$/); await js(`document.querySelector('#frep').focus()`); await u.type('bar$1'); await u.click('#frall'); assert.equal(await js('ta.value'), 'bar$1=1;\nFoo=2;\nbar$1=bar$1+1;');
    await u.click('#fre'); await js(`{const q=document.querySelector('#fq');q.value='(\\\\w)oo';q.dispatchEvent(new Event('input'))};document.querySelector('#frep').value='$1aa'`); await u.click('#frone'); assert.match(await js('ta.value'), /\nFaa=2;/); await js(`document.querySelector('#fq').focus()`); await u.key('Escape'); assert.equal(await js(`document.querySelector('#fbar').hidden`), true); await js(`document.querySelector('#fre').checked=document.querySelector('#fcase').checked=false`);
  });
  await t.test('tabs keep their own text and caret problems are shown', async () => {
    await u.script('one'); await u.script('two'); const n = await js('docs.length'); await js(`switchDoc(${n - 2})`); assert.equal(await js('ta.value'), 'one'); await js(`switchDoc(${n - 1})`); assert.equal(await js('ta.value'), 'two');
    await u.script('if a then\n b=1;\n'); await wait(900); assert.doesNotMatch(await js(`document.querySelector('#edprob').textContent`), /no problems/);
  });
  await t.test('the link below an error goes to the line', async () => { await u.script('a=1;\nb=2;\nnope_x(1)'); await u.key('F5').catch(() => {}); await js('runDoc()'); await js('ta.setSelectionRange(0,0)'); await u.click(`([...out.querySelectorAll('a.err')].pop())`); assert.equal(await js(`ta.value.slice(0,ta.selectionStart).split('\\n').length`), 3); });
  await t.test('closing an unsaved tab asks', async () => { await u.script('keep me'); const n = await js('docs.length'); await u.menu('File', 'Close tab'); assert.equal(await u.dlg(), 'Unsaved changes'); await u.btn('Cancel'); assert.equal(await js('docs.length'), n); });
  await t.test('the bar between editor and console moves', async () => { const h = await js(`document.querySelector('#pEditor').offsetHeight`), p = await u.box('#split'); await u.drag(p.x, p.y, p.x, p.y + 70); assert.ok(Math.abs(await js(`document.querySelector('#pEditor').offsetHeight`) - h - 70) < 4); });
});

test('Console and variables', async t => {
  const u = await open(t), { js } = u;
  await t.test('commands, blocks over several lines, history, completion', async () => {
    await u.cmd('p=2+3'); assert.match(await u.con(), /p\s+=\s+5/); await u.cmd('for k=1:2'); assert.match(await js('prm.textContent'), /^\s*>/); await u.cmd('q(k)=k^2;'); await u.cmd('end'); assert.deepEqual((await u.val('q')).d, [1, 4]);
    await js('cmd.focus()'); await u.key('ArrowUp'); assert.equal(await js('cmd.value'), 'end'); await js(`cmd.value=''`); await u.type('linsp'); await u.key('Tab'); assert.match(await js('cmd.value'), /^linspace/); await js(`cmd.value=''`);
    await js(`(()=>{const d=new DataTransfer();d.setData('text','m1=1;\\nm2=2;\\n');cmd.dispatchEvent(new ClipboardEvent('paste',{clipboardData:d,bubbles:true,cancelable:true}))})()`); assert.ok(await u.val('m2'));
  });
  await t.test('history: click edits, double-click runs', async () => { await u.click(`([...document.querySelectorAll('.hi')].find(x=>x.textContent==='p=2+3'))`); assert.equal(await js('cmd.value'), 'p=2+3'); await js(`cmd.value='';globalScope.delete('p')`); await u.click(`([...document.querySelectorAll('.hi')].find(x=>x.textContent==='p=2+3'))`, { n: 2 }); assert.ok(await u.val('p')); await js(`cmd.value=''`); });
  const edit = async (n, set, save = 'Save') => { await u.click(`([...document.querySelectorAll('#varList tr')].find(x=>x.dataset.v==='${n}').cells[1])`, { n: 2 }); assert.match(await u.dlg(), new RegExp(n)); await js(`(()=>{const I=[...document.querySelectorAll('#mbody input[data-r],#mbody textarea')];${set}})()`); await u.btn(save); };
  await t.test('variable editor keeps the type of the variable', async () => {
    await u.cmd('d=[1 2;3 4]; n=int8([1 2 3]); b=[%t %f]; w="text"; c=[1+2*%i 3];'); await edit('d', `I[1].value='1/4'`); assert.deepEqual((await u.val('d')).d, [1, 0.25, 3, 4]);
    await edit('n', `I[0].value='7'`); await u.cmd('tn=typeof(n)+string(n(1))'); assert.equal((await u.val('tn')).s, 'int87'); await edit('b', `I[1].value='T'`); await u.cmd('tb=typeof(b)+string(sum(b))'); assert.equal((await u.val('tb')).s, 'boolean2');
    await edit('w', `I[0].value='new'`); assert.equal((await u.val('w')).s, 'new'); await edit('c', `I[1].value='5'`); await u.cmd('tc=imag(c(1))+c(2)'); assert.deepEqual((await u.val('tc')).d.slice(0, 1), [7]);
  });
  await t.test('variable editor refuses a wrong cell instead of storing 0', async () => { await edit('d', `I[0].value='abc?'`); assert.match(await u.dlg(), /d/); assert.deepEqual((await u.val('d')).d, [1, 0.25, 3, 4]); await u.btn('Cancel'); });
  await t.test('variable editor: rows, columns, transpose', async () => { await u.click(`([...document.querySelectorAll('#varList tr')].find(x=>x.dataset.v==='d').cells[1])`, { n: 2 }); await u.click('[data-ve=addr]'); await u.click('[data-ve=tr]'); await u.btn('Save'); const v = await u.val('d'); assert.deepEqual([v.r, v.c], [2, 3]); });
  await t.test('filter, sort, delete and plot from the variable list', async () => {
    await js(`(()=>{const q=document.querySelector('#vq');q.value='tn';q.dispatchEvent(new Event('input'))})()`); assert.equal(await js(`[...document.querySelectorAll('#varList tr[data-v]')].filter(x=>x.offsetHeight).length`), 1); await js(`(()=>{const q=document.querySelector('#vq');q.value='';q.dispatchEvent(new Event('input'))})()`);
    await u.click(`(document.querySelector('#varList th[data-s=size]'))`); assert.equal(await js(`document.querySelector('#varList tr[data-v]').dataset.v`), 'd'); await js(`document.querySelector('[data-vdel=tn]').click()`); assert.equal(await u.val('tn'), null);
    await u.click(`([...document.querySelectorAll('#varList tr')].find(x=>x.dataset.v==='q').cells[1])`, { button: 'right' }); await wait(150); assert.ok(await js(`document.querySelector('#gfx').offsetHeight>0||[...document.querySelectorAll('button,[role=menuitem]')].some(x=>x.offsetHeight&&/^plot/i.test(x.textContent))`));
  });
});

test('Plots', async t => {
  const u = await open(t), { js } = u, view = () => js(`JSON.stringify(fig.axs[0].view||null)`), mode = n => u.click(`([...document.querySelectorAll('#gfx .tool')].find(b=>b.textContent==='${n}'))`);
  const at = async (fx, fy) => { const r = await js(`(r=>[r.left,r.top,r.width,r.height])(document.querySelector('#cv').getBoundingClientRect())`); return [r[0] + r[2] * fx, r[1] + r[3] * fy]; };
  await u.cmd('x=0:0.1:10; plot(x,sin(x));'); await wait(300);
  await t.test('wheel zooms, dragging pans, reset goes back', async () => {
    const [x, y] = await at(.5, .5); await u.b.send('Input.dispatchMouseEvent', { type: 'mouseWheel', x, y, deltaX: 0, deltaY: -120 }); await wait(150); const v1 = await view(); assert.notEqual(v1, 'null'); await u.drag(x, y, x + 60, y + 20); assert.notEqual(await view(), v1); await u.click('#gfxReset'); assert.equal(await view(), 'null');
  });
  await t.test('zoom box shows what was framed', async () => { await mode('Zoom'); await u.drag(...await at(.4, .3), ...await at(.6, .7)); const v = JSON.parse(await view()); assert.ok(v && v.xmin > 2 && v.xmax < 8, JSON.stringify(v)); await u.click('#gfxReset'); });
  await t.test('datatips are pinned and removed', async () => { await mode('Datatip'); await u.click('#cv'); const p = await js(`JSON.stringify(fig.axs[0].tips||[])`); const c = JSON.parse(p); if (!c.length) { for (let fy = .15; fy < .9 && !JSON.parse(await js(`JSON.stringify(fig.axs[0].tips||[])`)).length; fy += .08) { const [x, y] = await at(.5, fy); await u.mouse('mousePressed', x, y); await u.mouse('mouseReleased', x, y); await wait(40); } } assert.equal(await js(`fig.axs[0].tips.length`), 1); await u.click('#gfx .gm>button'); await u.click(`([...document.querySelectorAll('.gp button')].find(b=>b.textContent==='Clear tips'))`); assert.equal(await js(`fig.axs[0].tips.length`), 0); });
  await t.test('3-D plots rotate', async () => { await mode('Pan'); await u.cmd('clf(); surf(peaks(20));'); await wait(300); const a = await js(`JSON.stringify([fig.axs[0].az,fig.axs[0].el])`); await u.drag(...await at(.5, .5), ...await at(.65, .6)); assert.notEqual(await js(`JSON.stringify([fig.axs[0].az,fig.axs[0].el])`), a); });
  await t.test('grid, properties and window', async () => {
    await u.cmd('clf(); plot(1:5);'); await wait(200); await u.click('#gfxProps'); assert.ok(await js(`document.querySelector('#nlPE').offsetHeight>0`)); await js(`(()=>{const s=document.querySelector('#nlPE select');s.value='1';s.onchange()})()`); const names = await js(`[...document.querySelectorAll('#nlPE .pr label')].map(x=>x.textContent).join()`); assert.match(names, /Title/);
    await js(`(()=>{const r=[...document.querySelectorAll('#nlPE .pr')].find(x=>/^Title/.test(x.textContent)),i=r.querySelector('input');i.value='Named here';i.onchange()})()`); await u.cmd('a=gca(); t=a.title.text'); assert.equal((await u.val('t')).s, 'Named here'); await u.click('#gfxProps'); assert.equal(await js(`document.querySelector('#nlPE').offsetHeight`), 0);
    const p = await u.box('#gfxHead'), l = await js(`document.querySelector('#gfx').offsetLeft`); await u.drag(p.l + 60, p.y, p.l + 20, p.y + 30); assert.equal(await js(`document.querySelector('#gfx').offsetLeft`), l - 40); await u.click('#gfxMax'); assert.ok(await js(`document.querySelector('#gfx').offsetWidth>=innerWidth-2`)); await u.click('#gfxMax'); await u.click('#gfxClose'); assert.equal(await js(`document.querySelector('#gfx').offsetHeight`), 0);
  });
  await t.test('exports are real files', async () => {
    await u.cmd('clf(); plot([1 4 9]);'); await wait(200); const ex = async (n, re) => { await u.click(`([...document.querySelectorAll('#gfx .gm>button')][1])`); return fs.readFileSync(await u.download(re, () => u.click(`([...document.querySelectorAll('.gp button')].find(b=>b.textContent===${JSON.stringify(n)}))`))); };
    assert.equal((await ex('Export PNG', /^figure.*png$/)).subarray(1, 4).toString(), 'PNG'); assert.match((await ex('Export SVG', /^figure.*svg$/)).toString(), /^(<\?xml[^>]*>\s*)?<svg[\s\S]*<\/svg>\s*$/); assert.match((await ex('Export PDF', /^figure.*pdf$/)).toString('latin1'), /^%PDF-[\s\S]*%%EOF\s*$/); assert.match((await ex('Data → CSV', /^figure_data.*csv$/)).toString(), /3\s*,\s*9/);
  });
});

test('Help browser', async t => {
  const u = await open(t), { js } = u; await u.menu('?', 'Help browser'); await js(`document.querySelector('#hq').focus()`); await u.type('linspace'); await u.click('#helpBody .hr'); assert.match(await js(`document.querySelector('#helpBody h4').textContent`), /linspace/);
  const n = (await u.con()).length; await u.click('[data-run]'); assert.ok((await u.con()).length > n); await u.script(''); await u.click('[data-insert]'); assert.match(await js('ta.value'), /linspace/); await u.click('[data-hb]'); assert.ok(await js(`document.querySelectorAll('#helpBody .hr,#helpBody details').length`));
});

test('Xcos: build, link, change and simulate a diagram with the mouse; save, reopen, undo', async t => {
  const u = await open(t), { js } = u; await u.menu('Applications', 'Xcos block diagrams'); await wait(200); await u.click('#xg [data-a=new]').catch(() => {}); await wait(100); if (await u.dlg()) await js(`[...document.querySelectorAll('#mfoot button')].pop().click()`);
  const can = await u.box('#xg .can'), blocks = () => js(`document.querySelectorAll('#xg .can g[data-id]').length`), n0 = await blocks();
  const put = async (name, fx, fy) => { await js(`(()=>{const q=document.querySelector('#xg .pal input');q.value='${name}';q.dispatchEvent(new Event('input',{bubbles:true}))})()`); await wait(60); const p = await u.box(`(document.querySelector('#xg .cell[data-b="${name}"]'))`); await u.drag(p.x, p.y, can.l + can.w * fx, can.t + can.h * fy); return js(`Math.max(...[...document.querySelectorAll('#xg .can g[data-id]')].map(g=>+g.dataset.id))`); };
  const sin = await put('GENSIN_f', .25, .4), scope = await put('CSCOPE', .6, .4), clk = await put('CLOCK_c', .6, .15); assert.equal(await blocks(), n0 + 3);
  const port = (id, io, ev) => js(`(()=>{const p=[...document.querySelectorAll('#xg .pz')].filter(c=>{const d=c.getAttribute('data-pt').split(':').map(Number);return d[0]===${id}&&d[2]===${io}&&(d[3]===-1)===${ev}})[0].getBoundingClientRect();return [p.left+p.width/2,p.top+p.height/2]})()`);
  await u.drag(...await port(sin, 0, false), ...await port(scope, 1, false)); await u.drag(...await port(clk, 0, true), ...await port(scope, 1, true)); assert.equal(await js(`document.querySelectorAll('#xg .xk').length`), 2);
  const g = await u.box(`(document.querySelector('#xg g[data-id="${sin}"]'))`); for (const k of [1, 2]) { await u.mouse('mousePressed', g.x, g.y, { clickCount: k }); await u.mouse('mouseReleased', g.x, g.y, { clickCount: k }); } await wait(150); assert.ok(await u.dlg()); await js(`document.querySelector('#mbody input').value='3'`); await js(`[...document.querySelectorAll('#mfoot button')].pop().click()`); assert.equal(await u.dlg(), '');
  await u.click('#xg [data-a=run]'); for (let i = 0; i < 60 && !await js(`document.querySelectorAll('#xg .view svg').length`); i++) await wait(100); assert.ok(await js(`document.querySelectorAll('#xg .view svg').length`), await js(`document.querySelector('#xg').innerText.slice(-200)`));
  await u.key('Escape'); await js(`document.querySelector('#xg .can svg').focus()`); const g2 = await u.box(`(document.querySelector('#xg g[data-id="${clk}"]'))`); await u.mouse('mousePressed', g2.x, g2.y); await u.mouse('mouseReleased', g2.x, g2.y); await wait(60); await u.key('Delete'); assert.equal(await blocks(), n0 + 2); assert.equal(await js(`document.querySelectorAll('#xg .xk').length`), 1); await u.click('#xg [data-a=undo]'); assert.equal(await blocks(), n0 + 3); assert.equal(await js(`document.querySelectorAll('#xg .xk').length`), 2);
  await u.click('#xg [data-a=save]'); await wait(80); await js(`(()=>{const i=document.querySelector('#mbody input');i.value='my_diagram.zcos'})()`); await js(`[...document.querySelectorAll('#mfoot button')].pop().click()`); await wait(150); assert.ok(await js(`'my_diagram.zcos' in files`), 'saved: ' + await js(`document.querySelector('#mbody').innerText`));
  await u.click('#xg [data-a=new]'); await wait(80); if (await u.dlg()) await js(`[...document.querySelectorAll('#mfoot button')].pop().click()`); await wait(80); assert.equal(await blocks(), 0); await u.click('#xg [data-a=open]'); await u.click('[data-open="my_diagram.zcos"]'); await wait(200); assert.equal(await blocks(), n0 + 3); assert.equal(await js(`document.querySelectorAll('#xg .xk').length`), 2);
});

test('Debugging tools', async t => {
  const u = await open(t), { js } = u, T = s => js(`document.querySelector('${s}').innerText`);
  await t.test('watch window follows an expression and removes it', async () => {
    await u.menu('Control', 'Watch window'); await js(`document.querySelector('#wIn').focus()`); await u.type('w1*2'); await u.key('Enter'); await u.cmd('w1=21;'); await wait(250); await u.click('#wRef'); assert.match(await T('#wL'), /42/); await u.click('#wL [data-a=del]'); assert.match(await T('#wL'), /No watch/); await u.menu('Control', 'Watch window');
  });
  await t.test('breakpoint panel: a log point with a condition, switch off, remove', async () => {
    await u.cmd('function y=twice(x)'); await u.cmd(' y=2*x;'); await u.cmd('endfunction'); await u.menu('Control', 'Breakpoint manager'); await js(`document.querySelector('#bpFn').value='twice';document.querySelector('#bpLn').value='2'`); await u.click('#bpAdd'); assert.match(await T('#bpList'), /twice/);
    const set = (a, v) => js(`(()=>{const i=document.querySelector('#bpList [data-a=${a}]');i.value=${JSON.stringify(v)};i.dispatchEvent(new Event('change',{bubbles:true}))})()`); await set('cond', 'x>5'); await set('log', 'saw {x}'); let n = (await u.con()).length; await u.cmd('twice(3);'); assert.doesNotMatch((await u.con()).slice(n), /saw/); await u.cmd('twice(8);'); assert.match((await u.con()).slice(n), /saw 8/);
    await u.click('#bpList [data-a=on]'); n = (await u.con()).length; await u.cmd('twice(9);'); assert.doesNotMatch((await u.con()).slice(n), /saw/); await u.click('#bpList [data-a=del]'); assert.match(await T('#bpList'), /No breakpoints/); await u.menu('Control', 'Breakpoint manager');
  });
  await t.test('debug console stops at an error inside a function', async () => {
    await u.cmd('function r=inner(q)'); await u.cmd(' loc=q+1; r=undefined_thing;'); await u.cmd('endfunction'); await u.cmd('dbstop if error'); await u.cmd('inner(4)'); assert.match(await T('#kOut'), /Stopped at error/); await js(`document.querySelector('#kIn').focus()`); await u.type('loc\n'); assert.match(await T('#kOut'), /5/); await u.type('resume\n'); await u.cmd('dbclear all'); await js(`togglePanel('pK',false)`);
  });
  await t.test('replay steps through a recorded run', async () => { await u.cmd('dbrecord on'); await u.script('ra=1;\nrb=ra+1;\nrc=rb+1;'); await u.menu('Control', 'Run script'); await wait(200); await u.cmd('dbrecord off'); await u.cmd('dbreplay'); const n = await js('__RP.n()'); assert.ok(n >= 3); await u.click('#rpF'); const a = await js('__RP.cur()'); await u.click('#rpN'); assert.equal(await js('__RP.cur()'), a + 1); await u.click('#rpL'); assert.equal(await js('__RP.cur()'), n - 1); await js(`togglePanel('pRp',false)`); });
  await t.test('an endless loop is stopped and the window works on', async () => { await u.cmd('setlimit(1)'); const t0 = Date.now(); await u.cmd('while %t, end'); assert.ok(Date.now() - t0 < 4000); assert.match((await u.con()).slice(-300), /limit|time/i); await u.cmd('after=1;'); assert.ok(await u.val('after')); await u.cmd('setlimit(10)'); });
});

test('Editor views and settings', async t => {
  const u = await open(t), { js } = u;
  await t.test('folding hides lines but keeps the text; outline and function list jump', async () => {
    const src = '//%% part\nfunction y=ff(x)\n  y=x;\nendfunction\nz=1;\nfunction g()\n  disp(1);\nendfunction\n'; await u.script(src); await wait(300); const n = await js('gut.textContent.split("\\n").length'); await u.menu('Edit', 'Fold all functions'); assert.ok(await js('gut.textContent.trim().split("\\n").length') < n); await u.menu('Edit', 'Unfold all'); assert.equal(await js('ta.value'), src);
    await js(`(()=>{const o=document.querySelector('#outline');o.value='6';o.dispatchEvent(new Event('change'))})()`); await wait(60); assert.equal(await js(`ta.value.slice(0,ta.selectionStart).split('\\n').length`), 6);
    await js(`document.querySelector('#olp')&&document.querySelector('#olp').offsetWidth||[...document.querySelectorAll('#menus .dd button')].find(b=>/Outline panel/.test(b.textContent)).click()`); await wait(80); assert.match(await js(`document.querySelector('#olp').innerText`), /ff[\s\S]*g/); await js(`[...document.querySelectorAll('#olp .it')].find(e=>/ff/.test(e.textContent)).click()`); await wait(60); assert.equal(await js(`ta.value.slice(0,ta.selectionStart).split('\\n').length`), 2);
  });
  await t.test('typing while a function is folded does not lose text', async () => { await u.script('function y=ff(x)\n  y=x;\nendfunction\nz=1;'); await u.menu('Edit', 'Fold all functions'); await js(`ta.focus();ta.setSelectionRange(ta.value.length,ta.value.length)`); await u.type(' q=2;'); await u.menu('Edit', 'Unfold all'); assert.equal(await js('ta.value'), 'function y=ff(x)\n  y=x;\nendfunction\nz=1; q=2;'); });
  await t.test('command palette finds and runs a command', async () => { const th = await js('document.documentElement.dataset.theme'); await u.key('p', 10); await u.type('toggle dark'); await u.key('Enter'); await wait(80); assert.notEqual(await js('document.documentElement.dataset.theme'), th); });
  await t.test('theme, font size, tab width, time limit and panels are kept after a reload', async () => {
    await u.menu('Preferences', 'Settings…'); await js(`(()=>{for(const [i,v] of [['#sTh','dark'],['#sTab','2'],['#sLim','33']]){const e=document.querySelector(i);e.value=v;e.onchange({target:e})}document.getElementById('sF+').click()})()`); await u.btn('Close'); const fs1 = await js('fsize'); await u.b.go(page); await wait(400);
    assert.deepEqual(JSON.parse(await js(`JSON.stringify([document.documentElement.dataset.theme,SET.tab,TIME_LIMIT,fsize,getComputedStyle(ta).fontSize])`)), ['dark', 2, 33000, fs1, fs1 + 'px']);
  });
  await t.test('startup file runs at the next start; an error in it does not block the app', async () => { await js(`files['startup.sce']='at_start=77;\\nbroken_(1)';saveFS()`); await u.b.go(page); await wait(400); assert.deepEqual((await u.val('at_start')).d, [77]); assert.match(await u.con(), /startup\.sce/); await u.cmd('works=1;'); assert.ok(await u.val('works')); });
  await t.test('diary writes the console into a file', async () => { await u.cmd('diary("log1.txt")'); await u.cmd('disp(4711)'); await u.menu('Edit', 'Stop diary (save log)'); assert.match(await js(`files['log1.txt']`), /4711/); });
  await t.test('windows made by a script: button, slider and edit field work', async () => {
    await u.cmd('f=figure("position",[100 100 300 200]); hits=0; b=uicontrol(f,"style","pushbutton","string","Press","position",[10 10 80 30],"callback","hits=hits+1;"); s=uicontrol(f,"style","slider","min",0,"max",10,"position",[10 60 120 20]);'); await wait(200); const b = `([...document.querySelectorAll('.nlgui button')].find(x=>x.textContent==='Press'))`; assert.ok(await js(`!!${b}`)); await u.click(b); await u.click(b); assert.deepEqual((await u.val('hits')).d, [2]);
  });
});

test('Phone with touch', async t => {
  const u = await open(t), { js, b } = u; await b.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 780, deviceScaleFactor: 2, mobile: true }); await b.send('Emulation.setTouchEmulationEnabled', { enabled: true }); await b.go(page); await wait(500);
  const tap = async s => { const p = await u.box(s); await b.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: p.x, y: p.y }] }); await b.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await wait(150); };
  await tap('#bnav [data-v=files]'); await tap('.fi[data-n="demo_plot_types.sce"]'); assert.equal(await js('docs[act].name'), 'demo_plot_types.sce'); assert.equal(await js('document.body.dataset.mv'), 'code');
  await tap('#toolbar [data-act=run]'); await wait(500); const g = await u.box('#gfx'); assert.ok(g.h > 200 && g.l >= 0 && g.l + g.w <= 390); await tap('#gfxClose'); assert.equal(await js(`document.querySelector('#gfx').offsetHeight`), 0);
  await js(`openDoc('phone.sce','');ta.focus()`); await wait(200); const k = n => tap(`([...document.querySelectorAll('#kbar button')].find(b=>b.textContent===${JSON.stringify(n)}))`); assert.ok(await js(`document.querySelector('#kbar').offsetHeight`)); await k('( )'); await k('<'); await k('◀'); await k('>'); assert.equal(await js('ta.value'), '(><)');
  await js('ta.blur()'); await tap('#bnav [data-v=console]'); await u.cmd('ph=5'); assert.match(await u.con(), /ph\s+=\s+5/); await tap('#bnav [data-v=vars]'); assert.match(await js(`document.querySelector('#varList').innerText`), /ph/); await tap(`([...document.querySelectorAll('#menus .mi>button')].pop())`); assert.ok((await u.box('#menus .mi.open .dd')).w > 100);
  await js(`document.body.click()`); await js(`MENUS.Preferences.find(i=>/Settings/.test(i[0]))[2]()`); await wait(80); const m = await u.box('#modal'); assert.ok(m.l >= 0 && m.l + m.w <= 390 && m.t >= 0 && m.t + m.h <= 780); 
});

test('The app starts without its server once it has been opened', async t => {
  const port = 4300 + process.pid % 600, hub = await startHub(port), url = `http://127.0.0.1:${port}/`, b = await launch(url); t.after(() => { b.close(); hub.close(); }); await b.ev(`navigator.serviceWorker.ready.then(()=>1)`); await wait(900); await b.ev(`files['off.sce']='1';saveFS();1`); hub.close(); await wait(200);
  await assert.rejects(fetch(url, { signal: AbortSignal.timeout(800) })); await b.go(url); await wait(600); assert.equal(await b.ev(`execUI('zz=6*7',false,'');JSON.stringify([globalScope.get('zz').d[0],'off.sce' in files])`), '[42,true]');
});
