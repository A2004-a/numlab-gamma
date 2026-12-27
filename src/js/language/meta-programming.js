/* ===== Step 80 (plan step 11/20): meta-programming – isvar, whereis, fun2string, exists/isdef(where), who/whos upgrade, clearfun ===== */
(function(){
const isSMv=v=>!!v&&v.ct==='cell'&&v.sm===true;
const colS=arr=>arr.length?{ct:'cell',sm:true,r:arr.length,c:1,items:arr.map(STR),names:null,d:[NaN]}:M(0,0,[]);
const nm=a=>{if(!a.length||!isStr(a[0]))throw Error('Wrong type for input argument #1: string expected.');return a[0].str;};
const isFn=n=>funcs.has(n)||typeof F[n]==='function';
F.isvar=a=>BOOL(scope.has(nm(a)));
/* names in a text or a matrix of texts; "l" looks only in the current function, "n" everywhere but there, "a" everywhere */
const each=(a,f)=>{const v=a[0];if(!v||!(isStr(v)||isSMv(v)))throw Error('Wrong type for input argument #1: string expected.');const w=a[1]?toS(a[1])[0].toLowerCase():'a',own=n=>Map.prototype.has.call(scope,n);
  const g=n=>w==='l'?(own(n)?1:0):w==='n'?(globalScope.has(n)&&!(scope===globalScope)?1:scope.has(n)&&!own(n)?1:funcs.has(n)?13:F[n]?5:0):scope.has(n)||CONSTS[n]?1:funcs.has(n)?13:typeof F[n]==='function'?5:0;
  return isStr(v)?S(f(g(v.str))):M(v.r,v.c,v.items.map(q=>f(g(q.str))));};
F.isdef=a=>{const r=each(a,k=>k?1:0);r.b=true;return r;};
F.exists=a=>each(a,k=>k);
F.whereis=a=>{const n=nm(a);if(funcs.has(n))return STR('SCI/user');if(typeof F[n]==='function')return STR('elementary');return M(0,0,[]);};
F.clearfun=a=>{const n=nm(a);return BOOL(funcs.delete(n));};
F.fun2string=a=>{
  let n=a[0];if(isStr(n))n=funcs.get(n.str);else if(n&&n.fn&&n.fn.name)n=funcs.get(n.fn.name)||n.fn;
  if(!n||!n.body)throw Error('fun2string: Wrong type for input argument #1: function expected.');
  const L=['function '+(n.outs.length>1?'['+n.outs.join(',')+']':n.outs.join(''))+(n.outs.length?'='+n.name:n.name)+'('+n.params.join(',')+')'];
  n.body.forEach(s=>L.push('  '+(s.text!==undefined?s.text:'// <'+(s.t||'block')+'>')));L.push('endfunction');return colS(L);};
F.who=a=>{
  const mode=a[0]&&isStr(a[0])?a[0].str:'';const names=[...scope.keys()].sort();
  if(mode==='get'||mode==='local')return colS(names);
  Hooks.emit(' Your variables are:\n\n '+(names.join('  ')||'(none)')+'\n\n Using '+names.length+' variable(s)\n');return null;};
F.whos=a=>{
  const pat=a[0]&&isStr(a[0])?a[0].str:'';let rows=[...scope.entries()].sort((p,q)=>p[0].localeCompare(q[0]));
  if(pat){const re=new RegExp('^'+pat.replace(/[.+^${}()|[\]\\]/g,'\\$&').replace(/\*/g,'.*').replace(/\?/g,'.')+'$');rows=rows.filter(k=>re.test(k[0]));}
  if(!rows.length){Hooks.emit(' No variables defined.');return null;}
  let t=' '+'Name'.padEnd(14)+'Type'.padEnd(14)+'Size'.padEnd(12)+'Bytes'.padStart(8)+'\n';
  rows.forEach(([k,v])=>{t+=' '+k.padEnd(14)+(typeof typeofV==='function'?typeofV(v):clsOf(v)).padEnd(14)+(v.dims?v.dims.join(' by '):v.r+' by '+v.c).padEnd(12)+String(isStr(v)?v.str.length:v.fn?0:v.d?v.d.length*8:0).padStart(8)+'\n';});
  Hooks.emit(t);return null;};
const t=(c,e)=>nlTest('meta',c,e);
t('x=1;disp(isvar("x"))','T');t('disp(isvar("nope_zz"))','F');t('deff("y=ff(x)","y=x+1");disp(isdef("ff"))','T');
t('disp(exists("sin"))','5');t('q=1;disp(exists("q","local"))','1');t('disp(whereis("sin"))','elementary');
t('function y=sq2(x), y=x^2, endfunction; s=fun2string("sq2"); disp(size(s,1))','3');
t('a=1;b=2;v=who("get");disp(size(v,1))','2');t('execstr("zz9=4"); disp(zz9)','4');
addHelp(`cat:Meta-programming
isvar|isvar('x')|%t if x is a variable (not a function).|isvar('x')
whereis|whereis('sin')|Library that holds a function ("elementary" or "SCI/user").|whereis('sin')
fun2string|s = fun2string('f')|Source lines of a user function as a string column.|function y=myf(x), y=x+1, endfunction; fun2string('myf')
clearfun|clearfun('f')|Remove a user-defined function.|clearfun('f')
who|who / names = who('get')|List variable names (or return them as a column).|who('get')
whos|whos / whos('a*')|Table of variables with type, size and bytes; optional wildcard filter.|whos('x*')`);
addNews('Step 80 – Meta-programming','isvar, whereis, fun2string, clearfun; isdef/exists now see functions (exists returns 13/5 like Scilab, exists(n,"local")); who("get"); whos(pattern) with Scilab-style columns.');
})();

