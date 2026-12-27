/* ===== Step 209 (3D plan VIII, step 4/20): more lighting and camera – several lights with lightangle, brighten, camlookat ===== */
(function(){
try{
const num=v=>!!v&&!isStr(v)&&!v.fn&&!v.ct&&!!v.d;
const D2R=Math.PI/180;
/* -------- several lights: the main light (light / camlight / material) plus extra lights from lightangle -------- */
const old=window.NLlit;
window.NLlit=(ax,A,E,Ld)=>{
  const f0=old(ax,A,E,Ld),X=ax.lights,Lt=ax.light;
  if(!X||!X.length||!Lt||Lt.on===false)return f0;
  const dir=(a,e)=>[Math.sin(a)*Math.cos(e),-Math.cos(a)*Math.cos(e),Math.sin(e)],V=dir(A,E);
  const Ls=X.map(l=>{const L=dir(l.az*D2R,l.el*D2R);let H=[L[0]+V[0],L[1]+V[1],L[2]+V[2]];const h=Math.hypot(...H)||1;return{L:L,H:H.map(t=>t/h)};});
  return(n,nl)=>{let f=f0(n,nl);
    Ls.forEach(o=>{const d=Math.abs(n[0]*o.L[0]+n[1]*o.L[1]+n[2]*o.L[2])/nl,h=Math.abs(n[0]*o.H[0]+n[1]*o.H[1]+n[2]*o.H[2])/nl;f+=0.5*(Lt.diff*d+Lt.spec*Math.pow(h,Lt.shin));});
    return Math.min(1.5,f);};};
/* lightangle(az, el): a light fixed in the scene at the given angles; the first one becomes the main light, later ones add up */
F.lightangle=a=>{
  const ax=AX();
  if(a.length===1&&isStr(a[0])){if(a[0].str.toLowerCase()!=='clear')throw Error('lightangle: the only option is \"clear\" (removes the extra lights).');ax.lights=[];Hooks.fig();return null;}
  if(a.length!==2||!num(a[0])||!num(a[1])||a[0].d.length!==1||a[1].d.length!==1||!isFinite(a[0].d[0])||!isFinite(a[1].d[0]))throw Error('lightangle: usage lightangle(az, el)  or  lightangle(\"clear\")');
  const az=a[0].d[0],el=a[1].d[0];
  if(!ax.light||ax.light.on===false){ax.light={on:true,mode:'world',az:az,el:el,da:30,de:30,amb:0.30,diff:0.72,spec:0.25,shin:20};ax.lights=[];}
  else{ax.lights=ax.lights||[];if(ax.lights.length>=7)throw Error('lightangle: at most 8 lights per axes.');ax.lights.push({az:az,el:el});}
  Hooks.fig();return null;};
/* -------- brighten(beta) / m2 = brighten(map, beta) -------- */
const bright=(m,beta)=>{const g=beta>0?1-beta:1/(1+beta);return M(m.r,m.c,m.d.map(v=>Math.pow(Math.min(1,Math.max(0,v)),g)));};
F.brighten=a=>{
  const nn=a.filter(num);if(!nn.length||nn.length>2||a.length!==nn.length)throw Error('brighten: usage brighten(beta)  or  newmap = brighten(map, beta)');
  const b=nn[nn.length-1];if(b.d.length!==1||!(b.d[0]>-1&&b.d[0]<1))throw Error('brighten: beta must be a number greater than -1 and less than 1.');
  if(nn.length===2){const m=nn[0];if(m.c!==3||m.r<1)throw Error('brighten: the colour map must be an n-by-3 matrix.');return bright(m,b.d[0]);}
  const cur=NLCM.get();NLCM.set(bright(cur,b.d[0]));Hooks.fig();return null;};
/* -------- camlookat: point the camera at a point (data coordinates) or back at the centre of the data -------- */
F.camlookat=a=>{
  const ax=AX();if(!ax.is3d)throw Error('camlookat: draw a 3-D plot first.');
  if(!a.length){F.camtarget([STR('auto')]);ax.z3=1;ax.pan3=null;Hooks.fig();return null;}
  let p;if(a.length===1&&num(a[0])&&a[0].d.length===3)p=a[0].d;else if(a.length===3&&a.every(v=>num(v)&&v.d.length===1))p=a.map(v=>v.d[0]);
  else throw Error('camlookat: usage camlookat()  /  camlookat([x y z])  /  camlookat(x, y, z)');
  if(p.some(v=>!isFinite(v)))throw Error('camlookat: the point must be finite.');
  F.camtarget([M(1,3,p.slice())]);return null;};
['lightangle','brighten','camlookat'].forEach(n=>{if(window.__cmdSyntax)window.__cmdSyntax.add(n);});
if(window.nlTest){[
 ['clf(); [X,Y,Z]=sphere(20); surf(X,Y,Z); lightangle(45,30); lightangle(-120,20); lightangle(\"clear\"); disp(1)','1'],
 ['try, lightangle(1); catch, disp(lasterror()); end','usage lightangle'],
 ['try, lightangle(\"all\"); catch, disp(lasterror()); end','clear'],
 ['clf(); surf(peaks()); for k=1:8, lightangle(k*40,20); end; try, lightangle(10,10); catch, disp(lasterror()); end','at most 8'],
 ['m=brighten([0 0 0;1/3 1/3 1/3;1 1 1],0.5); disp(round(m(2,1)*1000))','577'],
 ['m=brighten([0 0 0;1/3 1/3 1/3;1 1 1],-0.5); disp(round(m(2,1)*1000))','111'],
 ['m=brighten([0.5 0.5 0.5],0); disp(m(1,1))','0.5'],
 ['try, brighten(2); catch, disp(lasterror()); end','greater than -1'],
 ['try, brighten([1 2],0.3); catch, disp(lasterror()); end','n-by-3'],
 ['colormap(\"jet\"); brighten(0.4); brighten(-0.4); colormap(\"viridis\"); disp(2)','2'],
 ['clf(); surf(peaks()); camlookat(); camlookat([0 0 0]); camlookat(1,2,3); camlookat(); disp(3)','3'],
 ['clf(); surf(peaks()); try, camlookat(1,2); catch, disp(lasterror()); end','usage camlookat'],
 ['clf(); plot(1:3); try, camlookat(); catch, disp(lasterror()); end','3-D plot'],
 ].forEach(r=>nlTest('3d-light2',r[0],r[1]));}
addHelp(`cat:3D graphics
lightangle|lightangle(az, el) / lightangle("clear")|Adds a light fixed in the scene at azimuth az and elevation el (degrees). The first becomes the main light, up to 8 lights add up; "clear" removes the extra lights.|clf(); [X,Y,Z]=sphere(40); surf(X,Y,Z); shading("interp"); lightangle(0,40); lightangle(120,10)
brighten|brighten(beta) / newmap = brighten(map, beta)|Brightens (beta > 0) or darkens (beta < 0) the colour map, -1 < beta < 1. With a map argument the current colour map is not changed.|colormap("jet"); brighten(0.5)
camlookat|camlookat() / camlookat([x y z]) / camlookat(x, y, z)|Points the camera at a point (data coordinates). Without arguments it looks at the centre of the data again and resets zoom and pan.|clf(); surf(peaks()); camlookat(0, 0, 0)
`);
addDemo('demo_step209_lights.sce',String.raw`// Step 209: several lights and a brighter colour map
clf();
[X,Y,Z] = sphere(40);
subplot(1,2,1); surf(X,Y,Z); shading("interp"); axis("equal"); lightangle(0,40); title("one light");
subplot(1,2,2); surf(X,Y,Z); shading("interp"); axis("equal"); lightangle(0,40); lightangle(160,-10); lightangle(-90,10); title("three lights");
colormap("jet"); brighten(0.3);
`);
addNews('Step 209 – 3D round IX 4/20: several lights, brighten, camlookat','lightangle(az,el) adds lights (up to 8) to the scene, brighten(beta) brightens or darkens the colour map, camlookat points the camera at a point or back at the data centre. See demo_step209_lights.sce.');
}catch(err){console.error('step209 lights',err);}
})();


