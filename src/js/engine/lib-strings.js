/* ---------- Step 10: string library ---------- */
const sarg = (a, k, nm) => { const v = a[k]; if (!v || !isStr(v)) throw Error(nm + ': argument #' + (k + 1) + ' must be a string'); return v.str; };
const strM = a => { const s = a.str; return s.length ? M(1, s.length, [...s].map(ch => ch.charCodeAt(0))) : M(0, 0, []); };
const charTest = (f) => a => { const s = sarg(a, 0, 'is*'); const m = s.length ? M(1, s.length, [...s].map(ch => f(ch) ? 1 : 0)) : M(0, 0, []); m.b = true; return m; };
const n2s = (x, prec) => {
  if (!isFinite(x)) return fmtPlain(x);
  if (Number.isInteger(x)) return String(x);
  const sig = prec !== undefined ? prec : Math.max(Math.floor(Math.log10(Math.abs(x))) + 5, 5);
  return String(parseFloat(x.toPrecision(Math.min(Math.max(sig, 1), 21))));
};
const parseNum = s => {
  s = s.trim();
  if (/^[-+]?inf(inity)?$/i.test(s)) return s[0] === '-' ? -Infinity : Infinity;
  if (!/^[-+]?(\d+\.?\d*|\.\d+)([eE][-+]?\d+)?$/.test(s)) return NaN;
  return Number(s);
};
const mkRe = (pat, extra, nm) => { try { return new RegExp(pat, extra); } catch (e) { throw Error(nm + ': invalid regular expression'); } };
const strtokF = a => {
  const s = sarg(a, 0, 'strtok'), d = a[1] ? sarg(a, 1, 'strtok') : ' \t\n\v\f\r';
  let i = 0; while (i < s.length && d.includes(s[i])) i++;
  let j = i; while (j < s.length && !d.includes(s[j])) j++;
  return [STR(s.slice(i, j)), STR(s.slice(j))];
};
const sizeOld = F.size, isemptyOld = F.isempty, fliplrOld = F.fliplr;
Object.assign(F, {
  strrep: a => { const s = sarg(a, 0, 'strrep'), o = sarg(a, 1, 'strrep'), n = sarg(a, 2, 'strrep'); return STR(o ? s.split(o).join(n) : s); },
  strtrim: a => STR(sarg(a, 0, 'strtrim').trim()),
  strfind: a => { const s = sarg(a, 0, 'strfind'), q = sarg(a, 1, 'strfind'), r = []; if (q) for (let i = s.indexOf(q); i >= 0; i = s.indexOf(q, i + 1)) r.push(i + 1); return r.length ? M(1, r.length, r) : M(0, 0, []); },
  strcmp: a => BOOL(isStr(a[0]) && isStr(a[1]) && a[0].str === a[1].str),
  strcmpi: a => BOOL(isStr(a[0]) && isStr(a[1]) && a[0].str.toLowerCase() === a[1].str.toLowerCase()),
  strncmp: a => { const n = num(a[2], 'strncmp'); return BOOL(isStr(a[0]) && isStr(a[1]) && a[0].str.slice(0, n) === a[1].str.slice(0, n)); },
  strncmpi: a => { const n = num(a[2], 'strncmpi'); return BOOL(isStr(a[0]) && isStr(a[1]) && a[0].str.slice(0, n).toLowerCase() === a[1].str.slice(0, n).toLowerCase()); },
  startsWith: a => BOOL(sarg(a, 0, 'startsWith').startsWith(sarg(a, 1, 'startsWith'))),
  endsWith: a => BOOL(sarg(a, 0, 'endsWith').endsWith(sarg(a, 1, 'endsWith'))),
  contains: a => BOOL(sarg(a, 0, 'contains').includes(sarg(a, 1, 'contains'))),
  strrev: a => STR([...sarg(a, 0, 'strrev')].reverse().join('')),
  blanks: a => STR(' '.repeat(Math.max(0, num(a[0], 'blanks')))),
  substr: a => STR(sarg(a, 0, 'substr').substr(num(a[1], 'substr') - 1, a[2] ? num(a[2], 'substr') : undefined)),
  part: a => { const s = sarg(a, 0, 'part'); return STR(a[1].d.map(i => s[i - 1] === undefined ? ' ' : s[i - 1]).join('')); },
  toupper: a => STR(sarg(a, 0, 'toupper').toUpperCase()), tolower: a => STR(sarg(a, 0, 'tolower').toLowerCase()),
  ischar: a => BOOL(isStr(a[0])), isstring: a => BOOL(isStr(a[0])),
  isnumeric: a => BOOL(!isStr(a[0]) && !a[0].fn && !a[0].b),
  islogical: a => BOOL(!!a[0].b), is_function_handle: a => BOOL(!!a[0].fn),
  isspace: charTest(c => /\s/.test(c)), isdigit: charTest(c => /[0-9]/.test(c)), isletter: charTest(c => /[A-Za-z]/.test(c)),
  isupper: charTest(c => /[A-Z]/.test(c)), islower: charTest(c => /[a-z]/.test(c)),
  double: a => isStr(a[0]) ? strM(a[0]) : a[0], ascii: a => strM(a[0]),
  char: a => STR(a.map(v => isStr(v) ? v.str : v.d.map(c => String.fromCharCode(c)).join('')).join('')),
  num2str: a => {
    const x = a[0]; if (isStr(x)) return x;
    if (x.fn) throw Error('num2str: numeric argument expected');
    if (a[1] && isStr(a[1])) return STR(sprintfJS(a[1].str, [x]));
    const prec = a[1] ? num(a[1], 'num2str') : undefined;
    return STR(rowsOf(x).map(r => r.map(v => n2s(v, prec)).join('  ')).join('\n'));
  },
  int2str: a => STR(rowsOf(a[0]).map(r => r.map(v => String(Math.round(v))).join('  ')).join('\n')),
  mat2str: a => {
    const x = a[0]; if (isStr(x)) return STR('"' + x.str + '"');
    const f = v => x.b ? (v ? 'true' : 'false') : String(parseFloat(Number(v).toPrecision(15)));
    if (isS(x)) return STR(f(x.d[0]));
    return STR('[' + rowsOf(x).map(r => r.map(f).join(' ')).join(';') + ']');
  },
  str2double: a => isStr(a[0]) ? S(parseNum(a[0].str)) : (a[0].fn ? S(NaN) : a[0]),
  str2num: a => { try { const v = evaluate(sarg(a, 0, 'str2num')); return v === null ? M(0, 0, []) : v; } catch (e) { return M(0, 0, []); } },
  dec2bin: a => { const n = num(a[0], 'dec2bin'); return STR(Math.trunc(n).toString(2).padStart(a[1] ? num(a[1], 'dec2bin') : 0, '0')); },
  dec2hex: a => { const n = num(a[0], 'dec2hex'); return STR(Math.trunc(n).toString(16).toUpperCase().padStart(a[1] ? num(a[1], 'dec2hex') : 0, '0')); },
  bin2dec: a => S(parseInt(sarg(a, 0, 'bin2dec'), 2)), hex2dec: a => S(parseInt(sarg(a, 0, 'hex2dec'), 16)),
  regexprep: a => {
    const opts = a.slice(3).map(v => isStr(v) ? v.str : ''), flags = (opts.includes('once') ? '' : 'g') + (opts.includes('ignorecase') ? 'i' : '');
    return STR(sarg(a, 0, 'regexprep').replace(mkRe(sarg(a, 1, 'regexprep'), flags, 'regexprep'), sarg(a, 2, 'regexprep')));
  },
  regexp: a => {
    const s = sarg(a, 0, 'regexp'), opt = a[2] && isStr(a[2]) ? a[2].str : 'start', ic = a.slice(3).some(v => isStr(v) && v.str === 'ignorecase');
    const ms = [...s.matchAll(mkRe(sarg(a, 1, 'regexp'), 'g' + (ic ? 'i' : ''), 'regexp'))];
    if (opt === 'match') return STR(ms.length ? ms[0][0] : '');
    if (opt === 'tokens') return STR(ms.length && ms[0][1] !== undefined ? ms[0][1] : '');
    if (opt === 'count') return S(ms.length);
    const ix = ms.map(m => m.index + (opt === 'end' ? m[0].length : 1));
    return ix.length ? M(1, ix.length, ix) : M(0, 0, []);
  },
  strtok: a => strtokF(a)[0],
  numel: a => isStr(a[0]) ? S(a[0].str.length) : S(a[0].d.length),
  isempty: a => isStr(a[0]) ? BOOL(a[0].str.length === 0) : isemptyOld(a),
  size: a => {
    if (!isStr(a[0])) return sizeOld(a);
    const n = a[0].str.length; if (a[1]) return S((isStr(a[1]) ? (a[1].str === 'r' ? 1 : 2) : num(a[1], 'size')) === 1 ? 1 : n);
    return M(1, 2, [1, n]);
  },
  fliplr: a => isStr(a[0]) ? F.strrev(a) : fliplrOld(a),
  time: () => S(Date.now() / 1000),
  clock: () => { const d = new Date(); return M(1, 6, [d.getFullYear(), d.getMonth() + 1, d.getDate(), d.getHours(), d.getMinutes(), d.getSeconds() + d.getMilliseconds() / 1000]); },
  date: () => { const d = new Date(); return STR(d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')); }
});
F.flipstr = F.strrev; F.strindex = F.strfind; F.strncmp = F.strncmp;
Object.assign(FM, {
  strtok: a => strtokF(a),
  size: a => isStr(a[0]) ? [S(1), S(a[0].str.length)] : FM.size_old(a)
});

