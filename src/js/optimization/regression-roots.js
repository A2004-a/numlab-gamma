/* ---- Step 52: regression, root finding and optimisation ---- */
function numJac(fh,x0,nm){
  const n=x0.d.length,ev=v=>{const r=callFn(fh,[M(x0.r,x0.c,v)]);if(!r||isStr(r)||r.fn)throw Error(nm+': function must return numbers');return r.d;};
  const f0=ev(x0.d.slice()),J=Array.from({length:f0.length},()=>new Array(n));
  for(let j=0;j<n;j++){const h=1e-6*Math.max(1,Math.abs(x0.d[j])),xp=x0.d.slice(),xm=x0.d.slice();xp[j]+=h;xm[j]-=h;const a=ev(xp),b=ev(xm);for(let i=0;i<f0.length;i++)J[i][j]=(a[i]-b[i])/(2*h);}
  return fromRows(J);
}
/* min c.x, A x <= b, x >= 0; the last ne rows are equalities. Two-phase tableau: scaled rows, the largest pivot among tied rows, Bland's rule after many steps */
function simplexLP(c,A,b,ne=0){
  const n=c.length,m=A.length,ns=m-ne,T=[],basis=[],art=[];let na=0;
  const sc=A.map((r,i)=>{let q=0;for(const v of r)q=Math.max(q,Math.abs(v));return q||1;}),need=A.map((r,i)=>i>=ns||b[i]<0);
  need.forEach(v=>{if(v)na++;});const W=n+ns+na;let ai=0;
  for(let i=0;i<m;i++){
    const s=(b[i]<0?-1:1)/sc[i],row=new Array(W+1).fill(0);
    for(let j=0;j<n;j++)row[j]=s*A[i][j];
    if(i<ns)row[n+i]=b[i]<0?-1:1;row[W]=s*b[i];
    if(need[i]){row[n+ns+ai]=1;basis.push(n+ns+ai);ai++;}else basis.push(n+i);
    T.push(row);
  }
  const bmax=1+T.reduce((q,r)=>Math.max(q,Math.abs(r[W])),0);
  const pivot=(l,e)=>{const R=T[l],pv=R[e];for(let j=0;j<=W;j++)R[j]/=pv;R[e]=1;for(let i=0;i<m;i++)if(i!==l){const f=T[i][e];if(f){for(let j=0;j<=W;j++)T[i][j]-=f*R[j];T[i][e]=0;if(Math.abs(T[i][W])<1e-13*bmax)T[i][W]=0;}}basis[l]=e;};
  const run=(cost,lim)=>{
    const cm=cost.reduce((q,v)=>Math.max(q,Math.abs(v)),0)||1;
    for(let it=0;it<20000;it++){
      const bland=it>50*(m+n)||it>5000,inB=new Set(basis);let e=-1,bv=-1e-9*cm;
      for(let j=0;j<lim;j++){if(inB.has(j))continue;let r=cost[j];for(let i=0;i<m;i++){const q=cost[basis[i]];if(q)r-=q*T[i][j];}if(r<bv){e=j;if(bland)break;bv=r;}}
      if(e<0)return 'optimal';
      let cmx=0;for(let i=0;i<m;i++)cmx=Math.max(cmx,T[i][e]);
      const pt=1e-10*Math.max(1,cmx);let best=Infinity,l=-1;
      for(let i=0;i<m;i++)if(T[i][e]>pt)best=Math.min(best,Math.max(0,T[i][W])/T[i][e]);
      if(best===Infinity)return 'unbounded';
      const tie=best+1e-10*(1+best);
      for(let i=0;i<m;i++)if(T[i][e]>pt&&Math.max(0,T[i][W])/T[i][e]<=tie&&(l<0||(bland?basis[i]<basis[l]:T[i][e]>T[l][e])))l=i;
      pivot(l,e);
    }
    throw Error('linprog: iteration limit reached');
  };
  if(na){
    const c1=new Array(W).fill(0);for(let k=0;k<na;k++)c1[n+ns+k]=1;
    run(c1,W);
    let inf=0;for(let i=0;i<m;i++)if(basis[i]>=n+ns)inf+=Math.abs(T[i][W]);
    if(inf>1e-8*bmax*(1+m))throw Error('linprog: the problem is infeasible');
    for(let i=0;i<m;i++)if(basis[i]>=n+ns){let e=-1,q=1e-9;for(let j=0;j<n+ns;j++)if(Math.abs(T[i][j])>q&&!basis.includes(j)){q=Math.abs(T[i][j]);e=j;}T[i][W]=0;if(e>=0)pivot(i,e);}
  }
  const c2=new Array(W).fill(0);for(let j=0;j<n;j++)c2[j]=c[j];
  if(run(c2,n+ns)==='unbounded')throw Error('linprog: the problem is unbounded');
  const x=new Array(n).fill(0);for(let i=0;i<m;i++)if(basis[i]<n)x[basis[i]]=Math.max(0,T[i][W]);
  return{x:x,f:sumf(c.map((v,j)=>v*x[j]))};
}
Object.assign(F,{
  reglin:a=>FM.reglin(a)[0],linreg:a=>FM.reglin(a)[0],
  rsquared:a=>{const y=a[0].d,f=a[1].d;if(y.length!==f.length)throw Error('rsquared: sizes differ');const mu=sumf(y)/y.length;let sr=0,st=0;y.forEach((v,i)=>{sr+=(v-f[i])**2;st+=(v-mu)**2;});return S(st?1-sr/st:1);},
  newton:a=>{
    const g=scalarFn(a[0],'newton'),tol=a[2]?num(a[2],'newton'):1e-12;let x=num(a[1],'newton');
    for(let k=0;k<100;k++){const h=1e-6*Math.max(1,Math.abs(x)),fx=g(x),d=(g(x+h)-g(x-h))/(2*h);if(!d)throw Error('newton: zero derivative');const xn=x-fx/d;if(Math.abs(xn-x)<=tol*(1+Math.abs(xn))){return S(xn);}x=xn;}
    throw Error('newton: no convergence after 100 iterations');
  },
  bisect:a=>{
    const g=scalarFn(a[0],'bisect');let lo=num(a[1],'bisect'),hi=num(a[2],'bisect'),flo=g(lo),fhi=g(hi);
    if(flo*fhi>0)throw Error('bisect: f(a) and f(b) must have opposite signs');
    for(let k=0;k<200;k++){const mid=(lo+hi)/2,fm=g(mid);if(fm===0||(hi-lo)/2<1e-15*(1+Math.abs(mid)))return S(mid);if(flo*fm<0){hi=mid;fhi=fm;}else{lo=mid;flo=fm;}}
    return S((lo+hi)/2);
  },
  secant:a=>{
    const g=scalarFn(a[0],'secant');let x0=num(a[1],'secant'),x1=num(a[2],'secant'),f0=g(x0),f1=g(x1);
    for(let k=0;k<100;k++){if(f1===f0)throw Error('secant: flat step');const x2=x1-f1*(x1-x0)/(f1-f0);x0=x1;f0=f1;x1=x2;f1=g(x1);if(Math.abs(x1-x0)<1e-13*(1+Math.abs(x1)))return S(x1);}
    throw Error('secant: no convergence after 100 iterations');
  },
  jacobian:a=>{const[fh,x0]=sysArgs(a);return numJac(fh,x0,'jacobian');},
  grad:a=>{const[fh,x0]=sysArgs(a);const J=numJac(fh,x0,'grad');return M(x0.d.length,1,J.d.slice(0,x0.d.length));},
  hessian:a=>{
    const[fh,x0]=sysArgs(a),n=x0.d.length,ev=v=>{const r=callFn(fh,[M(x0.r,x0.c,v)]);if(!r||isStr(r)||!r.d.length)throw Error('hessian: function must return a number');return r.d[0];},H=[],f0=ev(x0.d.slice());
    for(let i=0;i<n;i++){H.push([]);for(let j=0;j<n;j++){const hi=1e-4*Math.max(1,Math.abs(x0.d[i])),hj=1e-4*Math.max(1,Math.abs(x0.d[j])),p=(di,dj)=>{const x=x0.d.slice();x[i]+=di;x[j]+=dj;return ev(x);};
      H[i].push(i===j?(p(hi,0)-2*f0+p(-hi,0))/(hi*hi):(p(hi,hj)-p(hi,-hj)-p(-hi,hj)+p(-hi,-hj))/(4*hi*hj));}}
    return fromRows(H);
  },
  lsqcurvefit:a=>FM.lsqcurvefit(a)[0],
  optim:a=>FM.optim(a)[1],
  linprog:a=>FM.linprog(a)[0]
});
F.fminunc=F.fminsearch;
FM.fminunc=FM.fminsearch;
FM.reglin=a=>{
  const x=vecArg(a[0],'reglin').d,y=vecArg(a[1],'reglin').d,n=x.length;if(n!==y.length||n<2)throw Error('reglin: x and y need the same length (at least 2)');
  const mx=sumf(x)/n,my=sumf(y)/n;let sxy=0,sxx=0;x.forEach((v,i)=>{sxy+=(v-mx)*(y[i]-my);sxx+=(v-mx)*(v-mx);});
  if(!sxx)throw Error('reglin: x values are all equal');
  const sl=sxy/sxx,ic=my-sl*mx;let ss=0;x.forEach((v,i)=>{ss+=(y[i]-sl*v-ic)**2;});
  return[S(sl),S(ic),S(n>2?Math.sqrt(ss/(n-2)):0)];
};
FM.lsqcurvefit=a=>{
  if(a.length<4)throw Error('lsqcurvefit: lsqcurvefit(f, p0, x, y)');
  const f=a[0],p0=a[1],x=a[2],y=a[3];
  const cost=v=>{const r=callFn(f,[M(p0.r,p0.c,v),x]);if(!r||isStr(r)||r.d.length!==y.d.length)throw Error('lsqcurvefit: the model must return one value per data point');let s=0;r.d.forEach((q,i)=>{const e=q-y.d[i];s+=e*e;});return s;};
  let o=nelder(cost,p0.d);for(let k=0;k<4;k++)o=nelder(cost,o.x);
  return[M(p0.r,p0.c,o.x),S(o.f)];
};
FM.optim=a=>{const[fh,x0]=sysArgs(a);const o=nelder(vecFn(fh,x0),x0.d);let r=o;for(let k=0;k<3;k++)r=nelder(vecFn(fh,x0),r.x);return[S(r.f),M(x0.r,x0.c,r.x)];};
FM.linprog=a=>{
  if(a.length<3)throw Error('linprog: linprog(c, A, b)  minimises c*x subject to A*x <= b, x >= 0');
  const c=a[0].d,A=rowsOf(a[1]),b=a[2].d;
  if(A.length!==b.length||(A.length&&A[0].length!==c.length))throw Error('linprog: sizes of c, A and b do not match');
  const r=simplexLP(c,A,b);return[M(c.length,1,r.x),S(r.f)];
};
addHelp(String.raw`cat:Regression and optimisation (step 52)
reglin/linreg|[a, b, s] = reglin(x, y)|Least-squares line y = a*x + b; s is the residual standard error.|[a, b] = reglin(1:5, [2.1 3.9 6.2 7.8 10.1])
rsquared|rsquared(y, yfit)|Coefficient of determination of a fit.|rsquared([1 2 3], [1.1 1.9 3.2])
lsqcurvefit|[p, err] = lsqcurvefit(f, p0, x, y)|Fit the parameters of a model f(p, x) to data by least squares.|[p, e] = lsqcurvefit(@(p, x) p(1)*exp(p(2)*x), [1 0.1], 0:4, 2*exp(0.3*(0:4)))
newton|newton(f, x0, tol)|Newton's method with a numerical derivative.|newton(@(x) x^2 - 2, 1)
bisect|bisect(f, a, b)|Root by bisection inside a bracket with a sign change.|bisect(@(x) x^3 - 2, 0, 2)
secant|secant(f, x0, x1)|Secant method root finder.|secant(@(x) cos(x) - x, 0, 1)
jacobian|jacobian(f, x)|Numerical Jacobian of a vector function at x.|jacobian(@(v) [v(1)*v(2); v(1)+v(2)], [2 3])
grad|grad(f, x)|Numerical gradient (column) of a scalar function of a vector.|grad(@(v) v(1)^2 + 3*v(2), [1 2])
hessian|hessian(f, x)|Numerical Hessian of a scalar function.|hessian(@(v) v(1)^2 + v(1)*v(2) + v(2)^2, [0 0])
optim|[fopt, xopt] = optim(f, x0)|Minimise f from x0 (Scilab argument order of results).|[f, x] = optim(@(p) (p(1)-3)^2 + (p(2)+1)^2, [0 0])
fminunc|fminunc(f, x0)|Unconstrained minimisation (same as fminsearch).|fminunc(@(p) sum((p - [1 2]).^2), [0 0])
linprog|[x, f] = linprog(c, A, b)|Linear programming: minimise c*x subject to A*x <= b and x >= 0 (simplex method, negative b allowed).|[x, f] = linprog([-1 -2], [1 1; 1 0; 0 1], [4; 3; 3])
`);
addDemo('demo_optimization.sce',String.raw`// Step 52: regression, solvers and linear programming
x = 0:0.5:4;
y = 2*exp(0.4*x) + 0.05*sin(7*x);
[p, err] = lsqcurvefit(@(p, t) p(1)*exp(p(2)*t), [1 0.1], x, y)
clf(); plot(x, y, 'ro'); t = linspace(0, 4, 100);
plot(t, p(1)*exp(p(2)*t), 'b'); title('Exponential fit'); xgrid();
[a, b] = reglin(x, y)
printf('newton:  %.12f\n', newton(@(x) x^2 - 2, 1));
printf('bisect:  %.12f\n', bisect(@(x) x^3 - 2, 0, 2));
printf('secant:  %.12f\n', secant(@(x) cos(x) - x, 0, 1));
J = jacobian(@(v) [v(1)*v(2); v(1)+v(2)], [2 3])
// maximise x1 + 2*x2 with x1 + x2 <= 4, x1 <= 3, x2 <= 3
[xs, fv] = linprog([-1 -2], [1 1; 1 0; 0 1], [4; 3; 3])
`);
addNews('Step 52 – Regression & optimisation','reglin, rsquared, lsqcurvefit, newton/bisect/secant, jacobian/grad/hessian, optim, fminunc and a simplex linprog. See demo_optimization.sce.');

