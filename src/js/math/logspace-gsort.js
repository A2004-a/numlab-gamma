/* ---- Step 26 ---- */
const gs26=a=>{const x=a[0],d=a.find((v,i)=>i>0&&isStr(v)&&/^[di]$/.test(v.str)),asc=!!d&&d.str==='i',ix=x.d.map((_,i)=>i).sort((p,q)=>asc?x.d[p]-x.d[q]:x.d[q]-x.d[p]);return[M(x.r,x.c,ix.map(i=>x.d[i])),M(x.r,x.c,ix.map(i=>i+1))];};
Object.assign(F,{
 logspace:a=>{const lo=num(a[0],'logspace'),hi=num(a[1],'logspace'),n=a[2]?num(a[2],'logspace'):50;return M(1,n,Array.from({length:n},(_,k)=>Math.pow(10,n===1?hi:lo+(hi-lo)*k/(n-1))));},
 gsort:a=>gs26(a)[0],
 int:a=>map(a[0],Math.trunc),
 nextpow2:a=>map(a[0],x=>x===0?0:Math.ceil(Math.log2(Math.abs(x)))),
 sec:un(x=>1/Math.cos(x),'sec'),csc:un(x=>1/Math.sin(x),'csc'),cot:un(x=>1/Math.tan(x),'cot'),
 cummax:a=>{let m=-Infinity;return map(a[0],x=>(m=Math.max(m,x)));},
 cummin:a=>{let m=Infinity;return map(a[0],x=>(m=Math.min(m,x)));},
 bitand:a=>elem(a[0],a[1],(x,y)=>x&y),bitor:a=>elem(a[0],a[1],(x,y)=>x|y),bitxor:a=>elem(a[0],a[1],(x,y)=>x^y)
});
FM.gsort=gs26;
