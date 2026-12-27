/* ---- Step 36 ---- */
FM.deconv=a=>{const r=a[0].d.slice(),b=a[1].d,q=[],m=r.length-b.length;if(m<0)return[S(0),M(1,r.length,r.slice())];for(let i=0;i<=m;i++){const c=r[i]/b[0];q.push(c);for(let j=0;j<b.length;j++)r[i+j]-=c*b[j];}return[M(1,q.length,q),M(1,r.length,r)];};
function permsOf(v){if(v.length<=1)return[v.slice()];const o=[];v.forEach((x,i)=>permsOf(v.slice(0,i).concat(v.slice(i+1))).forEach(p=>o.push([x].concat(p))));return o;}
function rows2M(R,n){return M(R.length,n,[].concat(...R));}
Object.assign(F,{
 polyder:a=>{const p=a[0].d,n=p.length-1;return n<1?S(0):M(1,n,p.slice(0,n).map((c,i)=>c*(n-i)));},
 polyint:a=>{const p=a[0].d,n=p.length;return M(1,n+1,p.map((c,i)=>c/(n-i)).concat([a[1]?num(a[1],'polyint'):0]));},
 deconv:a=>FM.deconv(a)[0],
 horner:a=>F.polyval(a),
 rot90:a=>{let m=a[0],k=((a[1]?num(a[1],'rot90'):1)%4+4)%4;while(k--){const d=new Array(m.d.length);for(let i=0;i<m.r;i++)for(let j=0;j<m.c;j++)d[(m.c-1-j)*m.r+i]=m.d[i*m.c+j];m=M(m.c,m.r,d);}return m;},
 issquare:a=>BOOL(a[0].r===a[0].c),
 bool2s:a=>M(a[0].r,a[0].c,a[0].d.map(x=>x?1:0)),
 perms:a=>{const v=a[0].d;if(v.length>8)throw Error('perms: at most 8 elements');const idx=v.map((_,i)=>i).sort((p,q)=>p-q),P=permsOf(idx).reverse();return rows2M(P.map(p=>p.map(i=>v[i])),v.length);},
 combinator:a=>{const n=num(a[0],'combinator'),k=num(a[1],'combinator'),R=[];(function rec(s,c){if(c.length===k){R.push(c);return;}for(let i=s;i<=n;i++)rec(i+1,c.concat([i]));})(1,[]);return R.length?rows2M(R,k):M(0,k,[]);},
 sinc:a=>map(a[0],x=>x===0?1:Math.sin(x)/x),
 derivative:a=>{const g=scalarFn(a[0],'derivative'),h=a[2]?num(a[2],'derivative'):0;return map(a[1],x=>{const e=h||1e-6*Math.max(1,Math.abs(x));return(g(x+e)-g(x-e))/(2*e);});},
 real:a=>a[0],imag:a=>map(a[0],()=>0),conj:a=>a[0],angle:a=>map(a[0],x=>x<0?Math.PI:0),isreal:()=>BOOL(true)
});
F.numderivative=F.derivative;
