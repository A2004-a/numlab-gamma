// The smallest page that lets the NumLab Gamma bundle run inside Node, with no browser.
// Elements remember what is written to them; layout and painting do nothing.
const noop = () => {};
class ClassList {
  constructor() { this.s = new Set(); }
  add(...c) { c.forEach(x => this.s.add(x)); } remove(...c) { c.forEach(x => this.s.delete(x)); }
  contains(c) { return this.s.has(c); }
  toggle(c, on) { const v = on === undefined ? !this.s.has(c) : !!on; v ? this.s.add(c) : this.s.delete(c); return v; }
}
const ctx2d = canvas => new Proxy({ canvas }, {
  get: (t, k) => k in t ? t[k]
    : k === 'measureText' ? s => ({ width: String(s).length * 7, actualBoundingBoxAscent: 9, actualBoundingBoxDescent: 3 })
      : k === 'createImageData' ? (w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) })
        : k === 'getImageData' ? (x, y, w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) })
          : /^create.*Gradient$|^createPattern$/.test(String(k)) ? () => ({ addColorStop: noop }) : noop,
  set: (t, k, v) => { t[k] = v; return true; }
});
class El {
  constructor(tag = 'div') {
    Object.assign(this, { tagName: tag.toUpperCase(), nodeType: 1, childNodes: [], parentNode: null, style: { setProperty: noop, removeProperty: noop }, dataset: {}, attrs: {}, classList: new ClassList(), value: '', checked: false, hidden: false, id: '', className: '',
      selectionStart: 0, selectionEnd: 0, scrollTop: 0, scrollLeft: 0, scrollHeight: 0, clientWidth: 640, clientHeight: 420, offsetWidth: 640, offsetHeight: 420, offsetTop: 0, offsetLeft: 0, width: 640, height: 420, _text: '', _html: '', files: [] });
    this._found = new Map();
  }
  get textContent() { return this._text + this.childNodes.map(c => c.textContent || '').join(''); }
  set textContent(v) { this._text = String(v); this.childNodes = []; }
  get innerText() { return this.textContent; } set innerText(v) { this.textContent = v; }
  get innerHTML() { return this._html; } set innerHTML(v) { this._html = String(v); this.childNodes = []; this._text = ''; this._found.clear(); }
  get outerHTML() { return this._html; }
  get children() { return this.childNodes; } get options() { return this.childNodes; }
  get firstChild() { return this.childNodes[0] || (this._blank ||= { nodeType: 3, textContent: '', nodeValue: '' }); } get lastChild() { return this.childNodes.at(-1) || null; }
  get firstElementChild() { return this.firstChild; } get lastElementChild() { return this.lastChild; }
  get nextSibling() { return null; } get previousSibling() { return null; } get nextElementSibling() { return null; } get previousElementSibling() { return null; }
  get parentElement() { return this.parentNode; } get isConnected() { return true; } get ownerDocument() { return globalDoc; }
  appendChild(c) { if (c && typeof c === 'object') { c.parentNode = this; this.childNodes.push(c); } return c; }
  append(...c) { c.forEach(x => this.appendChild(x)); } prepend(...c) { this.append(...c); }
  insertBefore(c) { return this.appendChild(c); } after(...c) { c.forEach(x => { x.parentNode = this.parentNode; }); } before(...c) { this.after(...c); }
  insertAdjacentElement(_, c) { return c; } insertAdjacentHTML() {} replaceWith() {} replaceChildren(...c) { this.childNodes = []; this.append(...c); }
  removeChild(c) { this.childNodes = this.childNodes.filter(x => x !== c); return c; } remove() { this.parentNode?.removeChild?.(this); }
  setAttribute(k, v) { this.attrs[k] = String(v); } getAttribute(k) { return this.attrs[k] ?? null; } hasAttribute(k) { return k in this.attrs; } removeAttribute(k) { delete this.attrs[k]; } toggleAttribute() {}
  querySelector(s) { if (!this._found.has(s)) { const e = new El(); e.parentNode = this; this._found.set(s, e); } return this._found.get(s); }
  querySelectorAll(s) { return [this.querySelector(s)]; } getElementsByTagName() { return []; } getElementsByClassName() { return []; }
  closest() { return null; } matches() { return false; } contains() { return false; }
  addEventListener() {} removeEventListener() {} dispatchEvent() { return true; }
  focus() {} blur() {} click() {} select() {} scrollIntoView() {} scrollTo() {} setSelectionRange(a, b) { this.selectionStart = a; this.selectionEnd = b; } setRangeText() {} setPointerCapture() {} releasePointerCapture() {}
  getBoundingClientRect() { return { left: 0, top: 0, right: 640, bottom: 420, width: 640, height: 420, x: 0, y: 0 }; }
  getContext() { return this._ctx ||= ctx2d(this); }
  toDataURL(t = 'image/png') { return `data:${t};base64,`; } toBlob(cb, t) { cb(new Blob([], { type: t })); }
  cloneNode() { return new El(this.tagName); }
}
let globalDoc;

export function makeWindow({ prompt }) {
  const doc = new El('#document');
  globalDoc = doc;
  Object.assign(doc, {
    documentElement: new El('html'), body: new El('body'), head: new El('head'), activeElement: null, hidden: false, title: '', readyState: 'complete', visibilityState: 'visible',
    createElement: t => new El(t), createElementNS: (_, t) => new El(t), createTextNode: s => { const e = new El('#text'); e._text = String(s); return e; }, createDocumentFragment: () => new El('fragment'),
    getElementById: id => doc.querySelector('#' + id), execCommand: () => false, elementFromPoint: () => null, createRange: () => ({ selectNodeContents: noop, setStart: noop, setEnd: noop, getBoundingClientRect: () => ({}) })
  });
  const mem = new Map();
  const storage = { getItem: k => mem.has(k) ? mem.get(k) : null, setItem: (k, v) => { mem.set(k, String(v)); }, removeItem: k => { mem.delete(k); }, clear: () => mem.clear() };
  const w = { nlHeadless: true,
    document: doc, localStorage: storage, sessionStorage: storage, console: { ...console, log: noop, info: noop, debug: noop, warn: noop },
    navigator: { userAgent: 'NumLab Gamma headless', platform: 'Node', language: 'en', onLine: true, maxTouchPoints: 0, hardwareConcurrency: 1 },
    location: { href: 'headless://numlab-gamma/', protocol: 'headless:', origin: 'null', pathname: '/', search: '', hash: '', reload: noop },
    innerWidth: 1280, innerHeight: 800, devicePixelRatio: 1, performance, URL: Object.assign(function (...a) { return new URL(...a); }, { createObjectURL: () => 'blob:headless', revokeObjectURL: noop }),
    // nothing repaints here, so timers that only refresh the page never need to run
    setTimeout: () => 0, clearTimeout: noop, setInterval: () => 0, clearInterval: noop, requestAnimationFrame: () => 1, cancelAnimationFrame: noop, queueMicrotask: noop,
    addEventListener: noop, removeEventListener: noop, dispatchEvent: () => true, matchMedia: () => ({ matches: false, addEventListener: noop, removeEventListener: noop, addListener: noop }),
    getComputedStyle: () => ({ getPropertyValue: () => '' }), getSelection: () => '', scrollTo: noop, open: () => null, close: noop, print: noop, prompt, alert: noop, confirm: () => false,
    Image: class extends El {}, Audio: class { play() { return Promise.resolve(); } }, FileReader: class { readAsText() {} readAsDataURL() {} readAsArrayBuffer() {} }, ResizeObserver: class { observe() {} disconnect() {} unobserve() {} }, MutationObserver: class { observe() {} disconnect() {} }, IntersectionObserver: class { observe() {} disconnect() {} },
    WheelEvent: class {}, KeyboardEvent: class {}, MouseEvent: class {}, PointerEvent: class {}, Event: class {}, CustomEvent: class {}, HTMLElement: El, Element: El, Node: El,
    Blob, TextEncoder, TextDecoder, atob, btoa, structuredClone, crypto, fetch: () => Promise.reject(Error('no network in headless mode')), XMLSerializer: class { serializeToString() { return ''; } }
  };
  w.window = w; w.self = w; w.globalThis = w; w.top = w; w.parent = w;
  return w;
}
