/* ===== Step 191 (3D plan IV, step 7/20): 3-D axis ticks and labels – xticks/yticks/zticks, xticklabels..., xtickangle..., xtickformat..., XDir, XGrid, FontSize, XLabel/YLabel/ZLabel as readable axes properties; real grid walls ===== */
(function(){
try{
const mkSM=(r,c,items)=>({ct:'cell',sm:true,r:r,c:c,items:items.map(STR),names:null,d:[NaN]});
const K=['x','y','z'];
const cfgOf=(ax,k,mk)=>{if(!ax.t3){if(!mk)return null;ax.t3={};}if(!ax.t3[k]){if(!mk)return null;ax.t3[k]={};}return ax.t3[k];};
const bnd=ax=>{const b=NL3H.bounds(ax).slice();
  for(let q=0;q<6;q+=2)if(b[q]===b[q+1]){b[q]-=1;b[q+1]+=1;}
  if(ax.equal3){const hh=Math.max(b[1]-b[0],b[3]-b[2],b[5]-b[4])/2,m=[(b[0]+b[1])/2,(b[2]+b[3])/2,(b[4]+b[5])/2];b[0]=m[0]-hh;b[1]=m[0]+hh;b[2]=m[1]-hh;b[3]=m[1]+hh;b[4]=m[2]-hh;b[5]=m[2]+hh;}
  return b;};
const fmtTick=(f,v)=>{
  if(!f||f==='auto')return String(+v.toPrecision(4));
  try{return sprintfJS(f,[{d:[v]}]);}catch(e){return String(+v.toPrecision(4));}};
/* the ticks that are really drawn for one axis: [{v,label}] */
const tickList=(ax,k,lo,hi)=>{
  const c=cfgOf(ax,k),eps=1e-9*(hi-lo||1);let L;
  if(c&&c.v&&c.v.length)L=c.v.map((v,i)=>({v:v,label:(c.l&&c.l.length)?c.l[i%c.l.length]:null,man:!!(c.l&&c.l.length)}));
  else L=ticksOf(lo,hi,false,5).filter(t=>t.major).map(t=>({v:t.v,label:(c&&c.l&&c.l.length)?null:t.label,man:false}));
  if(c&&!(c.v&&c.v.length)&&c.l&&c.l.length)L.forEach((t,i)=>{t.label=c.l[i%c.l.length];t.man=true;});
  L=L.filter(t=>isFinite(t.v)&&t.v>=lo-eps&&t.v<=hi+eps);
  const f=c&&c.f;
  return L.map(t=>({v:t.v,label:t.man?t.label:((f&&f!=='auto')?fmtTick(f,t.v):(t.label||String(+t.v.toPrecision(4))))}));};
const txt=(g,x,y,s,ang)=>{
  g.textBaseline='middle';
  if(!ang){g.textAlign='center';g.fillText(s,x,y);return;}
  g.save();g.translate(x,y);g.rotate(-ang*Math.PI/180);g.textAlign=ang>0?'right':'left';g.fillText(s,0,0);g.restore();};
const gridOf=ax=>ax.grid3||(ax.grid?[true,true,true]:[false,false,false]);
window.NL3X={ticks:tickList,fmt:fmtTick,range:bnd,gridOf:gridOf,
  /* grid lines on the far walls and the floor */
  grid(g,ax,c){
    const G=gridOf(ax);if(!(G[0]||G[1]||G[2]))return;
    const T=c.T,nx=c.nx,ny=c.ny,nz=c.nz,B=c.B,dd=(x,y,z)=>T(x,y,z)[2];
    const fy=dd(0,-1,-1)<dd(0,1,-1)?1:-1,fx=dd(-1,0,-1)<dd(1,0,-1)?1:-1,fz=(ax.el==null?30:ax.el)<0?1:-1;
    g.save();g.strokeStyle='#d3d8df';g.lineWidth=1;g.beginPath();
    const seg=(a,b)=>{const p=T(a[0],a[1],a[2]),q=T(b[0],b[1],b[2]);if(!p.every(isFinite)||!q.every(isFinite))return;g.moveTo(p[0],p[1]);g.lineTo(q[0],q[1]);};
    if(G[0])tickList(ax,'x',B[0],B[1]).forEach(t=>{const X=nx(t.v);seg([X,-1,fz],[X,1,fz]);seg([X,fy,-1],[X,fy,1]);});
    if(G[1])tickList(ax,'y',B[2],B[3]).forEach(t=>{const Y=ny(t.v);seg([-1,Y,fz],[1,Y,fz]);seg([fx,Y,-1],[fx,Y,1]);});
    if(G[2])tickList(ax,'z',B[4],B[5]).forEach(t=>{const Z=nz(t.v);seg([-1,fy,Z],[1,fy,Z]);seg([fx,-1,Z],[fx,1,Z]);});
    g.stroke();g.restore();},
  /* tick marks, tick labels and axis labels */
  axes(g,ax,c){
    const T=c.T,nx=c.nx,ny=c.ny,nz=c.nz,B=c.B,dd=(x,y,z)=>T(x,y,z)[2];
    const ys_=dd(0,-1,-1)<dd(0,1,-1)?-1:1,xs_=dd(-1,0,-1)<dd(1,0,-1)?-1:1;
    const zc=[[-1,-1],[1,-1],[1,1],[-1,1]].map(q=>({q:q,sx:T(q[0],q[1],0)[0]})).sort((p,q)=>p.sx-q.sx)[0].q;
    const fs=ax.fs3||11,ctr=T(0,0,0),outDir=p=>[p[0]-ctr[0],p[1]-ctr[1]];
    const unit=d=>{const l=Math.hypot(d[0],d[1])||1;return[d[0]/l,d[1]/l];};
    g.fillStyle='#333';g.strokeStyle='#333';g.lineWidth=1;
    const draw=(k,lo,hi,mk)=>{const cf=cfgOf(ax,k),ang=(cf&&cf.ang)||0;g.font=fs+'px system-ui, sans-serif';
      tickList(ax,k,lo,hi).forEach(t=>{const e=mk(t.v),u=unit(e.d);
        g.beginPath();g.moveTo(e.p[0],e.p[1]);g.lineTo(e.p[0]+u[0]*5,e.p[1]+u[1]*5);g.stroke();
        const off=ang?9:15+(fs-11);txt(g,e.p[0]+u[0]*off,e.p[1]+u[1]*off,t.label,ang);});};
    draw('x',B[0],B[1],v=>{const p=T(nx(v),ys_,-1);return{p:p,d:outDir(p)};});
    draw('y',B[2],B[3],v=>{const p=T(xs_,ny(v),-1);return{p:p,d:outDir(p)};});
    draw('z',B[4],B[5],v=>{const p=T(zc[0],zc[1],nz(v));return{p:p,d:[-1,0]};});
    g.font=(fs+1)+'px system-ui, sans-serif';const ex=fs-11;
    const lab=(p,dir,s,off)=>{const u=unit(dir);txt(g,p[0]+u[0]*off,p[1]+u[1]*off,s,0);};
    if(ax.xlabel){const p=T(0,ys_,-1);lab(p,outDir(p),ax.xlabel,40+ex*2);}
    if(ax.ylabel){const p=T(xs_,0,-1);lab(p,outDir(p),ax.ylabel,40+ex*2);}
    if(ax.zlabel){const p=T(zc[0],zc[1],0);lab(p,[-1,0],ax.zlabel,46+ex*2);}
  }};

/* ---- helpers for values coming from scripts ---- */
const strList=v=>{
  if(!v)return null;
  if(v.sm)return v.items.map(x=>isStr(x)?x.str:String(x));
  if(isStr(v)){const s=v.str;return s===''?[]:(s.indexOf('|')>=0?s.split('|'):[s]);}
  if(v.ct==='cell'&&v.items)return v.items.map(x=>isStr(x)?x.str:(x&&x.d?String(x.d[0]):String(x)));
  if(v.d)return Array.from(v.d).map(x=>String(x));
  return null;};
const onOff=v=>{if(isStr(v)){const s=v.str.toLowerCase();if(s==='on'||s==='true')return true;if(s==='off'||s==='false')return false;throw Error('set: the value must be "on" or "off"');}
  if(v&&v.d)return v.d[0]>0;throw Error('set: the value must be "on" or "off"');};
const setTicks=(ax,k,v,who)=>{
  const d=Array.from(v.d);
  if(d.some(x=>!isFinite(x)))throw Error((who||k+'ticks')+': ticks must be finite numbers');
  const c=cfgOf(ax,k,true);
  if(!d.length){c.v=null;return;}
  c.v=Array.from(new Set(d)).sort((p,q)=>p-q);};
const setLabels=(ax,k,v,who)=>{
  const L=strList(v);if(!L)throw Error((who||k+'ticklabels')+': give the labels as a string matrix, a cell or "a|b|c"');
  const c=cfgOf(ax,k,true);c.l=L.length?L:null;};
const setFmt=(ax,k,v,who)=>{
  if(!isStr(v))throw Error((who||k+'tickformat')+': the format must be a string such as "%.1f"');
  const s=v.str;if(s!==''&&s!=='auto'&&s.indexOf('%')<0)throw Error((who||k+'tickformat')+': the format needs a % conversion, for example "%.1f" or "%d V"');
  const c=cfgOf(ax,k,true);c.f=(s===''||s==='auto')?null:s;};
const setAng=(ax,k,v,who)=>{
  if(!v||!v.d||v.d.length<1||!isFinite(v.d[0]))throw Error((who||k+'tickangle')+': the angle must be a number of degrees');
  const c=cfgOf(ax,k,true);c.ang=((v.d[0]%360)+360)%360;if(c.ang>180)c.ang-=360;};
const need3=(ax,nm)=>{if(!ax.is3d)throw Error(nm+': this needs 3-D axes (draw a surface or plot3 first)');};
/* first argument may be an axes handle */
const split=a=>{if(a.length&&a[0]&&a[0].gh==='axes')return[a[0].ax,a.slice(1)];return[AX(),a];};

/* ---- command functions ---- */
const old2={x:F.xticks,y:F.yticks};
K.forEach(k=>{
  F[k+'ticks']=a=>{const[ax,r]=split(a);
    if(!ax.is3d){if(k==='z')need3(ax,'zticks');return old2[k]?old2[k](r):null;}
    if(!r.length){const B=bnd(ax),i=K.indexOf(k)*2;const L=tickList(ax,k,B[i],B[i+1]);return M(1,L.length,L.map(t=>t.v));}
    if(isStr(r[0])){const s=r[0].str.toLowerCase();if(s==='auto'){const c=cfgOf(ax,k);if(c)c.v=null;Hooks.fig();return null;}if(s==='manual')return null;throw Error(k+'ticks: use a numeric vector or "auto"');}
    if(!r[0].d)throw Error(k+'ticks: the ticks must be a numeric vector');
    setTicks(ax,k,r[0]);if(r[1]!==undefined)setLabels(ax,k,r[1]);Hooks.fig();return null;};
  F[k+'ticklabels']=a=>{const[ax,r]=split(a);
    if(!ax.is3d){
      if(k==='z')need3(ax,'zticklabels');
      const t=ax[k+'t'];
      if(!r.length)return t&&t.l?mkSM(t.l.length,1,t.l):M(0,0,[]);
      if(!t)throw Error(k+'ticklabels: set the ticks first with '+k+'ticks([...])');
      if(isStr(r[0])&&r[0].str.toLowerCase()==='auto'){t.l=null;Hooks.fig();return null;}
      const L=strList(r[0]);if(!L)throw Error(k+'ticklabels: bad labels');t.l=L;Hooks.fig();return null;}
    if(!r.length){const B=bnd(ax),i=K.indexOf(k)*2,L=tickList(ax,k,B[i],B[i+1]);return L.length?mkSM(L.length,1,L.map(t=>t.label)):M(0,0,[]);}
    if(isStr(r[0])&&r[0].str.toLowerCase()==='auto'){const c=cfgOf(ax,k);if(c)c.l=null;Hooks.fig();return null;}
    setLabels(ax,k,r[0]);Hooks.fig();return null;};
  F[k+'tickangle']=a=>{const[ax,r]=split(a);if(k==='z')need3(ax,'ztickangle');
    if(!r.length){const c=cfgOf(ax,k);return M(1,1,[(c&&c.ang)||0]);}
    setAng(ax,k,r[0]);Hooks.fig();return null;};
  F[k+'tickformat']=a=>{const[ax,r]=split(a);if(k==='z')need3(ax,'ztickformat');
    if(!r.length){const c=cfgOf(ax,k);return STR((c&&c.f)||'auto');}
    setFmt(ax,k,r[0]);Hooks.fig();return null;};
});
F.fontsize=a=>{const[ax,r]=split(a);
  if(!r.length)return M(1,1,[ax.fs3||11]);
  if(!r[0].d||!(r[0].d[0]>0)||!isFinite(r[0].d[0]))throw Error('fontsize: the size must be a positive number');
  ax.fs3=r[0].d[0];Hooks.fig();return null;};
const og=F.grid;
if(typeof og==='function')F.grid=a=>{const r=og(a),ax=AX();if(ax.is3d){const on=!!ax.grid;ax.grid3=[on,on,on];Hooks.fig();}return r;};

/* ---- axes properties: XTick, XTickLabel, XTickLabelRotation, XTickFormat, XDir, XGrid, XLabel, FontSize, XTickMode ... ---- */
const RE=/^([xyz])(ticklabels?|tick|tickangle|ticklabelrotation|tickformat|tickmode|ticklabelmode|dir|grid|label)$/;
const g1=NL3H.aget,s1=NL3H.aset;
NL3H.aget=function(ax,key,u){
  const m=RE.exec(key);
  if(m){const k=m[1],w=m[2],i=K.indexOf(k)*2,c=cfgOf(ax,k);
    if(w==='label')return u.STR(ax[k+'label']||'');
    if(ax.is3d){const B=bnd(ax);
      if(w==='tick'){const L=tickList(ax,k,B[i],B[i+1]);return u.mat(1,L.length,L.map(t=>t.v));}
      if(w==='ticklabel'||w==='ticklabels'){const L=tickList(ax,k,B[i],B[i+1]);return L.length?mkSM(L.length,1,L.map(t=>t.label)):u.mat(0,0,[]);}
      if(w==='tickangle'||w==='ticklabelrotation')return u.S((c&&c.ang)||0);
      if(w==='tickformat')return u.STR((c&&c.f)||'auto');
      if(w==='tickmode')return u.STR(c&&c.v&&c.v.length?'manual':'auto');
      if(w==='ticklabelmode')return u.STR(c&&c.l&&c.l.length?'manual':'auto');
      if(w==='dir')return u.STR(ax.dir3&&ax.dir3[k]?'reverse':'normal');
      if(w==='grid')return u.STR(gridOf(ax)[K.indexOf(k)]?'on':'off');}
    else{const t=ax[k+'t'];
      if(w==='tick'&&t)return u.mat(1,t.v.length,t.v.slice());
      if((w==='ticklabel'||w==='ticklabels')&&t&&t.l)return mkSM(t.l.length,1,t.l);
      if(w==='tickmode')return u.STR(t?'manual':'auto');}}
  if(key==='fontsize')return u.S(ax.fs3||11);
  if(ax.is3d&&key==='grid'){return u.mat(1,3,gridOf(ax).map(b=>b?1:-1));}
  return g1(ax,key,u);};
NL3H.aset=function(ax,key,v,u){
  const m=RE.exec(key);
  if(m){const k=m[1],w=m[2],nm='set: '+key;
    if(w==='label'){ax[k+'label']=isStr(v)?v.str:(strList(v)||[''])[0];Hooks.fig();return true;}
    if(!ax.is3d){
      if(w==='tick'){if(!v.d)throw Error(nm+' must be numeric');if(!v.d.length)ax[k+'t']=null;else ax[k+'t']={v:Array.from(v.d),l:ax[k+'t']?ax[k+'t'].l:null};Hooks.fig();return true;}
      if(w==='ticklabel'||w==='ticklabels'){if(!ax[k+'t'])throw Error(nm+': set XTick first');ax[k+'t'].l=strList(v);Hooks.fig();return true;}
      if(w==='tickmode'){if(isStr(v)&&v.str.toLowerCase()==='auto')ax[k+'t']=null;Hooks.fig();return true;}
      return s1(ax,key,v,u);}
    if(w==='tick'){if(!v.d)throw Error(nm+' must be numeric');setTicks(ax,k,v,nm);Hooks.fig();return true;}
    if(w==='ticklabel'||w==='ticklabels'){setLabels(ax,k,v,nm);Hooks.fig();return true;}
    if(w==='tickangle'||w==='ticklabelrotation'){setAng(ax,k,v,nm);Hooks.fig();return true;}
    if(w==='tickformat'){setFmt(ax,k,v,nm);Hooks.fig();return true;}
    if(w==='tickmode'){const s=isStr(v)?v.str.toLowerCase():'';if(s==='auto'){const c=cfgOf(ax,k);if(c)c.v=null;}else if(s!=='manual')throw Error(nm+' must be "auto" or "manual"');Hooks.fig();return true;}
    if(w==='ticklabelmode'){const s=isStr(v)?v.str.toLowerCase():'';if(s==='auto'){const c=cfgOf(ax,k);if(c)c.l=null;}else if(s!=='manual')throw Error(nm+' must be "auto" or "manual"');Hooks.fig();return true;}
    if(w==='dir'){const s=isStr(v)?v.str.toLowerCase():'';if(s!=='normal'&&s!=='reverse')throw Error('set: '+k.toUpperCase()+'Dir must be "normal" or "reverse"');
      if(!ax.dir3)ax.dir3={};ax.dir3[k]=(s==='reverse');Hooks.fig();return true;}
    if(w==='grid'){const on=onOff(v),G=gridOf(ax).slice();G[K.indexOf(k)]=on;ax.grid3=G;Hooks.fig();return true;}}
  if(key==='fontsize'){if(!v||!v.d||!(v.d[0]>0)||!isFinite(v.d[0]))throw Error('set: FontSize must be a positive number');ax.fs3=v.d[0];Hooks.fig();return true;}
  return s1(ax,key,v,u);};

/* ---- tests ---- */
const t=(c,e)=>nlTest('3d-plan4-step7',c,e);
if(window.nlTest){
 t('clf(); [X,Y,Z]=peaks(); surf(X,Y,Z); a=gca(); disp(numel(a.xtick)>=3)','T');
 t('clf(); [X,Y,Z]=peaks(); surf(X,Y,Z); xticks([-2 0 2]); a=gca(); disp(numel(a.xtick))','3');
 t('clf(); [X,Y,Z]=peaks(); surf(X,Y,Z); zticks([-5 0 5 8]); a=gca(); disp(a.ztick(4))','8');
 t('clf(); [X,Y,Z]=peaks(); surf(X,Y,Z); xticks([2 1 3 1]); a=gca(); disp(a.xtick(1)); disp(numel(a.xtick))','3');
 t('clf(); [X,Y,Z]=peaks(); surf(X,Y,Z); xticks([-2 0 2]); xticklabels(["lo","mid","hi"]); a=gca(); disp(a.xticklabel(2))','mid');
 t('clf(); [X,Y,Z]=peaks(); surf(X,Y,Z); xticks([0 1 2 3 4]); xticklabels(["a","b"]); a=gca(); disp(a.xticklabel(3))','a');
 t('clf(); [X,Y,Z]=peaks(); surf(X,Y,Z); xticks([0 1],["p","q"]); a=gca(); disp(a.xticklabel(2))','q');
 t('clf(); [X,Y,Z]=peaks(); surf(X,Y,Z); xticks([0 1]); xticklabels("u|v"); a=gca(); disp(a.xticklabel(2))','v');
 t('clf(); [X,Y,Z]=peaks(); surf(X,Y,Z); xticks([0 1]); xticklabels("auto"); a=gca(); disp(a.xticklabelmode)','auto');
 t('clf(); [X,Y,Z]=peaks(); surf(X,Y,Z); xticks([0 1]); a=gca(); disp(a.xtickmode)','manual');
 t('clf(); [X,Y,Z]=peaks(); surf(X,Y,Z); xticks([0 1]); xticks("auto"); a=gca(); disp(a.xtickmode)','auto');
 t('clf(); [X,Y,Z]=peaks(); surf(X,Y,Z); xticks([0 1]); xticks([]); a=gca(); disp(a.xtickmode)','auto');
 t('clf(); [X,Y,Z]=peaks(); surf(X,Y,Z); xtickangle(45); disp(xtickangle())','45');
 t('clf(); [X,Y,Z]=peaks(); surf(X,Y,Z); ytickangle(-30); disp(ytickangle())','-30');
 t('clf(); [X,Y,Z]=peaks(); surf(X,Y,Z); ztickangle(90); a=gca(); disp(a.ztickangle)','90');
 t('clf(); [X,Y,Z]=peaks(); surf(X,Y,Z); a=gca(); a.xticklabelrotation=60; disp(xtickangle())','60');
 t('clf(); [X,Y,Z]=peaks(); surf(X,Y,Z); xtickformat("%.1f"); a=gca(); disp(a.xtickformat)','%.1f');
 t('clf(); [X,Y,Z]=peaks(); surf(X,Y,Z); xtickformat("%.1f V"); xticks([0 1.25]); a=gca(); disp(a.xticklabel(2))','1.3 V');
 t('clf(); [X,Y,Z]=peaks(); surf(X,Y,Z); ytickformat("%d"); a=gca(); disp(a.ytickformat)','%d');
 t('clf(); [X,Y,Z]=peaks(); surf(X,Y,Z); try, xtickformat("abc"); catch, disp(lasterror()); end','% conversion');
 t('clf(); [X,Y,Z]=peaks(); surf(X,Y,Z); try, xtickangle("a"); catch, disp(lasterror()); end','degrees');
 t('clf(); [X,Y,Z]=peaks(); surf(X,Y,Z); try, xticks([0 %nan]); catch, disp(lasterror()); end','finite');
 t('clf(); [X,Y,Z]=peaks(); surf(X,Y,Z); a=gca(); a.xdir="reverse"; disp(a.xdir)','reverse');
 t('clf(); [X,Y,Z]=peaks(); surf(X,Y,Z); a=gca(); disp(a.zdir)','normal');
 t('clf(); [X,Y,Z]=peaks(); surf(X,Y,Z); a=gca(); try, a.ydir="up"; catch, disp(lasterror()); end','YDir');
 t('clf(); [X,Y,Z]=peaks(); surf(X,Y,Z); a=gca(); a.xgrid="on"; disp(a.xgrid); disp(a.ygrid)','off');
 t('clf(); [X,Y,Z]=peaks(); surf(X,Y,Z); grid on; a=gca(); disp(a.zgrid)','on');
 t('clf(); [X,Y,Z]=peaks(); surf(X,Y,Z); grid on; grid off; a=gca(); disp(a.xgrid)','off');
 t('clf(); [X,Y,Z]=peaks(); surf(X,Y,Z); a=gca(); a.fontsize=14; disp(a.fontsize)','14');
 t('clf(); [X,Y,Z]=peaks(); surf(X,Y,Z); fontsize(16); a=gca(); disp(a.fontsize)','16');
 t('clf(); [X,Y,Z]=peaks(); surf(X,Y,Z); a=gca(); try, a.fontsize=-3; catch, disp(lasterror()); end','FontSize');
 t('clf(); [X,Y,Z]=peaks(); surf(X,Y,Z); a=gca(); a.xlabel="alpha"; disp(a.xlabel)','alpha');
 t('clf(); [X,Y,Z]=peaks(); surf(X,Y,Z); zlabel("height"); a=gca(); disp(a.zlabel)','height');
 t('clf(); [X,Y,Z]=peaks(); surf(X,Y,Z); a=gca(); disp(length(a.ylabel))','0');
 t('clf(); [X,Y,Z]=peaks(); surf(X,Y,Z); set(gca(),"XTick",[0 1 2]); v=get(gca(),"xtick"); disp(v(3))','2');
 t('clf(); [X,Y,Z]=peaks(); surf(X,Y,Z); a=gca(); a.XTick=[1 2]; disp(a.XTick(2))','2');
 t('clf(); [X,Y,Z]=peaks(); surf(X,Y,Z); xticks([0 1]); xticks(gca(),[-1 1]); a=gca(); disp(a.xtick(1))','-1');
 t('clf(); plot(1:3); xticks([1 2 3]); xticklabels(["a","b","c"]); disp(1)','1');
 t('clf(); plot(1:3); try, xticklabels(["a"]); catch, disp(lasterror()); end','xticks');
 t('clf(); plot(1:3); try, zticks([1 2]); catch, disp(lasterror()); end','3-D axes');
 t('clf(); [X,Y,Z]=peaks(20); surf(X,Y,Z); xtickangle(45); xtickformat("%.1f"); a=gca(); a.xgrid="on"; a.ygrid="on"; a.zgrid="on"; a.xdir="reverse"; a.fontsize=13; disp("OK")','OK');
 t('clf(); plot3(1:5,1:5,1:5); zticks([1 3 5]); zticklabels(["low","mid","top"]); a=gca(); disp(a.zticklabel(3))','top');
 t('clf(); [X,Y,Z]=peaks(); surf(X,Y,Z); xticks([0 1]); clf(); [X,Y,Z]=peaks(); surf(X,Y,Z); a=gca(); disp(a.xtickmode)','auto');
}
addHelp(`cat:3D axes
xticks/yticks/zticks|xticks(v [,labels]) / zticks(v) / xticks(\"auto\")|Put the ticks of a 3-D axis at the values in v (sorted, finite), optionally with labels. xticks(\"auto\") or xticks([]) restores automatic ticks; with no argument in 3-D axes the current ticks are returned.|[X,Y,Z]=peaks(); surf(X,Y,Z); xticks([-2 0 2],[\"left\",\"mid\",\"right\"]); zticks(-5:5:8)
xticklabels/yticklabels/zticklabels|xticklabels([\"a\",\"b\"]) / xticklabels(\"a|b|c\")|Labels for the ticks: a string matrix, a cell or one string with the names separated by a bar. Too few labels repeat. \"auto\" gives numbers again. In 2-D axes set the ticks first.|[X,Y,Z]=peaks(); surf(X,Y,Z); xticks([0 1 2]); xticklabels(\"zero|one|two\")
xtickangle/ytickangle/ztickangle|xtickangle(45) / a = xtickangle()|Turn the tick labels of a 3-D axis by an angle in degrees (counter-clockwise). No argument returns the angle.|[X,Y,Z]=peaks(); surf(X,Y,Z); xtickangle(45); ytickangle(-45)
xtickformat/ytickformat/ztickformat|xtickformat(\"%.1f V\") / xtickformat(\"auto\")|printf-style format for automatic tick numbers in 3-D axes; it needs a % conversion. Manual labels are not changed.|[X,Y,Z]=peaks(); surf(X,Y,Z); xtickformat(\"%.1f\"); ztickformat(\"%d\")
fontsize|fontsize(14) / fontsize(a, 14)|Size of tick labels and axis labels of 3-D axes (default 11).|[X,Y,Z]=peaks(); surf(X,Y,Z); fontsize(14)
3-D axes properties|a = gca(); a.xtick, a.xticklabel, a.xtickangle, a.xtickformat, a.xdir, a.xgrid, a.xlabel, a.fontsize, a.xtickmode|Readable and writable on gca(); same for y and z. XTick returns the ticks really drawn (also when automatic). XDir = \"reverse\" flips an axis, XGrid = \"on\" draws grid lines on the back walls (grid on does all three). XTickLabelRotation is the same as XTickAngle.|[X,Y,Z]=peaks(); surf(X,Y,Z); a=gca(); a.xdir=\"reverse\"; a.zgrid=\"on\"; a.xlabel=\"x axis\"; disp(a.xtick)
`);
addDemo('demo_step191_axes.sce',`// Step 191: ticks and labels of 3-D axes
clf();
[X,Y,Z] = peaks(40);
surf(X,Y,Z);
xticks([-3 0 3], ["left","centre","right"]);
yticks(-3:1.5:3);
ytickformat("%.1f");
ztickangle(0);
xtickangle(30);
a = gca();
a.zgrid = "on";
a.xgrid = "on";
a.ygrid = "on";
a.fontsize = 12;
xlabel("x axis"); ylabel("y axis"); zlabel("height");
disp(a.xticklabel);
// a.xdir = "reverse";    // flip an axis
`);
addNews('Step 191 – 3D plan IV 7/20: 3-D axis ticks and labels','xticks / yticks / zticks, xticklabels, xtickangle, xtickformat, fontsize, and axes properties XTick, XTickLabel, XDir, XGrid, XLabel, FontSize; real grid lines on the back walls (grid on). See demo_step191_axes.sce.');
}catch(err){console.error('step191 patch',err);}
})();

