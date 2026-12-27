// Runs the seven test suites at the same time, or two at a time on a small computer: engine, MCP server, files and devices, real browser, interface.
import { spawn } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import { build } from '../tools/build.mjs';
import { ROOT } from '../server/engine.mjs';
build();
const cores = os.availableParallelism(), width = cores >= 8 ? 7 : cores >= 4 ? 2 : 1, LIMIT = '--test-timeout=' + (cores >= 8 ? 90000 : 300000);
const jobs = { 'Whole features': ['--test', LIMIT, '--test-force-exit', '--test-reporter=dot', 'tests/features.test.mjs'], 'Menus and buttons': ['--test', LIMIT, '--test-reporter=dot', 'tests/commands.test.mjs'], 'Interface': ['--test', LIMIT, '--test-reporter=dot', 'tests/interface.test.mjs'], 'Engine in Node': ['tests/run-headless.mjs'], 'MCP server': ['--test', LIMIT, '--test-reporter=dot', 'tests/mcp.test.mjs'], 'Files, web requests and sound': ['--test', LIMIT, '--test-force-exit', '--test-reporter=dot', 'tests/devices.test.mjs'], 'Real browser': ['tests/run-browser.mjs'] };
const todo = Object.entries(jobs), codes = [];
const run = ([name, args]) => new Promise(ok => { const p = spawn(process.execPath, args, { cwd: ROOT }); let o = ''; p.stdout.on('data', d => { o += d; }); p.stderr.on('data', d => { o += d; }); p.on('close', c => { console.log(`\n${c ? 'FAILED' : 'Passed'}: ${name}\n${o.trim()}`); codes.push(c); ok(); }); });
await Promise.all(Array.from({ length: width }, async () => { while (todo.length) await run(todo.shift()); }));
process.exit(codes.some(Boolean) ? 1 : 0);
