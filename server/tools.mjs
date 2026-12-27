// The MCP tools. Each entry: description, input properties, required names, hints and the function that does the work.
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { ROOT } from './engine.mjs';

const s = (description, extra) => ({ type: 'string', description, ...extra }), n = (description, extra) => ({ type: 'number', description, ...extra }), b = description => ({ type: 'boolean', description });
const NAME = s('File name inside NumLab Gamma, for example "demo.sce" or "lib/util.sci".');
const TIMEOUT = n('Stop the run after this many seconds (default 10).', { minimum: 1, maximum: 600 });
const ANSWERS = { type: 'array', items: { type: 'string' }, description: 'Replies to the questions the code asks with input, x_dialog, messagebox and the like, in order. Without them such a question stops the run.' };
const FIGURE = n('Number of the figure (default: the current one).', { minimum: 0 });
const FORCE = b('Replace the file even if the user has unsaved changes to it in the editor. Only with their consent.');
const READ = { readOnlyHint: true }, DESTROY = { destructiveHint: true }, WRITE = { destructiveHint: false };

/** A path on the computer. It must stay inside the folder the agent works in, also through links. */
function diskPath(p, mustExist) {
  const root = fs.realpathSync(process.env.NUMLAB_FILES || process.cwd()), full = path.resolve(root, p);
  let have = full; const rest = [];
  while (!fs.lstatSync(have, { throwIfNoEntry: false })) { rest.unshift(path.basename(have)); have = path.dirname(have); }
  if (!fs.existsSync(have)) throw Error('The path is a broken link.');
  const real = path.join(fs.realpathSync(have), ...rest);
  if (real !== root && !real.startsWith(root + path.sep)) throw Error(`The path must be inside ${root}.`);
  if (mustExist && !fs.statSync(real, { throwIfNoEntry: false })?.isFile()) throw Error('No such file: ' + p);
  return real;
}
/** Text of a file: UTF-8 without its byte order mark, or else Windows-1252, which older Scilab and Excel files use. */
const decode = buf => { try { return new TextDecoder('utf-8', { fatal: true }).decode(buf); } catch { return new TextDecoder('windows-1252').decode(buf); } };
function saveNew(p, data, overwrite) {
  const f = diskPath(p), st = fs.statSync(f, { throwIfNoEntry: false }); if (st?.isDirectory()) throw Error(p + ' is a folder.');
  if (st && !overwrite) throw Error(p + ' already exists. Pass overwrite: true to replace it.');
  fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, data); return { saved: f, bytes: Buffer.byteLength(data) };
}
const tool = (description, properties, required, annotations, run) => ({ description, inputSchema: { type: 'object', properties, required, additionalProperties: false }, annotations: { openWorldHint: false, ...annotations }, run });
/** A tool that passes its arguments straight to the app. */
const pass = (op, description, properties, required, annotations) => tool(description, properties, required, annotations, (lab, a, signal) => lab.call(op, a, signal));

export const TOOLS = {
  status: tool('Shows whether a NumLab Gamma window is connected, its address, the version and the number of functions, variables and files.', {}, [], READ, async lab => { const st = await lab.status(), i = await lab.call('info'); return { result: { ...i.result, ...st, mode: i.mode }, mode: i.mode }; }),
  open_app: tool('Opens NumLab Gamma in the default browser so the user can watch and you can control the editor, panels and menus. Without a window the calculations run headless. Variables of the headless session are not carried over; files you wrote are.', {}, [], WRITE, async lab => ({ result: await lab.open(), mode: 'window' })),

  run_code: pass('run_code', 'Runs Scilab-style code in the user\'s workspace, like typing it in the console. Returns the printed output, the error with its line, and the variables that changed. Variables stay for the next call. End a statement with ; to keep it silent. After plotting, use get_figure to see the result.', { code: s('Scilab-style code. Several lines are allowed.'), timeout_seconds: TIMEOUT, answers: ANSWERS, show: b('Show the code and its output in the console of the window (default true).'), max_chars: n('Longest output to return (default 20000).', { minimum: 200 }) }, ['code'], WRITE),
  run_file: pass('run_file', 'Runs a script stored in NumLab Gamma. If it is open in the editor, the text in the editor is what runs.', { name: NAME, timeout_seconds: TIMEOUT, answers: ANSWERS, max_chars: n('Longest output to return (default 20000).', { minimum: 200 }) }, ['name'], WRITE),
  check_code: pass('check_code', 'Finds syntax problems in code or in a stored file without running it.', { code: s('Code to check.'), name: s('Or the name of a stored file.') }, [], READ),

  list_variables: pass('list_variables', 'Lists the variables in the workspace with type, size and a short value.', {}, [], READ),
  get_variable: pass('get_variable', 'Returns one variable: as JSON when it is a number, string, boolean, matrix, list or struct of up to 2000 numbers, and as the text the console would show.', { name: s('Variable name.'), max_chars: n('Longest text to return (default 20000).', { minimum: 200 }) }, ['name'], READ),
  set_variable: pass('set_variable', 'Sets a variable from JSON: a number, string or boolean, or a matrix as an array of rows such as [[1,2],[3,4]]. A flat array is a row vector, and an object becomes a struct. "Inf", "-Inf" and "NaN" are the special numbers, also inside a matrix.', { name: s('Variable name.'), value: { description: 'The value.', type: ['number', 'string', 'boolean', 'array', 'object'] } }, ['name', 'value'], WRITE),
  clear_variables: pass('clear_variables', 'Deletes the named variables, or all variables when no names are given.', { names: { type: 'array', items: { type: 'string' }, description: 'Names to delete.' } }, [], DESTROY),

  list_files: pass('list_files', 'Lists the scripts and data files stored in NumLab Gamma.', { include_demos: b('Also list the unchanged demo files.') }, [], READ),
  read_file: pass('read_file', 'Reads a stored file, or part of it.', { name: NAME, start_line: n('First line, from 1.', { minimum: 1 }), line_count: n('How many lines.', { minimum: 1 }) }, ['name'], READ),
  write_file: pass('write_file', 'Creates or replaces a stored file. An open editor tab follows the change.', { name: NAME, content: s('The whole text of the file.'), open: b('Also open it in the editor.'), overwrite_unsaved: FORCE }, ['name', 'content'], DESTROY),
  edit_file: pass('edit_file', 'Replaces an exact piece of text in a stored file. The text must occur once, unless replace_all is true.', { name: NAME, old_text: s('The text to replace.'), new_text: s('The new text.'), replace_all: b('Replace every occurrence.'), overwrite_unsaved: FORCE }, ['name', 'old_text', 'new_text'], DESTROY),
  rename_file: pass('rename_file', 'Renames a stored file.', { name: NAME, new_name: s('The new name.') }, ['name', 'new_name'], WRITE),
  delete_file: pass('delete_file', 'Deletes a stored file. This cannot be undone.', { name: NAME, overwrite_unsaved: FORCE }, ['name'], DESTROY),
  import_file: tool('Copies a text file from the folder you work in on this computer into NumLab Gamma.', { path: s('Path on the computer.'), name: s('Name inside NumLab Gamma (default: the same file name).'), overwrite_unsaved: FORCE }, ['path'], DESTROY, (lab, a) => { const f = diskPath(a.path, true), buf = fs.readFileSync(f); if (buf.length > 10e6 || buf.includes(0)) throw Error('Only text files up to 10 MB can be imported.'); return lab.call('write_file', { name: a.name || path.basename(f), content: decode(buf), overwrite_unsaved: a.overwrite_unsaved }); }),
  export_file: tool('Copies a stored file into the folder you work in on this computer. Missing folders are created.', { name: NAME, path: s('Path on the computer.'), overwrite: b('Replace an existing file.') }, ['name', 'path'], DESTROY, async (lab, a) => { const r = await lab.call('file_text', { name: a.name }); return { result: saveNew(a.path, r.result.content, a.overwrite), mode: r.mode }; }),

  get_figure: tool('Returns a figure as a picture, so you can check a plot.', { figure: FIGURE, format: s('png (default) or svg.', { enum: ['png', 'svg'] }), scale: n('Pixel density of the png, 1 to 3 (default 1.5).', { minimum: 1, maximum: 3 }) }, [], READ, async (lab, a, signal) => { const f = await lab.figure(a.format, a.scale, signal, a.figure); return f.mime === 'image/png' ? { image: f, mode: f.mode } : { result: f.data.toString() }; }),
  save_figure: tool('Saves a figure into the folder you work in on this computer.', { figure: FIGURE, path: s('Path that ends in .png or .svg.'), overwrite: b('Replace an existing file.'), scale: n('Pixel density of the png, 1 to 3 (default 2).', { minimum: 1, maximum: 3 }) }, ['path'], DESTROY, async (lab, a, signal) => { const ext = path.extname(a.path).slice(1).toLowerCase(); if (!['png', 'svg'].includes(ext)) throw Error('path must end in .png or .svg.'); diskPath(a.path); const f = await lab.figure(ext, a.scale || 2, signal, a.figure); return { result: saveNew(a.path, f.data, a.overwrite), mode: f.mode }; }),

  search_help: pass('search_help', 'Searches the function reference by name or topic. Use it before writing code with a function you are not sure about.', { query: s('Words such as "eigenvalues" or "bode".'), limit: n('Most results (default 20).', { minimum: 1 }) }, ['query'], READ),
  get_help: pass('get_help', 'Returns the help page of a function: signature, description, example, and the Scilab source of library functions.', { name: s('Function name.') }, ['name'], READ),

  get_app_state: pass('get_app_state', 'Describes the window: visible panels, editor tabs, cursor and selection, status line and the end of the console text.', { console_chars: n('How much console text (default 3000).', { minimum: 1 }) }, [], READ),
  open_in_editor: pass('open_in_editor', 'Opens a stored file in the editor, at a line if given.', { name: NAME, line: n('Line to go to.', { minimum: 1 }) }, ['name'], WRITE),
  set_panel: pass('set_panel', 'Shows or hides a panel of the window.', { panel: s('Panel name.', { enum: ['files', 'editor', 'console', 'variables', 'history', 'news', 'help'] }), visible: b('true to show it.') }, ['panel', 'visible'], WRITE),
  list_commands: pass('list_commands', 'Lists the menu commands of the window.', { query: s('Only commands that contain this text.') }, [], READ),
  run_command: pass('run_command', 'Runs a menu command, given its exact name from list_commands, for example "Control > Run script". Some commands open a dialog that the user must answer.', { command: s('Exact command name.') }, ['command'], DESTROY),

  run_tests: tool('Runs the built-in test suite of NumLab Gamma in separate threads. All tests take up to a minute; a filter makes it quick. The user\'s workspace is not touched.', { filter: s('Only tests whose group or code contains this text.') }, [], READ, (lab, a, signal) => new Promise((ok, no) => {
    const p = spawn(process.execPath, [path.join(ROOT, 'tests', 'run-headless.mjs'), ...(a.filter ? [a.filter] : [])], { cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'], timeout: 180000, signal }); let o = '';
    p.stdout.on('data', d => { o += d; }); p.stderr.on('data', d => { o += d; }); p.on('error', no); p.on('close', c => ok({ result: { ok: c === 0, report: o.trim().slice(-20000) } }));
  }))
};
