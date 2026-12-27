// Every menu entry and button is clicked in a real browser: nothing may fail, and the important ones must do what they say.
import test from 'node:test'; import assert from 'node:assert/strict'; import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url'; import { launch } from './browser.mjs';
const page = pathToFileURL(path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist', 'numlab-gamma.html')).href, wait = ms => new Promise(r => setTimeout(r, ms));

test('Commands', async t => {
  const b = await launch(page, { w: 1280, h: 800 }); t.after(() => b.close && b.close()); await wait(400);
  await b.ev(`(()=>{window.saved=[];window.errs=[];window.picks=0;HTMLAnchorElement.prototype.click=function(){saved.push(this.download)};HTMLInputElement.prototype.click=function(){picks++};addEventListener('error',e=>errs.push(e.message));addEventListener('unhandledrejection',e=>errs.push(String(e.reason)));
    window.item=n=>{const x=[...document.querySelectorAll('#menus .dd button')].find(x=>x.firstChild.textContent===n);if(!x)throw Error('no menu entry '+n);x.click();};
    window.edit=(t,a,z)=>{document.querySelector('#mask').classList.remove('on');newDoc();ta.value=t;ta.dispatchEvent(new Event('input',{bubbles:true}));ta.focus();ta.setSelectionRange(a||0,z===undefined?a||0:z);saved.length=0;picks=0;};
    window.dlg=()=>document.querySelector('#mask').classList.contains('on')?document.querySelector('#mt').textContent:'';window.ok=()=>[...document.querySelectorAll('#mfoot button')].pop().click();window.st=()=>document.querySelector('#stState').textContent;window.con=()=>document.querySelector('#out').textContent;})()`);
  const run = async (code, after = '1') => { await b.ev(`(()=>{${code}})()`); await wait(60); return b.ev(after); };

  await t.test('install button is hidden, the ? menu still offers it, Settings brings it back', async () => {
    const shown = () => b.ev(`document.querySelector('#installBtn').offsetWidth>0`); assert.equal(await shown(), false);
    assert.equal(await run(`item('Install on this device…')`, `document.querySelector('#installHelp').classList.contains('show')`), true); await b.ev(`document.querySelector('#installHelpOk').click()`);
    await run(`item('Settings…');const c=document.querySelector('#sInst');c.checked=true;c.onchange({target:c});`); assert.equal(await shown(), true);
    await run(`[...document.querySelectorAll('#mfoot button')].find(x=>x.textContent==='Reset').click()`); assert.equal(await shown(), false);
  });
  await t.test('Reset in Settings restores every setting', async () => {
    const r = JSON.parse(await run(`item('Settings…');for(const [i,k,v] of [['#sAuto','checked',true],['#sWrap','checked',true],['#sLim','value','25'],['#sTab','value','8'],['#sTh','value','dark']]){const e=document.querySelector(i);e[k]=v;e.onchange({target:e});}[...document.querySelectorAll('#mfoot button')].find(x=>x.textContent==='Reset').click()`,
      `JSON.stringify([SET.autosave,SET.wrap,SET.tab,TIME_LIMIT,document.documentElement.dataset.theme])`));
    assert.deepEqual(r, [false, false, 4, 10000, 'light']);
  });
  await t.test('errors in a part of a script name the right line', async () => {
    const code = '`a=1;\\n//%% two\\nb=2;\\nc=3;\\nnope(1)\\nd=4;`', at = s => `(t=>t.indexOf('${s}'))(${code})`;
    const cases = { 'Run selection': `edit(${code},${at('b=2')},${at('d=4')})`, 'Run from caret to end': `edit(${code},${at('c=3')})`, 'Run current cell': `edit(${code},${at('c=3')})`, 'Run cell and advance': `edit(${code},${at('c=3')})`, 'Run current line and advance': `edit(${code},${at('nope')})`, 'Run to caret (lines above)': `edit(${code},${at('nope')})`, 'Run script': `edit(${code},0)` };
    for (const [n, pre] of Object.entries(cases)) { assert.equal(await run(`${pre};item('${n}')`, `__errMark()&&__errMark().ln`), 5, n); assert.equal(await b.ev(`ta.value.slice(0,ta.selectionStart).split('\\n').length`), 5, n + ': caret'); }
  });
  await t.test('running parts of a script', async () => {
    assert.equal(await run(`globalScope.clear();edit('u=1;\\n\\nv=2;',0);item('Run current line and advance');item('Run current line and advance');item('Run current line and advance')`, `[...globalScope.keys()].sort().join()`), 'u,v');
    assert.equal(await run(`globalScope.clear();edit('u=1;\\nv=2;\\nw=3;',6);item('Run to caret (lines above)')`, `[...globalScope.keys()].sort().join()`), 'u,v');
    assert.equal(await run(`globalScope.clear();edit('u=1;\\nv=2;\\nw=3;',5,9);item('Run selection')`, `[...globalScope.keys()].join()`), 'v');
  });
  await t.test('editing commands', async () => {
    const T = async (n, text, a, z, want) => assert.equal(await run(`edit(${JSON.stringify(text)},${a},${z});item(${JSON.stringify(n)})`, 'ta.value'), want, n);
    await T('Toggle comment', 'a=1;\nb=2;', 0, 9, '// a=1;\n// b=2;'); await T('Toggle comment', '// a=1;', 0, 0, 'a=1;');
    await T('Indent selection', 'a\nb', 0, 3, '    a\n    b'); await T('Outdent selection', '    a\n    b', 0, 11, 'a\nb'); await T('Reformat code (indent)', 'if a then\nb=1;\nend', 0, 0, 'if a then\n    b=1;\nend');
    await T('Duplicate line', 'a\nb', 0, 0, 'a\na\nb'); await T('Delete line', 'a\nb', 0, 0, 'b'); await T('Move line down', 'a\nb\nc', 0, 0, 'b\na\nc'); await T('Move line up', 'a\nb\nc', 2, 2, 'b\na\nc');
    await T('Sort selected lines', 'c\na\nb', 0, 5, 'a\nb\nc'); await T('Remove duplicate adjacent lines', 'a\na\nb', 0, 5, 'a\nb'); await T('Trim trailing whitespace', 'a  \nb\t', 0, 0, 'a\nb');
    await T('UPPERCASE selection', 'abc', 0, 3, 'ABC'); await T('lowercase selection', 'ABC', 0, 3, 'abc'); await T('Convert tabs to spaces', '\ta', 0, 2, '    a'); await T('Join lines', 'a;\nb;', 0, 5, 'a; b;');
    await T('for loop', 'x = 1;\ny = 2;', 3, 3, 'x = 1;\nfor k = 1:10\n    // body\nend\ny = 2;'); await T('for loop', '', 0, 0, 'for k = 1:10\n    // body\nend\n');
  });
  await t.test('every snippet and example program runs', async () => {
    const bad = await b.ev(`(async()=>{const o=[],w=wr;let s='';for(const [n,c] of SNIPPETS){if(/cond|name\\(x\\)|x > 0/.test(c))continue;s='';wr=function(t){s+=t;return w.apply(this,arguments)};execUI(c,true,n);wr=w;if(/!--error/.test(s))o.push(n+': '+s);}item('Example programs…');await new Promise(r=>setTimeout(r,60));const n=document.querySelectorAll('#mbody .hr,#mbody [data-i],#mbody [data-k]').length;document.querySelector('#mask').classList.remove('on');for(let i=0;i<n;i++){item('Example programs…');await new Promise(r=>setTimeout(r,10));const e=document.querySelectorAll('#mbody .hr,#mbody [data-i],#mbody [data-k]')[i],name=e.textContent.slice(0,25);e.click();await new Promise(r=>setTimeout(r,30));document.querySelector('#mask').classList.remove('on');s='';wr=function(t){s+=t;return w.apply(this,arguments)};runDoc();wr=w;if(/!--error/.test(s))o.push(name+': '+s);}if(n<10)o.push('examples found: '+n);return o.join('\\n')})()`);
    assert.equal(bad, '');
  });
  await t.test('files: save, rename, reopen, close, folders of the browser', async () => {
    await run(`edit('k=7;',0);item('Save as…')`); assert.equal(await b.ev('dlg()'), 'Save script as'); await run(`document.querySelector('#mbody input').value='zz_one.sce';ok()`); assert.equal(await b.ev(`files['zz_one.sce']`), 'k=7;');
    await run(`item('Rename…')`); await run(`document.querySelector('#mbody input').value='zz_two.sce';ok()`); assert.deepEqual(JSON.parse(await b.ev(`JSON.stringify([files['zz_two.sce'],'zz_one.sce' in files,docs[act].name])`)), ['k=7;', false, 'zz_two.sce']);
    await run(`item('Close tab')`); assert.equal(await b.ev(`docs.some(d=>d.name==='zz_two.sce')`), false); await run(`document.querySelector('.fi[data-n="zz_two.sce"]').dispatchEvent(new MouseEvent('dblclick',{bubbles:true}))`); assert.equal(await b.ev(`ta.value`), 'k=7;');
    await run(`document.querySelector('[data-dup="zz_two.sce"]').click()`); assert.equal(await b.ev(`Object.keys(files).filter(n=>/^zz_two/.test(n)).length`), 2);
  });
  await t.test('debugger: record, step, breakpoints', async () => {
    const line = () => b.ev(`document.querySelector('#dbgInfo').textContent`), hit = async s => { await run(`document.querySelector('#pDebug').querySelector('button[title^="${s}"]').click()`); return line(); };
    await run(`edit('p=1;\\nq=2;\\nr=3;\\ns=4;',5);item('Toggle breakpoint');item('Debug script (record & step)')`);
    const seen = [await hit('First step'), await hit('Step over'), await hit('Last step'), await hit('Step back')]; assert.equal(new Set(seen).size, 4, seen.join(' / ')); await hit('First'); await hit('Continue');
    assert.match(await line(), /line 2|2/); await hit('Close'); assert.equal(await b.ev(`document.querySelector('#pDebug').offsetHeight`), 0);
  });
  await t.test('downloads and file pickers of the File menu', async () => {
    for (const [n, re] of [['Download .sce', /\.sce$/], ['Export all files (backup)…', /\.json$/], ['Save workspace…', /\.nlw\.json$/], ['Back up workspace…', /backup.*\.json$/], ['Save console log…', /\.txt$/]]) assert.match(await run(`edit('a=1;',0);item('${n}')`, 'saved.join()'), re, n);
    for (const n of ['Open from computer…', 'Import CSV as variable…', 'Load workspace…', 'Restore workspace backup…']) assert.equal(await run(`edit('',0);item('${n}')`, 'picks'), 1, n);
  });
  await t.test('every menu entry and every visible button works without an error', async () => {
    const r = await b.ev(`(async()=>{const o=[];const all=[...document.querySelectorAll('#menus .dd button')].filter(x=>!/self-test|regression|Clear variables/.test(x.textContent)),btn=[...document.querySelectorAll('#toolbar .tb,.dh button,#gfx .wm button')];for(const x of [...all,...btn]){edit('a=1;\\nb=2;',0,4);errs.length=0;try{x.click()}catch(e){errs.push(e.message)}await new Promise(r=>setTimeout(r,15));if(errs.length)o.push((x.title||x.textContent)+': '+errs.join());if(x.dataset.close)togglePanel(x.dataset.close,true);}return o.join('\\n')+'#'+all.length})()`);
    assert.match(r, /^#\d+$/); assert.ok(+r.slice(1) > 80, r);
  });
  await t.test('every documented shortcut works with real key presses', async () => {
    const VK = { F1: 112, F2: 113, F4: 115, F5: 116, F6: 117, F7: 118, F8: 119, F9: 120, F10: 121, F11: 122, ArrowUp: 38, ArrowDown: 40, Enter: 13, Tab: 9, Escape: 27, ' ': 32, '/': 191 };
    const key = async combo => { const p = combo.split('+'), k = p.pop() || '+', m = (p.includes('Alt') ? 1 : 0) | (p.includes('Ctrl') ? 2 : 0) | (p.includes('Shift') ? 8 : 0), q = k === 'Space' ? ' ' : k, base = { key: q, code: /^[a-zA-Z]$/.test(q) ? 'Key' + q.toUpperCase() : q === ' ' ? 'Space' : q === '/' ? 'Slash' : q, modifiers: m, windowsVirtualKeyCode: VK[q] || q.toUpperCase().charCodeAt(0) }; await b.send('Input.dispatchKeyEvent', { type: 'rawKeyDown', ...base }); await b.send('Input.dispatchKeyEvent', { type: 'keyUp', ...base }); await wait(60); };
    const src = '`aa=1;\\nbb=2;\\ncc=3;`', vars = `[...globalScope.keys()].join()`, line = `ta.value.slice(0,ta.selectionStart).split('\\n').length`, bad = [];
    const T = async (combo, pos, probe, want) => { await run(`globalScope.clear();edit(${src},${pos});`); for (const c of [].concat(combo)) await key(c); const got = await b.ev(probe); if (JSON.stringify(got) !== JSON.stringify(want)) bad.push(`${combo}: ${JSON.stringify(got)} instead of ${JSON.stringify(want)}`); await run(`document.querySelector('#mask').classList.remove('on');document.querySelector('#fbar').hidden=true;const p=document.querySelector('#pal');if(p)p.classList.remove('on');`); };
    await T('F5', 0, vars, 'aa,bb,cc'); await T('Ctrl+Enter', 0, vars, 'aa,bb,cc'); await T('F6', '6,11', vars, 'bb'); await T('F7', 6, vars, 'bb'); await T('Shift+F7', 6, vars, 'aa,bb'); await T('Ctrl+Shift+Enter', 6, vars, 'aa,bb,cc');
    await T('F2', 0, 'con()', ''); await T('F1', 0, `document.querySelector('#pHelp').offsetHeight>0`, true); await T('Ctrl+s', 0, 'dlg()', 'Save script as'); await T('Ctrl+g', 0, 'dlg()', 'Go to line');
    await T('Ctrl+f', 0, `document.querySelector('#fbar').hidden`, false); await T('Ctrl+h', 0, `document.querySelector('#frow2').hidden`, false); await T('Ctrl+Shift+P', 0, `document.querySelector('#pal').offsetHeight>0`, true);
    await T('Ctrl+/', 0, 'ta.value', '// aa=1;\nbb=2;\ncc=3;'); await T('Ctrl+d', 0, 'ta.value', 'aa=1;\naa=1;\nbb=2;\ncc=3;'); await T('Ctrl+Shift+K', 0, 'ta.value', 'bb=2;\ncc=3;'); await T('Alt+ArrowDown', 0, 'ta.value', 'bb=2;\naa=1;\ncc=3;'); await T('Alt+ArrowUp', 6, 'ta.value', 'bb=2;\naa=1;\ncc=3;');
    await T('Tab', 0, 'ta.value', '    aa=1;\nbb=2;\ncc=3;'); await T(['Tab', 'Shift+Tab'], 0, 'ta.value', 'aa=1;\nbb=2;\ncc=3;'); await T('Ctrl+i', 0, 'st()', 'Code reformatted');
    await T(['Ctrl+b', 'ArrowDown', 'ArrowDown', 'F4'], 6, line, 2); await T(['Ctrl+b', 'Shift+F4'], 6, line, 2); await run(`edit('lins',4)`); await key('Ctrl+Space'); if (!/linspace/.test(await b.ev(`document.querySelector('#acpop').hidden?'':document.querySelector('#acpop').textContent`))) bad.push('Ctrl+Space');
    await T('F9', 6, 'st()', 'Breakpoint set: line 2'); await T('Ctrl+F5', 0, `document.querySelector('#pDebug').offsetHeight>0`, true);
    const info = `document.querySelector('#dbgInfo').textContent`; await run(`edit(${src},0)`); await key('Ctrl+F5'); const seen = [await b.ev(info)]; for (const k of ['F10', 'F11']) { await key(k); seen.push(await b.ev(info)); } if (new Set(seen).size !== 3) bad.push('F10 / F11: ' + seen.join(' / '));
    await run(`[...document.querySelectorAll('#pDebug button')].find(x=>/^Close/.test(x.title)).click();cmd.focus();cmd.value='hist1=5'`); await key('Enter'); await b.ev(`cmd.focus()`); await key('ArrowUp'); if (await b.ev('cmd.value') !== 'hist1=5') bad.push('Up in the console'); await b.ev(`cmd.value=''`); await key('Ctrl+r'); if (!/reverse-search/.test(await b.ev('prm.textContent'))) bad.push('Ctrl+R'); await key('Escape');
    assert.equal(bad.join('\n'), '');
    assert.ok(await run(`item('Keyboard shortcuts')`, `document.querySelectorAll('#mbody tr').length`) >= 29);
  });
});
