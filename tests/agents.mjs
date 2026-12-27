// Runs the real Claude Code, Codex and OpenCode against the MCP server. A small scripted stand-in on this computer
// plays the model, so no account, no internet and no usage is needed. Settings go to a temporary folder.
//   node tests/agents.mjs [claude|codex|opencode] [--keep]
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { ROOT } from '../server/engine.mjs';
import { findAgents } from '../tools/agent-setup.mjs';

const STEPS = [['run_code', { code: 'A=[4 1;2 3]; e=spec(A)' }], ['run_code', { code: 'clf(); plot(0:0.1:6, sin(0:0.1:6));' }], ['get_figure', {}], ['run_code', { code: 'y=undefined_thing+1' }]];
const tmp = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'numlab-agents-'))), only = process.argv.slice(2).filter(a => a[0] !== '-');

/** Speaks the three model protocols: Anthropic messages, OpenAI chat completions and OpenAI responses. */
function model(log) {
  const s = http.createServer((req, res) => {
    let b = ''; req.on('data', d => { b += d; }); req.on('end', () => {
      let q; try { q = JSON.parse(b); } catch { res.writeHead(200, { 'content-type': 'application/json' }); return res.end('{"data":[],"models":[]}'); }
      if (/count_tokens/.test(req.url)) { res.writeHead(200, { 'content-type': 'application/json' }); return res.end('{"input_tokens":10}'); }
      const names = JSON.stringify(q.tools || []), step = pick(q); log.push({ url: req.url, q, step });
      const mode = toolName(q, 'run_code') ? 'direct' : /"execute"/.test(names) ? 'code' : null;
      const call = !mode || step >= STEPS.length ? null : mode === 'direct' ? STEPS[step] : ['execute', { code: `return await tools["numlab-gamma"].${STEPS[step][0]}(${JSON.stringify(STEPS[step][1])})` }];
      res.writeHead(200, { 'content-type': 'text/event-stream' }); reply(req.url, res, q, call, step);
    });
  });
  return new Promise(ok => s.listen(0, '127.0.0.1', () => ok(s)));
}
/** How many tool results the conversation already holds. */
const pick = q => (q.messages || q.input || []).flatMap(m => (Array.isArray(m.content) ? [m, ...m.content] : [m])).filter(m => m.type === 'tool_result' || m.role === 'tool' || /_call_output$/.test(m.type || '')).length;
const toolName = (q, n) => { const all = (q.tools || []).flatMap(t => [t.name, t.function?.name, ...(t.tools || []).map(x => ({ ns: t.name, name: x.name }))]).filter(Boolean); return all.find(x => String(x.name || x).endsWith(n)); };
function reply(url, res, q, call, step) {
  const ev = (o, type) => res.write((type ? `event: ${type}\n` : '') + 'data: ' + JSON.stringify(o) + '\n\n'), id = 'call_' + step, text = 'All done.';
  const t = call && toolName(q, call[0]), name = t && (t.name || t), args = call && JSON.stringify(call[1]);
  if (/\/messages/.test(url)) {
    const e = (type, o) => ev({ type, ...o }, type); e('message_start', { message: { id: 'm' + step, type: 'message', role: 'assistant', model: q.model, content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: 1, output_tokens: 1 } } });
    if (name) { e('content_block_start', { index: 0, content_block: { type: 'tool_use', id, name, input: {} } }); e('content_block_delta', { index: 0, delta: { type: 'input_json_delta', partial_json: args } }); } else { e('content_block_start', { index: 0, content_block: { type: 'text', text: '' } }); e('content_block_delta', { index: 0, delta: { type: 'text_delta', text } }); }
    e('content_block_stop', { index: 0 }); e('message_delta', { delta: { stop_reason: name ? 'tool_use' : 'end_turn', stop_sequence: null }, usage: { output_tokens: 1 } }); e('message_stop', {});
  } else if (/\/responses/.test(url)) {
    const item = name ? { type: 'function_call', id: 'f' + step, call_id: id, name, ...(t.ns && { namespace: t.ns }), arguments: args } : { type: 'message', id: 'm' + step, role: 'assistant', content: [{ type: 'output_text', text }] };
    ev({ type: 'response.created', response: { id: 'r' + step } }, 'response.created'); ev({ type: 'response.output_item.done', output_index: 0, item }, 'response.output_item.done'); ev({ type: 'response.completed', response: { id: 'r' + step, output: [item], usage: { input_tokens: 1, output_tokens: 1, total_tokens: 2 } } }, 'response.completed');
  } else {
    const c = (delta, finish_reason = null) => ev({ id: 'c' + step, object: 'chat.completion.chunk', created: 1, model: q.model, choices: [{ index: 0, delta, finish_reason }] });
    c(name ? { role: 'assistant', tool_calls: [{ index: 0, id, type: 'function', function: { name, arguments: args } }] } : { role: 'assistant', content: text }); c({}, name ? 'tool_calls' : 'stop'); res.write('data: [DONE]\n\n');
  }
  res.end();
}
const START = { command: process.execPath, args: [path.join(ROOT, 'server', 'bin.mjs')] };
const CLIENTS = {
  claude: (bin, dir, url, env) => { const f = path.join(dir, 'mcp.json'); fs.writeFileSync(f, JSON.stringify({ mcpServers: { 'numlab-gamma': { ...START, env } } })); return [bin, ['-p', 'go', '--mcp-config', f, '--strict-mcp-config', '--allowedTools', 'mcp__numlab-gamma__run_code,mcp__numlab-gamma__get_figure', '--no-session-persistence', '--max-turns', '10'], { CLAUDE_CONFIG_DIR: dir + '/cfg', ANTHROPIC_BASE_URL: url, ANTHROPIC_API_KEY: 'test', CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC: '1' }]; },
  codex: (bin, dir, url, env) => { const q = JSON.stringify; fs.mkdirSync(dir + '/cfg'); fs.writeFileSync(dir + '/cfg/config.toml', `model = "test"\nmodel_provider = "local"\n[model_providers.local]\nname = "local"\nbase_url = ${q(url + '/v1')}\nwire_api = "responses"\n[mcp_servers.numlab-gamma]\ncommand = ${q(START.command)}\nargs = ${q(START.args)}\n[mcp_servers.numlab-gamma.tools.run_code]\napproval_mode = "approve"\n[mcp_servers.numlab-gamma.env]\n${Object.entries(env).map(([k, v]) => k + ' = ' + q(v)).join('\n')}\n`); return [bin, ['exec', '--skip-git-repo-check', '--ephemeral', '--sandbox', 'read-only', 'go'], { CODEX_HOME: dir + '/cfg' }]; },
  opencode: (bin, dir, url, env) => { fs.writeFileSync(dir + '/opencode.json', JSON.stringify({ $schema: 'https://opencode.ai/config.json', providers: { local: { name: 'local', package: '@ai-sdk/openai-compatible', settings: { baseURL: url + '/v1', apiKey: 'test' }, models: { test: { name: 'test', limit: { context: 100000, output: 4000 } } } } }, mcp: { servers: { 'numlab-gamma': { type: 'local', command: [START.command, ...START.args], environment: env } } } })); const x = n => dir + '/xdg-' + n; return [bin, ['run', '--standalone', '--auto', '--model', 'local/test', 'go'], { XDG_CONFIG_HOME: x('c'), XDG_DATA_HOME: x('d'), XDG_STATE_HOME: x('s'), XDG_CACHE_HOME: x('k') }]; }
};
async function check(name, bin, n) {
  const dir = path.join(tmp, name), log = []; fs.mkdirSync(dir); const m = await model(log), url = 'http://127.0.0.1:' + m.address().port;
  const [cmd, args, extra] = CLIENTS[name](bin, dir, url, { NUMLAB_HOME: dir + '/home', NUMLAB_PORT: String(4500 + n * 10 + process.pid % 9), NUMLAB_NO_BROWSER: '1' });
  const base = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(CLAUDE|ANTHROPIC|CODEX|OPENAI|OPENCODE)/.test(k)));
  const p = spawn(cmd, args, { cwd: dir, env: { ...base, ...extra }, stdio: ['ignore', 'pipe', 'pipe'] }); let o = ''; p.stdout.on('data', d => { o += d; }); p.stderr.on('data', d => { o += d; });
  const t = setTimeout(() => p.kill(), 55000), code = await new Promise(ok => p.on('close', ok)); clearTimeout(t); m.closeAllConnections(); m.close();
  fs.writeFileSync(path.join(dir, 'model.json'), JSON.stringify(log, null, 1)); fs.writeFileSync(path.join(dir, 'out.txt'), o);
  const last = log.filter(l => l.step === Math.max(...log.map(x => x.step))).pop(), seen = JSON.stringify(last?.q || ''), sees = (re, what) => assert.match(seen.replace(/\\+n/g, ' ').replace(/\\+"/g, '"').slice(0, 5e6), re, `the model did not receive ${what} (exit ${code}): ${o.slice(-300)}`);
  sees(/2\.\s+5\./, 'the eigenvalues'); assert.ok(/iVBORw0KGgo/.test(seen), 'the model did not receive the picture'); sees(/Undefined variable/, 'the error message'); assert.match(o, /All done/);
}
const found = findAgents(); let bad = 0;
await Promise.all(Object.keys(CLIENTS).filter(k => !only.length || only.includes(k)).map(async (k, n) => {
  if (!found[k]) return console.log(`${k}: not installed, skipped`);
  try { await check(k, found[k], n); console.log(`${k}: passed`); } catch (e) { bad++; console.log(`${k}: FAILED ${String(e.message).slice(0, 700)}`); }
}));
if (process.argv.includes('--keep')) console.log(tmp); else fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 5 });
process.exit(bad ? 1 : 0);
