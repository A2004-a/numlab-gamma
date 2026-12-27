/* ---- Step 47 ---- */
Object.assign(F,{
 intg:a=>{if(a.length<3)throw Error('intg: intg(a, b, f)');return F.integral([a[2],a[0],a[1]]);},
 inttrap:a=>F.trapz(a),
 intsplin:a=>{const x=a[0].d,y=(a[1]||a[0]).d;if(!a[1])return F.trapz([a[0]]);const xq=[];for(let i=0;i<x.length-1;i++)for(let k=0;k<10;k++)xq.push(x[i]+(x[i+1]-x[i])*k/10);xq.push(x[x.length-1]);const v=splineEval(x,y,xq);let s=0;for(let i=1;i<xq.length;i++)s+=(xq[i]-xq[i-1])*(v[i]+v[i-1])/2;return S(s);},
 lsq:a=>F['\\']?F['\\'](a):solveLin(a[0],a[1]),
 ndims:a=>S(2),
 size_equal:a=>BOOL(a.every(v=>v.r===a[0].r&&v.c===a[0].c)),
 isdiag:a=>BOOL(a[0].d.every((x,k)=>Math.floor(k/a[0].c)===k%a[0].c||x===0)),
 istril:a=>BOOL(a[0].d.every((x,k)=>k%a[0].c<=Math.floor(k/a[0].c)||x===0)),
 istriu:a=>BOOL(a[0].d.every((x,k)=>k%a[0].c>=Math.floor(k/a[0].c)||x===0)),
 issymmetric:a=>{const m=a[0];if(m.r!==m.c)return BOOL(false);for(let i=0;i<m.r;i++)for(let j=0;j<i;j++)if(Math.abs(m.d[i*m.c+j]-m.d[j*m.c+i])>1e-12*(1+Math.abs(m.d[i*m.c+j])))return BOOL(false);return BOOL(true);}
});
FM.ndgrid=a=>{const x=a[0].d,y=(a[1]||a[0]).d,X=[],Y=[];x.forEach(xv=>y.forEach(yv=>{X.push(xv);Y.push(yv);}));return[M(x.length,y.length,X),M(x.length,y.length,Y)];};
F.ndgrid=a=>FM.ndgrid(a)[0];
