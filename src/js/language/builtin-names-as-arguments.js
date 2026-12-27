/* ===== Step 85 (plan step 1/20): built-in function names as arguments (cellfun(sqrt,..), numderivative(sin,0)), numeric clean, more higher-order functions ===== */
(function(){
['isfunction','funcname','structfun','lsqcurvefit','nlinfit','fminunc','leastsq','lsqrsolve','int2d','intc','intl','karmarkar','odeset','bsearchfn','mapfun','fsolve','fzero'].forEach(n=>FNARG.add(n));
const oClean=F.clean;
F.clean=a=>{
  const x=a[0];
  if(x&&!x.pl&&!x.fn&&x.d&&!isStr(x)){
    const at=a[2]!==undefined?num(a[2],'clean'):(a[1]!==undefined?num(a[1],'clean'):1e-10);
    const rt=a[2]!==undefined?num(a[1],'clean'):1e-10;
    const mx=Math.max(0,...x.d.map(v=>Number.isFinite(v)?Math.abs(v):0));
    const o=x.d.map(v=>Math.abs(v)<=Math.max(at,rt*mx)?0:v);
    const r=M(x.r,x.c,o);if(x.im)r.im=x.im.map(v=>Math.abs(v)<=Math.max(at,rt*mx)?0:v);return r;
  }
  return oClean(a);
};
F.isfunction=a=>BOOL(!!(a[0]&&a[0].fn));
F.funcname=a=>{const h=a[0];if(!h||!h.fn)throw Error('funcname: a function handle is expected');return STR(h.name||'');};
[['disp(cellfun(sqrt,{4,9}))','3'],['disp(arrayfun(sin,[0 0]))','0'],['disp(numderivative(sin,0))','1'],
 ['disp(intg(0,1,exp))','1.718'],['disp(clean([1e-15 1 2e-12]))','1'],['function y=f(x), y=x^2, endfunction; disp(cellfun(f,{2,3}))','9']].forEach(r=>nlTest('handles',r[0],r[1]));
addNews('Step 85 – Function names as arguments','Built-in names can now be passed bare, as in Scilab: cellfun(sqrt,c), arrayfun(sin,x), numderivative(sin,0), intg(0,1,exp), fzero(cos,1). clean(A) now works on numeric matrices. New: isfunction, funcname. 6 new regression tests (test_run).');
})();

