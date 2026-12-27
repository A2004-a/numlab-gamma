/* ===== Step 184 (3D plan II, step 3/20): camera API and perspective – campos, camtarget, camup, camva, camproj, camroll, camdolly, camreset; Camera* / Projection axes properties; real perspective projection ===== */
(function(){
try{
const num=v=>!!v&&!isStr(v)&&!v.fn&&!v.ct&&!!v.d;
const VA0=10.34,D0=19.1,RAD=Math.PI/180;
window.NLcamZ=ax=>{const va=ax.va||VA0;return Math.tan(VA0*RAD/2)/Math.tan(va*RAD/2);};
const need=nm=>{const ax=AX();if(!ax.is3d)throw Error(nm+': the current axes are not 3-D. Draw a 3-D plot first (surf, plot3, ...).');return ax;};
const bnd=ax=>{const b=NL3H.bounds(ax).slice();
  for(let k=0;k<6;k+=2)if(b[k]===b[k+1]){b[k]-=1;b[k+1]+=1;}
  if(ax.equal3){const hh=Math.max(b[1]-b[0],b[3]-b[2],b[5]-b[4])/2,q=[(b[0]+b[1])/2,(b[2]+b[3])/2,(b[4]+b[5])/2];b[0]=q[0]-hh;b[1]=q[0]+hh;b[2]=q[1]-hh;b[3]=q[1]+hh;b[4]=q[2]-hh;b[5]=q[2]+hh;}
  return b;};
const toN=(ax,p)=>{const b=bnd(ax);return[(p[0]-b[0])/(b[1]-b[0])*2-1,(p[1]-b[2])/(b[3]-b[2])*2-1,(p[2]-b[4])/(b[5]-b[4])*2-1];};
const toD=(ax,n)=>{const b=bnd(ax);return[b[0]+(n[0]+1)/2*(b[1]-b[0]),b[2]+(n[1]+1)/2*(b[3]-b[2]),b[4]+(n[2]+1)/2*(b[5]-b[4])];};
const ang=ax=>({A:(ax.az==null?-37.5:ax.az)*RAD,E:(ax.el==null?30:ax.el)*RAD});
const dirV=ax=>{const{A,E}=ang(ax);return[Math.sin(A)*Math.cos(E),-Math.cos(A)*Math.cos(E),Math.sin(E)];};          /* centre -> viewer */
const rightV=ax=>{const{A}=ang(ax);return[Math.cos(A),Math.sin(A),0];};
const upV0=ax=>{const{A,E}=ang(ax);return[-Math.sin(A)*Math.sin(E),Math.cos(A)*Math.sin(E),Math.cos(E)];};          /* screen up at roll 0 */
const dot=(p,q)=>p[0]*q[0]+p[1]*q[1]+p[2]*q[2];
const tg=ax=>ax.camt||[0,0,0];
const D=ax=>ax.camD||D0;
const vec3=(nm,v)=>{if(!num(v)||v.d.length!==3||!v.d.every(isFinite))throw Error(nm+': expected a vector with three finite numbers [x y z]');return v.d.slice();};
const isAuto=a=>a.length&&isStr(a[0])&&/^(auto|reset)$/i.test(a[0].str);
const redraw=()=>Hooks.fig();
F.campos=a=>{const ax=need('campos');
  if(!a.length){const n=tg(ax).map((t,i)=>t+dirV(ax)[i]*D(ax));return M(1,3,toD(ax,n));}
  if(isAuto(a)){ax.az=null;ax.el=null;ax.camD=null;redraw();return null;}
  const p=toN(ax,vec3('campos',a[0])),t=tg(ax),v=[p[0]-t[0],p[1]-t[1],p[2]-t[2]],L=Math.hypot(...v);
  if(L<1e-9)throw Error('campos: the camera position cannot be the camera target');
  if(Math.hypot(v[0],v[1])>1e-9*L)ax.az=Math.atan2(v[0],-v[1])/RAD;
  ax.el=Math.asin(Math.max(-1,Math.min(1,v[2]/L)))/RAD;ax.camD=L;redraw();return null;};
F.camtarget=a=>{const ax=need('camtarget');
  if(!a.length){return M(1,3,toD(ax,tg(ax)));}
  if(isAuto(a)){ax.camt=null;redraw();return null;}
  ax.camt=toN(ax,vec3('camtarget',a[0]));redraw();return null;};
F.camva=a=>{const ax=need('camva');
  if(!a.length)return S(ax.va||VA0);
  if(isAuto(a)){ax.va=null;redraw();return null;}
  const v=a[0]&&a[0].d&&a[0].d[0];if(!(v>0&&v<180))throw Error('camva: the view angle must be between 0 and 180 degrees');
  ax.va=v;redraw();return null;};
F.camproj=a=>{const ax=need('camproj');
  if(!a.length)return STR(ax.persp?'perspective':'orthographic');
  const s=isStr(a[0])?a[0].str.toLowerCase():'';
  if(s==='perspective')ax.persp=true;else if(s==='orthographic'||s==='ortho')ax.persp=false;
  else throw Error('camproj: the projection must be "orthographic" or "perspective"');
  redraw();return null;};
F.camup=a=>{const ax=need('camup');
  if(!a.length)return M(1,3,ax.camup?ax.camup.slice():[0,0,1]);
  if(isAuto(a)){ax.camup=null;ax.roll=0;redraw();return null;}
  const w=vec3('camup',a[0]),ra=dot(w,rightV(ax)),rb=dot(w,upV0(ax));
  if(Math.hypot(ra,rb)<1e-9*Math.hypot(...w)||Math.hypot(...w)===0)throw Error('camup: the up vector must not be parallel to the viewing direction');
  ax.roll=Math.atan2(ra,rb)/RAD;ax.camup=w;redraw();return null;};
F.camroll=a=>{const ax=need('camroll');
  if(!a.length||!num(a[0]))throw Error('camroll: usage camroll(angle) in degrees');
  ax.roll=(ax.roll||0)+a[0].d[0];ax.camup=null;redraw();return null;};
F.camdolly=a=>{const ax=need('camdolly');
  const n=a.filter(num);if(n.length<3)throw Error('camdolly: usage camdolly(dx, dy, dz [,"fixtarget"|"movetarget"])');
  const dx=n[0].d[0],dy=n[1].d[0],dz=n[2].d[0];if(![dx,dy,dz].every(isFinite))throw Error('camdolly: the offsets must be finite numbers');
  const fix=a.some(x=>isStr(x)&&/^fixtarget$/i.test(x.str));
  if(a.some(x=>isStr(x)&&!/^(fixtarget|movetarget)$/i.test(x.str)))throw Error('camdolly: the option must be "fixtarget" or "movetarget"');
  const r=rightV(ax),u=upV0(ax),d=dirV(ax),{A}=ang(ax),rl=(ax.roll||0)*RAD,
        ur=[r[0]*Math.sin(rl)+u[0]*Math.cos(rl),r[1]*Math.sin(rl)+u[1]*Math.cos(rl),r[2]*Math.sin(rl)+u[2]*Math.cos(rl)],
        rr=[r[0]*Math.cos(rl)-u[0]*Math.sin(rl),r[1]*Math.cos(rl)-u[1]*Math.sin(rl),r[2]*Math.cos(rl)-u[2]*Math.sin(rl)],
        t=tg(ax).slice();
  for(let i=0;i<3;i++)t[i]+=dx*rr[i]+dy*ur[i]+(fix?0:-dz*d[i]);
  ax.camt=t;if(fix)ax.camD=Math.max(0.3,D(ax)-dz);redraw();return null;};
const oldReset=F.camreset;
F.camreset=a=>{const ax=need('camreset');ax.az=-37.5;ax.el=30;ax.z3=1;ax.pan3=null;ax.camt=null;ax.camD=null;ax.roll=0;ax.camup=null;ax.va=null;ax.persp=false;redraw();return null;};
/* axes properties (Scilab/MATLAB names) */
const g0=NL3H.aget,s0=NL3H.aset;
NL3H.aget=function(ax,key,u){
  if(ax.is3d){
    if(key==='cameraposition'){const n=tg(ax).map((t,i)=>t+dirV(ax)[i]*D(ax));return u.mat(1,3,toD(ax,n));}
    if(key==='cameratarget')return u.mat(1,3,toD(ax,tg(ax)));
    if(key==='cameraupvector')return u.mat(1,3,ax.camup?ax.camup.slice():[0,0,1]);
    if(key==='cameraviewangle')return u.S(ax.va||VA0);
    if(key==='projection')return u.STR(ax.persp?'perspective':'orthographic');}
  return g0(ax,key,u);};
NL3H.aset=function(ax,key,v,u){
  if(ax.is3d){
    const map={cameraposition:'campos',cameratarget:'camtarget',cameraupvector:'camup',cameraviewangle:'camva',projection:'camproj'};
    if(map[key]){F[map[key]]([v]);return true;}}
  return s0(ax,key,v,u);};
if(window.__cmdSyntax)['campos','camtarget','camup','camva','camreset'].forEach(x=>window.__cmdSyntax.add(x));
/* tests */
const t=(c,e)=>nlTest('3d-step184',c,e);
if(window.nlTest){
 t('clf(); surf(peaks()); disp(camproj())','orthographic');
 t('clf(); surf(peaks()); camproj perspective; disp(camproj())','perspective');
 t('clf(); surf(peaks()); try, camproj("fisheye"); catch, disp(lasterror()); end','orthographic');
 t('clf(); surf(peaks()); a=gca(); r0=a.rotation_angles; p=campos(); campos(p); r1=gca().rotation_angles; disp(max(abs(r1-r0))<1e-6)','T');
 t('clf(); surf(peaks()); campos([10 20 30]); p=campos(); disp(max(abs(p-[10 20 30]))<1e-6)','T');
 t('clf(); surf(peaks()); camtarget([5 5 0]); disp(camtarget())','5.');
 t('clf(); surf(peaks()); camva(30); disp(camva())','30.');
 t('clf(); surf(peaks()); try, camva(200); catch, disp(lasterror()); end','between 0 and 180');
 t('clf(); surf(peaks()); camup([0 1 0]); disp(camup())','1.');
 t('clf(); surf(peaks()); try, a=gca(); campos([a.cameratarget]); catch, disp(lasterror()); end','cannot be the camera target');
 t('clf(); surf(peaks()); camproj perspective; campos([100 100 80]); drawnow(); disp(1)','1');
 t('clf(); surf(peaks()); camproj perspective; camva(30); camreset(); disp(camproj()); disp(camva())','10.34');
 t('clf(); surf(peaks()); a=gca(); a.projection="perspective"; disp(a.projection)','perspective');
 t('clf(); surf(peaks()); camroll(90); drawnow(); disp(1)','1');
 t('clf(); surf(peaks()); camdolly(0.2,0.1,0); drawnow(); disp(1)','1');
 t('clf(); surf(peaks()); try, camdolly(1,2); catch, disp(lasterror()); end','usage camdolly');
 t('clf(); plot(1:3); try, campos(); catch, disp(lasterror()); end','not 3-D');
 t('clf(); surf(peaks()); campos auto; disp(1)','1');
 t('clf(); surf(peaks()); camproj perspective; a=gca(); a.cameraposition=[40 40 30]; disp(size(a.cameraposition))','3.');
}
addHelp(`cat:3D graphics
campos|campos([x y z]) / p = campos() / campos("auto")|Camera position in data coordinates. Setting it turns the view towards the camera target; the distance matters for the perspective projection.|surf(peaks()); camproj("perspective"); campos([80 80 60])
camtarget|camtarget([x y z]) / camtarget("auto")|Point the camera looks at (default: the centre of the plot box).|surf(peaks()); camtarget([10 10 0])
camup|camup([x y z]) / camup("auto")|Direction that appears vertical on the screen; the picture is rolled to match.|surf(peaks()); camup([1 0 0])
camva|camva(angle) / camva("auto")|Camera view angle in degrees (0..180). Smaller values zoom in. Default 10.34.|surf(peaks()); camproj("perspective"); camva(20)
camproj|camproj("orthographic"|"perspective")|Parallel or perspective projection. With perspective, near parts look bigger. campos controls how strong it is.|surf(peaks()); camproj perspective
camroll|camroll(angle)|Rolls the picture about the viewing direction (degrees, positive = counter-clockwise).|surf(peaks()); camroll(30)
camdolly|camdolly(dx, dy, dz [,"fixtarget"|"movetarget"])|Moves the camera sideways, up/down or forward in units of half the plot box. With "fixtarget" only the camera moves.|surf(peaks()); camproj perspective; camdolly(0,0,5,"fixtarget")
Camera properties|a.cameraposition, a.cameratarget, a.cameraupvector, a.cameraviewangle, a.projection|The same camera values as properties of the axes handle.|a=gca(); a.projection="perspective"`);
addDemo('demo_step184_camera.sce',`// Step 184: camera and perspective
[X,Y] = meshgrid(-3:0.15:3);
Z = sin(X).*cos(Y);
clf();
subplot(1,2,1); surf(X,Y,Z); title("orthographic");
subplot(1,2,2); surf(X,Y,Z); title("perspective, close camera");
camproj perspective
campos([9 9 5]);
camtarget([0 0 0]);
camva(12);
`);
addNews('Step 184 – 3D plan II 3/20: camera API and perspective','campos, camtarget, camup, camva, camproj("perspective"), camroll, camdolly and camreset, plus CameraPosition / CameraTarget / CameraUpVector / CameraViewAngle / Projection axes properties. Perspective projection makes near parts bigger and far parts smaller. See demo_step184_camera.sce.');
}catch(err){console.error('step184 patch',err);}
})();


