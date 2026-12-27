// Protocol, tools, file limits and access rules of the MCP server, without a browser.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { connect } from './mcp-client.mjs';
import { ROOT } from '../server/engine.mjs';

const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'numlab-test-'))), work = path.join(dir, 'work'), PORT = 4300 + process.pid % 500; fs.mkdirSync(work);
const env = { NUMLAB_HOME: path.join(dir, 'home'), NUMLAB_PORT: String(PORT), NUMLAB_NO_BROWSER: '1' };
let c, port;
before(async () => { c = connect(env, work); await c.init(); const s = await c.tool('status'); assert.ok(!s.error, s.text); port = Number(new URL(s.json.url).port); });
after(async () => { await c.close(); fs.rmSync(dir, { recursive: true, force: true }); });
const ok = async (n, a) => { const r = await c.tool(n, a); assert.ok(!r.error, n + ': ' + r.text); return r; };
const bad = async (n, a, re) => { const r = await c.tool(n, a); assert.ok(r.error, n + ' should fail'); assert.match(r.text, re); };

test('handshake protocol', async () => {
  const x = connect({ ...env, NUMLAB_HEADLESS: '1' }, work), i = await x.init();
  assert.equal(i.protocolVersion, '2025-06-18'); assert.equal(i.serverInfo.name, 'numlab-gamma'); assert.ok(i.instructions);
  const l = (await x.rpc('tools/list', {})).result; assert.ok(l.tools.length >= 25); assert.equal(l.resultType, undefined);
  for (const t of l.tools) { assert.match(t.name, /^[a-z_]+$/); assert.ok(t.description && t.inputSchema.type === 'object' && t.annotations); }
  assert.equal((await x.rpc('nope')).error.code, -32601); assert.deepEqual((await x.rpc('ping')).result, {});
  x.write('not json\n'); await x.rpc('ping'); assert.ok(x.raw.some(m => m.error?.code === -32700));
  await x.close();
});
test('stateless protocol 2026-07-28', async () => {
  const _meta = { 'io.modelcontextprotocol/protocolVersion': '2026-07-28', 'io.modelcontextprotocol/clientCapabilities': {} };
  const d = (await c.rpc('server/discover', { _meta })).result; assert.ok(d.supportedVersions.includes('2026-07-28')); assert.equal(d.resultType, 'complete');
  const l = (await c.rpc('tools/list', { _meta })).result; assert.equal(l.resultType, 'complete'); assert.ok(l.ttlMs > 0 && l.cacheScope);
  const r = (await c.rpc('tools/call', { _meta, name: 'run_code', arguments: { code: '1+1' } })).result; assert.equal(r.resultType, 'complete'); assert.match(r.content[0].text, /2\./);
  assert.equal((await c.rpc('tools/list', { _meta: { 'io.modelcontextprotocol/protocolVersion': '1900-01-01' } })).error.code, -32022);
});
test('code and variables', async () => {
  const r = await ok('run_code', { code: 'A=[1 2;3 4]; b=A\\[5;6]\nfunction y=sq(x), y=x^2, endfunction\nz=sq(7)' });
  assert.equal(r.json.mode, 'headless'); assert.deepEqual(r.json.changed_variables.sort(), ['A', 'b', 'z']); assert.match(r.json.output, /49\./);
  assert.deepEqual((await ok('get_variable', { name: 'A' })).json.json, [[1, 2], [3, 4]]); assert.equal((await ok('get_variable', { name: 'z' })).json.json, 49);
  const e = await c.tool('run_code', { code: 'x=1;\ny=undefined_thing+1' }); assert.ok(e.error); assert.equal(e.json.error.line, 2); assert.match(e.json.error.message, /Undefined variable/);
  await ok('set_variable', { name: 'M', value: [[1, 'Inf'], ['-Inf', 3]] }); assert.deepEqual((await ok('get_variable', { name: 'M' })).json.json, [[1, 'Inf'], ['-Inf', 3]]); await ok('set_variable', { name: 'V', value: [1, 2, 3] }); await ok('set_variable', { name: 'T', value: ['a', 'b'] });
  assert.match((await ok('run_code', { code: 'disp(sum(V)); disp(T(2))' })).json.output, /6\.[\s\S]*b/);
  await bad('run_code', { code: 'while %t, end', timeout_seconds: 1 }, /time limit/); await bad('get_variable', { name: 'nothing' }, /Undefined/);
  await ok('clear_variables', { names: ['A'] }); await bad('get_variable', { name: 'A' }, /Undefined/); await ok('clear_variables'); assert.equal((await ok('list_variables')).json.variables.length, 0);
});
test('files and code checks', async () => {
  await ok('write_file', { name: 'lib/a.sce', content: 'x=1\ny=1\ndisp(x+y)\n' }); await bad('edit_file', { name: 'lib/a.sce', old_text: '=1', new_text: '=2' }, /2 times/);
  await ok('edit_file', { name: 'lib/a.sce', old_text: 'y=1', new_text: 'y=41;' }); assert.match((await ok('run_file', { name: 'lib/a.sce' })).json.output, /42\./);
  assert.ok((await ok('list_files')).json.files.some(f => f.name === 'lib/a.sce')); assert.equal((await ok('read_file', { name: 'lib/a.sce', start_line: 2, line_count: 1 })).json.content, 'y=41;');
  await ok('rename_file', { name: 'lib/a.sce', new_name: 'b.sce' }); await ok('delete_file', { name: 'b.sce' }); await bad('read_file', { name: 'b.sce' }, /No such file/); await bad('read_file', { name: '__proto__' }, /No such file/);
  assert.equal((await ok('check_code', { code: 'if x then\n y=(1\n' })).json.ok, false); assert.equal((await ok('check_code', { code: 'x=1' })).json.ok, true);
});
test('figures', async () => {
  await ok('run_code', { code: 'clf(); plot(0:0.1:6,sin(0:0.1:6)); title("wave");' }); assert.match((await ok('get_figure', { format: 'svg' })).text, /^<svg[\s\S]*wave/);
  if (process.platform === 'darwin') { const f = await ok('get_figure'); assert.equal(f.image.subarray(1, 4).toString(), 'PNG'); assert.ok(f.image.length > 3000); }
  await ok('save_figure', { path: 'w.svg' }); await bad('save_figure', { path: 'w.svg' }, /already exists/); await bad('save_figure', { path: '../w.svg' }, /inside/);
  await ok('run_code', { code: 'clf();' }); await bad('get_figure', {}, /empty/);
});
test('files on disk stay inside the work folder', async () => {
  fs.writeFileSync(path.join(work, 'in.sce'), 'q=5;'); fs.writeFileSync(path.join(dir, 'secret.txt'), 's'); fs.symlinkSync(path.join(dir, 'secret.txt'), path.join(work, 'link.txt')); fs.symlinkSync(dir, path.join(work, 'up'));
  await ok('import_file', { path: 'in.sce' }); await ok('export_file', { name: 'in.sce', path: 'out.sce' }); assert.equal(fs.readFileSync(path.join(work, 'out.sce'), 'utf8'), 'q=5;');
  for (const p of ['../secret.txt', '/etc/hosts', 'link.txt', 'up/secret.txt']) await bad('import_file', { path: p }, /inside/);
  await bad('export_file', { name: 'in.sce', path: 'up/x.sce' }, /inside/); await bad('export_file', { name: 'in.sce', path: 'link.txt', overwrite: true }, /inside/);
});
test('help, arguments and window tools', async () => {
  assert.ok((await ok('search_help', { query: 'eigenvalue' })).json.results.length); assert.match((await ok('get_help', { name: 'sin' })).json.signature, /sin/); assert.match((await ok('get_help', { name: 'contrss' })).json.scilab_source, /^function/);
  await bad('run_code', {}, /Missing/); await bad('run_code', { code: 3 }, /type string/); await bad('run_code', { code: '1', extra: 1 }, /Unknown argument/); await bad('nope', {}, /Unknown tool/); await bad('get_app_state', {}, /open_app/);
});
test('the bridge refuses strangers', async () => {
  const get = (p, headers = {}, method = 'GET', body) => new Promise(ok => { const r = http.request({ host: '127.0.0.1', port, path: p, headers, method }, res => { let t = ''; res.on('data', d => { t += d; }); res.on('end', () => ok({ status: res.statusCode, text: t, headers: res.headers })); }); r.end(body); });
  assert.equal((await get('/')).status, 200); assert.equal((await get('/', { host: 'evil.example' })).status, 403); assert.equal((await get('/', { origin: 'https://evil.example' })).status, 403);
  assert.equal((await get('/bridge/events?window=a&token=x')).status, 403); assert.equal((await get('/bridge/call', {}, 'POST', '{}')).status, 403); assert.equal((await get('/bridge/reply', {}, 'POST', '{}')).status, 403);
  const page = /numlab-bridge" content="(\w+)"/.exec((await get('/')).text)[1]; assert.equal((await get('/bridge/call', { authorization: 'Bearer ' + page }, 'POST', '{"op":"info"}')).status, 403);
  for (const p of ['/../package.json', '/%2e%2e/package.json', '/%2e%2e%2fpackage.json', '/..%2f..%2fetc/hosts']) assert.notEqual((await get(p)).status, 200);
  assert.equal(fs.statSync(path.join(dir, 'home', 'bridge.json')).mode & 0o777, 0o600);
  const g = await get('/app.js', { 'accept-encoding': 'gzip' }); assert.equal(g.headers['content-encoding'], 'gzip'); assert.equal((await get('/app.js', { 'if-none-match': g.headers.etag })).status, 304);
});
test('two agents share one bridge, and the second takes over', async () => {
  const a = connect({ ...env, NUMLAB_PORT: String(PORT + 500) }, work), b2 = connect({ ...env, NUMLAB_PORT: String(PORT + 500) }, work); await a.init(); const u = (await a.tool('status')).json.url;
  await b2.init(); assert.equal((await b2.tool('status')).json.url, u); await a.close(); assert.equal((await b2.tool('status')).json.url, u); await b2.close();
});
test('values keep their kind', async () => {
  await ok('run_code', { code: 'c=[1+2*%i 3]; h=sparse([1 0;0 2]); z=zeros(2,3,2);' }); const g = async n => (await ok('get_variable', { name: n })).json;
  assert.deepEqual((await g('c')).json, { real: [[1, 3]], imag: [[2, 0]] }); assert.equal((await g('h')).type, 'sparse'); assert.deepEqual([(await g('z')).type, (await g('z')).size], ['hypermat', [2, 3, 2]]);
  await ok('set_variable', { name: 's', value: { a: 1, list: [1, 2], name: 'x' } }); assert.match((await ok('run_code', { code: 'disp(s.a+sum(s.list)); disp(s.name)' })).json.output, /4\.[\s\S]*x/); await bad('set_variable', { name: 's', value: { 'a b': 1 } }, /field name/);
});
test('helpful answers: missing folders, names and words', async () => {
  await ok('write_file', { name: 'k.sce', content: 'k=1;' }); await ok('export_file', { name: 'k.sce', path: 'new/deep/k.sce' }); assert.equal(fs.readFileSync(path.join(work, 'new/deep/k.sce'), 'utf8'), 'k=1;'); await bad('export_file', { name: 'k.sce', path: 'new' }, /is a folder/); await bad('export_file', { name: 'k.sce', path: 'up/new/k.sce' }, /inside/);
  await bad('get_help', { name: 'odee' }, /Similar: ode/); await bad('check_code', {}, /either code or name/); const h = (await ok('search_help', { query: 'eigenvalues zzqq' })).json; assert.ok(h.note && h.results.length);
  assert.ok(!(await ok('list_files')).json.files.some(f => f.name.startsWith('demo_')));
});
test('a cancelled run stops at once, and a long run reports progress', async () => {
  await ok('run_code', { code: 'keep=5;' }); const r = c.start('run_code', { code: 'while %t, end', timeout_seconds: 20 }, { progressToken: 'p1' }); await new Promise(f => setTimeout(f, 3300));
  assert.ok(c.raw.some(m => m.method === 'notifications/progress' && m.params.progressToken === 'p1')); r.cancel(); const t0 = Date.now(); assert.equal((await ok('get_variable', { name: 'keep' })).json.json, 5); assert.ok(Date.now() - t0 < 1500, 'took ' + (Date.now() - t0));
});
test('agents also find each other on a port that fetch() blocks, such as 4190', async () => {
  const e = { ...env, NUMLAB_PORT: '5061' }, a = connect(e, work), z = connect(e, work); await a.init(); const u = (await a.tool('status')).json.url; await z.init(); assert.equal((await z.tool('status')).json.url, u); await z.close(); await a.close();
});
test('the project settings of all three agents start the server, also from a subfolder', async () => {
  const cfg = f => fs.readFileSync(path.join(ROOT, f), 'utf8'), cc = JSON.parse(cfg('.mcp.json')).mcpServers['numlab-gamma'], oc = JSON.parse(cfg('opencode.json')).mcp.servers['numlab-gamma'].command, cx = JSON.parse(/^args = (\[.*\])$/m.exec(cfg('.codex/config.toml'))[1]);
  for (const args of [cc.args, oc.slice(1), cx]) for (const cwd of [ROOT, path.join(ROOT, 'src', 'js')]) { const x = connect({ ...env, NUMLAB_HEADLESS: '1' }, cwd, args); assert.equal((await x.init()).serverInfo.name, 'numlab-gamma'); await x.close(); }
});

test('odd input: separators inside text, numbers as text, null, Windows files', async () => {
  const f = 'a\u2028b\u2029c'; await ok('write_file', { name: 'sep.sce', content: f }); assert.equal((await ok('read_file', { name: 'sep.sce' })).json.content, f);
  assert.ok(!(await c.tool('list_variables', null)).error); await ok('run_code', { code: '1;', timeout_seconds: '5', show: 'false' }); await bad('run_code', { code: '1', timeout_seconds: 'soon' }, /type number/); await bad('read_file', { name: 'sep.sce', line_count: -1 }, /at least 1/);
  await ok('write_file', { name: 'crlf.sce', content: 'a=1;\r\nb=2;\r\n' }); await ok('edit_file', { name: 'crlf.sce', old_text: 'a=1;\nb=2;', new_text: 'a=3;' }); assert.equal((await ok('read_file', { name: 'crlf.sce' })).json.content, 'a=3;\n');
  await ok('write_file', { name: '__proto__', content: 'x' }); assert.equal((await ok('read_file', { name: '__proto__' })).json.content, 'x'); await ok('delete_file', { name: '__proto__' }); await bad('search_help', { query: ' ' }, /empty/);
  fs.writeFileSync(path.join(work, 'old.csv'), Buffer.from([0x67, 0xfc, 0x6e])); await ok('import_file', { path: 'old.csv' }); assert.equal((await ok('read_file', { name: 'old.csv' })).json.content, 'g\u00fcn');
  fs.writeFileSync(path.join(work, 'bom.csv'), '\ufeff1,2'); await ok('import_file', { path: 'bom.csv' }); assert.equal((await ok('read_file', { name: 'bom.csv' })).json.content, '1,2');
});
test('the pixel density changes the picture', { skip: process.platform !== 'darwin' }, async () => {
  await ok('run_code', { code: 'clf();plot(1:5)' }); const w = async scale => (await ok('get_figure', { scale })).image.readUInt32BE(16); assert.equal(await w(3), 3 * await w(1));
});
test('a deep recursion gives a short report', async () => {
  const r = await c.tool('run_code', { code: 'function rec(x), rec(x+1), endfunction\nrec(1)' }); assert.ok(r.error); assert.match(r.json.error.message, /recursion/i); assert.ok(r.text.length < 1500, String(r.text.length)); await ok('run_code', { code: '1+1' });
});

test('questions in code take the answers of the agent and never wait', async () => {
  const code = 'n=input("How many?"); t=input("Name?","s"); b=messagebox("Sure?","T","question",["Go" "Stop"],"modal"); disp(n+b), disp(t)';
  assert.match((await ok('run_code', { code, answers: ['40', 'Ada', 'Stop'] })).json.output, /^(?![\s\S]*__inp__)[\s\S]*42\.[\s\S]*Ada/);
  assert.match((await ok('run_code', { code: 'disp(input("n?")+1)', answers: 5 })).json.output, /6\./); // a bare value instead of a list
  assert.equal((await ok('run_code', { code: 'x=1;', answers: ['a'] })).json.unused_answers, 1);
  await bad('run_code', { code: 'n=input("How many?")' }, /How many\?[\s\S]*answers/);
});
test('any figure can be looked at, and the current one stays', async () => {
  await ok('run_code', { code: 'xdel(winsid()); scf(1); plot(1:3); title("first"); scf(2); plot(1:3); title("second"); scf(3);' });
  assert.match((await ok('get_figure', { format: 'svg', figure: 1 })).text, /first/); assert.match((await ok('get_figure', { format: 'svg', figure: 2 })).text, /second/);
  await bad('get_figure', { format: 'svg' }, /figure: 2/); await bad('get_figure', { figure: 9 }, /no figure 9/);
  await ok('run_code', { code: 'plot(1:2); title("third")' }); assert.match((await ok('get_figure', { format: 'svg' })).text, /third/);
});
test('the address follows the name the user opened', async () => {
  const key = JSON.parse(fs.readFileSync(path.join(env.NUMLAB_HOME, 'bridge.json'), 'utf8')).page;
  const visit = host => new Promise((done, no) => { const q = http.get({ host: '127.0.0.1', port, path: '/bridge/events?window=t&token=' + key, headers: { host: host + ':' + port } }, r => { r.once('data', () => { q.destroy(); const gone = () => c.tool('status').then(s => (!s.error && s.json.windows === 0 ? done() : setTimeout(gone, 20))); gone(); }); }); q.on('error', no); });
  await visit('localhost'); assert.match((await ok('status')).json.url, /^http:\/\/localhost:/); await visit('127.0.0.1'); assert.match((await ok('status')).json.url, /^http:\/\/127\.0\.0\.1:/);
});
test('cells and polynomials arrive as values', async () => {
  await ok('run_code', { code: 'c={1,"a";[1 2],%t}; p=poly([1 2],"x"); h=syslin("c",1,poly(-1,"s"));' });
  assert.deepEqual((await ok('get_variable', { name: 'c' })).json.json, [[1, 'a'], [[[1, 2]], true]]);
  assert.deepEqual((await ok('get_variable', { name: 'p' })).json.json, { coefficients: [2, -3, 1] });
  assert.deepEqual((await ok('get_variable', { name: 'h' })).json.json, { numerator_coefficients: [1], denominator_coefficients: [1, 1] });
});
