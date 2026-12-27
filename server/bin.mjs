#!/usr/bin/env node
// numlab-gamma            MCP server on standard input and output (for Claude Code, Codex, OpenCode)
// numlab-gamma --serve    only serve the app, for use in a browser; add --open to open it
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './engine.mjs';

const has = f => process.argv.includes(f);
if (has('--help') || has('-h')) {
  console.log('Usage:\n  node server/bin.mjs                  MCP server on standard input/output\n  node server/bin.mjs --serve [--open]  serve the app at http://127.0.0.1:4190/\n\nEnvironment:\n  NUMLAB_PORT         first port to try (default 4190)\n  NUMLAB_HEADLESS=1   never use a window\n  NUMLAB_FILES        folder for import_file, export_file and save_figure (default: the current folder)\n  NUMLAB_HOME         folder for the private connection key (default ~/.numlab-gamma)');
} else {
  if (!fs.existsSync(path.join(ROOT, 'dist', 'app.js'))) { const { build } = await import('../tools/build.mjs'); build({ quiet: true }); }
  if (has('--serve')) {
    const { NumLab } = await import('./client.mjs'); const lab = new NumLab(), hub = await lab.hub();
    console.log(hub.own ? `NumLab Gamma: ${hub.url}  (press Ctrl+C to stop)` : `NumLab Gamma is already running: ${hub.url}`);
    if (has('--open')) await lab.open().catch(e => console.error(e.message));
  } else (await import('./mcp.mjs')).serve();
}
