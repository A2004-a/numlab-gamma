// A small MCP client for the tests: starts the server as an agent would and sends it requests.
import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';

export function connect(env = {}, cwd, args = [fileURLToPath(new URL('../server/bin.mjs', import.meta.url))]) {
  const p = spawn(process.execPath, args, { cwd, env: { ...process.env, ...env }, stdio: ['pipe', 'pipe', 'inherit'] });
  let id = 0; const wait = new Map(), raw = [];
  createInterface({ input: p.stdout }).on('line', l => { const m = JSON.parse(l); raw.push(m); wait.get(m.id)?.(m); wait.delete(m.id); });
  const rpc = (method, params) => new Promise(ok => { const k = ++id; wait.set(k, ok); p.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: k, method, params }) + '\n'); });
  return {
    p, raw, rpc, write: t => p.stdin.write(t),
    init: async () => { const r = await rpc('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'test', version: '1' } }); p.stdin.write('{"jsonrpc":"2.0","method":"notifications/initialized"}\n'); return r.result; },
    /** Starts a tool call that the caller can cancel. */
    start: (name, args, _meta) => { const done = rpc('tools/call', { name, arguments: args, _meta }), k = id; return { done, cancel: () => p.stdin.write(JSON.stringify({ jsonrpc: '2.0', method: 'notifications/cancelled', params: { requestId: k } }) + '\n') }; },
    /** Calls a tool; returns { error, text, json, image }. */
    tool: async (name, args) => { const { result: r, error } = await rpc('tools/call', { name, arguments: args }); if (error) return { error: true, text: error.message }; const c = r.content[0]; let json; try { json = JSON.parse(c.text); } catch { /* plain text */ } return { error: !!r.isError, text: c.text, json, image: c.type === 'image' ? Buffer.from(c.data, 'base64') : null }; },
    close: () => new Promise(ok => { p.once('exit', ok); p.stdin.end(); })
  };
}
