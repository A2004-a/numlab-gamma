// Things that need more than the engine: Excel 97-2003, HDF5 and Parquet files of other programs, web requests to a real server, sound output, FMU files in a browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { launch } from './browser.mjs';
import { createEngine } from '../server/engine.mjs';

/* ---- a small writer of .xls files (BIFF8 records in an OLE2 container), independent of the reader ---- */
const rec = (t, ...parts) => { const d = Buffer.concat(parts), h = Buffer.alloc(4); h.writeUInt16LE(t); h.writeUInt16LE(d.length, 2); return Buffer.concat([h, d]); };
const u16 = (...a) => { const b = Buffer.alloc(2 * a.length); a.forEach((x, i) => b.writeUInt16LE(x, 2 * i)); return b; }, u32 = (...a) => { const b = Buffer.alloc(4 * a.length); a.forEach((x, i) => b.writeUInt32LE(x >>> 0, 4 * i)); return b; }, f64 = x => { const b = Buffer.alloc(8); b.writeDoubleLE(x); return b; }, B = (...a) => Buffer.from(a);
const wide = s => Buffer.from(s, 'utf16le'), lat = s => Buffer.from(s, 'latin1'), bof = k => rec(0x809, u16(0x600, k, 0x0DBB, 0x07CC), u32(0, 6)), EOF = rec(0x0A);
function ole(stream) {
  const data = Buffer.concat([stream, Buffer.alloc(Math.max(4096, Math.ceil(stream.length / 512) * 512) - stream.length)]), n = data.length / 512, head = Buffer.alloc(512, 0xFF), fat = Buffer.alloc(512, 0xFF), dir = Buffer.alloc(512);
  Buffer.from('D0CF11E0A1B11AE1', 'hex').copy(head); head.fill(0, 8, 76); u16(0x3E, 3, 0xFFFE, 9, 6).copy(head, 24); u32(1, 1, 0, 4096, 0xFFFFFFFE, 0, 0xFFFFFFFE, 0, 0).copy(head, 44); /* FAT in sector 0, directory in sector 1, data from sector 2 */
  u32(0xFFFFFFFD, 0xFFFFFFFE).copy(fat); for (let i = 0; i < n; i++) u32(i === n - 1 ? 0xFFFFFFFE : i + 3).copy(fat, 4 * (i + 2));
  const ent = (k, name, type, child, start, size) => { const o = 128 * k; wide(name).copy(dir, o); u16(2 * name.length + 2).copy(dir, o + 64); dir[o + 66] = type; dir[o + 67] = 1; u32(0xFFFFFFFF, 0xFFFFFFFF, child).copy(dir, o + 68); u32(start, size).copy(dir, o + 116); };
  ent(0, 'Root Entry', 5, 1, 0xFFFFFFFE, 0); ent(1, 'Workbook', 2, 0xFFFFFFFF, 2, data.length); return Buffer.concat([head, fat, dir, data]);
}
function workbook() {
  const long = 'x'.repeat(30), sst = [rec(0xFC, u32(4, 4), u16(5), B(0), lat('plain'), u16(3), B(1), wide('Ωé漢'), u16(4), B(8), u16(1), lat('rich'), u32(0), u16(30), B(0), lat(long.slice(0, 12))), rec(0x3C, B(1), wide(long.slice(12)))];
  const s1 = Buffer.concat([bof(0x10), rec(0x203, u16(0, 0, 0), f64(3.25)), rec(0x27E, u16(0, 1, 0), u32((-7 << 2) | 2)), rec(0x27E, u16(0, 2, 0), u32((1234 << 2) | 3)), rec(0xBD, u16(1, 0), u16(0), u32((5 << 2) | 2), u16(0), u32((6 << 2) | 2), u16(1)),
    rec(0xFD, u16(2, 0, 0), u32(0)), rec(0xFD, u16(2, 1, 0), u32(1)), rec(0xFD, u16(2, 2, 0), u32(2)), rec(0xFD, u16(3, 0, 0), u32(3)), rec(6, u16(3, 1, 0), f64(0.5), u16(0), u32(0), u16(0)), rec(6, u16(3, 2, 0), B(0, 0, 0, 0, 0, 0, 0xFF, 0xFF), u16(0), u32(0), u16(0)), rec(0x207, u16(4), B(0), lat('calc')), rec(0x205, u16(4, 0, 0), B(1, 0)), rec(0x205, u16(4, 1, 0), B(0x2A, 1)), EOF]);
  const s2 = Buffer.concat([bof(0x10), rec(0x203, u16(1, 1, 0), f64(-1e10)), EOF]), names = [['Data', B(0), lat], ['Été 2', B(1), wide]];
  const glob = (p1, p2) => Buffer.concat([bof(5), ...names.map(([n, f, e], i) => rec(0x85, u32(i ? p2 : p1), u16(0), B(n.length), f, e(n))), ...sst, EOF]), g = glob(0, 0).length; return ole(Buffer.concat([glob(g, g + s1.length), s1, s2]));
}
const run = (eng, code) => eng.js(`(()=>{let o='';const w2=wr;wr=window.wr=s=>{o+=s;};scope=globalScope;callDepth=0;try{execText(${JSON.stringify(code)});}catch(e){o+='EXC '+e.message;}finally{wr=window.wr=w2;}return o;})()`).replace(/\s+/g, ' ').trim();

test('Excel 97-2003 files: every kind of cell, texts split over records, two sheets', () => {
  const eng = createEngine(); eng.js(`nlBytes.put('t.xls',Uint8Array.from(${JSON.stringify([...workbook()])}))`);
  assert.equal(run(eng, 's=readxls("t.xls"); disp(size(s),s(1).name,s(2).name); v=s(1).value; disp(v(1,:),v(2,1:2),v(4,2),v(5,1),isnan(v(5,2)))'), '2. "Data" "Été 2" 3.25 -7. 12.34 5. 6. 0.5 1. T');
  assert.equal(run(eng, 't=s(1).text; disp(t(3,:),length(t(4,1)),t(4,3),t(1,1)); disp(s(2).value(2,2))'), '"plain" "Ωé漢" "rich" 30. "calc" "" -1.000D+10');
  assert.equal(run(eng, '[fd,sst,n,p]=xls_open("t.xls"); [v,i]=xls_read(fd,p(1)); disp(n,sst(1:3),i(3,:)); mclose(fd);'), '"Data" "Été 2" "plain" "Ωé漢" "rich" 1. 2. 3.');
});

test('Files written by h5py 3.14 and pyarrow 21', () => {
  const eng = createEngine(); for (const f of ['h5py.h5', 'pyarrow.parquet']) eng.js(`nlBytes.put('${f}',Uint8Array.from(${JSON.stringify([...fs.readFileSync(path.join(import.meta.dirname, 'fixtures', f))])}))`);
  assert.equal(run(eng, 'f="h5py.h5"; x=matrix(0:599,30,20); disp(and(h5read(f,"lzf")==x),and(double(h5read(f,"scale"))==x-300),max(abs(h5read(f,"dscale")-x/8))<1e-3,and(double(h5read(f,"grow"))==x),h5read(f,"text")(1))'), 'T T T T "é漢"');
  assert.match(run(eng, 'h5read(f,"virtual")'), /EXC .*virtual HDF5 datasets are not supported/);
  assert.equal(run(eng, 't=parquetRead("pyarrow.parquet"); disp(size(t),t.i(1:4)\',t.b(1:4)\',t.s(1:4)\',t.x(1:4)\',sum(double(t.full)),string(t.d(2)),typeof(t.i))'), '40. 6. -3. -2. Nan 0. T F F F "t0" "t1" "" "t0" 0. 0.25 Nan 0.75 780. "1970-01-02" "constant"');
});

test('Sound files are valid for the system player', { skip: process.platform !== 'darwin' && 'needs afinfo of macOS' }, () => {
  const eng = createEngine(), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'numlab-snd-')); run(eng, 't=(0:7999)/8000; y=[sin(2*%pi*440*t);cos(2*%pi*440*t)]/2; wavwrite(y,8000,24,"a.wav"); auwrite(y\',8000,16,"linear","a.au");');
  try { for (const [f, r] of [['a.wav', /2 ch,\s+8000 Hz.*\n[\s\S]*estimated duration: 1\.0+ sec[\s\S]*source bit depth: I24/], ['a.au', /2 ch,\s+8000 Hz[\s\S]*estimated duration: 1\.0+ sec[\s\S]*source bit depth: I16/]]) { fs.writeFileSync(path.join(dir, f), Uint8Array.from(JSON.parse(eng.js(`JSON.stringify(Array.from(nlBytes.get('${f}')))`)))); assert.match(execFileSync('afinfo', [path.join(dir, f)], { encoding: 'utf8' }), r); } } finally { fs.rmSync(dir, { recursive: true }); }
});

test('In a browser: web requests, sound output, XML of an FMU', async () => {
  const seen = [], srv = http.createServer((q, r) => { const c = []; q.on('data', d => c.push(d)); q.on('end', () => {
    const body = Buffer.concat(c).toString('latin1'), H = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*, Authorization', 'Access-Control-Allow-Methods': '*' }, u = q.url; if (q.method !== 'OPTIONS') seen.push({ m: q.method, u, h: q.headers, body });
    if (q.method === 'OPTIONS') { r.writeHead(204, H); r.end(); } else if (u === '/json') { r.writeHead(200, { ...H, 'Content-Type': 'application/json' }); r.end('{"a":[1,2,3],"n":"é"}'); } else if (u === '/bin') { r.writeHead(200, { ...H, 'Content-Type': 'application/octet-stream' }); r.end(Buffer.from([0, 128, 255, 10])); } else if (u === '/none') { r.writeHead(404, H); r.end('nothing here'); } else { r.writeHead(200, { ...H, 'Content-Type': 'text/plain; charset=utf-8' }); r.end(q.method + ' ' + body); } }); });
  await new Promise(ok => srv.listen(0, '127.0.0.1', ok)); const U = 'http://127.0.0.1:' + srv.address().port, page = http.createServer((q, r) => { const f = path.join(import.meta.dirname, '../dist', q.url === '/' ? 'index.html' : decodeURIComponent(q.url.split('?')[0])); if (!fs.existsSync(f)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' }[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }); await new Promise(ok => page.listen(0, '127.0.0.1', ok));
  const b = await launch('http://127.0.0.1:' + page.address().port + '/'), eng = { js: x => b.ev(x) }, go = async c => String(await eng.js(`(()=>{let o='';const w2=wr;wr=window.wr=s=>{o+=s;};scope=globalScope;callDepth=0;try{execText(${JSON.stringify(c)});}catch(e){o+='EXC '+e.message;}finally{wr=window.wr=w2;}return o;})()`)).replace(/\s+/g, ' ').trim();
  try {
    assert.equal(await go(`[r,s]=http_get("${U}/json"); disp(sum(r.a),r.n,s)`), '6. "é" 200.');
    assert.equal(await go(`[f,s]=http_get("${U}/bin","b.bin"); fd=mopen("b.bin","rb"); disp(mget(4,"uc",fd)); mclose(fd);`), '0. 128. 255. 10.');
    assert.equal(await go(`[r,s]=http_get("${U}/none"); disp(s)`), '404.');
    assert.equal(await go(`r=http_post("${U}/p",struct("k",[1 2]),headers="X-Test: 5"); disp(r)`), '"POST {"k":[1,2]}"'); const p = seen.find(q => q.u === '/p'); assert.equal(p.h['x-test'], '5'); assert.match(p.h['content-type'], /application\/json/);
    assert.equal(await go(`disp(http_put("${U}/q","abc"),http_patch("${U}/q","x"),http_delete("${U}/q"))`), '"PUT abc" "PATCH x" "DELETE "');
    await go(`http_get("${U}/auth",auth="me:pw");`); assert.equal(seen.find(q => q.u === '/auth').h.authorization, 'Basic ' + Buffer.from('me:pw').toString('base64'));
    await go(`mputl("file text","u.txt"); http_upload("${U}/up","u.txt","part");`); assert.match(seen.find(q => q.u === '/up').body, /name="part"; filename="u.txt"[\s\S]*file text/);
    assert.match(await go('http_get("http://127.0.0.1:9/")'), /EXC http_get: no answer/);
    /* what reaches the loudspeaker: an analyser is put in front of the output of the page */
    await b.send('Runtime.evaluate', { userGesture: true, awaitPromise: true, expression: `(()=>{const o=AudioNode.prototype.connect;AudioNode.prototype.connect=function(d,...a){if(d===this.context.destination){const n=this.context.createAnalyser();n.fftSize=32768;window.__an=n;o.call(n,d);return o.call(this,n);}return o.call(this,d,...a);};})()` });
    const peak = async code => { await b.send('Runtime.evaluate', { userGesture: true, expression: `scope=globalScope;execText(${JSON.stringify(code)})` }); await new Promise(r => setTimeout(r, 1300)); return JSON.parse(await eng.js(`(()=>{const n=__an,f=new Float32Array(n.frequencyBinCount),t=new Float32Array(n.fftSize);n.getFloatFrequencyData(f);n.getFloatTimeDomainData(t);let k=0;f.forEach((v,i)=>{if(v>f[k])k=i;});return JSON.stringify([k*n.context.sampleRate/n.fftSize,Math.max(...t),n.context.state]);})()`)); };
    let r = await peak('t=(0:44099)/22050; playsnd(0.5*sin(2*%pi*440*t),22050);'); assert.equal(r[2], 'running'); assert.ok(Math.abs(r[0] - 440) < 4 && Math.abs(r[1] - 0.5) < 0.03, 'tone: ' + r);
    r = await peak('wavwrite(0.25*sin(2*%pi*1000*(0:15999)/8000),8000,16,"t.wav"); playsnd("t.wav");'); assert.ok(Math.abs(r[0] - 1000) < 8 && Math.abs(r[1] - 0.25) < 0.03, 'file: ' + r);
    await go('playsnd([])'); await new Promise(q => setTimeout(q, 900)); assert.ok(await eng.js(`(()=>{const t=new Float32Array(__an.fftSize);__an.getFloatTimeDomainData(t);return Math.max(...t)<1e-3;})()`), 'stopped');
    assert.equal(await go('mputl(["<fmiModelDescription fmiVersion=""1.0"" modelIdentifier=""m1"" guid=""g"">";"<ModelVariables><ScalarVariable name=""u"" valueReference=""1"" causality=""input""><Real/></ScalarVariable></ModelVariables></fmiModelDescription>"],"modelDescription.xml"); compress("m.zip","modelDescription.xml"); movefile("m.zip","m.fmu"); [w,x,l,id,im]=loadFMU("m.fmu"); q=xmlXPath(x,"//ScalarVariable[@causality=""input""]"); disp(q(1).attributes.name,id,im)'), '"u" "m1" "me 1.0"');
  } finally { b.close(); srv.close(); srv.closeAllConnections(); page.close(); page.closeAllConnections(); }
});
