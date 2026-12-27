/* ===== Step 162 (plan step 6/20, debugging round): debugger commands – dbstop, dbclear, dbstatus, dbstack, dbcont, dbstep [n|in|out], dbquit, dbup, dbdown, dbstop if error; command syntax (dbstop in f at 3) works too ===== */
try{(function(){
const D=window.__DBG;
const tk=a=>{const o=[];a.forEach(v=>{if(!v)return;if(v.str!==undefined)o.push(v.str);else if(v.d)v.d.forEach(x=>o.push(String(x)));});return o;};
const inDbg=fn=>{if(D.lvl<1)throw Error(fn+': not in debug mode (stop at a breakpoint or pause first).');};
const relL=(name,ln)=>{const f=funcs.get(name);return f&&f.ln&&ln?ln-f.ln+1:ln;};
function setNav(sel){
  const n=D.stack.length;if(sel<0)sel=0;if(sel>n)sel=n;
  if(!D.real)D.real=scope;
  if(sel===0)scope=D.real;
  else if(sel===n)scope=globalScope;
  else{const f=D.stack[n-1-sel];if(!f||!f.scope)throw Error('no variables are stored for that frame yet.');scope=f.scope;}
  D.sel=sel;}
function frameText(sel){const n=D.stack.length;
  if(sel===n)return ' at top level (console / script)';
  const f=D.stack[n-1-sel];return ' at line '+(f.line?relL(f.name,f.line):'?')+' of function '+f.name;}
D.sel=0;
const lineNums=t=>t.filter(x=>/^\d+$/.test(x)).map(Number);
F.dbstop=a=>{const t=tk(a);
  if(!t.length)throw Error('dbstop: Wrong number of input arguments: dbstop(fname, line) or dbstop if error expected.');
  if(t[0]==='if'){if(t[1]==='error'||(t[1]==='caught'&&t[2]==='error')){D.stopErr=true;Hooks.emit(' Will stop when an error occurs inside a function or script.\n');return null;}
    throw Error('dbstop: only \"dbstop if error\" is available.');}
  const w=t.filter(x=>x!=='in'&&x!=='at'),fn=w[0];
  if(!/^[A-Za-z_]\w*$/.test(fn||''))throw Error('dbstop: Wrong type for input argument #1: function name expected.');
  if(!funcs.has(fn))throw Error('dbstop: function '+fn+' does not exist.');
  const ls=lineNums(w.slice(1));if(!ls.length)ls.push(1);
  ls.forEach(l=>{if(l<1)throw Error('dbstop: line numbers must be positive integers.');D.bp.add(fn+':'+l);});window.__dbgOn=true;return null;};
F.dbclear=a=>{const t=tk(a);
  if(!t.length)throw Error('dbclear: Wrong number of input arguments: dbclear(fname, line), dbclear all or dbclear if error expected.');
  if(t[0]==='all'){D.bp.clear();D.stopErr=false;return null;}
  if(t[0]==='if'){D.stopErr=false;return null;}
  const w=t.filter(x=>x!=='in'&&x!=='at'),fn=w[0],ls=lineNums(w.slice(1));
  [...D.bp].forEach(k=>{const p=k.split(':');if(p[0]===fn&&(!ls.length||ls.includes(+p[1])))D.bp.delete(k);});return null;};
F.dbstatus=a=>{const t=tk(a),fn=t[0];
  const rows=[...D.bp].filter(k=>!fn||k.split(':')[0]===fn).sort();
  let s=rows.length?' Breakpoints:\n'+rows.map(k=>{const p=k.split(':');return '   '+p[0].padEnd(16)+' line '+p[1];}).join('\n')+'\n':' No breakpoints.\n';
  if(!fn)s+=' Stop if error: '+(D.stopErr?'on':'off')+'\n';
  Hooks.emit(s);return null;};
F.dbstack=a=>{
  if(!D.stack.length&&D.lvl<1){Hooks.emit(' No active function calls (top level).\n');return null;}
  const n=D.stack.length,L=[];for(let s=0;s<=n;s++)L.push((s===D.sel?' > ':'   ')+frameText(s).trim());
  Hooks.emit(' Call stack (innermost first, > = current frame):\n'+L.join('\n')+'\n');return null;};
F.dbcont=()=>{inDbg('dbcont');D.cmd='cont';return null;};
F.dbquit=()=>{inDbg('dbquit');D.cmd='quit';return null;};
F.dbstep=a=>{inDbg('dbstep');const t=tk(a);let k='over',n=1;
  t.forEach(x=>{if(/^(in|out|over)$/.test(x))k=x;else if(/^\d+$/.test(x))n=Math.max(1,+x);});
  if(k==='in'&&n===1){D.m=null;D.step=true;}
  else D.m={k,d:D.stack.length,n};
  D.cmd='cont';window.__dbgOn=true;return null;};
F.dbup=a=>{inDbg('dbup');const n=a.length&&a[0].d?a[0].d[0]:1;setNav(D.sel+n);Hooks.emit(' Frame '+D.sel+':'+frameText(D.sel)+'\n');return null;};
F.dbdown=a=>{inDbg('dbdown');const n=a.length&&a[0].d?a[0].d[0]:1;setNav(D.sel-n);Hooks.emit(' Frame '+D.sel+':'+frameText(D.sel)+'\n');return null;};
/* per-statement bookkeeping: frame scopes for dbup/dbdown, step over / out */
const d0=window.__dbg;
window.__dbg=function(n){
  if(D.lvl===0){
    const top=D.stack[D.stack.length-1];if(top)top.scope=scope;
    const m=D.m;
    if(m&&n&&n.ln){const dp=D.stack.length;
      if(!((m.k==='over'&&dp>m.d)||(m.k==='out'&&dp>=m.d))){if(m.n>1)m.n--;else{D.m=null;D.step=true;}}}}
  return d0.apply(this,arguments);};
/* dbstop if error: pause at the statement that raised the error, frame still alive */
window.__dbgErr=function(e,n){
  if(!D.stopErr||D.lvl>0||e.__dbs||/Execution aborted/.test(e.message))return;
  e.__dbs=true;const top=D.stack[D.stack.length-1];if(top){top.scope=scope;top.line=n.ln||top.line;}
  const where=top?'function '+top.name+' (line '+(top.line?relL(top.name,top.line):'?')+')':'the console script (line '+(n.ln||'?')+')';
  window.__pauseLoop(' Stop at error in '+where+' :\n    '+e.message);};
/* command syntax:  dbstop in f at 3   ->  dbstop("in","f","at","3") */
const ev=evaluate;
evaluate=function(s,c){
  if(typeof s==='string'&&s.charCodeAt(0)!==undefined){
    const m=s.match(/^\s*(db(?:stop|clear|status|stack|cont|step|quit|up|down))\b(?!\s*[(=])\s*([^;]*?)\s*(;?)\s*$/);
    if(m){const ar=m[2]?m[2].split(/[\s,]+/).filter(Boolean).map(x=>'"'+x.replace(/"/g,'')+'"').join(','):'';s=m[1]+'('+ar+')'+m[3];}}
  return ev.call(this,s,c);};
const t=(c,e)=>nlTest('db162',c,e);
t('function y=ff(x), y=x+1; endfunction; dbstop(\"ff\",2); dbstatus(); dbclear(\"all\")','ff');
t('function y=ff(x), y=x+1; endfunction; dbstop(\"ff\",2); dbclear(\"ff\"); dbstatus()','No breakpoints');
t('function y=ff(x), y=x+1; endfunction; dbstop in ff at 2; dbstatus; dbclear all','line 2');
t('dbstop if error; dbstatus; dbclear if error','Stop if error: on');
t('dbstop if error; dbclear all; dbstatus','Stop if error: off');
t('dbstack','No active');
t('try, dbcont(), catch e, disp(e.message), end','not in debug mode');
t('try, dbstop(\"nofunc\",1), catch e, disp(e.message), end','does not exist');
addHelp(`cat:Debugger commands (step 162)\ndbstop|dbstop(fname, line) / dbstop in f at 3 / dbstop if error|Set a breakpoint in a function (default line 1), or stop at the next error inside a function or script.|function y=myf(x), y=x+1, endfunction; dbstop in myf at 1\ndbclear|dbclear(fname, line) / dbclear all / dbclear if error|Remove one breakpoint, all breakpoints of a function, everything, or the error stop.|dbclear all\ndbstatus|dbstatus [fname]|List breakpoints and whether stop-if-error is on.|dbstatus\ndbstack|dbstack|Show the call stack; > marks the frame selected with dbup / dbdown.|dbstack\ndbcont|dbcont|(at the pause prompt) continue running to the next breakpoint.|dbcont\ndbstep|dbstep [n | in | out]|(at the pause prompt) run n statements stepping over calls; in = step into calls; out = run until the current function returns.|dbstep 2\ndbquit|dbquit|(at the pause prompt) stop the program and leave debug mode.|dbquit\ndbup|dbup [n]|(at the pause prompt) look at the caller frame: variables shown are the caller's.|dbup\ndbdown|dbdown [n]|(at the pause prompt) go back toward the paused frame.|dbdown`);
addNews('Step 162 – Debugger commands','dbstop / dbclear / dbstatus / dbstack plus dbcont, dbstep [n|in|out], dbquit, dbup, dbdown at the pause prompt, and dbstop if error. Command syntax works: dbstop in f at 3.');
})();}catch(e){console.error('step 162 failed',e);}

