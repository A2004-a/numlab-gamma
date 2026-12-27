/* ===== Step 206 (3D plan VIII, step 1/20): solids and space curves – cone, mobius, klein, helicoid, catenoid, enneper, dini, extrude, helix, knot ===== */
(function(){
try{
const num=v=>!!v&&!isStr(v)&&!v.fn&&!v.ct&&!!v.d;
const lin=(a,b,n)=>{const o=[];for(let i=0;i<n;i++)o.push(a+(b-a)*i/(n-1));return o;};
const cnt=(a,k,def,nm)=>{const v=a[k];if(v===undefined)return def;
  if(!num(v)||v.d.length!==1||!(v.d[0]>=2)||Math.floor(v.d[0])!==v.d[0])throw Error(nm+': the number of points n must be a whole number of 2 or more.');
  return Math.min(300,v.d[0]);};
const grid=(r,c,fx,fy,fz)=>{const X=[],Y=[],Z=[];for(let i=0;i<r;i++)for(let j=0;j<c;j++){X.push(fx(i,j));Y.push(fy(i,j));Z.push(fz(i,j));}return[M(r,c,X),M(r,c,Y),M(r,c,Z)];};
const pos=(a,k,def,nm,what)=>{const v=a[k];if(v===undefined)return def;if(!num(v)||v.d.length!==1||!(v.d[0]>0))throw Error(nm+': '+what+' must be a positive number.');return v.d[0];};
/* parametric surface on u in [u0,u1] (columns) and v in [v0,v1] (rows) */
const par=(n,u0,u1,v0,v1,f)=>{const u=lin(u0,u1,n),v=lin(v0,v1,n);return grid(n,n,(i,j)=>f(u[j],v[i])[0],(i,j)=>f(u[j],v[i])[1],(i,j)=>f(u[j],v[i])[2]);};
const TP=2*Math.PI;
const GEN={
 cone:a=>{const r=pos(a,0,1,'cone','the radius r'),h=pos(a,1,1,'cone','the height h'),n=cnt(a,2,30,'cone'),th=lin(0,TP,n+1),m=11;
   return grid(m,n+1,(i,j)=>r*i/(m-1)*Math.cos(th[j]),(i,j)=>r*i/(m-1)*Math.sin(th[j]),(i,j)=>h*(1-i/(m-1)));},
 mobius:a=>{const n=cnt(a,0,40,'mobius');return par(n,0,TP,-0.4,0.4,(u,v)=>[(1+v*Math.cos(u/2))*Math.cos(u),(1+v*Math.cos(u/2))*Math.sin(u),v*Math.sin(u/2)]);},
 klein:a=>{const n=cnt(a,0,50,'klein');return par(n,0,TP,0,TP,(u,v)=>{const q=2+Math.cos(u/2)*Math.sin(v)-Math.sin(u/2)*Math.sin(2*v);return[q*Math.cos(u),q*Math.sin(u),Math.sin(u/2)*Math.sin(v)+Math.cos(u/2)*Math.sin(2*v)];});},
 helicoid:a=>{const n=cnt(a,0,40,'helicoid');return par(n,0,4*Math.PI,-1,1,(u,v)=>[v*Math.cos(u),v*Math.sin(u),u/2]);},
 catenoid:a=>{const n=cnt(a,0,40,'catenoid');return par(n,0,TP,-1.5,1.5,(u,v)=>[Math.cosh(v)*Math.cos(u),Math.cosh(v)*Math.sin(u),v]);},
 enneper:a=>{const n=cnt(a,0,40,'enneper');return par(n,-2,2,-2,2,(u,v)=>[u-u*u*u/3+u*v*v,v-v*v*v/3+v*u*u,u*u-v*v]);},
 dini:a=>{const n=cnt(a,0,50,'dini');return par(n,0,4*Math.PI,0.02,2,(u,v)=>[Math.cos(u)*Math.sin(v),Math.sin(u)*Math.sin(v),Math.cos(v)+Math.log(Math.tan(v/2))+0.2*u]);}
};
Object.keys(GEN).forEach(nm=>{
  FM[nm]=(a,n)=>{const o=GEN[nm](a);if(n>=1)return o;F.surf(o);return[];};
  F[nm]=a=>{F.surf(GEN[nm](a));return null;};
});
/* extrude(x, y, h [, scale [, n]]): closed profile (x,y) pushed along z, optionally tapering to the given scale */
const extr=a=>{
  if(a.length<3||!num(a[0])||!num(a[1])||!num(a[2]))throw Error('extrude: usage [X,Y,Z] = extrude(x, y, h [, scale [, n]])');
  const x=a[0].d,y=a[1].d;if(x.length!==y.length||x.length<3)throw Error('extrude: x and y must be vectors of the same length (at least 3 points).');
  const h=a[2].d[0],sc=a[3]!==undefined?a[3].d[0]:1,n=cnt(a,4,2,'extrude');
  if(!isFinite(h)||h===0)throw Error('extrude: the height h must be a non-zero number.');if(!isFinite(sc)||sc<0)throw Error('extrude: scale must be zero or more.');
  const cx=x.reduce((s,v)=>s+v,0)/x.length,cy=y.reduce((s,v)=>s+v,0)/y.length,m=x.length+(x[0]===x[x.length-1]&&y[0]===y[y.length-1]?0:1),k=i=>i%x.length;
  return grid(n,m,(i,j)=>{const s=1+(sc-1)*i/(n-1);return cx+(x[k(j)]-cx)*s;},(i,j)=>{const s=1+(sc-1)*i/(n-1);return cy+(y[k(j)]-cy)*s;},(i,j)=>h*i/(n-1));};
FM.extrude=(a,n)=>{const o=extr(a);if(n>=1)return o;F.surf(o);return[];};F.extrude=a=>{F.surf(extr(a));return null;};
/* space curves */
const curveOut=(nm,x,y,z)=>[M(x.length,1,x),M(y.length,1,y),M(z.length,1,z)];
const helixF=a=>{const r=pos(a,0,1,'helix','the radius r'),p=pos(a,1,1,'helix','the pitch'),t=pos(a,2,3,'helix','the number of turns'),n=cnt(a,3,200,'helix'),th=lin(0,TP*t,n);
  return curveOut('helix',th.map(v=>r*Math.cos(v)),th.map(v=>r*Math.sin(v)),th.map(v=>p*v/TP));};
const knotF=a=>{let t=lin(0,TP,400),x,y,z;
  if(a.length&&isStr(a[0])){const s=a[0].str.toLowerCase();
    if(s==='figure8'){x=t.map(v=>(2+Math.cos(2*v))*Math.cos(3*v));y=t.map(v=>(2+Math.cos(2*v))*Math.sin(3*v));z=t.map(v=>Math.sin(4*v));}
    else if(s==='trefoil'){a=[];}
    else throw Error('knot: unknown name \"'+a[0].str+'\" - use \"trefoil\", \"figure8\" or knot(p, q).');}
  if(!x){const p=a[0]!==undefined?a[0].d[0]:2,q=a[1]!==undefined?a[1].d[0]:3;
    if(!(p>=1&&q>=1)||Math.floor(p)!==p||Math.floor(q)!==q)throw Error('knot: p and q must be whole numbers of 1 or more.');
    t=lin(0,TP,Math.max(400,60*(p+q)));x=t.map(v=>(Math.cos(q*v)+2)*Math.cos(p*v));y=t.map(v=>(Math.cos(q*v)+2)*Math.sin(p*v));z=t.map(v=>-Math.sin(q*v));}
  return curveOut('knot',x,y,z);};
[['helix',helixF],['knot',knotF]].forEach(([nm,fn])=>{
  FM[nm]=(a,n)=>{const o=fn(a);if(n>=1)return o;F.plot3(o.map(m=>M(1,m.d.length,m.d)));return[];};
  F[nm]=a=>{F.plot3(fn(a).map(m=>M(1,m.d.length,m.d)));return null;};
});
['cone','mobius','klein','helicoid','catenoid','enneper','dini','extrude','helix','knot'].forEach(n=>{if(window.__cmdSyntax)window.__cmdSyntax.add(n);});
if(window.nlTest){[
 ['[X,Y,Z]=cone(2,3,12); disp(size(X)); disp(max(Z))','3'],
 ['[X,Y,Z]=cone(2,3,12); disp(round(max(X)))','2'],
 ['[X,Y,Z]=mobius(20); disp(size(X))','20'],
 ['[X,Y,Z]=klein(24); disp(size(Z,1))','24'],
 ['[X,Y,Z]=catenoid(20); disp(round(max(Z)*10))','15'],
 ['[X,Y,Z]=helicoid(20); disp(round(max(Z)))','6'],
 ['[X,Y,Z]=enneper(10); disp(size(X,2))','10'],
 ['[X,Y,Z]=dini(20); disp(size(Y))','20'],
 ['t=0:0.5:6; [X,Y,Z]=extrude([0 1 1 0],[0 0 1 1],2); disp(size(X)); disp(max(Z))','2'],
 ['[X,Y,Z]=extrude([0 1 1 0],[0 0 1 1],2,0.5,5); disp(size(Z,1)); disp(round(100*(max(X)-min(X))/1))','5'],
 ['[x,y,z]=helix(1,2,3,100); disp(size(x)); disp(round(max(z)))','6'],
 ['[x,y,z]=knot(\"figure8\"); disp(size(x,1)>100)','T'],
 ['[x,y,z]=knot(3,5); disp(round(max(x)))','3'],
 ['clf(); cone(1,2); mobius(); disp(size(gca().children))','2'],
 ['clf(); helix(); knot(); disp(size(gca().children))','2'],
 ['try, cone(-1); catch, disp(lasterror()); end','positive'],
 ['try, knot(\"nope\"); catch, disp(lasterror()); end','unknown name'],
 ['try, extrude([1 2],[1 2],1); catch, disp(lasterror()); end','at least 3'],
].forEach(r=>nlTest('3d-solids',r[0],r[1]));}
addHelp(`cat:3D graphics
cone|[X,Y,Z] = cone([r, h, n])|Cone with base radius r and height h (apex at z = h). Without outputs it draws the cone.|clf(); cone(1, 2, 40)
mobius|[X,Y,Z] = mobius([n])|Moebius strip, a surface with one side and one edge.|clf(); mobius(60)
klein|[X,Y,Z] = klein([n])|Figure-8 immersion of the Klein bottle.|clf(); klein(60)
helicoid|[X,Y,Z] = helicoid([n])|Helicoid, a ruled minimal surface that winds around the z axis.|clf(); helicoid(50)
catenoid|[X,Y,Z] = catenoid([n])|Catenoid, the minimal surface spanned by two circles.|clf(); catenoid(50)
enneper|[X,Y,Z] = enneper([n])|Enneper's minimal surface (self-intersecting for large parameters).|clf(); enneper(50)
dini|[X,Y,Z] = dini([n])|Dini's surface, a twisted pseudosphere of constant negative curvature.|clf(); dini(60)
extrude|[X,Y,Z] = extrude(x, y, h [, scale [, n]])|Pushes the closed profile (x,y) up by height h; scale below 1 tapers it to a point or a smaller copy.|clf(); extrude([0 1 1 0],[0 0 1 1], 2, 0.4)
helix|[x,y,z] = helix([r, pitch, turns, n])|Helix of radius r that rises by pitch per turn. Without outputs it draws the curve.|clf(); helix(1, 0.5, 5)
knot|[x,y,z] = knot(["trefoil" | "figure8" | p, q])|Space curve of a knot: trefoil, figure-eight, or the (p,q) torus knot.|clf(); knot(3, 5)
`);
addDemo('demo_step206_solids.sce',String.raw`// Step 206: solids, minimal surfaces and knots
clf();
subplot(2,3,1); mobius(50); title("mobius");
subplot(2,3,2); klein(60); title("klein");
subplot(2,3,3); catenoid(40); title("catenoid");
subplot(2,3,4); extrude([0 1 1 0],[0 0 1 1], 2, 0.3); title("extrude");
subplot(2,3,5); knot("figure8"); title("figure-8 knot");
subplot(2,3,6); cone(1,2,30); title("cone");
`);
addNews('Step 206 – 3D round IX 1/20: solids and space curves','New cone, mobius, klein, helicoid, catenoid, enneper, dini, extrude, helix and knot. [X,Y,Z]=mobius(n) returns the data, mobius(n) alone draws it. See demo_step206_solids.sce.');
}catch(err){console.error('step206 solids',err);}
})();


