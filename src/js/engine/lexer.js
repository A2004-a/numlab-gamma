/* ---------- lexical helpers ---------- */
function splitTop(str, seps) {
  const parts = []; let depth = 0, cur = '', q = null;
  for (let i = 0; i < str.length; i++) {
    const ch = str[i];
    if (q) { cur += ch; if (ch === q) { if (str[i + 1] === q) { cur += str[++i]; } else q = null; } continue; }
    if (ch === '"' || (ch === "'" && !(i > 0 && (/[A-Za-z0-9_)\]']/.test(str[i - 1]) || (str[i - 1] === '.' && i > 1 && /[A-Za-z0-9_)\]']/.test(str[i - 2])))))) { q = ch; cur += ch; continue; }
    if (ch === '(' || ch === '[' || ch === '{') depth++; else if (ch === ')' || ch === ']' || ch === '}') depth--;
    if (depth === 0 && seps.includes(ch)) { parts.push([cur, ch]); cur = ''; continue; }
    cur += ch;
  }
  parts.push([cur, '']);
  return parts;
}
function stripComment(line) {
  let q = null;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (q) { if (ch === q) { if (line[i + 1] === q) i++; else q = null; } continue; }
    if (ch === '"' || (ch === "'" && !(i > 0 && (/[A-Za-z0-9_)\]']/.test(line[i - 1]) || (line[i - 1] === '.' && i > 1 && /[A-Za-z0-9_)\]']/.test(line[i - 2])))))) { q = ch; continue; }
    if (ch === '/' && line[i + 1] === '/') return line.slice(0, i);
  }
  return line;
}
/* Blanks out block comments but keeps their line breaks, so line numbers stay right. */
function stripBlocks(text) {
  let q = null, o = '', last = 0;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '\n') { q = null; continue; }
    if (q) { if (ch === q) { if (text[i + 1] === q) i++; else q = null; } continue; }
    if (ch === '"' || (ch === "'" && !(i > 0 && /[A-Za-z0-9_)\]}'.]/.test(text[i - 1])))) { q = ch; continue; }
    if (ch !== '/') continue;
    if (text[i + 1] === '/') { while (i + 1 < text.length && text[i + 1] !== '\n') i++; continue; }
    if (text[i + 1] === '*') {
      const e = text.indexOf('*/', i + 2), stop = e < 0 ? text.length : e + 2;
      o += text.slice(last, i) + ' ' + text.slice(i, stop).replace(/[^\n]/g, ''); last = stop; i = stop - 1;
    }
  }
  return last ? o + text.slice(last) : text;
}
function preprocess(text) {
  if (text.indexOf('/*') >= 0) text = stripBlocks(text);
  const lines = text.split(/\r?\n/), stmts = [];
  /* step 149: bracket depth of a line (strings and transposes aware) -> returns [open '[' / '{' stack] */
  const scanBr = (line, stack) => {
    let q = '';
    for (let k = 0; k < line.length; k++) {
      const c = line[k];
      if (q) { if (c === q) { if (line[k + 1] === q) k++; else q = ''; } continue; }
      if (c === '"') { q = '"'; continue; }
      if (c === "'") { const p = k ? line[k - 1] : ''; if (!(p && /[\w)\]}'.]/.test(p))) q = "'"; continue; }
      if (c === '[' || c === '{' || c === '(') stack.push(c);
      else if (c === ']' || c === '}' || c === ')') stack.pop();
    }
  };
  for (let i = 0; i < lines.length; i++) {
    const ln = i + 1;
    let line = stripComment(lines[i]).replace(/\s+$/, '');
    for (;;) {
      if (i + 1 >= lines.length) break;
      const m = /(?:^|[^.\d])\.{2,}$/.exec(line);
      if (m) { line = line.replace(/\.{2,}$/, '') + ' ' + stripComment(lines[++i]).replace(/\s+$/, ''); continue; }
      const stack = []; scanBr(line, stack);
      const top = stack.length ? stack[stack.length - 1] : '';
      if (stack.indexOf('[') < 0 && stack.indexOf('{') < 0) break;
      /* inside a multi-line [ ] or { } literal: a newline is a row separator */
      let nx = stripComment(lines[++i]).replace(/\s+$/, '');
      if (!nx.trim()) continue;
      const tl = line.replace(/\s+$/, ''), last = tl.slice(-1);
      const sep = (top === '(' || /[;,\[{]/.test(last) || /^\s*[\]}]/.test(nx)) ? ' ' : ';';
      line = tl + sep + nx;
    }
    for (const [t, ch] of splitTop(line, ';,')) {
      const tt = t.trim();
      if (tt) stmts.push({ text: tt, sup: ch === ';', ln: ln });
    }
  }
  return stmts;
}

