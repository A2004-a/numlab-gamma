// The interface itself, in a real browser: menus, keyboard, columns, plot window, dialogs, phone tabs and contrast.
import test from 'node:test'; import assert from 'node:assert/strict'; import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url'; import { launch } from './browser.mjs';
const page = pathToFileURL(path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist', 'numlab-gamma.html')).href, wait = ms => new Promise(r => setTimeout(r, ms));
const CODE = { Tab: 9, Escape: 27, Enter: 13, ArrowDown: 40, ArrowRight: 39, ArrowUp: 38, ArrowLeft: 37, End: 35 };

/* contrast of every visible text, and cut buttons in panel headers */
const CHECK = `(()=>{const P=s=>(s.match(/[\\d.]+/g)||[0,0,0,0]).map(Number),L=c=>{const f=c.slice(0,3).map(v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4});return .2126*f[0]+.7152*f[1]+.0722*f[2]},bg=e=>{for(;e;e=e.parentElement){const s=getComputedStyle(e);if(/gradient/.test(s.backgroundImage))return P(s.backgroundImage.slice(s.backgroundImage.indexOf('rgb')));const c=P(s.backgroundColor);if(c.length<4||c[3]>.9)return c;}return[255,255,255]};const o=[],w=document.createTreeWalker(document.body,4);let t;while(t=w.nextNode()){if(!t.data.trim())continue;const e=t.parentElement,r=e.getBoundingClientRect();if(!r.width||e.closest('#ta,#fl'))continue;const a=L(P(getComputedStyle(e).color)),d=L(bg(e)),k=(Math.max(a,d)+.05)/(Math.min(a,d)+.05);if(k<4.5)o.push(k.toFixed(1)+' '+(e.id||e.className||e.tagName)+' '+t.data.trim().slice(0,20));}document.querySelectorAll('.dh').forEach(h=>{const R=h.getBoundingClientRect().right;if(R)h.querySelectorAll('button').forEach(x=>{if(x.getBoundingClientRect().right>R)o.push('cut '+x.title)})});return [...new Set(o)].join('; ')})()`;
test('Interface', async t => {
  const b = await launch(page, { w: 1280, h: 720 }); t.after(() => b.close && b.close());
  const size = async (width, height, mobile = false) => { await b.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile }); await wait(150); };
  const key = async (k, modifiers = 0) => { for (const type of ['keyDown', 'keyUp']) await b.send('Input.dispatchKeyEvent', { type, key: k, code: k, modifiers, windowsVirtualKeyCode: CODE[k] || 0 }); await wait(20); };
  const focus = () => b.ev(`(document.activeElement.textContent||document.activeElement.id).trim()`);
  await size(1280, 720); await wait(300);

  await t.test('every menu fits the window and its last item can be reached', async () => {
    for (const [w, h, m] of [[1280, 720], [1024, 500], [390, 700, true]]) {
      await size(w, h, m);
      const bad = await b.ev(`(async()=>{const o=[];for(const m of document.querySelectorAll('#menus .mi')){m.scrollIntoView({inline:'nearest'});await new Promise(r=>setTimeout(r,60));m.firstChild.click();await new Promise(r=>setTimeout(r,30));const d=m.querySelector('.dd'),l=d.querySelector('button:last-of-type');l.scrollIntoView({block:'nearest'});const r=l.getBoundingClientRect(),e=document.elementFromPoint(r.left+20,r.top+r.height/2);if(!e||!l.contains(e)||r.bottom>innerHeight||d.getBoundingClientRect().right>innerWidth)o.push(m.firstChild.textContent);m.firstChild.click();}return o.join();})()`);
      assert.equal(bad, '', `${w}x${h}`);
    }
    await size(1280, 720);
  });
  await t.test('menus work with the keyboard', async () => {
    await b.ev(`document.querySelector('#menus .mi>button').focus()`);
    await key('ArrowDown'); assert.match(await focus(), /^New script/); await key('ArrowDown'); assert.match(await focus(), /^Open from computer/);
    await key('ArrowRight'); assert.match(await focus(), /^Find/); await key('End'); assert.match(await focus(), /Outline panel$/);
    await key('Escape'); assert.equal(await focus(), 'Edit'); assert.equal(await b.ev(`document.querySelectorAll('.mi.open').length`), 0);
  });
  await t.test('columns resize, stay after a reload and reset', async () => {
    const w = () => b.ev(`Math.round(document.querySelector('#left').getBoundingClientRect().width)`), was = await w();
    const m = (type, x) => b.send('Input.dispatchMouseEvent', { type, x, y: 400, button: 'left', buttons: 1, clickCount: 1 }), x = await b.ev(`(r=>r.left+r.width/2)(document.querySelector('#szL').getBoundingClientRect())`);
    await m('mousePressed', x); await m('mouseMoved', x + 60); await m('mouseReleased', x + 60); assert.equal(await w(), was + 60);
    await b.go(page); await wait(400); assert.equal(await w(), was + 60);
    await b.ev(`document.querySelector('#szL').dispatchEvent(new MouseEvent('dblclick'))`); assert.equal(await w(), 232);
  });
  await t.test('files open with the keyboard', async () => {
    await b.ev(`document.querySelector('#fileList').focus()`); await key('ArrowDown'); const n = await b.ev(`document.querySelector('.fi.kb').dataset.n`); await key('Enter');
    assert.equal(await b.ev(`docs[act].name`), n);
  });
  await t.test('plot window: one row of tools, menus open inside the window', async () => {
    await b.ev(`execUI('plot(1:5)',false,'')`); await wait(300);
    assert.ok(await b.ev(`document.querySelector('#gfx .wm').offsetHeight`) < 45);
    const r = JSON.parse(await b.ev(`JSON.stringify([...document.querySelectorAll('#gfx .gm')].map(g=>{g.firstChild.click();const ok=[...g.querySelectorAll('.gp button')].every(x=>{const r=x.getBoundingClientRect();return x.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2))});g.firstChild.click();return [g.querySelectorAll('.gp button').length,ok];}))`));
    assert.deepEqual(r, [[6, true], [5, true]]);
  });
  await t.test('dialogs keep the keyboard focus and close with Esc', async () => {
    await b.ev(`MENUS.Preferences.find(i=>/Settings/.test(i[0]))[2]()`); await wait(60);
    for (let i = 0; i < 14; i++) { await key('Tab'); assert.ok(await b.ev(`document.querySelector('#modal').contains(document.activeElement)`)); }
    await key('Escape'); assert.equal(await b.ev(`document.querySelector('#mask').classList.contains('on')`), false);
  });
  await t.test('text contrast is at least 4.5 in both themes, nothing in a panel header is cut', async () => {
    for (const th of ['light', 'dark']) {
      await b.ev(`document.documentElement.dataset.theme='${th}';1`); await wait(200); const bad = await b.ev(CHECK);
      assert.equal(bad, '', th);
    }
  });
  await t.test('on a touch screen the file buttons are always visible and readable', async () => {
    await b.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 }); await size(1280, 720, true); const coarse = await b.ev(`matchMedia('(pointer:coarse)').matches`);
    for (const th of ['light', 'dark']) { await b.ev(`document.documentElement.dataset.theme='${th}';1`); await wait(200); if (coarse) assert.equal(await b.ev(CHECK), '', th); }
    await b.send('Emulation.setTouchEmulationEnabled', { enabled: false }); await size(1280, 720); assert.ok(coarse, 'touch emulation did not start');
  });
  await t.test('plot window, settings, command palette and lists: readable in both themes', async () => {
    await b.ev(`execUI('clf();plot(1:5);t=0:0.05:10;name="G";ok=%t;p=poly([1 2],"x");undefined_x',false,'');1`);
    for (const th of ['light', 'dark']) {
      await b.ev(`document.documentElement.dataset.theme='${th}';1`); await wait(200); assert.equal(await b.ev(CHECK), '', th + ' plot window');
      for (const [name, on, off] of [['settings', 'openSettings()', `document.querySelector('#mask').classList.remove('on')`], ['palette', 'palOpen()', 'palClose()']]) { await b.ev(on + ';1'); await wait(200); assert.equal(await b.ev(CHECK), '', th + ' ' + name); await b.ev(off + ';1'); }
    }
    await b.ev(`document.documentElement.dataset.theme='light';document.querySelector('#gfxClose').click();1`);
  });
  await t.test('the current line stays inside the editor, and the type column is not cut', async () => {
    await b.ev(`openDoc('demo_plot.sce');ta.focus();ta.setSelectionRange(ta.value.length,ta.value.length);updatePos();1`); await wait(100);
    assert.ok(await b.ev(`(()=>{const m=document.querySelector('#marks'),r=m.getBoundingClientRect(),c=document.querySelector('#code').getBoundingClientRect();return m.contains(document.querySelector('#curline'))&&getComputedStyle(m).overflow==='hidden'&&r.bottom<=c.bottom+1})()`));
    assert.deepEqual(JSON.parse(await b.ev(`JSON.stringify([...document.querySelectorAll('#varList .ty')].filter(e=>e.getBoundingClientRect().right>document.querySelector('#varList').getBoundingClientRect().right).map(e=>e.textContent))`)), []);
  });
  await t.test('every other panel and dialog is readable in both themes', async () => {
    const menu = (m, re) => `MENUS['${m}'].find(i=>i!=='-'&&/${re}/.test(i[0]))[2]()`, off = `document.querySelector('#mask').classList.remove('on')`;
    const views = { help: ['openHelp()', '1'], 'help page': [`openHelp('ode')`, `togglePanel('pHelp',false)`], 'problems, find, outline': [`openDoc('bad.sce','function y=f(x)\\n y=(1+x;\\nendfunction\\n');${menu('Edit', '^Replace')};${menu('Edit', 'Outline panel')};document.querySelector('#edprob').click()`, `document.querySelector('#fclose').click();${menu('Edit', 'Outline panel')};document.querySelector('#edprob').click()`],
      debugging: [`execUI('function y=tw(x), y=2*x; endfunction, bplog("tw",1,"x"); watch("1+1"); kconsole("open")',false,'');__bpPanel(true)`, `['pBp','pW','pK'].forEach(i=>togglePanel(i,false));execUI('dbclear all; unwatch all',false,'')`],
      debugger: [`openDoc('good.sce','a=1;\\nb=2;\\n');document.querySelector('#toolbar [title^=Debug]').click()`, `document.querySelector('[data-dg=close]').click()`], 'variable editor': [`execUI('VE=[1 2;3 4]',false,'');openVarEditor('VE')`, off],
      examples: [menu('?', 'Example programs'), off], gallery: [menu('?', '3D demo'), off], shortcuts: [menu('?', 'Keyboard'), off], about: [menu('?', '^About'), off], news: [`togglePanel('pNews',true)`, `togglePanel('pNews',false)`],
      properties: [`execUI('clf();plot(1:4)',false,'');[...document.querySelectorAll('#gfx .wm button')].find(b=>/Propert/.test(b.textContent)).click()`, `document.querySelector('#nlPE .pt button').click();document.querySelector('#gfxClose').click()`],
      'script window': [`execUI('f9=figure();uicontrol(f9,"style","pushbutton","string","Go","position",[10 10 60 24]);uicontrol(f9,"style","edit","string","abc","position",[10 50 60 24]);',false,'')`, `document.querySelectorAll('.nlgui').forEach(e=>e.remove())`], xcos: [menu('Applications', 'Xcos block'), `document.querySelector('#xg').classList.remove('on')`] };
    const bad = []; for (const th of ['light', 'dark']) { await b.ev(`document.documentElement.dataset.theme='${th}';1`); for (const [n, [on, end]] of Object.entries(views)) { await b.ev(on + ';1'); await wait(150); const r = await b.ev(CHECK); if (r) bad.push(th + ' ' + n + ': ' + r); await b.ev(end + ';1'); } }
    await b.ev(`document.documentElement.dataset.theme='light';1`); assert.deepEqual(bad, []);
  });
  await t.test('debug panels open in a closed column; the plot stays in shape beside its properties', async () => {
    await b.ev(`document.querySelectorAll('#right>.dock').forEach(d=>togglePanel(d.id,false));1`); await wait(60); assert.equal(await b.ev(`document.querySelector('#right').offsetWidth`), 0);
    await b.ev(`__bpPanel(true);1`); await wait(80); assert.ok(await b.ev(`document.querySelector('#pBp').offsetWidth`) > 200); await b.ev(`togglePanel('pBp',false);['pVars','pHist'].forEach(i=>togglePanel(i,true));1`);
    await b.ev(`execUI('clf();plot(1:4)',false,'');[...document.querySelectorAll('#gfx .wm button')].find(b=>/Propert/.test(b.textContent)).click();1`); await wait(250);
    assert.ok(await b.ev(`(()=>{const c=document.querySelector('#cv'),p=document.querySelector('#nlPE').getBoundingClientRect(),r=c.getBoundingClientRect();return r.right<=p.left+1&&Math.abs(c.width/c.height-r.width/r.height)<.02})()`)); await b.ev(`document.querySelector('#nlPE .pt button').click();document.querySelector('#gfxClose').click();1`);
  });
  await t.test('nothing overlaps or overflows at in-between widths', async () => {
    for (const w of [1440, 1100, 960, 905, 820, 700, 600, 480, 360, 320]) { await size(w, 760, w < 700); const r = await b.ev(`(()=>{const o=[];if(document.documentElement.scrollWidth>innerWidth)o.push('page');for(const s of ['#menubar','#toolbar','#edstat','.dh','#status']){document.querySelectorAll(s).forEach(h=>{const R=h.getBoundingClientRect();if(!R.width)return;const k=[...h.children].filter(c=>c.offsetWidth&&getComputedStyle(c).position!=='absolute').map(c=>c.getBoundingClientRect());k.forEach((x,i)=>{if(s!=='#menubar'&&x.right>R.right+1)o.push(s+' '+(h.parentElement.id||'')+' over');if(i&&x.left<k[i-1].right-1&&Math.abs(x.top-k[i-1].top)<12)o.push(s+' overlap')})})}return [...new Set(o)].join('; ')})()`); assert.equal(r, '', 'width ' + w); }
    await size(1280, 720); await wait(100); assert.equal(await b.ev(`document.querySelector('#left').offsetWidth+'/'+document.querySelector('#right').offsetWidth`), '232/330', 'the widths come back');
  });
  await t.test('phone: all four tabs show something from a fresh start, no sideways overflow', async () => {
    await size(390, 800, true); await b.go(page); await wait(400);
    for (const [v, id] of [['code', 'pEditor'], ['console', 'pConsole'], ['files', 'pFiles'], ['vars', 'pVars']]) {
      await b.ev(`document.querySelector('#bnav [data-v=${v}]').click()`); assert.ok(await b.ev(`document.querySelector('#${id}').getBoundingClientRect().height`) > 150, v);
      assert.ok(await b.ev(`document.querySelector('#toolbar').scrollWidth<=innerWidth`), 'toolbar');
    }
  });
  await t.test('phone: a panel opened from a menu comes into view, also when it was already open', async () => {
    const seen = id => b.ev(`(()=>{const r=document.querySelector('#${id}').getBoundingClientRect();const c=document.querySelector('#${id}').parentElement.getBoundingClientRect();return r.width>200&&r.height>=150&&r.top>=c.top-1&&(r.top<c.top+60||r.bottom<=c.bottom+1)})()`), code = () => b.ev(`document.querySelector('#bnav [data-v=code]').click()`);
    for (const [id, how] of [['pHelp', `openHelp('ode')`], ['pHelp', `openHelp('sin')`], ['pBp', `MENUS.Control.find(i=>/Breakpoint manager/.test(i[0]))[2]()`], ['pW', `MENUS.Control.find(i=>/Watch window/.test(i[0]))[2]()`], ['pHist', `MENUS.Applications.find(i=>/history/i.test(i[0]))[2]()`], ['pFiles', `MENUS.Applications.find(i=>/^File browser/.test(i[0]))[2]()`]]) { await code(); await b.ev(how + ';1'); await wait(120); assert.ok(await seen(id), id + ' ' + how); }
    await b.ev(`MENUS['?'].find(i=>/3D demo/.test(i[0]))[2]();1`); await wait(100); assert.ok(await b.ev(`[...document.querySelectorAll('#modal,#modal *')].every(e=>!/auto|scroll/.test(getComputedStyle(e).overflowX)||e.scrollWidth<=e.clientWidth+1)`), 'gallery fits'); await b.ev(`document.querySelector('#mask').classList.remove('on');1`);
  });
});
