// Runs every example of the help and every demo file in a real browser, each in a clean workspace.
import { launch } from './browser.mjs';

// these examples stop with an error on purpose, or work only while the debugger is stopped
export const EXPECTED = new Set(['abort', 'throw', 'rethrow', 'error report', 'problems panel', 'dbup', 'dbdown', 'dbcont', 'dbstep', 'dbquit', 'dbreplay']);

export async function examples(url, part = 0, parts = 1) {
  const b = await launch(url);
  try {
    await b.ev(`window.prompt=()=>null;window.alert=()=>{};window.confirm=()=>true;HTMLAnchorElement.prototype.click=function(){};1`);
    const all = JSON.parse(await b.ev(`JSON.stringify([...Object.values(DOC).filter(d=>d.ex).map(d=>[d.name,d.ex]),...Object.keys(files).map(n=>[n,files[n]])])`));
    const list = [...new Map(all.map(x => [x[1], x])).values()].filter((x, i) => i % parts === part), bad = [];
    for (const [name, code] of list) {
      const r = JSON.parse(await b.ev(`(()=>{globalScope.clear();funcs.clear();__DBG.bp.clear();F.dbunwatch([]);F.unwatch([]);__DBG.prof=false;__DBG.step=false;try{F.clf([]);F.hold([STR('on')]);}catch(e){}
        let r;try{r=NLagent.call('run_code',{code:${JSON.stringify(code)},show:false,max_chars:2000,answers:Array(40).fill(null)});}catch(e){r={error:{message:e.message}};}return JSON.stringify([r.error&&r.error.message,r.output||'']);})()`));
      if (r[0] !== null && r[0] !== undefined ? !EXPECTED.has(name) : /\bundefined\b|\[object /.test(r[1])) bad.push(`${name}: ${r[0] || 'odd output ' + r[1].slice(0, 200)}`);
    }
    return { count: list.length, bad: bad.concat(b.logs.filter(l => /^(EXC|error)/.test(l))) };
  } finally { b.close(); }
}
