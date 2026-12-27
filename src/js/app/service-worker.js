/* Offline cache for the served app. The single-file build opened from disk needs none. */
if (!window.nlShell && 'serviceWorker' in navigator && /^https?:$/.test(location.protocol) && document.querySelector('link[rel=manifest]')) {
  addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}
