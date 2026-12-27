/* ===== Step 213 (round X, step 4/20): transforming 3-D plots – transform3(h,T), translate(h,d), scale(h,s), reflect(h,n) ===== */
(function(){
try{
const num=v=>!!v&&!isStr(v)&&!v.fn&&!v.ct&&!!v.d&&!v.im;
const isE=h=>!!h&&h.gh==='entity3'&&!!h.p&&h.p.t!=='ann'&&h.p.t!=='txt';
const arrs=(p,who)=>{const X=p.X||p.x,Y=p.Y||p.y,Z=p.Z||p.z;if(!X||!Y||!Z||p.t==='c3')throw Error(who+': this kind of plot cannot be transformed.');return[X,Y,Z];};
const apply=(h,f,who)=>{
  if(!isE(h))throw Error(who+': the first argument must be the handle of a 3-D plot, for example h = surf(...)');
  const p=h.p,[X,Y,Z]=arrs(p,who);
  if(p.t==='surf'&&!p.C)p.C=Z.slice();
  for(let i=0;i<X.length;i++){if(!isFinite(X[i])||!isFinite(Y[i])||!isFinite(Z[i]))continue;const r=f(X[i],Y[i],Z[i]);X[i]=r[0];Y[i]=r[1];Z[i]=r[2];}
  Hooks.fig();return null;};
const vec3=(v,who,nm)=>{if(!num(v)||v.d.length!==3||v.d.some(x=>!isFinite(x)))throw Error(who+': '+nm+' must be a vector of 3 finite numbers.');return v.d;};
F.transform3=a=>{
  if(a.length!==2)throw Error('transform3: usage transform3(h, T) with T a 4-by-4 matrix');
  if(!num(a[1])||a[1].r!==4||a[1].c!==4||a[1].d.some(x=>!isFinite(x)))throw Error('transform3: T must be a 4-by-4 matrix of finite numbers.');
  const T=a[1].d;if(Math.abs(T[12])+Math.abs(T[13])+Math.abs(T[14])>1e-12||Math.abs(T[15]-1)>1e-12)throw Error('transform3: only affine transformations are supported (last row [0 0 0 1]).');
  return apply(a[0],(x,y,z)=>[T[0]*x+T[1]*y+T[2]*z+T[3],T[4]*x+T[5]*y+T[6]*z+T[7],T[8]*x+T[9]*y+T[10]*z+T[11]],'transform3');};
F.translate=a=>{if(a.length!==2)throw Error('translate: usage translate(h, [dx dy dz])');const d=vec3(a[1],'translate','the offset');return apply(a[0],(x,y,z)=>[x+d[0],y+d[1],z+d[2]],'translate');};
F.scale=a=>{
  if(a.length<2||a.length>3)throw Error('scale: usage scale(h, s [, origin]) with s a number or [sx sy sz]');
  if(!num(a[1])||(a[1].d.length!==1&&a[1].d.length!==3)||a[1].d.some(x=>!isFinite(x)))throw Error('scale: s must be a number or a vector [sx sy sz].');
  const s=a[1].d.length===1?[a[1].d[0],a[1].d[0],a[1].d[0]]:a[1].d,o=a.length===3?vec3(a[2],'scale','the origin'):[0,0,0];
  if(s.some(x=>x===0))throw Error('scale: a scale factor of 0 would flatten the plot.');
  return apply(a[0],(x,y,z)=>[o[0]+(x-o[0])*s[0],o[1]+(y-o[1])*s[1],o[2]+(z-o[2])*s[2]],'scale');};
/* mirror in the plane through the origin point o with normal n */
F.reflect=a=>{
  if(a.length<2||a.length>3)throw Error('reflect: usage reflect(h, normal [, point])');
  const n=vec3(a[1],'reflect','the normal'),L=Math.hypot(...n);if(!(L>0))throw Error('reflect: the normal must not be the zero vector.');
  const u=n.map(x=>x/L),o=a.length===3?vec3(a[2],'reflect','the point'):[0,0,0];
  return apply(a[0],(x,y,z)=>{const d=(x-o[0])*u[0]+(y-o[1])*u[1]+(z-o[2])*u[2];return[x-2*d*u[0],y-2*d*u[1],z-2*d*u[2]];},'reflect');};
/* [xyz] = transformpoints(T, P): apply a 4-by-4 transform to the rows of an N-by-3 matrix */
F.transformpoints=a=>{
  if(a.length!==2||!num(a[0])||a[0].r!==4||a[0].c!==4||!num(a[1])||a[1].c!==3)throw Error('transformpoints: usage Q = transformpoints(T, P) with T 4-by-4 and P N-by-3');
  const T=a[0].d,P=a[1],o=[];for(let i=0;i<P.r;i++){const x=P.d[i*3],y=P.d[i*3+1],z=P.d[i*3+2];o.push(T[0]*x+T[1]*y+T[2]*z+T[3],T[4]*x+T[5]*y+T[6]*z+T[7],T[8]*x+T[9]*y+T[10]*z+T[11]);}
  return M(P.r,3,o);};
['transform3','translate','scale','reflect','transformpoints'].forEach(n=>{if(window.__cmdSyntax)window.__cmdSyntax.add(n);});
if(window.nlTest){[
 [`clf(); h=surf(peaks(10)); translate(h,[10 0 0]); a=gca(); disp(a.data_bounds(1,1)>8)`,'T'],
 [`clf(); [x,y,z]=sphere(10); h=surf(x,y,z); scale(h,[2 1 1]); a=gca(); disp(a.data_bounds(2,1))`,'2'],
 [`clf(); [x,y,z]=sphere(10); h=surf(x,y,z); scale(h,3,[0 0 0]); a=gca(); disp(a.data_bounds(2,3))`,'3'],
 [`clf(); [x,y,z]=sphere(10); h=surf(x,y,z+2); reflect(h,[0 0 1]); a=gca(); disp(a.data_bounds(2,3))`,'-1'],
 [`clf(); [x,y,z]=sphere(10); h=surf(x,y,z); transform3(h,makehgtform("translate",[0 0 5])); a=gca(); disp(a.data_bounds(1,3))`,'4'],
 [`clf(); [x,y,z]=sphere(10); h=surf(x,y,z); transform3(h,makehgtform("zrotate",%pi/2)*makehgtform("scale",2)); a=gca(); disp(round(a.data_bounds(2,1)))`,'2'],
 [`clf(); h=plot3([0 1],[0 0],[0 0]); translate(h,[0 0 1]); disp(1)`,'1'],
 [`clf(); h=scatter3([0 1],[0 1],[0 1]); scale(h,2); disp(2)`,'2'],
 [`Q=transformpoints(makehgtform("translate",[1 2 3]),[0 0 0;1 1 1]); disp(Q(2,3))`,'4'],
 [`try, translate(1,[1 2 3]); catch, disp(lasterror()); end`,'handle of a 3-D plot'],
 [`clf(); h=surf(peaks(5)); try, translate(h,[1 2]); catch, disp(lasterror()); end`,'3 finite'],
 [`clf(); h=surf(peaks(5)); try, scale(h,0); catch, disp(lasterror()); end`,'flatten'],
 [`clf(); h=surf(peaks(5)); try, reflect(h,[0 0 0]); catch, disp(lasterror()); end`,'zero vector'],
 [`clf(); h=surf(peaks(5)); try, transform3(h,eye(3)); catch, disp(lasterror()); end`,'4-by-4'],
 [`clf(); h=surf(peaks(5)); T=eye(4); T(4,1)=1; try, transform3(h,T); catch, disp(lasterror()); end`,'affine'],
 [`clf(); h=surf(peaks(5)); try, scale(h); catch, disp(lasterror()); end`,'usage scale'],
 ].forEach(r=>nlTest('xform-213',r[0],r[1]));}
addHelp(`cat:3D graphics
transform3|transform3(h, T)|Applies the 4-by-4 affine matrix T (for example from makehgtform) to the data of the 3-D plot h, in place.|clf(); h=surf(peaks()); transform3(h, makehgtform('zrotate',%pi/4))
translate|translate(h, [dx dy dz])|Moves the 3-D plot h by the offset.|clf(); h=surf(peaks()); translate(h,[0 0 5])
scale|scale(h, s [, origin])|Scales the 3-D plot h by s (a number or [sx sy sz]) about the origin point (default [0 0 0]).|clf(); [x,y,z]=sphere(20); h=surf(x,y,z); scale(h,[2 1 1])
reflect|reflect(h, normal [, point])|Mirrors the 3-D plot h in the plane with the given normal through the point (default origin).|clf(); [x,y,z]=sphere(20); h=surf(x,y,z+2); reflect(h,[0 0 1])
transformpoints|Q = transformpoints(T, P)|Applies the 4-by-4 matrix T to the rows of the N-by-3 matrix P.|transformpoints(makehgtform('translate',[1 2 3]),[0 0 0])
`);
addDemo('demo_step213_transform.sce',String.raw`// Step 213: copies of a sphere moved with 4x4 transforms
clf();
[x,y,z] = sphere(20);
h1 = surf(x,y,z); 
h2 = surf(x,y,z); transform3(h2, makehgtform("translate",[3 0 0], "scale",[1 1 0.5]));
h3 = surf(x,y,z); translate(h3,[0 3 0]); scale(h3,0.6,[0 3 0]);
h4 = surf(x,y,z+4); reflect(h4,[0 0 1],[0 0 2]);
axis("equal"); shading("interp");
`);
addNews('Step 213 – round X 4/20: transforming 3-D plots','New transform3(h,T), translate, scale, reflect and transformpoints move, scale, mirror or fully transform the data of a 3-D plot using 4x4 matrices from makehgtform. See demo_step213_transform.sce.');
}catch(err){console.error('step213',err);}
})();


