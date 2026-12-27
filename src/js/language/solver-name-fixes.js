/* ===== Step 137 (plan step 1/20): audit fixes – bare user-function names for solvers, indexed assignment into struct fields / cell contents (s.v(2)=50, c{2}(3)=7) ===== */
try{(function(){
['neldermead','fminimax','integrate','pcg','bicgstab','cgs','gmres','newton','bisect','secant'].forEach(n=>FNARG.add(n));
const rs1=runStatement;
runStatement=function(s,sup){
  const t=s.trim();let m;
  /* s.a.b(idx) = rhs   or   c{k}(idx) = rhs  ->  read element, assign into the copy, write back */
  if((m=t.match(/^([A-Za-z_]\w*(?:\.[A-Za-z_]\w*)+|[A-Za-z_]\w*\{[^{}=]*\})\(([^=]*)\)\s*=(?!=)\s*([\s\S]+)$/))&&scope.has(m[1].split(/[.{]/)[0])){
    const root=m[1].split(/[.{]/)[0],T='__nl_tmp';
    try{
      rs1(T+' = '+m[1],true);
      rs1(T+'('+m[2]+') = '+m[3],true);
      rs1(m[1]+' = '+T,true);
    }finally{scope.delete(T);}
    if(!sup){const v=scope.get(root);Hooks.emit(fmtVal(root,v));}
    return;
  }
  return rs1(s,sup);
};
[['s.v=[1 2 3];s.v(2)=50;disp(s.v)','50'],['c={1,[1 2]};c{2}(3)=7;disp(c{2})','7'],
 ['function y=f(x),y=(x(1)-1)^2+(x(2)-2)^2,endfunction;x=neldermead(f,[0 0]);disp(round(x))','2'],
 ['t=struct("m",eye(2,2));t.m(1,2)=5;disp(t.m(1,2))','5']].forEach(r=>nlTest('step137',r[0],r[1]));
addNews('Step 1 – Audit','s.field(i)=v and c{k}(i)=v now work; neldermead/fminimax/pcg/bicgstab/cgs/gmres/newton/bisect/secant accept bare function names (neldermead(f,x0)).');
})();}catch(e){console.error('step 137 failed',e);}
