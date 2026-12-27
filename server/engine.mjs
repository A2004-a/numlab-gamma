// Runs the NumLab Gamma engine inside Node. Used by the MCP server when no app window is open, and by the tests.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { makeWindow } from './dom-shim.mjs';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let script;

export function createEngine({ onError = () => {}, stopped = null } = {}) {
  script ||= new vm.Script(fs.readFileSync(path.join(ROOT, 'dist', 'app.js'), 'utf8'), { filename: 'app.js' });
  const w = makeWindow({ prompt: () => null });
  delete w.globalThis;
  w.__NUMLAB_HEADLESS = true;
  w.console.error = (...a) => onError(a.map(x => x && x.stack || String(x)).join(' '));
  w.nlStop = stopped;
  const context = vm.createContext(w);
  script.runInContext(context);
  /** Evaluates JavaScript inside the engine; timeout is in milliseconds. */
  const js = (code, timeout) => {
    try { return vm.runInContext(code, context, timeout ? { timeout } : {}); }
    catch (e) { if (e && e.code === 'ERR_SCRIPT_EXECUTION_TIMEOUT') vm.runInContext('scope = globalScope; if (window.__DBG && __DBG.stack) { __DBG.stack.length = 0; __DBG.lvl = 0; }', context); throw e; } // the stopped code had no chance to leave its functions
  };
  return { window: w, js };
}
