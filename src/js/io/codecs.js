/* Compression formats of Parquet and Arrow files: snappy (both ways), lz4 (reading), zstd (reading; writing stores the data in valid zstd frames without compressing). window.nlCodec */
(function () {
  const bad = n => { throw Error('damaged ' + n + ' data.'); };
  function unsnappy(b) {
    let p = 0, n = 0, s = 1, x; do { x = b[p++]; n += (x & 127) * s; s *= 128; } while (x & 128); const o = new Uint8Array(n); let q = 0;
    while (p < b.length) { const t = b[p++], k = t & 3; if (!k) { let l = t >> 2; if (l > 59) { const m = l - 59; l = 0; for (let i = 0; i < m; i++) l += b[p++] * 256 ** i; } l++; o.set(b.subarray(p, p + l), q); p += l; q += l; } else { let l, d; if (k === 1) { l = (t >> 2 & 7) + 4; d = t >> 5 << 8 | b[p++]; } else { l = (t >> 2) + 1; d = b[p] | b[p + 1] << 8; p += 2; if (k === 3) { d += (b[p] | b[p + 1] << 8) * 65536; p += 2; } } if (!d || d > q || q + l > n) bad('snappy'); for (; l--; q++) o[q] = o[q - d]; } } if (q !== n) bad('snappy'); return o;
  }
  function snappy(b) {
    const o = []; let n = b.length; while (n > 127) { o.push(n & 127 | 128); n >>>= 7; } o.push(n); const H = new Int32Array(16384).fill(-1); let i = 0, a = 0;
    const lit = e => { let l = e - a; while (l > 0) { const c = Math.min(l, 65536), m = c - 1; if (m < 60) o.push(m << 2); else if (m < 256) o.push(60 << 2, m); else o.push(61 << 2, m & 255, m >> 8); for (let j = 0; j < c; j++) o.push(b[a + j]); a += c; l -= c; } };
    while (i + 4 <= b.length) { const w = b[i] | b[i + 1] << 8 | b[i + 2] << 16 | b[i + 3] << 24, h = Math.imul(w, 0x1e35a7bd) >>> 18, j = H[h]; H[h] = i; if (j >= 0 && i - j < 65536 && b[j] === b[i] && b[j + 1] === b[i + 1] && b[j + 2] === b[i + 2] && b[j + 3] === b[i + 3]) { let l = 4; while (i + l < b.length && b[j + l] === b[i + l]) l++; lit(i); const d = i - j; i += l; a = i; while (l > 0) { const c = l > 64 ? (l - 64 < 4 ? 60 : 64) : l; o.push(c - 1 << 2 | 2, d & 255, d >> 8); l -= c; } } else i++; } lit(b.length); return Uint8Array.from(o);
  }
  function lz4block(b, o, q) { let p = 0; while (p < b.length) { const t = b[p++]; let l = t >> 4, x; if (l === 15) do { x = b[p++]; l += x; } while (x === 255); o.set(b.subarray(p, p + l), q); p += l; q += l; if (p >= b.length) break; const d = b[p] | b[p + 1] << 8; p += 2; if (!d || d > q) bad('lz4'); let m = t & 15; if (m === 15) do { x = b[p++]; m += x; } while (x === 255); for (m += 4; m--; q++) o[q] = o[q - d]; } return q; }
  const u32 = (b, p) => (b[p] | b[p + 1] << 8 | b[p + 2] << 16 | b[p + 3] << 24) >>> 0;
  function unlz4(b, n) { const o = new Uint8Array(n); if (u32(b, 0) !== 0x184d2204) { lz4block(b, o, 0); return o; } const f = b[4]; let p = 7 + (f & 8 ? 8 : 0) + (f & 1 ? 4 : 0), q = 0; for (;;) { const s = u32(b, p); p += 4; if (!s) break; const l = s & 0x7fffffff, y = b.subarray(p, p + l); if (s >>> 31) { o.set(y, q); q += l; } else q = lz4block(y, o, q); p += l + (f & 16 ? 4 : 0); } return o; }

  /* ---- zstd (RFC 8878) ---- */
  const hb = x => 31 - Math.clz32(x);
  function fseDist(b, p, max) { /* normalised counts: [log2, counts, next position] */
    const lg = (b[p] & 15) + 5; let bp = p * 8 + 4, left = (1 << lg) + 1, th = 1 << lg, nb = lg + 1; const c = [], bits = n => { let v = 0; for (let i = 0; i < n; i++) v |= (b[bp + i >> 3] >> (bp + i & 7) & 1) << i; return v; };
    while (left > 1 && c.length <= max) { const m = 2 * th - 1 - left; let v = bits(nb - 1), k; if (v < m) { bp += nb - 1; k = v; } else { v = bits(nb); k = v >= th ? v - m : v; bp += nb; } k--; left -= Math.abs(k); c.push(k); if (!k) { let r; do { r = bits(2); bp += 2; for (let i = 0; i < r; i++) c.push(0); } while (r === 3); } while (left < th) { nb--; th >>= 1; } } if (left !== 1) bad('zstd'); return [lg, c, bp + 7 >> 3];
  }
  function fseTable(lg, c) { const n = 1 << lg, S0 = new Uint8Array(n), N = new Uint8Array(n), B = new Uint16Array(n), nx = []; let h = n - 1; c.forEach((k, s) => { if (k === -1) { S0[h--] = s; nx[s] = 1; } else nx[s] = k; }); let p = 0; const st = (n >> 1) + (n >> 3) + 3; c.forEach((k, s) => { for (let i = 0; i < k; i++) { S0[p] = s; do p = p + st & n - 1; while (p > h); } }); for (let i = 0; i < n; i++) { const s = S0[i], x = nx[s]++; N[i] = lg - hb(x); B[i] = (x << N[i]) - n; } return { lg, S: S0, N, B }; }
  class Back { constructor(b, s, e) { this.b = b; this.s = s * 8; if (!b[e - 1]) bad('zstd'); this.p = (e - 1) * 8 + hb(b[e - 1]); } get(n) { let v = 0; this.p -= n; for (let i = n; i > 0;) { const at = this.p + i - 1; if (at < this.s) { v = v * 2; i--; continue; } const o = at & 7, k = Math.min(o + 1, i); if (this.p + i - k < this.s) { v = v * 2 + (this.b[at >> 3] >> o & 1); i--; continue; } v = v * (1 << k) + (this.b[at >> 3] >> o + 1 - k & (1 << k) - 1); i -= k; } return v; } }
  function hufTable(b, p) { const h = b[p++], w = []; let e; if (h >= 128) { const n = h - 127; for (let i = 0; i < n; i++) w.push(i & 1 ? b[p + (i >> 1)] & 15 : b[p + (i >> 1)] >> 4); e = p + (n + 1 >> 1); } else { e = p + h; const [lg, c, q] = fseDist(b, p, 255), T = fseTable(lg, c), r = new Back(b, q, e); let s1 = r.get(lg), s2 = r.get(lg); for (;;) { w.push(T.S[s1]); if (r.p - T.N[s1] < r.s) { w.push(T.S[s2]); break; } s1 = T.B[s1] + r.get(T.N[s1]); w.push(T.S[s2]); if (r.p - T.N[s2] < r.s) { w.push(T.S[s1]); break; } s2 = T.B[s2] + r.get(T.N[s2]); if (w.length > 255) bad('zstd'); } }
    let sum = 0; w.forEach(x => { if (x) sum += 1 << x - 1; }); const mb = hb(sum) + 1, l = (1 << mb) - sum; w.push(hb(l) + 1); const S0 = new Uint8Array(1 << mb), N = new Uint8Array(1 << mb); let q = 0; for (let x = 1; x <= mb; x++) w.forEach((y, s) => { if (y === x) { const k = 1 << x - 1; S0.fill(s, q, q + k); N.fill(mb + 1 - x, q, q + k); q += k; } }); return [{ mb, S: S0, N }, e]; }
  function hufRun(H, b, s, e, o, q, n) { const r = new Back(b, s, e), m = (1 << H.mb) - 1; let st = r.get(H.mb); for (let i = 0; i < n; i++) { o[q + i] = H.S[st]; const k = H.N[st]; st = (st << k & m) | r.get(k); } }
  const LB = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 18, 20, 22, 24, 28, 32, 40, 48, 64, 128, 256, 512, 1024, 2048, 4096, 8192, 16384, 32768, 65536], LX = [...Array(16).fill(0), 1, 1, 1, 1, 2, 2, 3, 3, 4, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16], MB = [...Array.from({ length: 32 }, (_, i) => i + 3), 35, 37, 39, 41, 43, 47, 51, 59, 67, 83, 99, 131, 259, 515, 1027, 2051, 4099, 8195, 16387, 32771, 65539], MX = [...Array(32).fill(0), 1, 1, 1, 1, 2, 2, 3, 3, 4, 4, 5, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16];
  let DEF = null; const defs = () => DEF || (DEF = [fseTable(6, [4, 3, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 1, 1, 1, 2, 2, 2, 2, 2, 2, 2, 2, 2, 3, 2, 1, 1, 1, 1, 1, -1, -1, -1, -1]), fseTable(5, [1, 1, 1, 1, 1, 1, 2, 2, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, -1, -1, -1, -1, -1]), fseTable(6, [1, 4, 3, 2, 2, 2, 2, 2, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, -1, -1, -1, -1, -1, -1, -1])]);
  function unzstd(b) {
    const O = []; let p = 0;
    while (p + 4 <= b.length) {
      const mg = u32(b, p); p += 4; if ((mg & 0xfffffff0) >>> 0 === 0x184d2a50) { p += 4 + u32(b, p); continue; } if (mg !== 0xfd2fb528) bad('zstd');
      const f = b[p++], ss = f >> 5 & 1, fs = f >> 6, did = [0, 1, 2, 4][f & 3]; if (!ss) p++; if (did) { let z = 0; for (let i = 0; i < did; i++) z |= b[p + i]; if (z) throw Error('zstd data with a dictionary are not supported.'); p += did; } const fl = fs ? 1 << fs : ss; p += fl;
      let o = new Uint8Array(Math.max(65536, b.length * 4)), q = 0, H = null, last = 0; const T = [null, null, null], R = [1, 4, 8], room = n => { if (q + n > o.length) { const z = new Uint8Array(Math.max(o.length * 2, q + n)); z.set(o.subarray(0, q)); o = z; } };
      while (!last) {
        const h = b[p] | b[p + 1] << 8 | b[p + 2] << 16; p += 3; last = h & 1; const ty = h >> 1 & 3, sz = h >> 3; if (ty === 0) { room(sz); o.set(b.subarray(p, p + sz), q); q += sz; p += sz; continue; } if (ty === 1) { room(sz); o.fill(b[p++], q, q + sz); q += sz; continue; } if (ty === 3) bad('zstd');
        const end = p + sz, lt = b[p] & 3, sf = b[p] >> 2 & 3; let L;
        if (lt < 2) { let n; if (!(sf & 1)) n = b[p++] >> 3; else if (sf === 1) { n = b[p] >> 4 | b[p + 1] << 4; p += 2; } else { n = b[p] >> 4 | b[p + 1] << 4 | b[p + 2] << 12; p += 3; } if (lt) L = new Uint8Array(n).fill(b[p++]); else { L = b.subarray(p, p + n); p += n; } }
        else { const k = sf < 2 ? 10 : sf === 2 ? 14 : 18, hl = sf < 2 ? 3 : sf + 2; let v = 0; for (let i = hl - 1; i >= 0; i--) v = v * 256 + b[p + i]; v = Math.floor(v / 16); const n = v % 2 ** k, c = Math.floor(v / 2 ** k); p += hl; const le = p + c; if (lt === 2) [H, p] = hufTable(b, p); if (!H) bad('zstd'); L = new Uint8Array(n); if (!sf) hufRun(H, b, p, le, L, 0, n); else { const s = [0, 2, 4].map(i => b[p + i] | b[p + i + 1] << 8), m = n + 3 >> 2; let a = p + 6; s.push(le - a - s[0] - s[1] - s[2]); s.forEach((x, i) => { hufRun(H, b, a, a + x, L, i * m, i < 3 ? m : n - 3 * m); a += x; }); } p = le; }
        let ns = b[p++]; if (ns > 127) { if (ns === 255) { ns = (b[p] | b[p + 1] << 8) + 0x7f00; p += 2; } else ns = (ns - 128 << 8) + b[p++]; } let lp = 0;
        if (ns) {
          const md = b[p++]; [6, 4, 2].forEach((sh, i) => { const m = md >> sh & 3; if (m === 0) T[i] = defs()[i]; else if (m === 1) T[i] = { lg: 0, S: [b[p++]], N: [0], B: [0] }; else if (m === 2) { const [lg, c, e] = fseDist(b, p, 255); T[i] = fseTable(lg, c); p = e; } else if (!T[i]) bad('zstd'); });
          const r = new Back(b, p, end), [A, F1, C] = T; let a = r.get(A.lg), d = r.get(F1.lg), m = r.get(C.lg);
          for (let i = 0; i < ns; i++) {
            const oc = F1.S[d], ov = 2 ** oc + r.get(oc), mc = C.S[m], ml = MB[mc] + r.get(MX[mc]), lc = A.S[a], ll = LB[lc] + r.get(LX[lc]); let of; if (ov > 3) { of = ov - 3; R[2] = R[1]; R[1] = R[0]; R[0] = of; } else { const k = ov - 1 + (ll ? 0 : 1); if (k === 0) of = R[0]; else { of = k === 3 ? R[0] - 1 : R[k]; if (k > 1) R[2] = R[1]; R[1] = R[0]; R[0] = of; } }
            room(ll + ml); o.set(L.subarray(lp, lp + ll), q); lp += ll; q += ll; if (of > q) bad('zstd'); if (of >= ml) o.copyWithin(q, q - of, q - of + ml), q += ml; else for (let j = ml; j--; q++) o[q] = o[q - of];
            if (i < ns - 1) { a = A.B[a] + r.get(A.N[a]); m = C.B[m] + r.get(C.N[m]); d = F1.B[d] + r.get(F1.N[d]); }
          }
        }
        room(L.length - lp); o.set(L.subarray(lp), q); q += L.length - lp; p = end;
      }
      if (f & 4) p += 4; O.push(o.slice(0, q));
    } return O.length === 1 ? O[0] : window.nlBytes.cat(O);
  }
  function zstd(b) { const n = b.length, L = [Uint8Array.of(0x28, 0xb5, 0x2f, 0xfd, 0xa0, n & 255, n >>> 8 & 255, n >>> 16 & 255, n >>> 24)]; for (let i = 0; i < n || !i; i += 131072) { const c = b.subarray(i, i + 131072), rl = c.length > 1 && c.every(x => x === c[0]), h = (i + 131072 >= n ? 1 : 0) | (rl ? 2 : 0) | c.length << 3; L.push(Uint8Array.of(h & 255, h >> 8 & 255, h >> 16), rl ? c.subarray(0, 1) : c); } return window.nlBytes.cat(L); }
  window.nlCodec = { snappy, unsnappy, unlz4, zstd, unzstd };
})();
