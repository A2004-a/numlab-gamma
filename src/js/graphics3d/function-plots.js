/* ===== Step 185 (3D plan III, step 1/20): audit fixes – function plots ezsurf/ezmesh/ezsurfc/ezmeshc/ezcontour/ezplot3, fsurf/fmesh/fplot3/fcontour (text or function), interp3 axis bug, MATLAB-style interp2 ===== */
(function(){
try{
const num=v=>!!v&&!isStr(v)&&!v.fn&&!v.ct&&!!v.d;
const isTxt=v=>!!v&&isStr(v);
const isFun=v=>!!v&&!isStr(v)&&(!!v.fn||v.ct!==undefined||!v.d);
/* make a text expression array-safe: * / ^ become .* ./ .^ */
const vz=s=>String(s).replace(/(^|[^.*\/^])([*\/^])(?!\.)/g,(m,p,o)=>p+'.'+o);
const lim=(v,def,nm)=>{if(v===undefined||!num(v)||!v.d.length)return def;
  if(v.d.length===2)return[v.d[0],v.d[1],v.d[0],v.d[1]];
  if(v.d.length===4)return v.d.slice();
  throw Error(nm+': the interval must be [min max] or [xmin xmax ymin ymax]');};
const lin=(a,b,n)=>Array.from({length:n},(_,i)=>a+(b-a)*i/(n-1));
/* evaluate a text expression with named variables bound to matrices */
function evalText(nm,txt,vars){
  const saved={};Object.keys(vars).forEach(k=>{saved[k]=scope.has(k)?scope.get(k):undefined;scope.set(k,vars[k]);});
  const out='__ez__';
  try{execText(out+' = '+vz(txt)+';');const v=scope.get(out);scope.delete(out);
    if(!v||!v.d)throw Error(nm+': the expression \"'+txt+'\" did not give a number');return v;}
  catch(e){throw Error(nm+': cannot evaluate \"'+txt+'\" – '+(e&&e.message||e));}
  finally{Object.keys(vars).forEach(k=>{if(saved[k]===undefined)scope.delete(k);else scope.set(k,saved[k]);});}}
/* z(x,y) on an n-by-n grid; f is text (vectorised) or a function (called point by point) */
function grid2(nm,f,L,n){
  const xs=lin(L[0],L[1],n),ys=lin(L[2],L[3],n),X=new Array(n*n),Y=new Array(n*n),Z=new Array(n*n);
  for(let i=0;i<n;i++)for(let j=0;j<n;j++){X[i*n+j]=xs[j];Y[i*n+j]=ys[i];}
  if(isTxt(f)){const r=evalText(nm,f.str,{x:M(n,n,X),y:M(n,n,Y)});
    for(let k=0;k<n*n;k++)Z[k]=r.d.length===1?r.d[0]:r.d[k];}
  else if(isFun(f)){for(let k=0;k<n*n;k++){const r=callFn(f,[S(X[k]),S(Y[k])]);if(!r||!r.d||!r.d.length)throw Error(nm+': the function must return a number');Z[k]=r.d[0];}}
  else throw Error(nm+': the first argument must be a text expression such as \"x.*y\" or a function');
  return[M(n,n,X),M(n,n,Y),M(n,n,Z)];}
function curve3(nm,fx,fy,fz,T,n){
  const t=M(1,n,lin(T[0],T[1],n));const ev=f=>{
    if(isTxt(f)){const r=evalText(nm,f.str,{t});return r.d.length===1?Array(n).fill(r.d[0]):r.d.slice();}
    if(isFun(f))return t.d.map(u=>callFn(f,[S(u)]).d[0]);
    throw Error(nm+': x(t), y(t), z(t) must be text expressions or functions');};
  return[M(1,n,ev(fx)),M(1,n,ev(fy)),M(1,n,ev(fz))];}
const nameOf=f=>isTxt(f)?f.str:'f(x,y)';
const title=(t)=>{try{F.title([STR(t)]);}catch(e){}};
const labels=()=>{try{F.xlabel([STR('x')]);F.ylabel([STR('y')]);}catch(e){}};
const surfLike=(nm,target,dom,dn)=>a=>{
  if(!a.length)throw Error(nm+': usage '+nm+'(f [,[xmin xmax ymin ymax]] [,n])');
  const L=lim(a[1],dom,nm),n=a[2]&&num(a[2])?Math.max(8,Math.min(150,Math.round(a[2].d[0]))):(a[1]&&num(a[1])&&a[1].d.length===1?Math.max(8,Math.min(150,Math.round(a[1].d[0]))):dn);
  const [X,Y,Z]=grid2(nm,a[0],L,n);const h=F[target]([X,Y,Z]);title(nameOf(a[0]));labels();return h;};
const TP=2*Math.PI;
F.ezsurf=surfLike('ezsurf','surf',[-TP,TP,-TP,TP],60);
F.ezmesh=surfLike('ezmesh','mesh',[-TP,TP,-TP,TP],60);
F.ezsurfc=surfLike('ezsurfc','surfc',[-TP,TP,-TP,TP],60);
F.ezmeshc=surfLike('ezmeshc','meshc',[-TP,TP,-TP,TP],60);
F.fsurf=surfLike('fsurf','surf',[-5,5,-5,5],60);
F.fmesh=surfLike('fmesh','mesh',[-5,5,-5,5],60);
const contLike=(nm,target,dom)=>a=>{
  const L=lim(a[1],dom,nm),[X,Y,Z]=grid2(nm,a[0],L,60);const h=F[target]([X,Y,Z]);title(nameOf(a[0]));labels();return h;};
F.ezcontour=contLike('ezcontour','contour',[-TP,TP,-TP,TP]);
F.ezcontourf=contLike('ezcontourf','contourf',[-TP,TP,-TP,TP]);
const oldFc=F.fcontour;
F.fcontour=a=>{if(a.length&&(isTxt(a[0])||(isFun(a[0])&&!num(a[0]))))return contLike('fcontour','contour',[-5,5,-5,5])(a);return oldFc(a);};
const cLike=(nm,dom,n)=>a=>{
  if(a.length<3)throw Error(nm+': usage '+nm+'(x(t), y(t), z(t) [,[tmin tmax]])');
  const T=a[3]&&num(a[3])&&a[3].d.length===2?a[3].d:dom;const [x,y,z]=curve3(nm,a[0],a[1],a[2],T,n);
  const h=F.plot3([x,y,z]);try{F.xlabel([STR('x')]);F.ylabel([STR('y')]);F.zlabel([STR('z')]);F.grid([STR('on')]);}catch(e){}return h;};
F.ezplot3=cLike('ezplot3',[0,TP],300);
F.fplot3=cLike('fplot3',[0,10],300);

/* interp3: correct axis vectors for meshgrid arrays, 4-argument form interp3(v,xi,yi,zi), nearest/linear */
F.interp3=a=>{
  const usage='interp3: interp3(x,y,z,v,xi,yi,zi [,method]) or interp3(v,xi,yi,zi)';
  if(a.length<4)throw Error(usage);
  let X,Y,Z,V,xi,yi,zi,meth='linear';
  if(a.length<=5&&!isTxt(a[1])&&a.length>=4&&(a.length===4||isTxt(a[4]))){V=a[0];xi=a[1];yi=a[2];zi=a[3];if(a[4])meth=a[4].str.toLowerCase();}
  else{if(a.length<7)throw Error(usage);X=a[0];Y=a[1];Z=a[2];V=a[3];xi=a[4];yi=a[5];zi=a[6];if(a[7])meth=a[7].str.toLowerCase();}
  const dm=V.dims;if(!dm||dm.length!==3)throw Error('interp3: v must be a 3-D array');
  const [ny,nx,nz]=dm,get=(i,j,k)=>V.d[i*V.c+k*nx+j];
  const ax=X?(X.d.length===nx?X.d.slice():Array.from({length:nx},(_,j)=>X.d[j])):Array.from({length:nx},(_,j)=>j+1);
  const ay=Y?(Y.d.length===ny?Y.d.slice():Array.from({length:ny},(_,i)=>Y.d[i*V.c])):Array.from({length:ny},(_,i)=>i+1);
  const az=Z?(Z.d.length===nz?Z.d.slice():Array.from({length:nz},(_,k)=>Z.d[k*nx])):Array.from({length:nz},(_,k)=>k+1);
  const loc=(v,x)=>{const n=v.length;if(Number.isNaN(x)||x<v[0]||x>v[n-1])return null;let i=0;while(i<n-2&&x>v[i+1])i++;return[i,(x-v[i])/(v[i+1]-v[i])];};
  const n=Math.max(xi.d.length,yi.d.length,zi.d.length),o=[];
  for(let t=0;t<n;t++){const x=xi.d[xi.d.length===1?0:t],y=yi.d[yi.d.length===1?0:t],z=zi.d[zi.d.length===1?0:t];
    const lx=loc(ax,x),ly=loc(ay,y),lz=loc(az,z);if(!lx||!ly||!lz){o.push(NaN);continue;}
    if(meth==='nearest'){o.push(get(ly[0]+(ly[1]>=.5?1:0),lx[0]+(lx[1]>=.5?1:0),lz[0]+(lz[1]>=.5?1:0)));continue;}
    let s=0;for(let di=0;di<2;di++)for(let dj=0;dj<2;dj++)for(let dk=0;dk<2;dk++){
      const w=(di?ly[1]:1-ly[1])*(dj?lx[1]:1-lx[1])*(dk?lz[1]:1-lz[1]);if(w)s+=w*get(ly[0]+di,lx[0]+dj,lz[0]+dk);}
    o.push(s);}
  const big=xi.d.length>=yi.d.length&&xi.d.length>=zi.d.length?xi:(yi.d.length>=zi.d.length?yi:zi);return M(big.r,big.c,o);};

/* interp2: MATLAB form interp2(X,Y,V,Xq,Yq [,method]) next to Scilab's interp2(xp,yp,x,y,C [,outmode]) */
const oldI2=F.interp2;
F.interp2=a=>{
  if(a.length>=5&&num(a[2])&&num(a[4])){
    const scil=a[4].r===a[2].d.length&&a[4].c===a[3].d.length;
    if(!scil){
      const V=a[2];let xv,yv;
      if(a[0].r>1&&a[0].c>1){xv=Array.from({length:a[0].c},(_,j)=>a[0].d[j]);yv=Array.from({length:a[1].r},(_,i)=>a[1].d[i*a[1].c]);}
      else{xv=a[0].d.slice();yv=a[1].d.slice();}
      if(V.r!==yv.length||V.c!==xv.length)throw Error('interp2: V must be length(y)-by-length(x) (size '+yv.length+'x'+xv.length+')');
      const meth=a[5]&&isTxt(a[5])?a[5].str.toLowerCase():'linear';
      let xq=a[3],yq=a[4],R=xq.r,C=xq.c,Xq,Yq;
      if(xq.r===1&&yq.c===1&&xq.c>1&&yq.r>1){R=yq.r;C=xq.c;Xq=[];Yq=[];for(let i=0;i<R;i++)for(let j=0;j<C;j++){Xq.push(xq.d[j]);Yq.push(yq.d[i]);}}
      else{Xq=xq.d;Yq=yq.d;if(Xq.length!==Yq.length)throw Error('interp2: Xq and Yq must have the same size');}
      const loc=(g,v)=>{if(Number.isNaN(v)||v<g[0]||v>g[g.length-1])return null;let k=0;while(k<g.length-2&&v>g[k+1])k++;return[k,(v-g[k])/(g[k+1]-g[k])];};
      const cr=(p0,p1,p2,p3,t)=>p1+.5*t*(p2-p0+t*(2*p0-5*p1+4*p2-p3+t*(3*(p1-p2)+p3-p0)));
      const at=(i,j)=>V.d[Math.min(Math.max(i,0),yv.length-1)*V.c+Math.min(Math.max(j,0),xv.length-1)];
      const out=Xq.map((u,k)=>{const lx=loc(xv,u),ly=loc(yv,Yq[k]);if(!lx||!ly)return NaN;
        const [j,s]=lx,[i,t]=ly;
        if(meth==='nearest')return at(i+(t>=.5?1:0),j+(s>=.5?1:0));
        if(meth==='cubic'||meth==='spline'||meth==='pchip'){const row=m=>cr(at(m,j-1),at(m,j),at(m,j+1),at(m,j+2),s);return cr(row(i-1),row(i),row(i+1),row(i+2),t);}
        return(1-s)*(1-t)*at(i,j)+s*(1-t)*at(i,j+1)+(1-s)*t*at(i+1,j)+s*t*at(i+1,j+1);});
      return M(R,C,out);}}
  return oldI2(a);};

if(typeof FNARG!=='undefined')['fsurf','fmesh','ezsurf','ezmesh','ezsurfc','ezmeshc','ezcontour','ezcontourf','fcontour'].forEach(n=>FNARG.add(n));
addHelp(`cat:3D function plots
ezsurf|ezsurf(f [,[xmin xmax ymin ymax]] [,n])|Surface of a text expression or function f(x,y). Default domain -2*pi..2*pi. Expressions may use * / ^ without dots.|ezsurf("sin(x)*cos(y)")
ezmesh|ezmesh(f [,domain] [,n])|Wire-frame surface of f(x,y).|ezmesh("x^2-y^2",[-2 2])
ezsurfc|ezsurfc(f [,domain] [,n])|Surface with a contour plot underneath.|ezsurfc("x*exp(-x^2-y^2)",[-2 2])
ezmeshc|ezmeshc(f [,domain] [,n])|Mesh with a contour plot underneath.|ezmeshc("x*y",[-2 2])
ezcontour|ezcontour(f [,domain])|Contour lines of f(x,y).|ezcontour("x^2+y^2",[-2 2])
ezplot3|ezplot3(x,y,z [,[tmin tmax]])|3-D curve from three expressions in t (default 0..2*pi).|ezplot3("cos(t)","sin(t)","t",[0 6*%pi])
fsurf|fsurf(f [,domain] [,n])|Like ezsurf with default domain -5..5. f may be text or a function handle.|fsurf("x*y",[-2 2])
fmesh|fmesh(f [,domain] [,n])|Like ezmesh with default domain -5..5.|fmesh("x^2+y^2",[-2 2])
fplot3|fplot3(x,y,z [,[tmin tmax]])|3-D curve from expressions in t (default 0..10).|fplot3("cos(t)","sin(t)","t")
interp3|vi = interp3(x,y,z,v,xi,yi,zi [,method]) / interp3(v,xi,yi,zi)|Trilinear (or nearest) interpolation of a 3-D array; x,y,z can be meshgrid arrays.|[x,y,z]=meshgrid(0:2); disp(interp3(x,y,z,x+y+z,0.5,0.5,0.5))
interp2 (grid form)|zi = interp2(X,Y,V,Xq,Yq [,method])|Also accepts the MATLAB order, with meshgrid or vector X,Y and methods linear, nearest, cubic. Points outside give NaN.|[X,Y]=meshgrid(0:2); disp(interp2(X,Y,X+2*Y,0.5,0.5))
`);
if(window.nlTest){[
 ['clf(); h=ezsurf("x+y",[0 1]); disp(max(h.zdata))','2'],
 ['clf(); ezmesh("x^2-y^2",[-2 2]); disp(1)','1'],
 ['clf(); ezsurfc("x*y"); disp(1)','1'],
 ['clf(); ezcontour("x*y"); disp(1)','1'],
 ['clf(); ezplot3("cos(t)","sin(t)","t"); disp(1)','1'],
 ['clf(); fsurf("x*y"); disp(1)','1'],
 ['clf(); fmesh("x*y",[-1 1]); disp(1)','1'],
 ['clf(); fplot3("cos(t)","sin(t)","t",[0 5]); disp(1)','1'],
 ['clf(); deff("z=f(x,y)","z=x*y"); h=fsurf(f,[0 2]); disp(max(h.zdata))','4'],
 ['clf(); fcontour("x*y"); disp(1)','1'],
 ['clf(); deff("z=f(x,y)","z=x+y"); fcontour(-1:0.5:1,-1:0.5:1,f); disp(1)','1'],
 ['try, ezsurf("x+nosuch"); catch, disp(lasterror()); end','cannot evaluate'],
 ['[x,y,z]=meshgrid(0:2); disp(interp3(x,y,z,x+y+z,0.5,0.5,0.5))','1.5'],
 ['[x,y,z]=meshgrid(0:2); v=x+2*y+3*z; disp(interp3(x,y,z,v,0.25,1.5,1.75))','8.5'],
 ['[x,y,z]=meshgrid(-2:.5:2); v=x+y+z; disp(interp3(x,y,z,v,0.1,0.2,0.3))','0.6'],
 ['[x,y,z]=meshgrid(0:2); disp(interp3(x,y,z,x,5,5,5))','Nan'],
 ['[X,Y]=meshgrid(0:2); disp(interp2(X,Y,X+2*Y,0.5,0.5))','1.5'],
 ['[X,Y]=meshgrid(0:2); disp(interp2(0:2,0:2,X+2*Y,[0.5 1.5],[0.5;1.5]))','4.5'],
 ['[X,Y]=meshgrid(0:2); disp(interp2(X,Y,X+2*Y,1.4,0.6,"nearest"))','3'],
 ['x=0:2; y=0:3; C=(x\'*ones(1,4))+(ones(3,1)*y); disp(interp2(0.5,0.5,x,y,C))','1'],
].forEach(r=>nlTest('3d-plan3-step1',r[0],r[1]));}
addDemo('demo_step185_function_plots.sce',`// Step 185: function plots in 3-D
clf();
subplot(2,2,1); ezsurf("sin(x)*cos(y)"); 
subplot(2,2,2); ezmesh("x^2-y^2",[-2 2]);
subplot(2,2,3); ezcontour("x*exp(-x^2-y^2)",[-2 2]);
subplot(2,2,4); ezplot3("cos(t)","sin(t)","t",[0 6*%pi]);
`);
addNews('Step 185 – 3D plan III 1/20: function plots','ezsurf, ezmesh, ezsurfc, ezmeshc, ezcontour, ezplot3, fsurf, fmesh, fplot3 and fcontour(text or function) draw directly from an expression – no dots needed. interp3 axis bug fixed (meshgrid arrays gave NaN), interp3(v,xi,yi,zi) added, interp2 now also accepts the MATLAB order with meshgrid input. See demo_step185_function_plots.sce.');
}catch(err){console.error('step185 patch',err);}
})();


