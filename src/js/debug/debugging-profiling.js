/* ===== Step 83 (plan step 14/20): debugging & timing – pause/resume/abort, setbpt/delbpt/dispbpt, step mode, whereami/where, profile/showprofile, tic/toc with ids, etime, datenum() ===== */
(function(){
const DBG=window.__DBG={bp:new Set(),step:false,prof:false,stack:[],lvl:0,data:new Map(),lines:new Map()};
const upd=()=>{window.__dbgOn=true;};upd();
const isSMv=v=>!!v&&v.ct==='cell'&&v.sm===true;
const mkSM=(r,c,items)=>({ct:'cell',sm:true,r:r,c:c,items:items.map(STR),names:null,d:[NaN]});
const nm=(a,fn)=>{if(!a.length||!isStr(a[0]))throw Error(fn+': Wrong type for input argument #1: string expected.');return a[0].str;};
const rel=(name,n)=>{const f=funcs.get(name);return f&&f.ln?n.ln-f.ln+1:n.ln;};
function whereLines(){const L=[];for(let i=DBG.stack.length-1;i>=0;i--){const f=DBG.stack[i];
  L.push(' at line '+(f.line?rel(f.name,{ln:f.line}):'?')+' of function '+f.name+(i>0?' called by :':''));}
  L.push(' at top level (console / script)');return L;}
/* ---- nested pause prompt (blocking, offline: uses the browser dialog) ---- */
function pauseLoop(head){
  DBG.lvl++;const lvl=DBG.lvl;let last=head+'\n',tr=head+'\n';
  try{for(;;){
    let cmd;try{cmd=window.prompt(last+'\n-'+lvl+'->  resume = continue · step = next statement · abort = stop · or any NumLab Gamma command','');}catch(e){cmd=null;}
    if(cmd===null){tr+=' (dialog closed – resuming)\n';break;}
    cmd=cmd.trim();if(!cmd){last='';continue;}
    tr+='-'+lvl+'-> '+cmd+'\n';
    let m;
    if(/^(resume|return|c|continue)$/.test(cmd))break;
    if(/^(step|s)$/.test(cmd)){DBG.step=true;upd();break;}
    if(/^(abort|quit)$/.test(cmd)){window.wr(tr,'info');throw Error('Execution aborted.');}
    if((m=cmd.match(/^\[?\s*([\w,\s]+?)\s*\]?\s*=\s*resume\s*\(([\s\S]*)\)\s*$/))){
      const ns=m[1].split(/[\s,]+/),vs=splitTop(m[2],',').map(p=>evaluate(p[0]));ns.forEach((n,k)=>{if(vs[k])setVar(n,vs[k]);});break;}
    if(cmd==='whereami'||cmd==='where'){last=whereLines().join('\n');tr+=last+'\n';continue;}
    let out='';const w=window.wr;window.wr=s=>{out+=s;};
    try{ECHO_ALL=true;execText(cmd);}catch(e){out+=' !--error '+(e&&e.message||e)+'\n';}ECHO_ALL=false;window.wr=w;
    last=out||' ';tr+=out;
    if(DBG.cmd){const cm=DBG.cmd;DBG.cmd=null;if(cm==='quit'){window.wr(tr,'info');throw Error('Execution aborted.');}break;}
  }}finally{DBG.lvl--;DBG.cmd=null;if(DBG.real){scope=DBG.real;DBG.real=null;}DBG.sel=0;}
  window.wr(tr,'info');}
window.__pauseLoop=pauseLoop;
window.__dbg=function(n){
  if(DBG.lvl>0)return;
  const top=DBG.stack[DBG.stack.length-1];if(top&&n.ln)top.line=n.ln;if(!n.ln)return;
  const fname=top?top.name:null,r=fname?rel(fname,n):n.ln;
  if(DBG.prof&&fname){let L=DBG.lines.get(fname);if(!L)DBG.lines.set(fname,L=new Map());L.set(r,(L.get(r)||0)+1);}
  if(DBG.step||(fname&&DBG.bp.has(fname+':'+r))){
    DBG.step=false;upd();
    pauseLoop(' Stop after row '+r+' in '+(fname?'function '+fname:'the console script')+(n.text?' :\n    '+n.text:' :'));}};
F.pause=()=>{const t=DBG.stack[DBG.stack.length-1];
  pauseLoop(' Pause'+(t?' in function '+t.name+(t.line?' (line '+rel(t.name,{ln:t.line})+')':''):' at top level')+'.');return null;};
F.resume=()=>null;F.abort=()=>{throw Error('Execution aborted.');};
F.whereami=()=>{Hooks.emit(whereLines().join('\n')+'\n');return null;};
FM.where=()=>{const L=[],N=[];for(let i=DBG.stack.length-1;i>=0;i--){const f=DBG.stack[i];L.push(f.line?rel(f.name,{ln:f.line}):0);N.push(f.name);}
  if(!L.length)return[M(0,0,[]),M(0,0,[])];return[M(L.length,1,L),mkSM(N.length,1,N)];};
F.where=a=>FM.where(a)[0];
/* ---- breakpoints ---- */
F.setbpt=a=>{const n=nm(a,'setbpt');if(!funcs.has(n))throw Error('setbpt: Wrong value for input argument #1: function '+n+' does not exist.');
  const ls=a[1]&&!isStr(a[1])?a[1].d:[1];ls.forEach(l=>{if(!Number.isInteger(l)||l<1)throw Error('setbpt: Wrong value for input argument #2: positive integers expected.');DBG.bp.add(n+':'+l);});upd();return null;};
F.delbpt=a=>{const n=nm(a,'delbpt');if(a[1]&&!isStr(a[1]))a[1].d.forEach(l=>DBG.bp.delete(n+':'+l));else[...DBG.bp].forEach(k=>{if(k.split(':')[0]===n)DBG.bp.delete(k);});upd();return null;};
F.dispbpt=()=>{if(!DBG.bp.size){Hooks.emit(' No breakpoints.');return null;}
  Hooks.emit(' Breakpoints:\n'+[...DBG.bp].sort().map(k=>{const p=k.split(':');return '   '+p[0].padEnd(16)+' line '+p[1];}).join('\n')+'\n');return null;};
F.removebpt=F.delbpt;
/* ---- profiler ---- */
const oCU=callUser;
callUser=function(name,args,nargout){const fr={name:name,line:0,t0:performance.now(),child:0};DBG.stack.push(fr);
  try{return oCU(name,args,nargout);}finally{DBG.stack.pop();
    if(DBG.prof){const dt=performance.now()-fr.t0;let d=DBG.data.get(name);if(!d)DBG.data.set(name,d={calls:0,total:0,self:0});
      d.calls++;d.total+=dt;d.self+=dt-fr.child;const p=DBG.stack[DBG.stack.length-1];if(p)p.child+=dt;}}};
F.profile=a=>{const c=a.length&&isStr(a[0])?a[0].str:'report';
  if(c==='on'){DBG.prof=true;upd();Hooks.emit(' profiler on');}
  else if(c==='off'){DBG.prof=false;upd();Hooks.emit(' profiler off');}
  else if(c==='clear'){DBG.data.clear();DBG.lines.clear();}
  else if(c==='report'){const rows=[...DBG.data.entries()].sort((p,q)=>q[1].total-p[1].total);
    if(!rows.length){Hooks.emit(' profile: no data (use profile("on") and run your functions).');return null;}
    Hooks.emit(' '+'Function'.padEnd(18)+'Calls'.padStart(8)+'Total ms'.padStart(12)+'Self ms'.padStart(12)+'\n'+rows.map(([k,d])=>' '+k.padEnd(18)+String(d.calls).padStart(8)+d.total.toFixed(3).padStart(12)+d.self.toFixed(3).padStart(12)).join('\n')+'\n');}
  else throw Error('profile: Wrong value for input argument #1: "on", "off", "clear" or "report" expected.');return null;};
const walk=(ns,o)=>{(ns||[]).forEach(n=>{if(n.ln&&!(n.ln in o))o[n.ln]=n.text||('<'+n.t+'>');
  ['body','else'].forEach(k=>{if(Array.isArray(n[k]))walk(n[k],o);});(n.branches||[]).forEach(b=>walk(b.body,o));(n.cases||[]).forEach(b=>walk(b.body,o));});};
F.showprofile=a=>{const n=nm(a,'showprofile'),f=funcs.get(n);if(!f)throw Error('showprofile: function '+n+' does not exist.');
  const L=DBG.lines.get(n)||new Map(),src={};walk(f.body,src);
  const rows=Object.keys(src).map(Number).sort((p,q)=>p-q).map(ln=>' '+String(ln-f.ln+1).padStart(4)+' '+String(L.get(ln-f.ln+1)||0).padStart(8)+'   '+src[ln]);
  Hooks.emit(' Line   Hits   Statement\n'+rows.join('\n')+'\n');return null;};
/* ---- tic / toc / etime / datenum ---- */
let T0=null;const now=()=>performance.now()/1000;
F.tic=()=>{T0=now();const v=S(T0);v.hid=true;return v;};
F.toc=a=>{const t=a.length&&!isStr(a[0])&&a[0].d?a[0].d[0]:T0;if(t===null)throw Error('toc: Please call tic before toc.');return S(now()-t);};
const clk=v=>Date.UTC(v[0],v[1]-1,v[2],v[3]||0,v[4]||0,0)/1000+(v[5]||0);
F.etime=a=>{if(a.length!==2)throw Error('etime: Wrong number of input arguments: 2 expected.');return S(clk(a[0].d)-clk(a[1].d));};
const oDN=F.datenum;F.datenum=a=>{if(a.length)return oDN(a);return S(Date.now()/86400000+719529);};
/* ---- tests, help, news ---- */
const t=(c,e)=>nlTest('debug',c,e);
t('tic(); x=toc(); disp(x>=0)','T');t('t=tic(); disp(toc(t)<5)','T');t('disp(etime([2026 1 1 0 0 10],[2026 1 1 0 0 0]))','10');
t('function y=ff(x), y=x+1; endfunction; setbpt("ff",2); dispbpt(); delbpt("ff"); dispbpt()','No breakpoints');
t('function y=ff(x), y=x+1; endfunction; profile("clear"); profile("on"); ff(1); ff(2); profile("report"); profile("off")','ff');
t('function y=gg(x), y=x; endfunction; profile("on"); gg(1); showprofile("gg"); profile("off"); profile("clear")','Hits');
t('function y=hh(x), y=x; [l,m]=where(); disp(m); endfunction; hh(1)','hh');
addHelp(`cat:Debugging & timing
pause|pause|Enter a nested "-1->" prompt (dialog): inspect/change variables, "resume" to continue, "step" for next statement, "abort" to stop.|pause
resume|resume / x = resume(expr)|Leave the pause prompt (optionally returning values).|resume
abort|abort|Stop the running script.|abort
setbpt|setbpt('f', line)|Breakpoint in a user function (line 1 = function header). Execution stops with the pause prompt.|function y=myf(x), y=x+1, endfunction; setbpt('myf',1); dispbpt()
delbpt|delbpt('f'[,line])|Delete breakpoints of a function (or one line).|delbpt('myf')
dispbpt|dispbpt()|List breakpoints.|dispbpt()
whereami|whereami()|Show the call stack.|whereami()
where|[l,m]=where()|Line numbers and function names of the call stack.|[l,m]=where()
profile|profile('on'|'off'|'clear'|'report')|Function profiler: calls, total and self time. Also: profile on.|profile('on')
showprofile|showprofile('f')|Per-line hit counts of a profiled function.|function y=myf(x), y=x+1, endfunction; profile on; myf(1); showprofile('myf')
tic/toc|t=tic(); ... toc(t)|Stopwatch; tic returns an id usable by toc.|t=tic(); toc(t)
etime|etime(t1,t0)|Seconds between two clock() vectors.|etime(clock(),clock())`);
addDemo('demo_debug.sce',`// Debugging & profiling
function y=fib(n)
  if n<2 then y=n; else y=fib(n-1)+fib(n-2); end
endfunction
profile("clear"); profile("on");
t=tic(); r=fib(15); printf("fib(15)=%d in %.4f s\\n", r, toc(t));
profile("off"); profile("report");
showprofile("fib");
// setbpt("fib",3); fib(3)   // un-comment: stops at the breakpoint
`);
addNews('Step 83 – Debugging & profiling','pause/resume/abort with a nested -1-> prompt, setbpt/delbpt/dispbpt breakpoints with step mode, whereami/where, profile(on/off/report) + showprofile line hits, tic/toc with ids, etime, datenum(). The pause prompt works fully offline (browser dialog).');
})();

