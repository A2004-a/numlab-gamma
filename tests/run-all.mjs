// Runs the seven test suites at the same time: engine, MCP server, files and devices, real browser, interface.
import { spawn } from 'node:child_process';
import path from 'node:path';
import { build } from '../tools/build.mjs';
import { ROOT } from '../server/engine.mjs';
build();
const jobs = { 'Whole features': ['--test', '--test-timeout=90000', '--test-force-exit', '--test-reporter=dot', 'tests/features.test.mjs'], 'Menus and buttons': ['--test', '--test-timeout=90000', '--test-reporter=dot', 'tests/commands.test.mjs'], 'Interface': ['--test', '--test-timeout=90000', '--test-reporter=dot', 'tests/interface.test.mjs'], 'Engine in Node': ['tests/run-headless.mjs'], 'MCP server': ['--test', '--test-timeout=90000', '--test-reporter=dot', 'tests/mcp.test.mjs'], 'Files, web requests and sound': ['--test', '--test-timeout=90000', '--test-force-exit', '--test-reporter=dot', 'tests/devices.test.mjs'], 'Real browser': ['tests/run-browser.mjs'] };
const codes = await Promise.all(Object.entries(jobs).map(([name, args]) => new Promise(ok => { const p = spawn(process.execPath, args, { cwd: ROOT }); let o = ''; p.stdout.on('data', d => { o += d; }); p.stderr.on('data', d => { o += d; }); p.on('close', c => { console.log(`\n${c ? 'FAILED' : 'Passed'}: ${path.basename(name)}\n${o.trim()}`); ok(c); }); })));
process.exit(codes.some(Boolean) ? 1 : 0);
