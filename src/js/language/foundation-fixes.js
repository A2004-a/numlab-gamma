/* ===== Step 64 (plan step 1/20): foundation fixes + string/stat/numeric gap fill ===== */
(function(){
const mkL=items=>({ct:'list',items:items,names:null,r:1,c:1,d:[NaN]});
const isL=v=>!!v&&v.ct==='list';
const strOf=(v,nm,k)=>{ if(!v||!isStr(v)) throw Error(nm+': argument #'+k+' must be a string'); return v.str; };

/* 1. Every multi-output function can now be used as a single value:  disp(hist(x)), y = mode(x), s = svd(A) ... */
Object.keys(FM).forEach(k=>{
  if(typeof FM[k]!=='function'||typeof F[k]==='function') return;
  F[k]=a=>{ const r=FM[k](a,1); return Array.isArray(r)?r[0]:r; };
});

/* 2. mode(): the Step-63 startup stub swallowed the statistical mode. Scilab has both: mode(0|1|2) is the
      execution mode (ignored here), mode(x) on data returns the most frequent value. */
const execMode=a=>a.length===1&&isS(a[0])&&!a[0].b&&[-1,0,1,2,3,4].includes(a[0].d[0]);
F.mode=a=>{
  if(!a.length) return S(0);
  if(execMode(a)) return null;
  if(isStr(a[0])||a[0].fn) throw Error('mode: numeric argument expected');
  return reduceDim(a[0],a[1],d=>modeOf(d)[0],'mode');
};

/* 3. strings: strsplit / strjoin / tokens  (string vectors are returned as lists, index with L(i)) */
FM.strsplit=a=>{
  const s=strOf(a[0],'strsplit',1);
  let parts;
  if(a[1]===undefined||(!isStr(a[1])&&!a[1].d.length)) parts=s.split('');
  else if(isStr(a[1])){ const sep=a[1].str; parts=sep===''?s.split(''):s.split(sep); }
  else { const idx=a[1].d.slice().sort((x,y)=>x-y); parts=[]; let p=0; idx.forEach(i=>{ parts.push(s.slice(p,i)); p=i; }); parts.push(s.slice(p)); }
  return [mkL(parts.map(STR)), STR('')];
};
F.strsplit=a=>FM.strsplit(a)[0];
F.strjoin=a=>{
  const L=a[0]; if(!isL(L)) throw Error('strjoin: first argument must be a list of strings (e.g. from strsplit)');
  const d=a[1]===undefined?' ':strOf(a[1],'strjoin',2);
  return STR(L.items.map(v=>{ if(!isStr(v)) throw Error('strjoin: all list elements must be strings'); return v.str; }).join(d));
};
F.tokens=a=>{
  const s=strOf(a[0],'tokens',1), dl=a[1]===undefined?[' ','\t','\n']:strOf(a[1],'tokens',2).split('');
  const out=[]; let cur='';
  for(const ch of s){ if(dl.includes(ch)){ if(cur){out.push(cur);cur='';} } else cur+=ch; }
  if(cur) out.push(cur);
  return mkL(out.map(STR));
};

/* 4. statistics: quart / perctl (Scilab names) */
const sortedOf=(x,nm)=>{ if(!x||isStr(x)||x.fn) throw Error(nm+': numeric argument expected'); return x.d.filter(v=>!Number.isNaN(v)).sort((p,q)=>p-q); };
F.quart=a=>{
  const x=a[0];
  if(x.r===1||x.c===1){ const s=sortedOf(x,'quart'); return M(3,1,[quantile5(s,.25),quantile5(s,.5),quantile5(s,.75)]); }
  const out=[]; for(let j=0;j<x.c;j++){ const s=[]; for(let i=0;i<x.r;i++) s.push(x.d[i*x.c+j]); s.sort((p,q)=>p-q); out.push([quantile5(s,.25),quantile5(s,.5),quantile5(s,.75)]); }
  return M(3,x.c,Array.from({length:3*x.c},(_,k)=>out[k%x.c][Math.floor(k/x.c)]));
};
F.perctl=a=>{
  const s=sortedOf(a[0],'perctl'), p=a[1];
  if(!p||isStr(p)) throw Error('perctl: percentages expected as second argument');
  return M(p.r,p.c,p.d.map(v=>{ if(v<0||v>100) throw Error('perctl: percentages must be between 0 and 100'); return quantile5(s,v/100); }));
};

/* 5. fplot2d(x, f [,style]) : evaluate a function handle / function name on the points x and plot it */
F.fplot2d=a=>{
  if(a.length<2) throw Error('fplot2d: usage fplot2d(x, f [, style])');
  const x=a[0], f=a[1];
  if(isStr(x)||x.fn) throw Error('fplot2d: x must be numeric');
  const y=x.d.map(v=>{ const r=callFn(f,[S(v)]); if(!r||isStr(r)||r.fn||!r.d.length) throw Error('fplot2d: function must return a number'); return r.d[0]; });
  return F.plot([M(x.r,x.c,x.d.slice()),M(x.r,x.c,y)].concat(a.slice(2).filter(isStr)));
};

/* 6. conv2(a, b [,'full'|'same'|'valid']) */
F.conv2=a=>{
  const A=a[0],B=a[1],shape=a[2]?strOf(a[2],'conv2',3):'full';
  if(!A||!B||isStr(A)||isStr(B)) throw Error('conv2: two numeric matrices expected');
  const R=A.r+B.r-1,C=A.c+B.c-1,out=new Array(R*C).fill(0);
  for(let i=0;i<A.r;i++)for(let j=0;j<A.c;j++){ const v=A.d[i*A.c+j]; if(!v) continue;
    for(let k=0;k<B.r;k++)for(let l=0;l<B.c;l++) out[(i+k)*C+(j+l)]+=v*B.d[k*B.c+l]; }
  const full=M(R,C,out);
  if(shape==='full') return full;
  const pick=(r0,c0,nr,nc)=>{ const d=[]; for(let i=0;i<nr;i++)for(let j=0;j<nc;j++) d.push(out[(r0+i)*C+c0+j]); return M(nr,nc,d); };
  if(shape==='same') return pick(Math.ceil((B.r-1)/2),Math.ceil((B.c-1)/2),A.r,A.c);
  if(shape==='valid'){ const nr=A.r-B.r+1,nc=A.c-B.c+1; return nr<1||nc<1?M(0,0,[]):pick(B.r-1,B.c-1,nr,nc); }
  throw Error('conv2: shape must be \'full\', \'same\' or \'valid\'');
};

/* 7. double integrals: dblquad / integral2 (tensor Gauss-Legendre, composite) */
const GL=(()=>{ const x=[-0.9061798459386640,-0.5384693101056831,0,0.5384693101056831,0.9061798459386640],w=[0.2369268850561891,0.4786286704993665,0.5688888888888889,0.4786286704993665,0.2369268850561891]; return {x,w}; })();
const quad2=(f,xa,xb,ya,yb,n)=>{
  const hx=(xb-xa)/n,hy=(yb-ya)/n; let s=0;
  for(let i=0;i<n;i++)for(let j=0;j<n;j++){
    const cx=xa+(i+.5)*hx,cy=ya+(j+.5)*hy;
    for(let p=0;p<5;p++)for(let q=0;q<5;q++){
      const r=callFn(f,[S(cx+GL.x[p]*hx/2),S(cy+GL.x[q]*hy/2)]);
      if(!r||isStr(r)||r.fn||!r.d.length) throw Error('dblquad: function must return a number');
      s+=GL.w[p]*GL.w[q]*r.d[0];
    }
  }
  return s*hx*hy/4;
};
const dbl=nm=>a=>{
  if(a.length<5) throw Error(nm+': usage '+nm+'(f, xa, xb, ya, yb)');
  const xa=num(a[1],nm),xb=num(a[2],nm),ya=num(a[3],nm),yb=num(a[4],nm);
  let n=4,prev=quad2(a[0],xa,xb,ya,yb,n);
  for(let k=0;k<4;k++){ n*=2; const cur=quad2(a[0],xa,xb,ya,yb,n); if(Math.abs(cur-prev)<=1e-10*Math.max(1,Math.abs(cur))) return S(cur); prev=cur; }
  return S(prev);
};
F.dblquad=dbl('dblquad'); F.integral2=dbl('integral2');

addHelp(`cat:Step 64 additions
mode|m = mode(x) / [m, f] = mode(x)|Most frequent value of x (and its count). mode(0) keeps working as the Scilab execution-mode command.|mode([1 1 2 3 3 3])
strsplit|L = strsplit(s, sep)|Split a string at a separator (no separator: split into characters). The pieces come back as a list: L(1), L(2)...|L = strsplit('a,b,c', ',')
strjoin|s = strjoin(L, delim)|Join a list of strings (for example from strsplit or tokens) with a delimiter.|strjoin(strsplit('a b c', ' '), '-')
tokens|L = tokens(s, delims)|Split a string into non-empty tokens; default delimiters are blank, tab and newline.|tokens('  x  y z ')
quart|q = quart(x)|The three quartiles [Q1; median; Q3] of a vector (per column for a matrix).|quart(1:9)
perctl|p = perctl(x, pct)|Percentiles of x for percentages between 0 and 100.|perctl(1:100, [10 50 90])
fplot2d|fplot2d(x, f [, style])|Evaluate a function handle or function name at the points x and plot the curve.|fplot2d(0:0.1:6.3, @sin)
conv2|c = conv2(a, b [, shape])|Two-dimensional convolution; shape is 'full', 'same' or 'valid'.|conv2([1 2;3 4], [1 1;1 1])
dblquad/integral2|dblquad(f, xa, xb, ya, yb)|Double integral of f(x, y) over a rectangle (adaptive Gauss-Legendre).|dblquad(@(x,y) x.*y, 0, 1, 0, 2)
`);
})();
addDemo('demo_step64_foundation.sce',String.raw`// Step 64: foundation fixes and new functions
// 1. multi-output functions work as plain values again
disp(mode([1 1 2 3 3 3]))
[m, f] = mode([4 4 4 9])
// 2. strings
L = strsplit('red,green,blue', ',');
disp(L(2))
disp(strjoin(L, ' + '))
disp(tokens('  split   these  words '))
// 3. statistics
disp(quart(1:9))
disp(perctl(1:100, [10 50 90]))
// 4. numerics
disp(conv2([1 2;3 4], [1 1;1 1]))
disp(dblquad(@(x,y) x.*y, 0, 1, 0, 2))
fplot2d(0:0.05:6.3, @sin)
xtitle('fplot2d(x, @sin)')
`);
addNews('Step 64 – Foundation fixes','Fixed: mode(x) was broken by the Step 63 stub, and multi-output functions (hist, lu, qr, svd...) could not be used as single values. New: strsplit, strjoin, tokens, quart, perctl, fplot2d, conv2, dblquad/integral2. See demo_step64_foundation.');

