// Prints the commands that make NumLab Gamma available to each agent in every folder. It changes nothing itself.
//   node tools/agent-setup.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/** Where Claude Code, Codex and OpenCode are: on the search path, or inside their Mac apps. */
export function findAgents() {
  const exe = process.platform === 'win32' ? ['.exe', '.cmd'] : [''], onPath = n => (process.env.PATH || '').split(path.delimiter).flatMap(d => exe.map(x => path.join(d, n + x))).find(f => fs.statSync(f, { throwIfNoEntry: false })?.isFile());
  const apps = ['/Applications', path.join(os.homedir(), 'Applications')], first = l => l.find(f => fs.existsSync(f));
  const support = path.join(os.homedir(), 'Library', 'Application Support', 'Claude'), ls = d => { try { return fs.readdirSync(d).map(x => path.join(d, x)); } catch { return []; } };
  const claude = ls(support).filter(d => /claude-code/.test(path.basename(d))).flatMap(ls).map(d => path.join(d, 'claude.app', 'Contents', 'MacOS', 'claude')).filter(f => fs.existsSync(f)).sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs);
  return {
    claude: onPath('claude') || claude[0],
    codex: onPath('codex') || first(apps.flatMap(a => [a + '/ChatGPT.app/Contents/Resources/codex-cli/bin/codex', a + '/Codex.app/Contents/Resources/codex'])),
    opencode: onPath('opencode') || first(apps.map(a => a + '/OpenCode.app/Contents/Resources/opencode-cli'))
  };
}
/** The commands as text. The desktop app has Node.js inside: its own program runs the server when ELECTRON_RUN_AS_NODE is set. */
export function setupText() {
  const env = f => (process.versions.electron ? ` ${f} ELECTRON_RUN_AS_NODE=1` : '');
  const q = t => `"${t}"`, run = `${q(process.execPath)} ${q(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'server', 'bin.mjs'))}`, f = findAgents();
  const cmd = n => (!f[n] ? n : f[n].includes('.app/') ? q(f[n]) : n), miss = n => (f[n] ? '' : '   (not found on this computer)');
  return `Claude Code:${miss('claude')}\n  ${cmd('claude')} mcp add --scope user numlab-gamma${env('-e')} -- ${run}\n\nCodex:${miss('codex')}\n  ${cmd('codex')} mcp add numlab-gamma${env('--env')} -- ${run}\n  For runs of more than a minute, add this line under [mcp_servers.numlab-gamma] in ~/.codex/config.toml:\n  tool_timeout_sec = 620\n\nOpenCode:${miss('opencode')}\n  ${cmd('opencode')} mcp add numlab-gamma --global${env('--env')} -- ${run}\n\nRemove it later with "mcp remove numlab-gamma" (Claude Code: add --scope user). OpenCode: delete the entry in ~/.config/opencode/opencode.json.`;
}
if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  console.log(setupText());
}
