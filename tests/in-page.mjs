// Runs the built-in tests inside an app window. It works in steps of a few seconds, so that a slow device still answers, and names slow tests.
// js(code) evaluates code in the page. With first=400 only the first 400 tests run.
export async function builtIn(js, first = 1e9) {
  // files that the tests export would open a "Save as" window each; saving has its own check
  const total = await js(`window.__t={l:NLTests.slice(0,${first}),limit:TIME_LIMIT,all:NLTests.slice(),click:HTMLAnchorElement.prototype.click};HTMLAnchorElement.prototype.click=function(){};__t.l.length`), bad = []; let pass = 0, i = 0;
  while (i < total) {
    let r;
    try {
      r = JSON.parse(await js(`(()=>{const o={i:${i},pass:0,bad:[],slow:[]},end=Date.now()+4000;try{while(o.i<__t.l.length&&Date.now()<end){const x=__t.l[o.i],t=Date.now();NLTests.length=0;NLTests.push(x);TIME_LIMIT=/limit/.test(x.c)?__t.limit:120000;const r=nlTestRun();o.pass+=r.pass;o.bad.push(...r.list);if(Date.now()-t>5000)o.slow.push([Date.now()-t,x.c.slice(0,150)]);o.i++;}}finally{NLTests.length=0;NLTests.push(...__t.all);}return JSON.stringify(o);})()`));
    } catch (e) { throw Error(`Built-in tests stopped after number ${i} of ${total}: ${e.message}`); }
    i = r.i; pass += r.pass; bad.push(...r.bad); r.slow.forEach(([ms, c]) => console.log(`     ${Math.round(ms / 1000)} s: ${c}`));
  }
  await js('HTMLAnchorElement.prototype.click=__t.click;TIME_LIMIT=__t.limit;1');
  return { pass, total, bad: bad.slice(0, 20) };
}
