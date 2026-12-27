/* ===== Step 124 (plan step 6/20): optimization III – neldermead, fminimax, lsqlin, glpk (LP and mixed-integer, branch & bound) ===== */
(function(){
const hasV=v=>v&&!isStr(v)&&v.d&&v.d.length>0;
const num=(v,n)=>{if(!v||isStr(v)||!v.d)throw Error(n+': numeric argument expected');return v;};
const evP=evaluate;evaluate=function(s,c){return evP(typeof s==='string'?s.replace(/@\(([^()]*)\)\(/g,'@($1) ('):s,c);};
FM.neldermead=(a,no)=>{if(a.length<2)throw Error('neldermead: usage [x,fval,flag] = neldermead(f, x0 [, tol, maxiter])');
  const[fh,x0]=sysArgs(a),f=vecFn(fh,x0);let x=x0.d.slice(),o;
  for(let k=0;k<3;k++){o=nelder(f,x);if(k>0&&Math.abs(f(o.x)-f(x))<1e-14)break;x=o.x;}
  return[M(x0.r,x0.c,o.x),S(o.f),S(1)];};
F.neldermead=a=>FM.neldermead(a)[0];
FM.fminimax=(a,no)=>{if(a.length<2)throw Error('fminimax: usage [x,fval,maxfval] = fminimax(f, x0)');
  const[fh,x0]=sysArgs(a),vf=v=>{const r=callFn(fh,[M(x0.r,x0.c,v)]);if(!r||isStr(r)||!r.d.length)throw Error('fminimax: f must return a vector');return r.d;};
  const g=v=>NLMXMAX(vf(v));let x=x0.d.slice(),best=g(x);
  for(let k=0;k<8;k++){const o=nelder(g,x);const sm=o.x.map((v,i)=>v);if(o.f<best-1e-15||k===0){best=o.f;x=sm;}else break;
    x=x.map((v,i)=>v*(1+1e-7*((k%2)?1:-1)));}
  const o2=nelder(g,x);if(o2.f<=best){x=o2.x;best=o2.f;}
  return[M(x0.r,x0.c,x),M(vf(x).length,1,vf(x)),S(best)];};
F.fminimax=a=>FM.fminimax(a)[0];
FM.lsqlin=(a,no)=>{if(a.length<2)throw Error('lsqlin: usage [x,resnorm,residual] = lsqlin(C, d [, A, b, Aeq, beq, lb, ub])');
  const C=num(a[0],'lsqlin'),d=num(a[1],'lsqlin').d,m=C.r,n=C.c;if(d.length!==m)throw Error('lsqlin: C and d have incompatible sizes');
  const H=[],f=[];for(let i=0;i<n;i++)for(let j=0;j<n;j++){let s=0;for(let k=0;k<m;k++)s+=C.d[k*n+i]*C.d[k*n+j];H.push(s);}
  for(let i=0;i<n;i++){let s=0;for(let k=0;k<m;k++)s-=C.d[k*n+i]*d[k];f.push(s);}
  const x=FM.quadprog([M(n,n,H),M(n,1,f)].concat(a.slice(2)))[0];
  const r=[];for(let k=0;k<m;k++){let s=-d[k];for(let j=0;j<n;j++)s+=C.d[k*n+j]*x.d[j];r.push(s);}
  return[x,S(r.reduce((s,v)=>s+v*v,0)),M(m,1,r)];};
F.lsqlin=a=>FM.lsqlin(a)[0];
FM.glpk=(a,no)=>{if(a.length<3)throw Error('glpk: usage [xmin,fmin,status] = glpk(c, A, b, lb, ub, ctype, vartype, sense)');
  const c0=num(a[0],'glpk').d,n=c0.length,Ar=rowsOf(a[1]),b=a[2].d,m=Ar.length;
  if(Ar.length&&Ar[0].length!==n)throw Error('glpk: size of A does not match c');if(b.length!==m)throw Error('glpk: size of b does not match A');
  const ct=hasV(a[5])||(a[5]&&isStr(a[5]))?(isStr(a[5])?a[5].str:''):'',vt=a[6]&&isStr(a[6])?a[6].str:'',sense=hasV(a[7])?a[7].d[0]:1;
  const c=c0.map(v=>sense<0?-v:v),A=[],bb=[],E=[],be=[];
  for(let i=0;i<m;i++){const t=(ct[i]||'S').toUpperCase();if(t==='U'){A.push(Ar[i]);bb.push(b[i]);}else if(t==='L'){A.push(Ar[i].map(v=>-v));bb.push(-b[i]);}else if(t==='S'){E.push(Ar[i]);be.push(b[i]);}}
  let lb0=hasV(a[3])?a[3].d.slice():new Array(n).fill(0),ub0=hasV(a[4])?a[4].d.slice():new Array(n).fill(Infinity);
  const lp=(lb,ub)=>{try{const r=FM.linprog([M(1,n,c),A.length?M(A.length,n,A.flat()):M(0,0,[]),M(bb.length,1,bb),E.length?M(E.length,n,E.flat()):M(0,0,[]),M(be.length,1,be),M(n,1,lb),M(n,1,ub)]);
    return{x:r[0].d,f:r[1].d[0]};}catch(e){return/unbounded/.test(e.message)?{u:1}:null;}};
  const isInt=j=>(vt[j]||'C').toUpperCase()==='I';let best=null,unb=false,nodes=0;
  const bnb=(lb,ub)=>{if(++nodes>5000)return;const r=lp(lb,ub);if(!r)return;if(r.u){unb=true;return;}if(best&&r.f>=best.f-1e-9)return;
    const j=r.x.findIndex((v,k)=>isInt(k)&&Math.abs(v-Math.round(v))>1e-7);
    if(j<0){best={x:r.x.map((v,k)=>isInt(k)?Math.round(v):v),f:r.f};return;}
    const u2=ub.slice();u2[j]=Math.floor(r.x[j]);bnb(lb,u2);const l2=lb.slice();l2[j]=Math.ceil(r.x[j]);bnb(l2,ub);};
  bnb(lb0,ub0);
  if(unb&&!best)return[M(n,1,new Array(n).fill(NaN)),S(NaN),S(6),S(0)];
  if(!best)return[M(n,1,new Array(n).fill(NaN)),S(NaN),S(4),S(0)];
  return[M(n,1,best.x),S(sense<0?-best.f:best.f),S(5),S(0)];};
F.glpk=a=>FM.glpk(a)[0];
addHelp(String.raw`cat:Optimization III (step 124)
neldermead|[x,fval,flag] = neldermead(f,x0)|Derivative-free Nelder-Mead simplex minimisation with automatic restarts.|[x,fv]=neldermead(@(p)(p(1)-1)^2+(p(2)-2)^2,[0 0])
fminimax|[x,fval,maxfval] = fminimax(f,x0)|Minimise the largest component of the vector function f(x).|[x,fv,m]=fminimax(@(x)[(x-1)^2;(x+1)^2],0.5)
lsqlin|[x,resnorm,residual] = lsqlin(C,d,A,b,Aeq,beq,lb,ub)|Linear least squares: minimise norm(C*x-d)^2 subject to linear constraints and bounds.|x=lsqlin([1 0;0 1],[1;2],[],[],[],[],[0;0],[0.5;0.5])
glpk|[xmin,fmin,status] = glpk(c,A,b,lb,ub,ctype,vartype,sense)|Linear / mixed-integer programming. ctype U (<=), L (>=), S (=); vartype C or I; sense 1 = min, -1 = max. status 5 = optimal, 4 = infeasible, 6 = unbounded.|[x,f]=glpk([5;4],[6 4;1 2],[24;6],[0;0],[],"UU","CC",-1)`);
addNews('Step 124 – optimization III','neldermead, fminimax, lsqlin (constrained least squares) and glpk (LP and integer programming with branch and bound).');
nlTest('step124','[x,f]=neldermead(@(p)(p(1)-1)^2+(p(2)-2)^2,[0 0]); disp(round(x*1000)/1000)','1.');
nlTest('step124','[x,f,m]=fminimax(@(x)[(x-1)^2;(x+1)^2],0.5); disp(round(m*100)/100)','1.');
nlTest('step124','x=lsqlin([1 0;0 1],[1;2],[],[],[],[],[0;0],[0.5;0.5]); disp(x\')','0.5');
nlTest('step124','[x,f,s]=glpk([5;4],[6 4;1 2],[24;6],[0;0],[],"UU","CC",-1); disp(f); disp(s)','21.');
nlTest('step124','[x,f]=glpk([1;2],[2 2],[3],[0;0],[],"L","II",1); disp(f)','2.');
nlTest('step124','f=@(p)(p-1)^2; disp(f(3))','4.');
})();

