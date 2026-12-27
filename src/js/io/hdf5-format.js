/* HDF5 file format, reader and writer without any library: window.nlH5 = {read(bytes) -> root, write(root) -> bytes, T}
   A group is {k:'g', L:Map(name -> {t:'h', n:node} | {t:'s', p:path} | {t:'x', f:file, p:path}), A:Map(name -> {type, dims, data})};
   a dataset {k:'d', type, dims, max, chunk, gz, data, A}; a named type {k:'t', type, A}. dims are in file (C) order, data in row-major order. */
(function () {
  const dec = new TextDecoder(), enc = new TextEncoder();
  const T = {
    int: (size, signed, be) => ({ c: 0, size, signed: !!signed, be: !!be }), float: (size, be) => ({ c: 1, size, be: !!be }), str: n => ({ c: 3, size: n, pad: 1, cs: 1 }), vstr: () => ({ c: 9, size: 16, str: true, pad: 0, cs: 1, base: { c: 0, size: 1 } }), ref: () => ({ c: 7, size: 8, rt: 0 }),
    comp: m => { let o = 0; const l = m.map(([n, t]) => { const r = { n, o, t }; o += t.size; return r; }); return { c: 6, size: o, m: l }; }, enum: (base, names, vals) => ({ c: 8, size: base.size, base, names, vals }), vlen: base => ({ c: 9, size: 16, base }), arr: (dims, base) => ({ c: 10, size: dims.reduce((a, b) => a * b, 1) * base.size, dims, base })
  };
  const has = (t, f) => f(t) || (t.base ? has(t.base, f) : t.m ? t.m.some(q => has(q.t, f)) : false);

  const even = x => { const f = Math.floor(x), d = x - f; return d > 0.5 || (d === 0.5 && f % 2) ? f + 1 : f; }, toHalf = x => { /* nearest number with 16 bits */
    const s = x < 0 || Object.is(x, -0) ? 0x8000 : 0; x = Math.abs(x); if (x !== x) return 0x7E00; if (x >= 65520) return s | 0x7C00; if (x < 2 ** -14) return s | even(x * 2 ** 24); const e = Math.floor(Math.log2(x)); return s + ((e + 15) << 10) + even((x / 2 ** e - 1) * 1024); };

  /* ---- reading ---- */
  function read(b) {
    const dv = new DataView(b.buffer, b.byteOffset, b.byteLength); let O = 8, Le = 8, base = 0, sb = -1;
    for (let p = 0; p + 8 <= b.length; p = p ? p * 2 : 512) if (b[p] === 0x89 && b[p + 1] === 0x48 && b[p + 2] === 0x44 && b[p + 3] === 0x46) { sb = p; break; }
    if (sb < 0) throw Error('not an HDF5 file.');
    const u = (p, n) => { let v = 0; for (let i = n - 1; i >= 0; i--) v = v * 256 + b[p + i]; return v; };
    const off = p => { for (let i = 0; i < O; i++) if (b[p + i] !== 255) return u(p, O) + base; return -1; }, len = p => u(p, Le), sig = (p, s) => { for (let i = 0; i < 4; i++) if (b[p + i] !== s.charCodeAt(i)) throw Error('damaged HDF5 file (' + s + ' expected at ' + p + ').'); }, zs = p => { let e = p; while (b[e]) e++; return [dec.decode(b.subarray(p, e)), e + 1]; };
    const pad8 = n => (n + 7) & ~7, log2 = x => Math.round(Math.log2(x));
    let root; const ver = b[sb + 8];
    if (ver < 2) { O = b[sb + 13]; Le = b[sb + 14]; let p = sb + 24 + (ver ? 4 : 0); base = u(p, O); p += 4 * O; root = off(p + O); } else { O = b[sb + 9]; Le = b[sb + 10]; base = u(sb + 12, O); root = off(sb + 12 + 3 * O); }
    const heaps = new Map(), nodes = new Map();
    function gobj(a, ix) { let h = heaps.get(a); if (!h) { sig(a, 'GCOL'); h = new Map(); const n = len(a + 8); let p = a + 8 + Le; while (p + 8 + Le <= a + n) { const i = u(p, 2), s = len(p + 8); if (!i) break; h.set(i, [p + 8 + Le, s]); p += 8 + Le + pad8(s); } heaps.set(a, h); } const r = h.get(ix); return r ? b.subarray(r[0], r[0] + r[1]) : new Uint8Array(0); }
    function dtype(p) { /* [type, end] */
      const cv = b[p], c = cv & 15, v = cv >> 4, f = u(p + 1, 3), size = u(p + 4, 4); let q = p + 8;
      if (c === 0) return [{ c, size, be: !!(f & 1), signed: !!(f & 8) }, q + 4]; if (c === 1) return [{ c, size, be: !!(f & 1) }, q + 12]; if (c === 2) return [{ c, size }, q + 2];
      if (c === 3) return [{ c, size, pad: f & 15, cs: f >> 4 & 15 }, q]; if (c === 4) return [{ c, size, be: !!(f & 1) }, q + 4]; if (c === 5) return [{ c, size, tag: zs(q)[0] }, q + (f & 255)]; if (c === 7) return [{ c, size, rt: f & 15 }, q];
      const nmz = q0 => { const [s, e] = zs(q0); return [s, v < 3 ? q0 + pad8(e - q0) : e]; };
      if (c === 6) { const m = [], os = v < 3 ? 4 : size < 256 ? 1 : size < 65536 ? 2 : size < 2 ** 24 ? 3 : 4; for (let i = 0; i < (f & 65535); i++) { let n, dm = null; [n, q] = nmz(q); const o = u(q, os); q += os; if (v === 1) { const r = b[q]; dm = Array.from({ length: r }, (_, k) => u(q + 12 + 4 * k, 4)); q += 28; } let t; [t, q] = dtype(q); if (dm && dm.length) t = T.arr(dm, t); m.push({ n, o, t }); } return [{ c, size, m }, q]; }
      if (c === 8) { let t; [t, q] = dtype(q); const n = f & 65535, names = [], vals = []; for (let i = 0; i < n; i++) { let s; [s, q] = nmz(q); names.push(s); } for (let i = 0; i < n; i++) { vals.push(value(t, b, q)); q += t.size; } return [{ c, size, base: t, names, vals }, q]; }
      if (c === 9) { const [t, e] = dtype(q); return [{ c, size, str: (f & 15) === 1, pad: f >> 4 & 15, cs: f >> 8 & 15, base: t }, e]; }
      if (c === 10) { const r = b[q]; q += v < 3 ? 4 : 1; const dims = Array.from({ length: r }, (_, k) => u(q + 4 * k, 4)); q += 4 * r * (v < 3 ? 2 : 1); const [t, e] = dtype(q); return [{ c, size, dims, base: t }, e]; }
      throw Error('unknown HDF5 type class ' + c + '.');
    }
    function space(p) { const v = b[p], r = b[p + 1], f = b[p + 2]; let q = p + (v === 1 ? 8 : 4); if (v > 1 && b[p + 3] === 2) return { dims: null }; const g = () => { const l = []; for (let i = 0; i < r; i++, q += Le) l.push(b[q + Le - 1] === 255 && b[q] === 255 ? Infinity : len(q)); return l; }, dims = g(); return { dims, max: f & 1 ? g() : dims.slice() }; }
    function num(t, y, p) { const w = new DataView(y.buffer, y.byteOffset + p, t.size), l = !t.be; if (t.c === 1) return t.size === 8 ? w.getFloat64(0, l) : t.size === 4 ? w.getFloat32(0, l) : t.size === 2 ? half(w.getUint16(0, l)) : NaN; if (t.size === 8) { const z = t.signed ? w.getBigInt64(0, l) : w.getBigUint64(0, l); return Number(z); } return t.size === 1 ? (t.signed ? w.getInt8(0) : w.getUint8(0)) : t.size === 2 ? (t.signed ? w.getInt16(0, l) : w.getUint16(0, l)) : t.size === 4 ? (t.signed ? w.getInt32(0, l) : w.getUint32(0, l)) : NaN; }
    const half = h => { const s = h >> 15 ? -1 : 1, e = h >> 10 & 31, f = h & 1023; return e === 31 ? (f ? NaN : s * Infinity) : e ? s * 2 ** (e - 15) * (1 + f / 1024) : s * 2 ** -14 * f / 1024; };
    function value(t, y, p) {
      switch (t.c) {
        case 0: case 1: case 4: return num(t, y, p);
        case 3: { let e = p + t.size; if (t.pad === 2) while (e > p && y[e - 1] === 32) e--; else { const z = y.subarray(p, e).indexOf(0); if (z >= 0) e = p + z; } return dec.decode(y.subarray(p, e)); }
        case 6: { const o = {}; t.m.forEach(q => { o[q.n] = value(q.t, y, p + q.o); }); return o; }
        case 7: { if (t.rt) return { region: y.slice(p, p + t.size) }; let a = 0; for (let i = O - 1; i >= 0; i--) a = a * 256 + y[p + i]; return { ref: a ? a + base : 0 }; }
        case 8: return num(t.base, y, p);
        case 9: { const n = new DataView(y.buffer, y.byteOffset + p, 4).getUint32(0, true); let a = 0, z = true; for (let i = O - 1; i >= 0; i--) { a = a * 256 + y[p + 4 + i]; if (y[p + 4 + i] !== 255) z = false; } const ix = new DataView(y.buffer, y.byteOffset + p + 4 + O, 4).getUint32(0, true), h = a && !z ? gobj(a + base, ix) : new Uint8Array(0); if (t.str) { const k = h.subarray(0, n), e = k.indexOf(0); return dec.decode(e < 0 ? k : k.subarray(0, e)); } return Array.from({ length: n }, (_, i) => value(t.base, h, i * t.base.size)); }
        case 10: { const n = t.size / t.base.size; return Array.from({ length: n }, (_, i) => value(t.base, y, p + i * t.base.size)); }
        default: return y.slice(p, p + t.size);
      }
    }
    function values(t, y, n) {
      if (t.c === 1 && t.size === 8 && !t.be) return new Float64Array(y.slice(0, n * 8).buffer); if (t.c <= 1 && !(t.c === 0 && t.size === 8)) { const r = new Float64Array(n); for (let i = 0; i < n; i++) r[i] = num(t, y, i * t.size); return r; }
      const r = Array(n); for (let i = 0; i < n; i++) r[i] = value(t, y, i * t.size); return r;
    }
    function messages(a) { /* [{t, p, n, fl}] */
      const M = [], more = [];
      if (b[a] === 0x4f && b[a + 1] === 0x48) {
        sig(a, 'OHDR'); const f = b[a + 5]; let p = a + 6; if (f & 32) p += 16; if (f & 16) p += 4; const w = 1 << (f & 3), n = u(p, w); p += w;
        const run = (q, e) => { while (q + 4 + (f & 4 ? 2 : 0) <= e) { const t = b[q], s = u(q + 1, 2), fl = b[q + 3]; q += 4 + (f & 4 ? 2 : 0); if (t === 16) more.push([off(q), len(q + O)]); else M.push({ t, p: q, n: s, fl }); q += s; } };
        run(p, p + n); while (more.length) { const [c, l] = more.shift(); sig(c, 'OCHK'); run(c + 4, c + l - 4); }
      } else {
        let left = u(a + 2, 2); const run = (q, e) => { while (q + 8 <= e && left > 0) { const t = u(q, 2), s = u(q + 2, 2), fl = b[q + 4]; q += 8; left--; if (t === 16) more.push([off(q), len(q + O)]); else M.push({ t, p: q, n: s, fl }); q += s; } };
        run(a + 16, a + 16 + u(a + 8, 4)); while (more.length) { const [c, l] = more.shift(); run(c, c + l); }
      }
      return M;
    }
    const committed = (p, t) => { const v = b[p], q = v === 1 ? p + 8 : p + 2; if (v === 3 && b[p + 1] === 1) throw Error('shared HDF5 messages are not supported.'); const m = messages(off(q)).find(x => x.t === t); return m.fl & 2 ? committed(m.p, t) : m.p; };
    const real = m => (m.fl & 2 ? committed(m.p, m.t) : m.p);
    function attr(p) { const v = b[p], f = b[p + 1], ns = u(p + 2, 2), ts = u(p + 4, 2), ss = u(p + 6, 2), al = v === 1 ? pad8 : x => x; let q = p + 8 + (v === 3 ? 1 : 0); const name = zs(q)[0]; q += al(ns); const t = dtype(v > 1 && f & 1 ? committed(q, 3) : q)[0]; q += al(ts); const s = space(v > 1 && f & 2 ? committed(q, 1) : q); q += al(ss); const n = s.dims ? s.dims.reduce((x, y) => x * y, 1) : 0; return [name, { type: t, dims: s.dims, data: values(t, b.subarray(q), n) }]; }
    function link(p) { const f = b[p + 1]; let q = p + 2, t = 0; if (f & 8) t = b[q++]; if (f & 4) q += 8; if (f & 16) q++; const w = 1 << (f & 3), n = u(q, w); q += w; const name = dec.decode(b.subarray(q, q + n)); q += n; if (t === 0) return [name, { t: 'h', a: off(q) }]; const l = u(q, 2); q += 2; if (t === 1) return [name, { t: 's', p: dec.decode(b.subarray(q, q + l)) }]; const [fl, e] = zs(q + 1); return [name, { t: 'x', f: fl, p: zs(e)[0] }]; }
    function fheap(a) { /* reads the objects of a fractal heap by their id */
      sig(a, 'FRHP'); let p = a + 5; const fil = u(p + 2, 2); p += 9 + Le + O + Le + O + 8 * Le; const width = u(p, 2), st = len(p + 2), mxd = len(p + 2 + Le), bits = u(p + 2 + 2 * Le, 2); p += 6 + 2 * Le; const rootA = off(p), rows = u(p + O, 2), ob = Math.ceil(bits / 8); if (fil) throw Error('compressed HDF5 group tables are not supported.');
      const rs = r => (r < 2 ? st : st * 2 ** (r - 1)), dr = log2(mxd) - log2(st) + 2;
      const find = (blk, nrow, o) => { if (!nrow) return blk + o; let q = blk + 5 + O + ob, at = 0; for (let r = 0; r < nrow; r++) for (let c = 0; c < width; c++) { const s = rs(r); if (o < at + s) { const ch = off(q); return r < dr ? ch + (o - at) : find(ch, log2(s) - log2(st * width) + 1, o - at); } at += s; q += O; } throw Error('damaged HDF5 heap.'); };
      return q => { const k = b[q] >> 4 & 3; if (k === 2) return q + 1; if (k === 1) { const t2 = off(q + 1); return t2; } return find(rootA, rows, u(q + 1, ob)); };
    }
    function btree2(a, f) { /* calls f(record position) */
      sig(a, 'BTHD'); const ns = u(a + 6, 4), rs = u(a + 10, 2), depth = u(a + 12, 2), ro = off(a + 16), nr = u(a + 16 + O, 2); if (ro < 0) return; const by = n => Math.max(1, Math.ceil((Math.floor(Math.log2(Math.max(n, 1))) + 1) / 8)), mx = [Math.floor((ns - 10) / rs)], tot = [mx[0]], w0 = by(mx[0]);
      const cw = []; for (let d = 1; d <= depth; d++) { const tw = d > 1 ? by(tot[d - 1]) : 0; cw[d] = [w0, tw]; mx[d] = Math.floor((ns - 10 - O - w0 - tw) / (rs + O + w0 + tw)); tot[d] = (mx[d] + 1) * tot[d - 1] + mx[d]; }
      const go = (p, d, n) => { sig(p, d ? 'BTIN' : 'BTLF'); const r0 = p + 6; if (!d) { for (let i = 0; i < n; i++) f(r0 + i * rs); return; } let q = r0 + n * rs; const [w, tw] = cw[d]; for (let i = 0; i <= n; i++) { go(off(q), d - 1, u(q + O, w)); q += O + w + tw; if (i < n) f(r0 + i * rs); } }; go(ro, depth, nr);
    }
    function group(M) {
      const L = new Map(), st = M.find(m => m.t === 0x11);
      if (st) {
        const hp = off(st.p + O); sig(hp, 'HEAP'); const ha = off(hp + 8 + 2 * Le);
        const go = a => { sig(a, 'TREE'); const lv = b[a + 5], n = u(a + 6, 2); let q = a + 8 + 2 * O + Le; for (let i = 0; i < n; i++, q += O + Le) { const c = off(q); if (lv) { go(c); continue; } sig(c, 'SNOD'); const k = u(c + 6, 2); for (let j = 0, e = c + 8; j < k; j++, e += 2 * O + 24) { const nm = zs(ha + u(e, O))[0]; L.set(nm, u(e + 2 * O, 4) === 2 ? { t: 's', p: zs(ha + u(e + 2 * O + 8, 4))[0] } : { t: 'h', a: off(e + O) }); } } };
        if (off(st.p) >= 0) go(off(st.p));
      }
      M.filter(m => m.t === 6).forEach(m => { const [n, l] = link(m.p); L.set(n, l); });
      const li = M.find(m => m.t === 2); if (li) { let q = li.p + 2 + (b[li.p + 1] & 1 ? 8 : 0); const h = off(q), t = off(q + O); if (h >= 0 && t >= 0) { const g = fheap(h); btree2(t, r => { const [n, l] = link(g(r + 4)); L.set(n, l); }); } }
      return L;
    }
    const unshuffle = (y, s) => { const n = Math.floor(y.length / s), r = new Uint8Array(y.length); for (let j = 0; j < s; j++) for (let i = 0; i < n; i++) r[i * s + j] = y[j * n + i]; r.set(y.subarray(n * s), n * s); return r; };
    function filters(m) { if (!m) return []; const p = real(m), v = b[p], n = b[p + 1], r = []; let q = p + (v === 1 ? 8 : 2); for (let i = 0; i < n; i++) { const id = u(q, 2); q += 2; let nl = 0; if (v === 1 || id >= 256) { nl = u(q, 2); q += 2; } const nv = u(q + 2, 2); q += 4 + (v === 1 ? pad8(nl) : nl); const vals = Array.from({ length: nv }, (_, k) => u(q + 4 * k, 4)); q += 4 * nv + (v === 1 && nv % 2 ? 4 : 0); r.push({ id, vals }); } return r; }
    function unlzf(y, n) { const o = new Uint8Array(n); let p = 0, q = 0; while (p < y.length) { const c = y[p++]; if (c < 32) { o.set(y.subarray(p, p + c + 1), q); p += c + 1; q += c + 1; } else { let l = c >> 5; if (l === 7) l += y[p++]; let z = q - ((c & 31) << 8) - y[p++] - 1; for (l += 2; l > 0; l--) o[q++] = o[z++]; } } return o; }
    function unscale(y, v) { /* scale-offset filter: packed differences from the minimum, high bits first */
      const [ty, D, n, cl, size, sg, be, fa] = v, bits = u32(y, 0), o = new Uint8Array(n * size), w = new DataView(o.buffer), full = bits >= size * 8, LE = !be, F1 = new DataView(new ArrayBuffer(8)); if (full) { o.set(y.subarray(21, 21 + n * size)); return o; } for (let k = 0; k < 2 && 8 + k < v.length; k++) F1.setUint32(4 * k, v[8 + k], true);
      const mn = new DataView(y.buffer, y.byteOffset + 5, 8), min = mn.getBigInt64(0, true), fmin = size === 4 ? mn.getFloat32(0, true) : mn.getFloat64(0, true), none = (1n << BigInt(bits)) - 1n; let p = 21 * 8;
      for (let i = 0; i < n; i++) { let x = 0n; for (let k = 0; k < bits; k++, p++) x = x << 1n | BigInt(y[p >> 3] >> (7 - (p & 7)) & 1); const at = i * size;
        if (fa && bits && x === none) { for (let k = 0; k < size; k++) o[at + k] = F1.getUint8(LE ? k : size - 1 - k); continue; } if (cl === 1) { const f = Number(x) / 10 ** (D | 0) + fmin; if (size === 4) w.setFloat32(at, f, LE); else w.setFloat64(at, f, LE); continue; }
        let z = BigInt.asUintN(64, x + min); for (let k = 0; k < size; k++, z >>= 8n) o[at + (LE ? k : size - 1 - k)] = Number(z & 255n); } void ty; void sg; return o; }
    const u32 = (y, p) => (y[p] | y[p + 1] << 8 | y[p + 2] << 16 | y[p + 3] << 24) >>> 0;
    function unfilter(y, F0, mask, es) { for (let i = F0.length - 1; i >= 0; i--) { if (mask & 1 << i) continue; const { id, vals } = F0[i]; if (id === 1) y = window.nlBytes.inflate(y.subarray(2)); else if (id === 2) y = unshuffle(y, vals[0] || es); else if (id === 3) y = y.subarray(0, y.length - 4); else if (id === 32000) y = unlzf(y, vals[2]); else if (id === 6) y = unscale(y, vals); else throw Error('HDF5 filter ' + ({ 4: 'szip', 5: 'nbit', 32001: 'blosc', 32004: 'lz4', 32015: 'zstd' }[id] || id) + ' is not supported.'); } return y; }
    function dataset(M) {
      const sm = M.find(m => m.t === 1), s = space(real(sm)), t = dtype(real(M.find(m => m.t === 3)))[0], l = M.find(m => m.t === 8), F0 = filters(M.find(m => m.t === 11)), n = s.dims ? s.dims.reduce((x, y) => x * y, 1) : 0, nb = n * t.size; let p = l.p, chunk = null; const v = b[p], out = { type: t, dims: s.dims, max: s.max, gz: F0.some(f => f.id === 1) };
      let raw = null; const fill = () => { const f = M.find(m => m.t === 5), r = new Uint8Array(nb); if (f) { const q = real(f), ve = b[q]; let vs = 0, at = 0; if (ve < 3) { if (ve === 1 || b[q + 3]) { vs = u(q + 4, 4); at = q + 8; } } else if (b[q + 1] & 32) { vs = u(q + 2, 4); at = q + 6; } if (vs === t.size) for (let i = 0; i < nb; i += vs) r.set(b.subarray(at, at + vs), i); } return r; };
      const put = (at, y) => { /* one chunk at the element offsets at */ const D = s.dims, R = D.length, es = t.size, run = Math.min(chunk[R - 1], D[R - 1] - at[R - 1]); if (run <= 0) return; const ix = Array(R).fill(0); for (;;) { let a = 0, c = 0, ok = true; for (let k = 0; k < R; k++) { const g = at[k] + ix[k]; if (g >= D[k]) ok = false; a = a * D[k] + g; c = c * chunk[k] + ix[k]; } if (ok) raw.set(y.subarray(c * es, (c + run) * es), a * es); let k = R - 2; for (; k >= 0; k--) { if (++ix[k] < chunk[k]) break; ix[k] = 0; } if (k < 0) break; } };
      try { load(); out.data = values(t, raw, n); } catch (e) { out.err = e; } out.chunk = chunk; return out; /* a dataset that cannot be read must not block the others */
      function load() {
      if (!s.dims) raw = new Uint8Array(0);
      else if (v < 3) { const r = b[p + 1], c = b[p + 2]; let q = p + 8; const a = c ? off(q) : -1; if (c) q += O; const d = Array.from({ length: r }, (_, k) => u(q + 4 * k, 4)); q += 4 * r; if (c === 0) raw = b.slice(q + 4, q + 4 + nb); else if (c === 1) raw = a < 0 ? fill() : b.slice(a, a + nb); else { chunk = d.slice(0, -1); raw = fill(); if (a >= 0) tree1(a); } }
      else {
        const c = b[p + 1]; if (c === 0) raw = b.slice(p + 4, p + 4 + nb); else if (c === 1) { const a = off(p + 2); raw = a < 0 ? fill() : b.slice(a, a + nb); }
        else if (c === 2 && v === 3) { const r = b[p + 2], a = off(p + 3); chunk = Array.from({ length: r - 1 }, (_, k) => u(p + 3 + O + 4 * k, 4)); raw = fill(); if (a >= 0) tree1(a); }
        else if (c === 2) chunks4(); else throw Error('virtual HDF5 datasets are not supported.');
      }
      }
      function tree1(a) { sig(a, 'TREE'); const R = chunk.length, lv = b[a + 5], k = u(a + 6, 2), ks = 8 + 8 * (R + 1); let q = a + 8 + 2 * O; for (let i = 0; i < k; i++, q += ks + O) { const c = off(q + ks); if (lv) tree1(c); else put(Array.from({ length: R }, (_, j) => u(q + 8 + 8 * j, 8)), unfilter(b.subarray(c, c + u(q, 4)), F0, u(q + 4, 4), t.size)); } }
      function chunks4() {
        const f = b[p + 2], r = b[p + 3], w = b[p + 4]; let q = p + 5; chunk = Array.from({ length: r - 1 }, (_, k) => u(q + w * k, w)); q += w * r; const kind = b[q++], R = chunk.length, cb = chunk.reduce((x, y) => x * y, t.size), grid = s.dims.map((d, k) => Math.ceil(d / chunk[k])), total = grid.reduce((x, y) => x * y, 1); raw = fill();
        const mg = s.max.map((d, k) => (d === Infinity ? Infinity : Math.ceil(d / chunk[k]))), one = (i, a, sz, mask) => { if (a < 0) return; const G = kind === 4 ? ord4(i) : null, at = Array(R); if (G) for (let k = 0; k < R; k++) at[k] = G[k] * chunk[k]; else for (let k = R - 1; k >= 0; k--) { const gk = kind === 3 && mg[k] !== Infinity ? mg[k] : grid[k]; at[k] = i % gk * chunk[k]; i = Math.floor(i / gk); } if (at.some((x, k) => x >= s.dims[k])) return; put(at, sz === undefined ? b.subarray(a, a + cb) : unfilter(b.subarray(a, a + sz), F0, mask, t.size)); };
        const ud = mg.indexOf(Infinity), ord4 = i => { const o = [ud, ...mg.map((_, k) => k).filter(k => k !== ud)], G = Array(R); for (let j = R - 1; j > 0; j--) { const k = o[j]; G[k] = i % mg[k]; i = Math.floor(i / mg[k]); } G[ud] = i; return G; };
        const ent = (q0, es) => (F0.length ? [off(q0), u(q0 + O, es - O - 4), u(q0 + es - 4, 4)] : [off(q0)]);
        if (kind === 1) { if (f & 2) { const z = len(q), mk = u(q + Le, 4); one(0, off(q + Le + 4), z, mk); } else one(0, off(q)); }
        else if (kind === 2) { const a = off(q); if (a >= 0) for (let i = 0; i < total; i++) one(i, a + i * cb); }
        else if (kind === 3) { const a = off(q + 1); if (a < 0) return; sig(a, 'FAHD'); const es = b[a + 6], pb = b[a + 7], n2 = len(a + 8), db = off(a + 8 + Le); if (db < 0) return; sig(db, 'FADB'); let e = db + 6 + O; const pn = 2 ** pb; if (n2 > pn) { const np = Math.ceil(n2 / pn), bm = e; e += Math.ceil(np / 8) + 4; for (let g = 0; g < np; g++) { const c = Math.min(pn, n2 - g * pn); if (b[bm + (g >> 3)] & 128 >> (g & 7)) for (let i = 0; i < c; i++) one(g * pn + i, ...ent(e + i * es, es)); e += pn * es + 4; } } else for (let i = 0; i < n2; i++) one(i, ...ent(e + i * es, es)); }
        else if (kind === 4) {
          const a = off(q + 5); if (a < 0) return; sig(a, 'EAHD'); const es = b[a + 6], mb = b[a + 7], ie = b[a + 8], dm = b[a + 9], sp = b[a + 10], pb = b[a + 11], ib = off(a + 12 + 6 * Le), hi = len(a + 12 + 4 * Le); if (ib < 0) return; sig(ib, 'EAIB'); let e = ib + 6 + O, i = 0; const ob = Math.ceil(mb / 8), pn = 2 ** pb;
          for (let k = 0; k < ie; k++, i++, e += es) if (i < hi) one(i, ...ent(e, es)); const ns = 1 + mb - log2(dm), nd = s0 => 2 ** (s0 >> 1), ne = s0 => 2 ** (s0 + 1 >> 1) * dm, inI = 2 * log2(sp);
          const block = (d, cnt, bits) => { if (d >= 0) { sig(d, 'EADB'); let z = d + 6 + O + ob; if (cnt > pn) { z += 4; for (let g = 0; g < cnt / pn; g++) { if (!bits || bits(g)) for (let k = 0; k < pn; k++) one(i + g * pn + k, ...ent(z + k * es, es)); z += pn * es + 4; } } else for (let k = 0; k < cnt; k++) if (i + k < hi) one(i + k, ...ent(z + k * es, es)); } i += cnt; };
          for (let s0 = 0; s0 < Math.min(inI, ns); s0++) for (let k = 0; k < nd(s0); k++, e += O) block(off(e), ne(s0));
          for (let s0 = inI; s0 < ns && i < hi; s0++, e += O) { const sa = off(e); if (sa < 0) { i += nd(s0) * ne(s0); continue; } sig(sa, 'EASB'); let z = sa + 6 + O + ob; const pg = ne(s0) > pn ? ne(s0) / pn : 0, by = Math.ceil(pg / 8), bm = z; z += by * nd(s0); for (let k = 0; k < nd(s0); k++, z += O) block(off(z), ne(s0), pg ? g => b[bm + k * by + (g >> 3)] & 128 >> (g & 7) : null); }
        } else if (kind === 5) { const a = off(q + 6); if (a < 0) return; const rs = u(a + 10, 2); btree2(a, r2 => { const c = off(r2), fz = F0.length ? rs - O - 4 - 8 * R : 0, z = r2 + O + (F0.length ? fz + 4 : 0), at = Array.from({ length: R }, (_, j) => u(z + 8 * j, 8) * chunk[j]); put(at, F0.length ? unfilter(b.subarray(c, c + u(r2 + O, fz)), F0, u(r2 + O + fz, 4), t.size) : b.subarray(c, c + cb)); }); }
        else throw Error('unknown HDF5 chunk index.');
      }
    }
    function node(a) {
      if (nodes.has(a)) return nodes.get(a); const M = messages(a), N = { k: 'g', A: new Map() }; nodes.set(a, N);
      if (M.some(m => m.t === 8)) { Object.assign(N, dataset(M), { k: 'd' }); if (N.err) Object.defineProperty(N, 'data', { enumerable: true, configurable: true, get() { throw N.err; }, set(v) { delete N.err; Object.defineProperty(N, 'data', { value: v, writable: true, enumerable: true, configurable: true }); } }); } else if (M.some(m => m.t === 3) && !M.some(m => m.t === 2 || m.t === 0x11)) { N.k = 't'; N.type = dtype(M.find(m => m.t === 3).p)[0]; } else { N.L = group(M); N.L.forEach(l => { if (l.t === 'h') { l.n = node(l.a); delete l.a; } }); }
      M.filter(m => m.t === 12).forEach(m => { const [n, v] = attr(real(m)); N.A.set(n, v); });
      const ai = M.find(m => m.t === 0x15); if (ai) { const q = ai.p + 2 + (b[ai.p + 1] & 1 ? 2 : 0), h = off(q), t = off(q + O); if (h >= 0 && t >= 0) { const g = fheap(h); btree2(t, r => { const [n, v] = attr(g(r)); N.A.set(n, v); }); } }
      return N;
    }
    const R0 = node(root), fix = v => { if (v && typeof v === 'object' && !ArrayBuffer.isView(v)) { if (v.ref !== undefined && typeof v.ref === 'number') v.ref = v.ref ? node(v.ref) : null; else if (Array.isArray(v)) v.forEach(fix); else if (!v.k && !v.ref) Object.values(v).forEach(fix); } };
    for (let k = 0; k < 9; k++) { const all = [...nodes.values()].filter(N => !N.fx); if (!all.length) break; all.forEach(N => { N.fx = true; const go = q => { if (!q.err && q.type && has(q.type, t => t.c === 7) && Array.isArray(q.data)) q.data.forEach(fix); }; go(N); N.A.forEach(go); }); } nodes.forEach(N => { delete N.fx; });
    return R0;
  }

  /* ---- writing: superblock 2, object headers 2, compact links and attributes, contiguous data or a chunk tree ---- */
  function lookup3(k, n) { const rot = (x, s) => x << s | x >>> 32 - s; let a = 0xdeadbeef + n | 0, b = a, c = a, p = 0, l = n; const w = i => k[p + i] | k[p + i + 1] << 8 | k[p + i + 2] << 16 | k[p + i + 3] << 24;
    while (l > 12) { a = a + w(0) | 0; b = b + w(4) | 0; c = c + w(8) | 0; a = a - c | 0; a ^= rot(c, 4); c = c + b | 0; b = b - a | 0; b ^= rot(a, 6); a = a + c | 0; c = c - b | 0; c ^= rot(b, 8); b = b + a | 0; a = a - c | 0; a ^= rot(c, 16); c = c + b | 0; b = b - a | 0; b ^= rot(a, 19); a = a + c | 0; c = c - b | 0; c ^= rot(b, 4); b = b + a | 0; l -= 12; p += 12; }
    if (!l) return c >>> 0; const z = i => (i < l ? k[p + i] : 0), y = i => z(i) | z(i + 1) << 8 | z(i + 2) << 16 | z(i + 3) << 24; a = a + y(0) | 0; b = b + y(4) | 0; c = c + y(8) | 0;
    c ^= b; c = c - rot(b, 14) | 0; a ^= c; a = a - rot(c, 11) | 0; b ^= a; b = b - rot(a, 25) | 0; c ^= b; c = c - rot(b, 16) | 0; a ^= c; a = a - rot(c, 4) | 0; b ^= a; b = b - rot(a, 14) | 0; c ^= b; c = c - rot(b, 24) | 0; return c >>> 0; }
  const le = (v, n) => { const r = []; if (v < 0) { let z = BigInt.asUintN(64, BigInt(v)); for (let i = 0; i < n; i++) { r.push(Number(z & 255n)); z >>= 8n; } return r; } for (let i = 0; i < n; i++) { r.push(v % 256); v = Math.floor(v / 256); } return r; }, UN = Array(8).fill(255), p8 = l => { while (l.length % 8) l.push(0); return l; }, cz = s => [...enc.encode(s), 0];
  function tbytes(t) {
    const h = (v, f, s = t.size) => [t.c | v << 4, ...le(f, 3), ...le(s, 4)];
    switch (t.c) {
      case 0: return [...h(1, (t.be ? 1 : 0) | (t.signed ? 8 : 0)), 0, 0, ...le(t.size * 8, 2)]; case 4: return [...h(1, t.be ? 1 : 0), 0, 0, ...le(t.size * 8, 2)];
      case 1: { const [e, m, bi, sg] = t.size === 8 ? [11, 52, 1023, 63] : t.size === 4 ? [8, 23, 127, 31] : [5, 10, 15, 15]; return [...h(1, (t.be ? 1 : 0) | 0x20 | sg << 8), 0, 0, ...le(t.size * 8, 2), m, e, 0, m, ...le(bi, 4)]; }
      case 2: return [...h(1, 0), ...le(t.size * 8, 2)]; case 3: return h(1, t.pad | t.cs << 4); case 7: return h(1, t.rt || 0); case 5: { const g = p8(cz(t.tag || '')); return [...h(1, g.length), ...g]; }
      case 6: { const os = t.size < 256 ? 1 : t.size < 65536 ? 2 : t.size < 2 ** 24 ? 3 : 4; return [...h(3, t.m.length), ...t.m.flatMap(q => [...cz(q.n), ...le(q.o, os), ...tbytes(q.t)])]; }
      case 8: return [...h(3, t.names.length), ...tbytes(t.base), ...t.names.flatMap(cz), ...t.vals.flatMap(v => Array.from(ebytes(t.base, [v], null)))];
      case 9: return [...h(1, (t.str ? 1 : 0) | (t.pad || 0) << 4 | (t.cs || 0) << 8), ...tbytes(t.base)]; case 10: return [...h(3, 0), t.dims.length, ...t.dims.flatMap(d => le(d, 4)), ...tbytes(t.base)];
    } throw Error('this HDF5 type can not be written.');
  }
  function ebytes(t, D, W) { /* elements to bytes; W gives addresses and the global heap */
    const n = D.length, y = new Uint8Array(n * t.size), v = new DataView(y.buffer);
    const one = (t1, x, p) => { const l = !t1.be;
      switch (t1.c) {
        case 0: case 4: { const z = Number(x); if (t1.size === 8) { const g = BigInt.asIntN(64, typeof x === 'bigint' ? x : BigInt(Number.isFinite(z) ? Math.trunc(z) : 0)); v.setBigInt64(p, g, l); } else if (t1.size === 4) v.setInt32(p, z, l); else if (t1.size === 2) v.setInt16(p, z, l); else v.setInt8(p, z); return; }
        case 1: if (t1.size === 8) v.setFloat64(p, x, l); else if (t1.size === 4) v.setFloat32(p, x, l); else v.setUint16(p, toHalf(x), l); return;
        case 3: { const s = enc.encode(x).subarray(0, t1.size); y.set(s, p); if (t1.pad === 2) y.fill(32, p + s.length, p + t1.size); return; }
        case 6: t1.m.forEach(q => one(q.t, x[q.n], p + q.o)); return; case 7: if (x && x.region) { y.set(x.region, p); return; } y.set(le(x && x.ref ? W.at(x.ref) : 0, 8), p); return; case 8: one(t1.base, x, p); return;
        case 9: { const s = t1.str ? enc.encode(x) : ebytes(t1.base, x, W); v.setUint32(p, t1.str ? s.length : x.length, true); if (s.length) { const [a, i] = W.heap(s); y.set(le(a, 8), p + 4); v.setUint32(p + 12, i, true); } return; }
        case 10: Array.from(x).forEach((e, i) => one(t1.base, e, p + i * t1.base.size)); return; default: y.set(x, p);
      } };
    if (t.c === 1 && t.size === 8 && !t.be) { for (let i = 0; i < n; i++) v.setFloat64(i * 8, D[i], true); return y; } for (let i = 0; i < n; i++) one(t, D[i], i * t.size); return y;
  }
  function write(root) {
    let addr = new Map(); const N = []; const walk = x => { if (addr.has(x)) return; addr.set(x, 0); N.push(x); if (x.L) x.L.forEach(l => { if (l.t === 'h') walk(l.n); }); }; walk(root);
    const refs = x => { const g = d => { if (d && d.ref && !addr.has(d.ref)) throw Error('HDF5: a reference points to an object that is not in the file.'); if (Array.isArray(d)) d.forEach(g); else if (d && typeof d === 'object' && !ArrayBuffer.isView(d) && !d.ref) Object.values(d).forEach(g); }; if (x.type && has(x.type, t => t.c === 7)) Array.from(x.data).forEach(g); }; N.forEach(x => { refs(x); x.A.forEach(refs); });
    const cnt = new Map(); N.forEach(x => { if (x.L) x.L.forEach(l => { if (l.t === 'h') cnt.set(l.n, (cnt.get(l.n) || 0) + 1); }); });
    const pass = () => {
      const parts = []; let pos = 48; const next = new Map(), alloc = y => { const a = pos; parts.push([a, y]); pos += y.length + 7 & ~7; return a; };
      let H = null; const heaps = [], W = { at: x => addr.get(x), heap: s => { const need = 16 + (s.length + 7 & ~7); if (!H || H.used + need + 16 > H.size || H.n > 65000) { H = { size: Math.max(4096, need + 32), used: 16, n: 0, o: [] }; H.a = pos; pos += H.size; heaps.push(H); } H.n++; H.o.push([H.used, H.n, s]); H.used += need; return [H.a, H.n]; } };
      const space = (d, mx) => (d === null ? [2, 0, 0, 2] : [2, d.length, mx && mx.some((x, i) => x !== d[i]) ? 1 : 0, d.length ? 1 : 0, ...d.flatMap(x => le(x, 8)), ...(mx && mx.some((x, i) => x !== d[i]) ? mx.flatMap(x => (x === Infinity ? UN : le(x, 8))) : [])]);
      const msg = (t, y) => { if (y.length > 65535) throw Error('HDF5: an attribute or a name is larger than 64 KB.'); return Uint8Array.from([t, ...le(y.length, 2), 0]); };
      const header = M => { const body = M.flatMap(([t, y]) => [msg(t, y), y instanceof Uint8Array ? y : Uint8Array.from(y)]), n = body.reduce((a, q) => a + q.length, 0), y = new Uint8Array(n + 14); y.set([79, 72, 68, 82, 2, 2, ...le(n, 4)]); let p = 10; body.forEach(q => { y.set(q, p); p += q.length; }); y.set(le(lookup3(y, p), 4), p); return y; };
      for (const x of N) {
        const M = [];
        if (x.k === 'g') { M.push([2, [0, 0, ...UN, ...UN]], [10, [0, 0]]); x.L.forEach((l, n) => { const s = enc.encode(n), w = s.length < 256 ? 0 : 1, h = [1, w | 8 | 16, l.t === 'h' ? 0 : l.t === 's' ? 1 : 64, 1, ...le(s.length, 1 << w), ...s]; if (l.t === 'h') h.push(...le(addr.get(l.n), 8)); else { const q = l.t === 's' ? [...enc.encode(l.p)] : [0, ...cz(l.f), ...cz(l.p)]; h.push(...le(q.length, 2), ...q); } M.push([6, h]); }); }
        else if (x.k === 't') M.push([3, tbytes(x.type)]);
        else {
          M.push([1, space(x.dims, x.max)], [3, tbytes(x.type)]); const n = x.dims ? x.dims.reduce((a, q) => a * q, 1) : 0, raw = ebytes(x.type, x.data, W), es = x.type.size, ck = x.dims && x.dims.length && n && (x.chunk || x.max && x.max.some((q, i) => q !== x.dims[i]) || x.gz) ? (x.chunk || x.dims.map(d => Math.min(Math.max(d, 1), 1024))) : null;
          M.push([5, [3, ck ? 0x0b : 0x0a]]);
          if (!ck) M.push([8, [3, 1, ...(raw.length ? le(alloc(raw), 8) : UN), ...le(raw.length, 8)]]);
          else {
            const R = ck.length, gz = x.gz && !has(x.type, t => t.c === 7 || t.c === 9), cb = ck.reduce((a, q) => a * q, es); if (gz) M.push([11, [2, 2, 2, 0, 1, 0, 1, 0, ...le(es, 4), 1, 0, 1, 0, 1, 0, 6, 0, 0, 0]]);
            const E = [], g = Array(R).fill(0), gr = x.dims.map((d, k) => Math.ceil(d / ck[k]));
            for (;;) { let y = new Uint8Array(cb); const run = Math.min(ck[R - 1], x.dims[R - 1] - g[R - 1] * ck[R - 1]), ix = Array(R).fill(0); for (;;) { let a = 0, c = 0, ok = true; for (let k = 0; k < R; k++) { const q = g[k] * ck[k] + ix[k]; if (q >= x.dims[k]) ok = false; a = a * x.dims[k] + q; c = c * ck[k] + ix[k]; } if (ok) y.set(raw.subarray(a * es, (a + run) * es), c * es); let k = R - 2; for (; k >= 0; k--) { if (++ix[k] < ck[k]) break; ix[k] = 0; } if (k < 0) break; }
              if (gz) { const sh = new Uint8Array(cb), m = cb / es; for (let j = 0; j < es; j++) for (let i = 0; i < m; i++) sh[j * m + i] = y[i * es + j]; y = zlib(sh); } E.push({ a: alloc(y), n: y.length, o: g.map((q, k) => q * ck[k]) }); let k = R - 1; for (; k >= 0; k--) { if (++g[k] < gr[k]) break; g[k] = 0; } if (k < 0) break; }
            const key = e => [...le(e.n, 4), 0, 0, 0, 0, ...e.o.flatMap(q => le(q, 8)), ...le(0, 8)], last = { n: 0, o: x.dims.map((d, k) => gr[k] * ck[k]) }, ks = 8 + 8 * (R + 1), ns = 24 + 64 * 8 + 65 * ks; let lv = 0, Lv = E;
            for (;;) { const up = []; const ng = Math.ceil(Lv.length / 64), a0 = pos; for (let j = 0; j < ng; j++) { const q = Lv.slice(j * 64, j * 64 + 64), nx = Lv[j * 64 + 64] || last, y = new Uint8Array(ns); y.set([84, 82, 69, 69, 1, lv, ...le(q.length, 2), ...(j ? le(a0 + (j - 1) * (ns + 7 & ~7), 8) : UN), ...(j < ng - 1 ? le(a0 + (j + 1) * (ns + 7 & ~7), 8) : UN), ...q.flatMap(e => [...key(e), ...le(e.a, 8)]), ...key(nx)]); up.push({ a: alloc(y), n: q[0].n, o: q[0].o }); } if (up.length === 1) { M.push([8, [3, 2, R + 1, ...le(up[0].a, 8), ...ck.flatMap(q => le(q, 4)), ...le(es, 4)]]); break; } Lv = up; lv++; }
          }
        }
        x.A.forEach((q, n) => { const s = cz(n), t = tbytes(q.type), d = space(q.dims), e = ebytes(q.type, q.data, W); const y = new Uint8Array(9 + s.length + t.length + d.length + e.length); y.set([3, 0, ...le(s.length, 2), ...le(t.length, 2), ...le(d.length, 2), 1, ...s, ...t, ...d]); y.set(e, y.length - e.length); M.push([12, y]); });
        if (cnt.get(x) > 1) M.push([0x16, [0, ...le(cnt.get(x), 4)]]); next.set(x, alloc(header(M)));
      }
      heaps.forEach(h => { const y = new Uint8Array(h.size); y.set([71, 67, 79, 76, 1, 0, 0, 0, ...le(h.size, 8)]); h.o.forEach(([p, i, s]) => { y.set([...le(i, 2), 1, 0, 0, 0, 0, 0, ...le(s.length, 8)], p); y.set(s, p + 16); }); if (h.size - h.used >= 16) y.set([0, 0, 0, 0, 0, 0, 0, 0, ...le(h.size - h.used, 8)], h.used); parts.push([h.a, y]); });
      return { parts, pos, next };
    };
    const zlib = y => { const d = window.nlBytes.deflate(y, 6); let a = 1, b = 0; for (let i = 0; i < y.length; i++) { a = (a + y[i]) % 65521; b = (b + a) % 65521; } const r = new Uint8Array(d.length + 6); r.set([0x78, 0x9c]); r.set(d, 2); r.set([b >> 8, b & 255, a >> 8, a & 255], d.length + 2); return r; };
    let P = pass(); addr = P.next; P = pass(); const out = new Uint8Array(P.pos); P.parts.forEach(([a, y]) => out.set(y, a));
    out.set([0x89, 0x48, 0x44, 0x46, 0x0d, 0x0a, 0x1a, 0x0a, 2, 8, 8, 0, ...le(0, 8), ...UN, ...le(P.pos, 8), ...le(addr.get(root), 8)]); out.set(le(lookup3(out, 44), 4), 44); return out;
  }
  window.nlH5 = { read, write, T, has, lookup3, is: b => { for (let p = 0; b && p + 8 < b.length; p = p ? p * 2 : 512) if (b[p] === 0x89 && b[p + 1] === 0x48 && b[p + 2] === 0x44 && b[p + 3] === 0x46) return true; return false; }, group: () => ({ k: 'g', L: new Map(), A: new Map() }) };
})();
