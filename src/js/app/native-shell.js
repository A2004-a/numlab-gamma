/* NumLab Gamma inside its desktop app (Electron, desktop/) or Android app (WebView, android/). In a browser this does nothing. */
(function () {
  const desk = window.nlNative, phone = window.NLAndroid; if (!desk && !phone) return;
  window.nlShell = desk ? 'desktop' : 'android'; window.__nlInstalled = true;
  if (desk) window.prompt = (q, d) => desk.prompt(String(q ?? ''), String(d ?? '')); /* Electron has no prompt() of its own */
  if (phone) {
    /* a WebView cannot save blob: links, so the app gets the bytes and asks where to put them */
    const click = HTMLAnchorElement.prototype.click;
    HTMLAnchorElement.prototype.click = function () {
      if (!this.download || !/^(blob|data):/.test(this.href)) return click.call(this);
      const name = this.download;
      fetch(this.href).then(r => r.blob()).then(b => { const f = new FileReader(); f.onload = () => phone.save(name, b.type || 'application/octet-stream', f.result.slice(f.result.indexOf(',') + 1)); f.readAsDataURL(b); });
    };
    /* the Back button closes what is open; the app goes to the background when nothing is */
    window.nlBack = () => { const m = document.querySelector('#mask.on, #installHelp.show'); if (m) { m.classList.remove('on', 'show'); return true; } const e = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }); return !(document.activeElement || document.body).dispatchEvent(e); };
  }
})();
