/* ===== Step 168 (plan step 1/20, 3D round): audit fixes – Scilab plot3d(x,y,z,theta,alpha,leg,flag,ebox), plot3d1, fplot3d, param3d/param3d1, 3D axes + entity handle properties ===== */
(function(){
try{
const num=v=>!!v&&!isStr(v)&&!v.fn&&!v.ct&&!!v.d;
const r6=v=>Math.round(v*1e6)/1e6;
/* Scilab (theta, alpha) <-> NumLab Gamma camera (az, el): theta = longitude of the viewer, alpha = colatitude (0 = seen from above) */
const toAz=t=>t+90,toEl=a=>90-a;
const ensure3=ax=>{if(!ax.is3d){ax.is3d=true;ax.sc3=[];}return ax;};
const KW=new Set(['theta','alpha','leg','flag','ebox','edgecolor','facecolor','linewidth','colormap']);
const split=a=>{const pos=[],kw={};for(let i=0;i<a.length;i++){const x=a[i];
  if(isStr(x)&&a[i+1]!==undefined&&(x.kw||(i>=3&&KW.has(x.str.toLowerCase())))){kw[x.str.toLowerCase()]=a[i+1];i++;}else pos.push(x);}return{pos:pos,kw:kw};};
const tr=m=>{const d=new Array(m.d.length);for(let i=0;i<m.r;i++)for(let j=0;j<m.c;j++)d[j*m.r+i]=m.d[i*m.c+j];return M(m.c,m.r,d);};
const isVec=v=>v.r===1||v.c===1;
/* common tail: theta, alpha, leg, flag, ebox (positional after the data, or named) */
function viewOpts(nm,tail,kw,fresh,ax){
  const o={};
  let k=0;const nx=()=>tail[k++];
  const t=nx();if(t!==undefined){if(!num(t))throw Error(nm+': theta must be a real number');o.theta=t.d[0];}
  const al=nx();if(al!==undefined){if(!num(al))throw Error(nm+': alpha must be a real number');o.alpha=al.d[0];}
  const lg=nx();if(lg!==undefined&&isStr(lg))o.leg=lg.str;
  const fl=nx();if(fl!==undefined&&num(fl))o.flag=fl.d.slice();
  const eb=nx();if(eb!==undefined&&num(eb)){if(eb.d.length!==6)throw Error(nm+': ebox must have 6 elements [xmin xmax ymin ymax zmin zmax]');o.ebox=eb.d.slice();}
  if(kw.theta)o.theta=kw.theta.d[0];if(kw.alpha)o.alpha=kw.alpha.d[0];
  if(kw.leg)o.leg=toS(kw.leg);if(kw.flag)o.flag=kw.flag.d.slice();if(kw.ebox)o.ebox=kw.ebox.d.slice();
  /* camera: explicit angles win; a brand-new Scilab-style plot gets theta=35, alpha=45 */
  if(o.theta!==undefined||o.alpha!==undefined){
    const th=o.theta!==undefined?o.theta:(ax.az==null?35:ax.az-90),alp=o.alpha!==undefined?o.alpha:(ax.el==null?45:90-ax.el);
    ax.az=toAz(th);ax.el=toEl(alp);
  }else if(fresh&&ax.az==null){ax.az=toAz(35);ax.el=toEl(45);}
  if(o.leg){const p=o.leg.split('@');if(p[0])ax.xlabel=p[0];if(p[1])ax.ylabel=p[1];if(p[2])ax.zlabel=p[2];}
  if(o.flag){const ty=o.flag[1],bx=o.flag[2];
    if(bx!==undefined)ax.box3=bx!==0;
    if(ty===1&&o.ebox){ax.xl=[o.ebox[0],o.ebox[1]];ax.yl=[o.ebox[2],o.ebox[3]];ax.zl=[o.ebox[4],o.ebox[5]];}
  }else if(o.ebox){/* ebox alone is ignored by Scilab unless flag(2)=1 */}
  return o;
}
/* plot3d / plot3d1 : z is size(x,"*") by size(y,"*") when x and y are vectors (Scilab convention) */
const P3=(nm,colored)=>a=>{
  const {pos,kw}=split(a);
  if(pos.length<3||!num(pos[0])||!num(pos[1])||!num(pos[2]))throw Error(nm+': usage '+nm+'(x, y, z [,theta, alpha, leg, flag, ebox])');
  const ax=ensure3(AX());const fresh=!ax.sc3.length;
  let x=pos[0],y=pos[1],z=pos[2];
  if(isVec(x)&&isVec(y)){
    if(z.r===x.d.length&&z.c===y.d.length)z=tr(z);
    else if(z.r===y.d.length&&z.c===x.d.length){/* MATLAB orientation accepted */}
    else throw Error(nm+': incompatible sizes – z must be size(x,\"*\")-by-size(y,\"*\") ('+x.d.length+'x'+y.d.length+'), it is '+z.r+'x'+z.c+'.');
  }else if(!(x.r===y.r&&x.c===y.c&&x.r===z.r&&x.c===z.c))throw Error(nm+': x, y and z must have the same size when x and y are matrices.');
  F.surf([x,y,z]);
  const g=ax.sc3[ax.sc3.length-1];g.sci=nm;
  const o=viewOpts(nm,pos.slice(3),kw,fresh,ax);
  const mode=o.flag&&o.flag.length?o.flag[0]:2;
  if(mode===0)g.mode='mesh';else if(mode<0)g.noedge=true;
  if(!colored){const nc=32,ci=Math.min(nc,Math.max(1,Math.abs(mode)>1?Math.abs(mode):2));g.solid=cmap((ci-0.5)/nc);}
  if(kw.edgecolor&&isStr(kw.edgecolor)&&/^none$/i.test(kw.edgecolor.str))g.noedge=true;
  Hooks.fig();return null;
};
F.plot3d=P3('plot3d',false);F.plot3d1=P3('plot3d1',true);
/* fplot3d / fplot3d1 : f(x,y) is evaluated point by point */
const FP3=(nm,colored)=>a=>{
  if(a.length<3)throw Error(nm+': usage '+nm+'(xr, yr, f [,theta, alpha, leg, flag, ebox])');
  const x=a[0],y=a[1],f=a[2];if(!num(x)||!num(y))throw Error(nm+': xr and yr must be real vectors.');
  const nx=x.d.length,ny=y.d.length,d=new Array(nx*ny);
  for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){const r=callFn(f,[S(x.d[i]),S(y.d[j])]);if(!r||!r.d||!r.d.length)throw Error(nm+': the function must return a number.');d[i*ny+j]=r.d[0];}
  return(colored?F.plot3d1:F.plot3d)([x,y,M(nx,ny,d)].concat(a.slice(3)));};
F.fplot3d=FP3('fplot3d',false);F.fplot3d1=FP3('fplot3d1',true);
if(typeof FNARG!=='undefined')['fplot3d','fplot3d1'].forEach(n=>FNARG.add(n));
/* param3d(x,y,z,...) one curve, param3d1(x,y,z,...) one curve per column */
const col=(m,j)=>M(m.r,1,Array.from({length:m.r},(_,i)=>m.d[i*m.c+j]));
const PA=(nm,multi)=>a=>{
  const {pos,kw}=split(a);
  if(pos.length<3||!num(pos[0])||!num(pos[1])||!num(pos[2]))throw Error(nm+': usage '+nm+'(x, y, z [,theta, alpha, leg, flag, ebox])');
  const ax=ensure3(AX());const fresh=!ax.sc3.length;
  const x=pos[0],y=pos[1],z=pos[2];
  if(x.d.length!==y.d.length||x.d.length!==z.d.length)throw Error(nm+': x, y and z must have the same size.');
  if(multi&&x.r>1&&x.c>1){for(let j=0;j<x.c;j++)F.plot3([col(x,j),col(y,j),col(z,j)]);}
  else F.plot3([M(1,x.d.length,x.d.slice()),M(1,y.d.length,y.d.slice()),M(1,z.d.length,z.d.slice())]);
  viewOpts(nm,pos.slice(3),kw,fresh,ax);Hooks.fig();return null;};
F.param3d=PA('param3d',false);F.param3d1=PA('param3d1',true);

/* ---------- handle property access (called from the handle code) ---------- */
window.NL3H={
  aget(ax,key,u){
    if(key==='rotation_angles'){if(!ax.is3d)return u.mat(1,2,[0,270]);return u.mat(1,2,[r6(90-(ax.el==null?30:ax.el)),r6((ax.az==null?-37.5:ax.az)-90)]);}
    if(key==='box')return u.STR(ax.is3d?(ax.box3===false?'off':'on'):(ax.box2===false?'off':'on'));
    if(!ax.is3d)return null;
    if(key==='data_bounds'){const q=NL3H.bounds(ax);return u.mat(2,3,[q[0],q[2],q[4],q[1],q[3],q[5]]);}
    if(key==='isoview')return u.STR(ax.equal3?'on':'off');
    if(key==='grid')return u.mat(1,3,(ax.grid3||[false,false,false]).map(b=>b?1:-1));
    if(key==='cube_scaling')return u.STR('off');
    return null;},
  aset(ax,key,v,u){
    if(key==='rotation_angles'){if(v.d.length<2)throw Error('set: rotation_angles must be [alpha theta]');ensure3(ax);ax.el=90-v.d[0];ax.az=v.d[1]+90;Hooks.fig();return true;}
    if(key==='box'){const on=u.bool(v);if(ax.is3d)ax.box3=on;else ax.box2=on;Hooks.fig();return true;}
    if(!ax.is3d)return false;
    if(key==='data_bounds'){if(v.d.length!==6)return false;ax.xl=[v.d[0],v.d[3]];ax.yl=[v.d[1],v.d[4]];ax.zl=[v.d[2],v.d[5]];Hooks.fig();return true;}
    if(key==='isoview'){ax.equal3=u.bool(v);Hooks.fig();return true;}
    if(key==='grid'){if(v.d.length>=3){ax.grid3=v.d.slice(0,3).map(x=>x>=0);Hooks.fig();return true;}return false;}
    return false;},
  bounds(ax){
    let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity,z0=Infinity,z1=-Infinity;
    (ax.sc3||[]).forEach(p=>{const X=p.X||p.x,Y=p.Y||p.y,Z=p.Z||p.z;if(!X)return;for(let k=0;k<X.length;k++){const a=X[k],b=Y[k],c=Z[k];
      if(isFinite(a)){x0=Math.min(x0,a);x1=Math.max(x1,a);}if(isFinite(b)){y0=Math.min(y0,b);y1=Math.max(y1,b);}if(isFinite(c)){z0=Math.min(z0,c);z1=Math.max(z1,c);}}});
    if(!isFinite(x0)){x0=0;x1=1;y0=0;y1=1;z0=0;z1=1;}
    if(ax.xl){x0=ax.xl[0];x1=ax.xl[1];}if(ax.yl){y0=ax.yl[0];y1=ax.yl[1];}if(ax.zl){z0=ax.zl[0];z1=ax.zl[1];}
    return[x0,x1,y0,y1,z0,z1];},
  eget(ax,p,key,u){
    if(key==='type')return u.STR(p.t==='fac'&&/^(plot3d1?|fac3d)$/.test(p.sci||'')?'Fac3d':(p.t==='surf'||p.t==='fac')?'Plot3d':p.par?'Param3d':p.t==='line'?'Polyline':p.t==='pts'?'Scatter3d':p.t==='c3'?'Contour3d':'Entity3d');
    if(key==='color_mode')return u.S(p.cmode||(p.solid?2:-1));
    if(key==='thickness')return u.S(p.lw||(p.t==='line'?1.6:1));
    if(key==='surface_mode')return u.STR(p.mode==='mesh'?'off':'on');
    if(key==='line_mode')return u.STR(p.noedge?'off':'on');
    if(key==='visible')return u.STR(p.hidden?'off':'on');
    if(key==='foreground')return u.S(1);
    return null;},
  eset(ax,p,key,v,u){
    if(key==='color_mode'){const i=Math.round(v.d[0]);if(i>0){p.cmode=i;p.solid=cmap((Math.min(32,i)-0.5)/32);}else if(i<0){p.solid=null;p.cmode=null;}else{p.mode='mesh';}Hooks.fig();return true;}
    if(key==='thickness'){p.lw=Math.max(0.5,v.d[0]);Hooks.fig();return true;}
    if(key==='surface_mode'){p.mode=u.bool(v)?'surf':'mesh';Hooks.fig();return true;}
    if(key==='line_mode'){p.noedge=!u.bool(v);Hooks.fig();return true;}
    if(key==='visible'){p.hidden=!u.bool(v);Hooks.fig();return true;}
    if(key==='foreground'||key==='color'){const c=u.colOf?u.colOf(v):null;if(c){p.edgeCol=c;if(p.t==='line')p.col=c;}Hooks.fig();return true;}
    return false;}
};
/* box on|off and axis helpers for 3D */
const oldBox=F.box;
F.box=a=>{const ax=AX();const v=a.length&&isStr(a[0])?a[0].str.toLowerCase():'toggle';
  if(!ax.is3d){return oldBox?oldBox(a):null;}
  ax.box3=v==='on'?true:v==='off'?false:ax.box3===false;Hooks.fig();return null;};
const oldIso=F.isoview;
F.isoview=a=>{const ax=AX();if(ax.is3d){const v=a.length&&isStr(a[0])?a[0].str.toLowerCase():'on';ax.equal3=v!=='off';Hooks.fig();return null;}return oldIso?oldIso(a):null;};

/* help, tests, demo */
addHelp(`cat:3D graphics
plot3d|plot3d(x, y, z [,theta, alpha, leg, flag, ebox])|Scilab surface plot. With vectors x and y, z is size(x,"*")-by-size(y,"*"). theta/alpha are the viewing angles in degrees (alpha = 0 looks from above), leg is "X@Y@Z", flag = [mode, type, box], ebox = [xmin xmax ymin ymax zmin zmax] used when type = 1. Named form: plot3d(x,y,z,theta=60,alpha=70,leg="a@b@c").|t=linspace(-3,3,30); z=sin(t)'*cos(t); plot3d(t,t,z,35,45,"x@y@z")
plot3d1|plot3d1(x, y, z [,theta, alpha, leg, flag, ebox])|Same as plot3d but the facets are coloured by height.|t=linspace(-3,3,30); plot3d1(t,t,sin(t)'*cos(t))
fplot3d/fplot3d1|fplot3d(xr, yr, f [,theta, alpha, leg, flag, ebox])|Surface of z=f(x,y) with f an external function called point by point.|deff("z=f(x,y)","z=x*exp(-x^2-y^2)"); fplot3d(-2:0.2:2,-2:0.2:2,f)
param3d/param3d1|param3d(x, y, z [,theta, alpha, leg, flag, ebox])|3D parametric curve (param3d1: one curve per column of x, y, z).|t=0:0.1:6*%pi; param3d(cos(t),sin(t),t,70,45,"x@y@z")
rotation_angles|a=gca(); a.rotation_angles=[alpha theta]|Axes property: Scilab viewing angles. Other 3D axes properties: box ("on"/"off"), isoview, data_bounds (2x3), grid. Entity (gce()) properties: color_mode, thickness, surface_mode, line_mode, visible.|a=gca(); a.rotation_angles=[60 120]`);
if(window.nlTest){[
 ['t=linspace(-2,2,9); Z=t\'*t; clf(); plot3d(t,t,Z,35,45,"X@Y@Z",[2,2,4]); a=gca(); disp(a.rotation_angles); disp(a.x_label.text)','45'],
 ['t=linspace(-2,2,9); Z=t\'*t; clf(); plot3d(t,t,Z,theta=60,alpha=70); disp(gca().rotation_angles)','70'],
 ['t=linspace(-2,2,9); clf(); plot3d1(t,t,t\'*t); a=gca(); a.rotation_angles=[60 120]; disp(gca().rotation_angles)','120'],
 ['t=linspace(-2,2,9); clf(); plot3d(t,t,t\'*t); e=gce(); disp(e.type); e.thickness=3; disp(e.thickness)','Plot3d'],
 ['t=linspace(-2,2,9); clf(); plot3d(t,t,t\'*t); a=gca(); a.box="off"; disp(a.box)','off'],
 ['t=linspace(-2,2,9); clf(); plot3d(t,t,t\'*t); a=gca(); a.data_bounds=[-3 -3 -3;3 3 3]; disp(a.data_bounds)','-3'],
 ['t=0:0.5:6; clf(); param3d(sin(t),cos(t),t,70,45,"x@y@z"); disp(gca().rotation_angles)','45'],
 ['t=0:0.5:3; clf(); param3d1([t\' t\'],[sin(t)\' cos(t)\'],[t\' t\']); disp(size(gca().children))','2'],
 ['deff("z=f(x,y)","z=x+y"); clf(); fplot3d(0:1:3,0:1:3,f); disp(size(gca().children))','1'],
 ['t=1:3; try, plot3d(t,t,ones(2,2)); catch, disp(lasterror()); end','incompatible'],
].forEach(r=>nlTest('3d-scilab',r[0],r[1]));}
addDemo('demo_step168_plot3d.sce',String.raw`// Step 168: Scilab plot3d syntax (theta, alpha, leg, flag, ebox)
clf();
t = linspace(-%pi, %pi, 40);
z = sin(t)' * cos(t);
subplot(2,2,1); plot3d(t, t, z, 35, 45, "x@y@z", [2,2,4]); title("plot3d (theta=35, alpha=45)");
subplot(2,2,2); plot3d1(t, t, z, theta=70, alpha=60); title("plot3d1: coloured by height");
subplot(2,2,3); plot3d(t, t, z, 35, 45, "x@y@z", [0,2,4]); title("flag mode 0: mesh only");
s = 0:0.1:6*%pi;
subplot(2,2,4); param3d(cos(s), sin(s), s, 70, 45, "x@y@z"); title("param3d");
a = gca(); a.rotation_angles = [60 100];   // handle property
`);
addNews('Step 168 – 3D round 1/20: Scilab plot3d syntax','plot3d / plot3d1 / fplot3d / fplot3d1 / param3d / param3d1 now follow Scilab: z is size(x)-by-size(y), theta and alpha angles, leg "X@Y@Z", flag=[mode,type,box], ebox and named arguments. New handle properties: a.rotation_angles, a.box, a.isoview, a.data_bounds (2x3), a.grid, and gce() entities of 3D plots (color_mode, thickness, surface_mode, line_mode, visible). See demo_step168_plot3d.sce.');
}catch(err){console.error('step168 patch',err);}
})();


