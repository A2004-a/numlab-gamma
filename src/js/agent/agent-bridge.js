/* Connects this window to the local NumLab Gamma server, so agents such as Claude Code, Codex and OpenCode can work in it.
   Active only when that server delivered the page (it adds the numlab-bridge tag). The status chip shows the link; a click pauses it. */
(function () {
  const tag = document.querySelector('meta[name=numlab-bridge]'); if (!tag || typeof EventSource === 'undefined') return;
  const token = tag.content, id = Math.random().toString(36).slice(2), chip = document.createElement('button');
  chip.type = 'button'; chip.id = 'agentChip'; chip.style.cssText = 'border:0;background:none;color:inherit;font:inherit;cursor:pointer;padding:0 6px';
  let paused = false, on = false, busy = 0;
  const paint = () => { chip.textContent = paused ? '🤖 Agents paused' : !on ? '🤖 Agents offline' : busy ? '🤖 Agent working…' : '🤖 Agents ready'; chip.title = paused ? 'Agents cannot use this window. Click to allow them again.' : on ? 'Claude Code, Codex and OpenCode can use this window through MCP. Click to pause.' : 'The local NumLab Gamma server is not running.'; };
  chip.onclick = () => { paused = !paused; paint(); };
  $('#stState').insertAdjacentElement('afterend', chip); paint();
  const post = body => fetch('/bridge/reply', { method: 'POST', headers: { 'content-type': 'application/json', 'x-numlab-token': token }, body: JSON.stringify({ window: id, ...body }) }).catch(() => {});
  /* A run blocks this window, so it asks the server now and then whether the agent still wants the result. */
  const stopped = n => { let last = -1e9, yes = false; return () => {
    const t = performance.now(); if (yes || t - last < 300) return yes; last = t;
    try { const x = new XMLHttpRequest(); x.open('GET', '/bridge/stopped?id=' + n, false); x.setRequestHeader('x-numlab-token', token); x.send(); yes = x.responseText === '1'; } catch (e) { yes = true; }
    return yes; }; };
  function handle(m) {
    let r; const gone = stopped(m.id);
    /* it waited behind a long run: the agent may have given up on it, and then it must not change anything any more */
    if (Date.now() - m.sent > 250 && gone()) return post({ id: m.id, error: 'Cancelled before it started.' });
    if (paused) r = { error: 'The user has paused agent control in the NumLab Gamma window.' };
    else { busy++; paint(); window.nlStop = gone; try { r = { result: NLagent.call(m.op, m.args) }; } catch (e) { r = { error: String(e && e.message || e) }; } window.nlStop = null; busy--; setTimeout(paint, 400); }
    post({ id: m.id, ...r });
  }
  function connect() {
    const es = new EventSource('/bridge/events?window=' + id + '&token=' + encodeURIComponent(token));
    es.onopen = () => { on = true; paint(); if (document.hasFocus()) post({ focus: true }); };
    es.onmessage = e => handle(JSON.parse(e.data));
    es.onerror = () => { on = false; paint(); if (es.readyState === 2) setTimeout(connect, 2000); };
  }
  addEventListener('focus', () => { if (on) post({ focus: true }); });
  addEventListener('load', connect);
})();
