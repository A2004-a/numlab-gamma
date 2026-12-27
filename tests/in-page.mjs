// Runs the built-in tests inside an app window, in small steps, so that a slow device still answers. js(code) evaluates code in the page.
export async function builtIn(js) {
  // files that the tests export would open a "Save as" window each; saving has its own check
  await js('window.__t={l:NLTests.slice(),click:HTMLAnchorElement.prototype.click};HTMLAnchorElement.prototype.click=function(){};__t.l.length');
  const total = await js('__t.l.length'), bad = []; let pass = 0;
  for (let i = 0; i < total; i += 60) {
    const from = Date.now(), r = JSON.parse(await js(`(()=>{NLTests.length=0;NLTests.push(...__t.l.slice(${i},${i + 60}));try{const r=nlTestRun();return JSON.stringify({pass:r.pass,bad:r.list});}finally{NLTests.length=0;NLTests.push(...__t.l);}})()`));
    pass += r.pass; bad.push(...r.bad); if (Date.now() - from > 20000) console.log(`     tests ${i} to ${i + 60} took ${Math.round((Date.now() - from) / 1000)} s`);
  }
  await js('HTMLAnchorElement.prototype.click=__t.click;1');
  return { pass, total, bad: bad.slice(0, 20) };
}
