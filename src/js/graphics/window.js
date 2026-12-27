/* ---- graphic window ---- */
const gfx = $('#gfx'), cv = $('#cv');
let lays = [];
const PALETTE = ['#1f3fff', '#d62728', '#2ca02c', '#ff7f0e', '#9467bd', '#17becf'];
function niceStep(range, target) {
  const raw = range / target, mag = Math.pow(10, Math.floor(Math.log10(raw))), n = raw / mag;
  return (n < 1.5 ? 1 : n < 3 ? 2 : n < 7 ? 5 : 10) * mag;
}
function cmap(t) {
  const C = [[68, 1, 84], [59, 82, 139], [33, 145, 140], [94, 201, 98], [253, 231, 37]];
  t = Math.max(0, Math.min(1, isFinite(t) ? t : 0)) * 4; const i = Math.min(3, Math.floor(t)), f = t - i;
  return 'rgb(' + C[i].map((c, k) => Math.round(c + (C[i + 1][k] - c) * f)).join(',') + ')';
}
function ticksOf(lo, hi, isLog, target) {
  const out = [];
  if (isLog) {
    for (let k = Math.floor(lo); k <= Math.ceil(hi); k++) for (let m = 1; m <= 9; m++) {
      const v = k + Math.log10(m); if (v < lo - 1e-9 || v > hi + 1e-9) continue;
      out.push({ v: v, major: m === 1, label: m === 1 ? (k >= -3 && k <= 5 ? String(Math.pow(10, k)) : '1e' + k) : ((hi - lo < 1.3 && (m === 2 || m === 5)) ? String(m * Math.pow(10, k)) : null) });
    }
  } else { const st = niceStep(hi - lo, target); for (let k = Math.ceil(lo / st - 1e-9), v = k * st; v <= hi + 1e-9 * st; k++, v = k * st) { if (Math.abs(v) < st * 1e-9) v = 0; out.push({ v: v, major: true, label: String(parseFloat(v.toPrecision(6))) }); } }
  return out;
}
function drawAxes(g, ax, ox, oy, W, H) {
  if (ax.is3d) return NL3D(g, ax, ox, oy, W, H);
  const ser = ax.series, img = ax.image;
  const tx = ax.logx ? (x => x > 0 ? Math.log10(x) : NaN) : (x => x), ty = ax.logy ? (y => y > 0 ? Math.log10(y) : NaN) : (y => y);
  let xmin = Infinity, xmax = -Infinity, ymin = Infinity, ymax = -Infinity;
  const upd = (x, y) => { const X = tx(x), Y = ty(y); if (!isFinite(X) || !isFinite(Y)) return; if (X < xmin) xmin = X; if (X > xmax) xmax = X; if (Y < ymin) ymin = Y; if (Y > ymax) ymax = Y; };
  ser.forEach(sr => {
    if (sr.kind === 'bar') {
      if (sr.w) sr._w = sr.w; else { const xs = sr.x.filter(isFinite).sort((p, q) => p - q); let md = Infinity; for (let k = 1; k < xs.length; k++) md = Math.min(md, xs[k] - xs[k - 1]); sr._w = isFinite(md) ? md * 0.8 : 0.8; }
      sr.x.forEach((x, k) => { upd(x - sr._w / 2, 0); upd(x + sr._w / 2, sr.y[k]); });
    } else sr.x.forEach((x, k) => upd(x, sr.y[k]));
  });
  if (img) { upd(0.5, 0.5); upd(img.c + 0.5, img.r + 0.5); }
  if (!isFinite(xmin) || !isFinite(ymin)) { xmin = 0; xmax = 1; ymin = 0; ymax = 1; }
  if (xmin === xmax) { xmin -= 1; xmax += 1; } if (ymin === ymax) { ymin -= 1; ymax += 1; }
  if (!img) { const p = (ymax - ymin) * 0.05; ymin -= p; ymax += p; }
  if (ax.xl) { const a = tx(ax.xl[0]), b = tx(ax.xl[1]); if (isFinite(a) && isFinite(b) && a < b) { xmin = a; xmax = b; } }
  if (ax.yl) { const a = ty(ax.yl[0]), b = ty(ax.yl[1]); if (isFinite(a) && isFinite(b) && a < b) { ymin = a; ymax = b; } }
  let L = 58 + (ax.ylabel ? 16 : 0), R = 16 + (ax.cbar ? 54 : 0), T = 16 + (ax.title ? 22 : 0) + (ax.subtitle ? 14 : 0), B = 32 + (ax.xlabel ? 18 : 0);
  let pw = W - L - R, ph = H - T - B;
  if (pw < 60 || ph < 60) { // small panel (many subplots / phone): use compact margins instead of drawing nothing
    L = 40 + (ax.ylabel ? 12 : 0); R = 8 + (ax.cbar ? 40 : 0); T = 8 + (ax.title ? 16 : 0) + (ax.subtitle ? 12 : 0); B = 20 + (ax.xlabel ? 12 : 0);
    pw = W - L - R; ph = H - T - B;
  }
  if (pw < 20 || ph < 20) return null;
  if (ax.equal && !ax.view) { const sc = Math.max((xmax - xmin) / pw, (ymax - ymin) / ph), cx = (xmin + xmax) / 2, cy = (ymin + ymax) / 2; xmin = cx - sc * pw / 2; xmax = cx + sc * pw / 2; ymin = cy - sc * ph / 2; ymax = cy + sc * ph / 2; }
  if (ax.view) { xmin = ax.view.xmin; xmax = ax.view.xmax; ymin = ax.view.ymin; ymax = ax.view.ymax; }
  const X = x => L + (x - xmin) / (xmax - xmin) * pw, Y = img ? (y => T + (y - ymin) / (ymax - ymin) * ph) : (y => T + ph - (y - ymin) / (ymax - ymin) * ph);
  g.save(); g.translate(ox, oy); g.beginPath(); g.rect(0, 0, W, H); g.clip();
  g.font = '11px system-ui, sans-serif'; g.lineWidth = 1;
  const vis = ax.av || [1, 1];
  g.fillStyle = '#444'; g.textAlign = 'center'; g.textBaseline = 'top';
  if (vis[0]) NLT(ax, 'x', ticksOf(xmin, xmax, ax.logx, Math.max(3, pw / 80))).forEach(t => {
    if (ax.grid && t.major) { g.strokeStyle = '#e3e7ed'; g.beginPath(); g.moveTo(X(t.v), T); g.lineTo(X(t.v), T + ph); g.stroke(); }
    g.strokeStyle = '#555'; g.beginPath(); g.moveTo(X(t.v), T + ph); g.lineTo(X(t.v), T + ph + (t.major ? 4 : 2)); g.stroke();
    if (t.label) g.fillText(t.label, X(t.v), T + ph + 6);
  });
  g.textAlign = 'right'; g.textBaseline = 'middle';
  if (vis[1]) NLT(ax, 'y', ticksOf(ymin, ymax, ax.logy, Math.max(3, ph / 50))).forEach(t => {
    if (ax.grid && t.major) { g.strokeStyle = '#e3e7ed'; g.beginPath(); g.moveTo(L, Y(t.v)); g.lineTo(L + pw, Y(t.v)); g.stroke(); }
    g.strokeStyle = '#555'; g.beginPath(); g.moveTo(L - (t.major ? 4 : 2), Y(t.v)); g.lineTo(L, Y(t.v)); g.stroke();
    if (t.label) g.fillText(t.label, L - 7, Y(t.v));
  });
  if (ax.bgc) { g.save(); g.globalCompositeOperation = 'destination-over'; g.fillStyle = ax.bgc; g.fillRect(L, T, pw, ph); g.restore(); }
  if (ax.nobox) { } else { g.strokeStyle = '#333'; g.strokeRect(L, T, pw, ph); }
  g.save(); g.beginPath(); g.rect(L, T, pw, ph); g.clip();
  if (img && !img.hidden) {
    let lo = Infinity, hi = -Infinity; img.d.forEach(v => { if (isFinite(v)) { lo = Math.min(lo, v); hi = Math.max(hi, v); } });
    const sp = hi - lo || 1;
    for (let i = 0; i < img.r; i++) for (let j = 0; j < img.c; j++) {
      if (img.rgb) { const q = (i * img.c + j) * 3; g.fillStyle = 'rgb(' + img.rgb[q] + ',' + img.rgb[q + 1] + ',' + img.rgb[q + 2] + ')'; }
      else g.fillStyle = cmap((img.d[i * img.c + j] - lo) / sp);
      const x0 = X(j + 0.5), x1 = X(j + 1.5), y0 = Y(i + 0.5), y1 = Y(i + 1.5);
      g.fillRect(Math.min(x0, x1), Math.min(y0, y1), Math.abs(x1 - x0) + 0.6, Math.abs(y1 - y0) + 0.6);
    }
  }
  ser.forEach((sr, idx) => {
    const st = sr.style || {}, col = st.color || PALETTE[idx % PALETTE.length];
    g.strokeStyle = col; g.fillStyle = col; g.lineWidth = sr.lw || 1.8; g.lineJoin = 'round'; if (sr.hidden) return;
    if (sr.draw) { sr.draw(g, x => X(tx(x)), y => Y(ty(y)), sr); return; }
    if (sr.kind === 'bar') {
      g.globalAlpha = 0.85;
      sr.x.forEach((x, k) => { const xa = X(tx(x - sr._w / 2)), xb = X(tx(x + sr._w / 2)), ya = Y(ty(sr.y[k])), yb = Y(ty(0)); if (![xa, xb, ya].every(isFinite)) return; const y0 = isFinite(yb) ? yb : T + ph; g.fillRect(Math.min(xa, xb), Math.min(ya, y0), Math.abs(xb - xa), Math.abs(y0 - ya)); });
      g.globalAlpha = 1; g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 1;
      sr.x.forEach((x, k) => { const xa = X(tx(x - sr._w / 2)), xb = X(tx(x + sr._w / 2)), ya = Y(ty(sr.y[k])), yb = Y(ty(0)); if (![xa, xb, ya].every(isFinite)) return; const y0 = isFinite(yb) ? yb : T + ph; g.strokeRect(Math.min(xa, xb), Math.min(ya, y0), Math.abs(xb - xa), Math.abs(y0 - ya)); });
      return;
    }
    if (sr.kind === 'fill') {
      g.globalAlpha = sr.alpha || 0.4; g.beginPath(); let pen = false;
      sr.x.forEach((x, k) => { const px = X(tx(x)), py = Y(ty(sr.y[k])); if (!isFinite(px) || !isFinite(py)) return; if (!pen) { g.moveTo(px, py); pen = true; } else g.lineTo(px, py); });
      g.closePath(); g.fill(); g.globalAlpha = 1; g.lineWidth = 1.4; g.stroke();
      return;
    }
    if (st.line !== null) {
      g.setLineDash(st.line === '--' ? [8, 5] : st.line === ':' ? [2, 4] : st.line === '-.' ? [8, 4, 2, 4] : []);
      g.beginPath(); let pen = false;
      if (sr.x.length > pw * 3) { // min/max decimation: one column of pixels never needs more than 4 points
        let col = NaN, f = null, mn = null, mx = null, la = null;
        const put = q => { if (!pen) { g.moveTo(q[0], q[1]); pen = true; } else g.lineTo(q[0], q[1]); };
        const flush = () => { if (f) { put(f); if (mn && mn !== f) put(mn); if (mx && mx !== mn && mx !== f) put(mx); if (la && la !== f && la !== mn && la !== mx) put(la); } f = mn = mx = la = null; };
        for (let k = 0, n = sr.x.length; k < n; k++) {
          const px = X(tx(sr.x[k])), py = Y(ty(sr.y[k]));
          if (!isFinite(px) || !isFinite(py)) { flush(); pen = false; col = NaN; continue; }
          const c = Math.round(px), q = [px, py];
          if (c !== col) { flush(); col = c; f = q; mn = q; mx = q; la = q; }
          else { if (py < mn[1]) mn = q; if (py > mx[1]) mx = q; la = q; }
        }
        flush();
      } else sr.x.forEach((x, k) => {
        const px = X(tx(x)), py = Y(ty(sr.y[k]));
        if (!isFinite(px) || !isFinite(py)) { pen = false; return; }
        if (!pen) { g.moveTo(px, py); pen = true; } else g.lineTo(px, py);
      });
      g.stroke(); g.setLineDash([]);
    }
    if (st.marker) sr.x.forEach((x, k) => {
      const px = X(tx(x)), py = Y(ty(sr.y[k])); if (!isFinite(px) || !isFinite(py)) return;
      g.lineWidth = 1.5;
const z = st.ms ? st.ms / 7 : 1;
      if (st.marker === 'o') { g.beginPath(); g.arc(px, py, 3.5 * z, 0, 6.2832); g.stroke(); }
      else if (st.marker === '.') { g.beginPath(); g.arc(px, py, 2 * z, 0, 6.2832); g.fill(); }
      else if (st.marker === '+' || st.marker === '*') { g.beginPath(); g.moveTo(px - 4 * z, py); g.lineTo(px + 4 * z, py); g.moveTo(px, py - 4 * z); g.lineTo(px, py + 4 * z); g.stroke(); }
      if (st.marker === 'x' || st.marker === '*') { g.beginPath(); g.moveTo(px - 3 * z, py - 3 * z); g.lineTo(px + 3 * z, py + 3 * z); g.moveTo(px + 3 * z, py - 3 * z); g.lineTo(px - 3 * z, py + 3 * z); g.stroke(); }
    });
  });
  (ax.refs || []).forEach(r => {
    const st = r.st || {}; g.strokeStyle = st.color || '#444'; g.lineWidth = 1.3;
    g.setLineDash(st.line === '--' ? [8, 5] : st.line === ':' ? [2, 4] : st.line === '-.' ? [8, 4, 2, 4] : []);
    g.beginPath();
    if (r.dir === 'h') { const py = Y(ty(r.v)); g.moveTo(L, py); g.lineTo(L + pw, py); } else { const px = X(tx(r.v)); g.moveTo(px, T); g.lineTo(px, T + ph); }
    g.stroke(); g.setLineDash([]);
  });
  g.fillStyle = '#111'; g.font = '12px system-ui'; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  ax.texts.forEach(t => { if (window.nlText) nlText(g, t, X(tx(t.x)), Y(ty(t.y)), { X: v => X(tx(v)), Y: v => Y(ty(v)) }); else g.fillText(t.s, X(tx(t.x)), Y(ty(t.y))); });
  g.restore();
  g.fillStyle = '#111'; g.textBaseline = 'alphabetic';
  if (ax.title) { g.font = 'bold 14px system-ui'; g.textAlign = 'center'; g.fillText(ax.title, L + pw / 2, 20); }
  if (ax.subtitle) { g.font = '12px system-ui'; g.fillStyle = '#555'; g.textAlign = 'center'; g.fillText(ax.subtitle, L + pw / 2, ax.title ? 36 : 20); g.fillStyle = '#111'; }
  g.font = '12px system-ui';
  if (ax.xlabel) { g.textAlign = 'center'; g.fillText(ax.xlabel, L + pw / 2, H - 8); }
  if (ax.ylabel) { g.save(); g.translate(14, T + ph / 2); g.rotate(-Math.PI / 2); g.textAlign = 'center'; g.fillText(ax.ylabel, 0, 0); g.restore(); }
  NLcbar(g, ax, L + pw + 12, T, ph);
  const LG = ax.lgs;
  if ((LG || ax.legend && ax.legend.length && ser.length) && !(ax.lgo && ax.lgo.hidden)) {
    const items = LG ? LG.items : ax.legend.slice(0, ser.length).map((t, k) => ({ t: t, bar: ser[k].kind === 'bar', color: (ser[k].style || {}).color || PALETTE[k % PALETTE.length], line: (ser[k].style || {}).line === undefined ? '-' : (ser[k].style || {}).line, marker: (ser[k].style || {}).marker }));
    const fz = [12, 12, 13, 15, 18, 22][Math.min(5, Math.round((LG ? LG.size : ax.lgo && ax.lgo.px && ax.lgo.px.font_size ? ax.lgo.px.font_size.d[0] : 1)))], rh = fz + 6; g.font = fz + 'px system-ui';
    const w = NLMXMAX(items.map(q => g.measureText(q.t).width)) + 40, h = items.length * rh + 8;
    let lx, ly;
    { let loc = LG ? LG.loc : ax.legLoc; if (!loc) { const pts = []; ser.forEach(sr => { const sp = Math.max(1, Math.floor(sr.x.length / 300)); for (let k = 0; k < sr.x.length; k += sp) { const qx = X(tx(sr.x[k])), qy = Y(ty(sr.y[k])); if (isFinite(qx) && isFinite(qy)) pts.push(qx, qy); } }); let bst = null; ['ne', 'nw', 'se', 'sw'].forEach(c => { const a = { legLoc: c }, x0 = NLL.x(a, L, pw, w), y0 = NLL.y(a, T, ph, h); let n = 0; for (let q = 0; q < pts.length; q += 2) if (pts[q] >= x0 && pts[q] <= x0 + w && pts[q + 1] >= y0 && pts[q + 1] <= y0 + h) n++; if (!bst || n < bst.n) bst = { n: n, c: c }; }); loc = bst.c; }
      const a = { legLoc: loc }; lx = NLL.x(a, L, pw, w); ly = NLL.y(a, T, ph, h); }
    g.lineWidth = 1; if (LG ? LG.box : !(ax.lgo && ax.lgo.nobox)) { g.fillStyle = 'rgba(255,255,255,.92)'; g.strokeStyle = '#999'; g.fillRect(lx, ly, w, h); g.strokeRect(lx, ly, w, h); }
    items.forEach((q, k) => {
      const yy = ly + rh - 4 + k * rh; g.strokeStyle = g.fillStyle = q.color; g.lineWidth = 2;
      if (q.bar) g.fillRect(lx + 6, yy - 9, 22, 9);
      else if (q.line) { g.setLineDash(q.line === '--' ? [6, 3] : q.line === ':' ? [2, 3] : q.line === '-.' ? [6, 3, 2, 3] : []); g.beginPath(); g.moveTo(lx + 6, yy - 4); g.lineTo(lx + 28, yy - 4); g.stroke(); g.setLineDash([]); }
      if (q.marker) { g.textAlign = 'center'; g.fillText(({ o: '\u25CF', x: '\u00D7', '.': '\u2022', '*': '\u2217' })[q.marker] || q.marker, lx + 17, yy); }
      g.fillStyle = '#111'; g.textAlign = 'left'; g.fillText(q.t, lx + 33, yy);
    });
  }
  if (window.NL3X && NL3X.ann) NL3X.ann(g, ax, W, H);
  g.restore();
  return { ax: ax, ox: ox, oy: oy, L: L, T: T, pw: pw, ph: ph, xmin: xmin, xmax: xmax, ymin: ymin, ymax: ymax, img: !!img };
}
function drawFig() {
  const dpr = window.devicePixelRatio || 1, W = cv.clientWidth, H = cv.clientHeight;
  if (!W || !H) return;
  cv.width = W * dpr; cv.height = H * dpr;
  const g = cv.getContext('2d');
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
  lays = [];
  if (fig.axs.every(a => !a || (!a.series.length && !a.image && !(a.sc3 && a.sc3.length)))) { g.fillStyle = '#888'; g.font = '13px system-ui'; g.textAlign = 'center'; g.fillText('Empty figure – use plot(x, y)', W / 2, H / 2); return; }
  NLfig(g, W, H, true);
}
function fitGfx() {
  // Make the graphic window big enough for the current subplot grid and never wider than the screen (phones).
  const vw = window.innerWidth, vh = window.innerHeight, rows = fig.rows || 1, cols = fig.cols || 1;
  const maxW = Math.max(240, vw - 8), maxH = Math.max(240, vh - 70);
  const key = rows + 'x' + cols + '@' + vw + 'x' + vh;
  const small = vw < 700;
  if (gfx._fitKey === key && !small) { return; }
  gfx._fitKey = key;
  let w = gfx.offsetWidth || 560, h = gfx.offsetHeight || 440;
  const wantW = Math.max(560, cols * 300), wantH = Math.max(440, rows * 210 + 110);
  if (small) { w = maxW; h = Math.min(maxH, Math.max(h, rows * 150 + 120)); gfx.style.left = '4px'; gfx.style.right = 'auto'; gfx.style.top = '60px'; }
  else { w = Math.max(w, Math.min(wantW, maxW)); h = Math.max(h, Math.min(wantH, maxH)); }
  gfx.style.width = Math.min(w, maxW) + 'px'; gfx.style.height = Math.min(h, maxH) + 'px';
  gfx.style.minWidth = Math.min(300, maxW) + 'px';
}
function openGfx() { if (gfx.style.display !== 'flex') { gfx.style.display = 'flex'; gfx._fitKey = null; } fitGfx(); }
let _gfxQ = 0;
function drawSoon() { if (_gfxQ) return; _gfxQ = requestAnimationFrame(() => { _gfxQ = 0; drawFig(); }); }
Hooks.fig = () => { openGfx(); if (_gfxQ) return; _gfxQ = requestAnimationFrame(() => { _gfxQ = 0; drawFig(); }); };
Hooks.cv = cv;
Hooks.figNow = () => { openGfx(); if (_gfxQ) { cancelAnimationFrame(_gfxQ); _gfxQ = 0; } drawFig(); };
{ const o = new ResizeObserver(() => drawFig()); o.observe($('#gfx .wb')); o.observe(cv); } // the canvas alone changes when the property panel opens
$('#gfxClose').onclick = () => { gfx.style.display = 'none'; };
$('#gfxGrid').onclick = () => { fig.axs.forEach(a => { if (a) a.grid = !a.grid; }); drawFig(); };
$('#gfxReset').onclick = () => { fig.axs.forEach(a => { if (a) a.view = null; }); drawFig(); };
$('#gfxCopy').onclick = () => {
  const say = t => { $('#gxy').textContent = t; };
  try { cv.toBlob(b => { navigator.clipboard.write([new ClipboardItem({ 'image/png': b })]).then(() => say('Figure copied to clipboard.')).catch(() => say('Clipboard blocked by the browser – use Export PNG.')); }); }
  catch (e) { say('Clipboard not supported – use Export PNG.'); }
};
$('#gfxClear').onclick = () => { F.clf([]); };
$('#gfxPng').onclick = () => { const a = document.createElement('a'); a.href = cv.toDataURL('image/png'); a.download = 'figure.png'; a.click(); };
function layAt(e) {
  const r = cv.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top;
  for (const l of lays) { if (l.is3d) continue; const x = px - l.ox, y = py - l.oy; if (x >= l.L && x <= l.L + l.pw && y >= l.T && y <= l.T + l.ph) return { l: l, x: x, y: y }; }
  return null;
}
const viewOf = l => l.ax.view || { xmin: l.xmin, xmax: l.xmax, ymin: l.ymin, ymax: l.ymax };
cv.addEventListener('mousemove', e => {
  const h = layAt(e);
  if (!h) { $('#gxy').innerHTML = '&nbsp;'; return; }
  const l = h.l, fx = (h.x - l.L) / l.pw, fy = l.img ? (h.y - l.T) / l.ph : 1 - (h.y - l.T) / l.ph;
  let x = l.xmin + fx * (l.xmax - l.xmin), y = l.ymin + fy * (l.ymax - l.ymin);
  if (l.ax.logx) x = Math.pow(10, x); if (l.ax.logy) y = Math.pow(10, y);
  $('#gxy').textContent = 'x = ' + x.toPrecision(5) + '    y = ' + y.toPrecision(5) + '   (wheel: zoom · drag: pan · double-click: reset)';
});
cv.addEventListener('wheel', e => {
  const h = layAt(e); if (!h) return;
  e.preventDefault();
  const l = h.l, v = viewOf(l), f = e.deltaY < 0 ? 0.8 : 1.25, fx = (h.x - l.L) / l.pw, fy = l.img ? (h.y - l.T) / l.ph : 1 - (h.y - l.T) / l.ph;
  const cx = v.xmin + fx * (v.xmax - v.xmin), cy = v.ymin + fy * (v.ymax - v.ymin);
  l.ax.view = { xmin: cx - (cx - v.xmin) * f, xmax: cx + (v.xmax - cx) * f, ymin: cy - (cy - v.ymin) * f, ymax: cy + (v.ymax - cy) * f };
  drawSoon();
}, { passive: false });
let pan = null;
cv.addEventListener('pointerdown', e => { const h = layAt(e); if (!h) return; pan = { l: h.l, v: Object.assign({}, viewOf(h.l)), x: e.clientX, y: e.clientY }; cv.setPointerCapture(e.pointerId); cv.style.cursor = 'grabbing'; });
cv.addEventListener('pointermove', e => {
  if (!pan) return;
  const l = pan.l, v = pan.v, dx = (e.clientX - pan.x) / l.pw * (v.xmax - v.xmin), dy = (e.clientY - pan.y) / l.ph * (v.ymax - v.ymin) * (l.img ? -1 : 1);
  l.ax.view = { xmin: v.xmin - dx, xmax: v.xmax - dx, ymin: v.ymin + dy, ymax: v.ymax + dy };
  drawSoon();
});
const endPan = () => { pan = null; cv.style.cursor = ''; };
cv.addEventListener('pointerup', endPan); cv.addEventListener('pointercancel', endPan);
cv.addEventListener('dblclick', e => { const h = layAt(e); if (h) { h.l.ax.view = null; drawFig(); } });
cv.addEventListener('mouseleave', () => { $('#gxy').innerHTML = '&nbsp;'; });
(() => {
  const head = $('#gfxHead');
  head.addEventListener('pointerdown', e => {
    if (e.target.tagName === 'BUTTON') return;
    const r = gfx.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top;
    head.setPointerCapture(e.pointerId);
    const move = ev => {
      gfx.style.right = 'auto';
      gfx.style.left = Math.max(0, Math.min(innerWidth - 120, ev.clientX - dx)) + 'px';
      gfx.style.top = Math.max(0, Math.min(innerHeight - 40, ev.clientY - dy)) + 'px';
    };
    const up = () => { head.removeEventListener('pointermove', move); head.removeEventListener('pointerup', up); };
    head.addEventListener('pointermove', move); head.addEventListener('pointerup', up);
  });
})();

