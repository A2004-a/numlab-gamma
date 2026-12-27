/* ===== Step 175 (plan step 8/20, 3D round): lighting & shading – surfl, light, camlight, lighting, material, shading flat/interp/faceted (Gouraud) ===== */
(function(){
try{
const num=v=>!!v&&!isStr(v)&&!v.fn&&!v.ct&&!!v.d;
const D2R=Math.PI/180;
const LG=ax=>ax.light||(ax.light={on:true,mode:'camera',da:30,de:30,amb:0.30,diff:0.72,spec:0.25,shin:20});
/* factor applied to a face colour; n = face normal (unnormalised), nl = |n| */
window.NLlit=(ax,A,E,Ld)=>{
  const Lt=ax.light;
  if(!Lt)return(n,nl)=>0.62+0.38*Math.abs((n[0]*Ld[0]+n[1]*Ld[1]+n[2]*Ld[2])/nl);
  if(Lt.on===false)return()=>1;
  const dir=(a,e)=>[Math.sin(a)*Math.cos(e),-Math.cos(a)*Math.cos(e),Math.sin(e)];
  const V=dir(A,E),L=Lt.mode==='world'?dir(Lt.az*D2R,Lt.el*D2R):dir(A+Lt.da*D2R,E+Lt.de*D2R);
  let H=[L[0]+V[0],L[1]+V[1],L[2]+V[2]];const hl=Math.hypot(...H)||1;H=H.map(t=>t/hl);
  return(n,nl)=>{const d=Math.abs(n[0]*L[0]+n[1]*L[1]+n[2]*L[2])/nl,h=Math.abs(n[0]*H[0]+n[1]*H[1]+n[2]*H[2])/nl;
    return Lt.amb+Lt.diff*d+Lt.spec*Math.pow(h,Lt.shin);};};
const surfs=ax=>(ax.sc3||[]).filter(p=>p.t==='surf'||p.t==='fac');
/* shading('flat'|'interp'|'faceted') */
F.shading=a=>{const m=a[0]&&isStr(a[0])?a[0].str.toLowerCase():'';
  if(!['flat','interp','gouraud','faceted'].includes(m))throw Error('shading: the mode must be "flat", "interp" or "faceted".');
  const ax=AX();ax.shd=m==='gouraud'?'interp':m;
  surfs(ax).forEach(p=>{p.interp=ax.shd==='interp'&&p.t==='surf';p.noedge=ax.shd!=='faceted';if(p.mode==='mesh')p.mode='mesh';});
  Hooks.fig();return null;};
/* lighting('flat'|'gouraud'|'phong'|'none') */
F.lighting=a=>{const m=a[0]&&isStr(a[0])?a[0].str.toLowerCase():'';
  if(!['flat','gouraud','phong','none'].includes(m))throw Error('lighting: the mode must be "flat", "gouraud", "phong" or "none".');
  const ax=AX(),L=LG(ax);L.on=m!=='none';
  if(m==='gouraud'||m==='phong')surfs(ax).forEach(p=>{if(p.t==='surf'&&p.mode!=='mesh'){p.interp=true;p.noedge=true;}});
  if(m==='flat')surfs(ax).forEach(p=>{p.interp=false;});
  Hooks.fig();return null;};
/* camlight(['headlight'|'right'|'left'] | az, el) – light that follows the camera */
F.camlight=a=>{const ax=AX(),L=LG(ax);L.on=true;L.mode='camera';
  if(a.length&&isStr(a[0])){const m=a[0].str.toLowerCase();
    const t={headlight:[0,0],right:[30,30],left:[-30,30]}[m];if(!t)throw Error('camlight: use "headlight", "right", "left" or camlight(az, el).');L.da=t[0];L.de=t[1];}
  else if(a.length>=2&&num(a[0])&&num(a[1])){L.da=a[0].d[0];L.de=a[1].d[0];}
  else{L.da=30;L.de=30;}
  Hooks.fig();return null;};
/* light(az, el) or light("Position",[x y z]) – a light fixed in the scene */
F.light=a=>{const ax=AX(),L=LG(ax);L.on=true;L.mode='world';
  const pi=a.findIndex(v=>v&&isStr(v)&&/^position$/i.test(v.str));
  if(pi>=0&&num(a[pi+1])&&a[pi+1].d.length===3){const p=a[pi+1].d,h=Math.hypot(p[0],p[1],p[2]);if(!(h>0))throw Error('light: Position must not be the zero vector.');
    L.az=Math.atan2(p[0],-p[1])/D2R;L.el=Math.asin(p[2]/h)/D2R;}
  else if(a.length>=2&&num(a[0])&&num(a[1])){L.az=a[0].d[0];L.el=a[1].d[0];}
  else{L.az=-37.5+60;L.el=40;}
  Hooks.fig();return null;};
/* material('shiny'|'dull'|'metal'|[ka kd ks n]) */
F.material=a=>{const L=LG(AX());const m=a[0];
  if(m&&isStr(m)){const t={shiny:[0.30,0.60,0.9,40],dull:[0.30,0.80,0.0,5],metal:[0.25,0.45,1.2,60]}[m.str.toLowerCase()];
    if(!t)throw Error('material: use "shiny", "dull", "metal" or a vector [ka kd ks shininess].');[L.amb,L.diff,L.spec,L.shin]=t;}
  else if(num(m)&&m.d.length>=3){L.amb=m.d[0];L.diff=m.d[1];L.spec=m.d[2];if(m.d.length>3)L.shin=m.d[3];}
  else throw Error('material: usage material("shiny") or material([ka kd ks n])');
  Hooks.fig();return null;};
/* surfl(X,Y,Z [,s]) / surfl(Z): surface with Gouraud shading and a camera light; s = [ka kd ks shine] */
F.surfl=a=>{const n=a.filter(num);if(!n.length)throw Error('surfl: usage surfl(Z) or surfl(X, Y, Z [,s])');
  const data=n.length>=3?n.slice(0,3):[n[0]];F.surf(data);
  const ax=AX(),g=ax.sc3[ax.sc3.length-1];g.interp=true;g.noedge=true;g.sci='surfl';
  const L=LG(ax);L.on=true;L.mode='camera';L.da=30;L.de=30;
  const s=n.length===2||n.length>3?n[n.length-1]:null;if(s&&s.d.length>=3){L.amb=s.d[0];L.diff=s.d[1];L.spec=s.d[2];if(s.d.length>3)L.shin=s.d[3];}
  Hooks.fig();return null;};
if(window.nlTest){[
 ['t=linspace(-2,2,20); clf(); surfl(t,t,t\'*t); a=gca(); disp(a.children(1).type)','Plot3d'],
 ['t=linspace(-2,2,20); clf(); surf(t,t,t\'*t); shading("interp"); camlight("left"); lighting("gouraud"); material("shiny"); disp(1)','1'],
 ['t=linspace(-2,2,10); clf(); surf(t,t,t\'*t); shading("flat"); lighting("none"); light(30,40); disp(2)','2'],
 ['try, shading("bumpy"); catch, disp(lasterror()); end','must be'],
 ['try, material("glossy"); catch, disp(lasterror()); end','shiny'],
 ['try, camlight("up"); catch, disp(lasterror()); end','headlight'],
].forEach(r=>nlTest('3d-light',r[0],r[1]));}
addHelp(`cat:3D graphics
shading|shading("flat"|"interp"|"faceted")|Surface shading: flat colours without edges, smooth (Gouraud) colours, or flat colours with facet edges.|t=linspace(-3,3,30); clf(); surf(t,t,t'*t); shading("interp")
lighting|lighting("flat"|"gouraud"|"none")|Turns lighting on (flat or smooth) or off for the current axes.|clf(); surf(peaks(30)); lighting("gouraud")
camlight|camlight(["headlight"|"right"|"left"]) / camlight(az, el)|Light that follows the camera, offset by az/el degrees.|clf(); surf(peaks(30)); shading("interp"); camlight("left")
light|light(az, el) / light("Position",[x y z])|Light fixed in the scene (direction given by angles or a position).|clf(); surf(peaks(30)); shading("interp"); light("Position",[1 -1 2])
material|material("shiny"|"dull"|"metal") / material([ka kd ks n])|Ambient, diffuse and specular strength and shininess of the surface.|clf(); surfl(peaks(40)); material("metal")
surfl|surfl(Z) / surfl(X, Y, Z [,s])|Lit surface with smooth shading; s = [ka kd ks shininess].|clf(); surfl(peaks(40))`);
addDemo('demo_step175_lighting.sce',String.raw`// Step 175: lighting and shading
clf();
Z = peaks(40);
subplot(2,2,1); surf(Z); title("faceted (default)");
subplot(2,2,2); surf(Z); shading("flat"); title("flat");
subplot(2,2,3); surfl(Z); title("surfl: smooth + light");
subplot(2,2,4); surf(Z); shading("interp"); camlight("left"); material("metal"); title("interp + left light + metal");
`);
addNews('Step 175 – 3D round 8/20: lighting and shading','shading flat/interp/faceted (real Gouraud interpolation), lighting, camlight, light, material and surfl give lit surfaces with diffuse and specular terms. Without any light command, plots look exactly as before. See demo_step175_lighting.sce.');
}catch(err){console.error('step175 patch',err);}
})();

