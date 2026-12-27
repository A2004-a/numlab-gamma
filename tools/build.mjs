// Builds dist/ from src/. No dependencies: the source files are joined in the order given by src/order.json.
//   node tools/build.mjs
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = (...p) => path.join(ROOT, 'src', ...p);
const read = f => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n'); // Git on Windows may have changed the line ends

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
function vlq(n) {
  let v = n < 0 ? (-n << 1) | 1 : n << 1, s = '';
  do { let d = v & 31; v >>>= 5; if (v) d |= 32; s += B64[d]; } while (v);
  return s;
}

/** Library functions written in the Scilab language, one group per file. */
function macros() {
  const files = fs.readdirSync(src('macros')).filter(f => f.endsWith('.sci')).sort();
  return Object.fromEntries(files.map(f => [f, read(src('macros', f))]));
}

/** Joins the source files. Returns the code and a line-level source map. */
export function bundle() {
  const order = JSON.parse(read(src('order.json')));
  const onDisk = fs.readdirSync(src('js'), { recursive: true }).map(f => f.split(path.sep).join('/')).filter(f => f.endsWith('.js'));
  const missing = onDisk.filter(f => !order.includes(f)), gone = order.filter(f => !onDisk.includes(f));
  if (missing.length || gone.length) throw Error(`src/order.json is out of date. Not listed: ${missing.join(', ') || 'none'}. Listed but missing: ${gone.join(', ') || 'none'}.`);
  if (new Set(order).size !== order.length) throw Error('src/order.json lists a file twice.');
  let code = '', mappings = '', prevSrc = 0, prevLine = 0;
  order.forEach((f, i) => {
    let t = read(src('js', f));
    if (f === 'library/macros.js') t = t.replace('__MACRO_FILES__', () => JSON.stringify(macros()).replace(/<\//g, '<\\/'));
    if (f === 'engine/core.js') t = t.replace('__VERSION__', JSON.parse(read(path.join(ROOT, 'package.json'))).version);
    if (!t.endsWith('\n')) t += '\n';
    try { new vm.Script(t, { filename: 'src/js/' + f }); } catch (e) { throw Error(`Syntax error: ${e.stack.split('\n').slice(0, 4).join('\n')}`); }
    const n = t.split('\n').length - 1;
    for (let l = 0; l < n; l++) { mappings += 'A' + vlq(i - prevSrc) + vlq(l - prevLine) + 'A;'; prevSrc = i; prevLine = l; }
    code += t;
  });
  if (/<\/script/i.test(code)) throw Error('A source file contains a literal closing script tag, which would break the single-file build.');
  new vm.Script(code, { filename: 'app.js' });
  return { code, order, map: JSON.stringify({ version: 3, file: 'app.js', sourceRoot: '../src/js/', sources: order, names: [], mappings }) };
}
export const styles = () => fs.readdirSync(src('styles')).filter(f => f.endsWith('.css')).sort().map(f => `/* ${f} */\n` + read(src('styles', f))).join('\n');

const MANIFEST = icon => ({
  id: 'numlab-gamma', name: 'NumLab Gamma by amiyo – Numerical Computing IDE', short_name: 'NumLab Gamma', display: 'standalone', orientation: 'any',
  start_url: './', scope: './', background_color: '#e9ebee', theme_color: '#0f766e', categories: ['education', 'productivity', 'utilities'],
  icons: [['icon-192', '192x192'], ['icon-512', '512x512'], ['icon-maskable-512', '512x512', 'maskable']]
    .map(([f, sizes, purpose]) => ({ src: icon(f), sizes, type: 'image/png', ...(purpose && { purpose }) }))
});

export function build({ quiet = false } = {}) {
  const t0 = Date.now(), dist = path.join(ROOT, 'dist');
  fs.mkdirSync(path.join(dist, 'icons'), { recursive: true });
  const { code, map, order } = bundle(), css = styles(), page = read(src('index.html'));
  const hash = crypto.createHash('sha256').update(code).update(css).update(page).digest('hex').slice(0, 12);
  const out = (f, t) => fs.writeFileSync(path.join(dist, f), t);
  const fill = (head, scripts) => page.replace('<!--HEAD-->', () => head).replace('<!--SCRIPTS-->', () => scripts);

  out('app.js', code + '//# sourceMappingURL=app.js.map\n');
  out('app.js.map', map);
  out('app.css', css);
  for (const f of fs.readdirSync(src('assets'))) fs.copyFileSync(src('assets', f), path.join(dist, 'icons', f));
  out('manifest.webmanifest', JSON.stringify(MANIFEST(f => `icons/${f}.png`), null, 1));
  out('sw.js', read(src('sw.js')).replace('__BUILD__', hash));
  out('index.html', fill(
    '<link rel="manifest" href="manifest.webmanifest">\n<link rel="icon" type="image/png" href="icons/icon-192.png">\n<link rel="apple-touch-icon" href="icons/icon-192.png">\n<link rel="stylesheet" href="app.css">\n<link rel="preload" href="app.js" as="script">',
    '<script src="app.js"></script>'));

  // one self-contained file that works by double-clicking it, with no server
  const icon = 'data:image/png;base64,' + fs.readFileSync(src('assets', 'icon-192.png')).toString('base64');
  out('numlab-gamma.html', fill(`<link rel="icon" type="image/png" href="${icon}">\n<style>\n${css}</style>`, `<script>\n${code}</script>`));
  if (!quiet) console.log(`Built dist/ in ${Date.now() - t0} ms: ${order.length} source files, app.js ${(code.length / 1e6).toFixed(2)} MB, build ${hash}`);
  return { hash, files: order.length };
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { build(); } catch (e) { console.error(e.message); process.exit(1); }
}
