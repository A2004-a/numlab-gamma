/* ===== Step 193 (3D plan V, step 9/20): contourslice, and animation – drawnow, getframe, frame2im, im2frame, movie, comet3, pause(t), sleep ===== */
(function(){
try{
const mkH=(kind,o)=>Object.assign({ct:'struct',items:[],names:[],r:1,c:1,d:[NaN],gh:kind,extra:{}},o);
const num=v=>!!v&&!isStr(v)&&!v.fn&&!v.ct&&!!v.d;
const NV=window.NLVOL,EX=window.NLexp;
const ensure3=ax=>{if(!ax.is3d){ax.is3d=true;ax.sc3=[];}return ax;};
const cview=ax=>{if(ax.az==null){ax.az=125;ax.el=45;}};
const interp=(arr,f)=>{const n=arr.length;if(n<2)return arr[0];const j=Math.max(0,Math.min(n-2,Math.floor(f))),t=f-j;return arr[j]+(arr[j+1]-arr[j])*t;};
/* join the short pieces returned by the contour tracer into long polylines */
const stitch=segs=>{
  const key=p=>p[0].toFixed(7)+','+p[1].toFixed(7),used=new Array(segs.length).fill(false),ends=new Map(),out=[];
  segs.forEach((sg,i)=>{[0,1].forEach(e=>{const k=key(e?sg[sg.length-1]:sg[0]);let l=ends.get(k);if(!l){l=[];ends.set(k,l);}l.push([i,e]);});});
  for(let i=0;i<segs.length;i++){if(used[i])continue;used[i]=true;let ch=segs[i].slice();
    for(let dir=0;dir<2;dir++){
      for(;;){const cand=(ends.get(key(ch[ch.length-1]))||[]).find(c=>!used[c[0]]);if(!cand)break;used[cand[0]]=true;
        const sg=segs[cand[0]];ch=ch.concat(cand[1]===0?sg.slice(1):sg.slice(0,-1).reverse());}
      ch.reverse();}
    out.push(ch);}
  return out;};
/* ------------------------------------------------------------------ contourslice */
F.contourslice=a=>{
  const nums=a.filter(num);let Vv,A,S3,lv;
  if(nums.length===4||nums.length===5){Vv=NV.vol(nums[0],'contourslice');A=NV.axesOf([],Vv,'contourslice');S3=nums.slice(1,4);lv=nums[4];}
  else if(nums.length===7||nums.length===8){Vv=NV.vol(nums[3],'contourslice');A=NV.axesOf(nums.slice(0,3),Vv,'contourslice');S3=nums.slice(4,7);lv=nums[7];}
  else throw Error('contourslice: usage contourslice(V, sx, sy, sz [, n]) or contourslice(X, Y, Z, V, sx, sy, sz [, n])');
  a.filter(isStr).forEach(s=>{if(!/^(linear|cubic|nearest)$/i.test(s.str))throw Error('contourslice: unknown option \"'+s.str+'\" (use linear, cubic or nearest)');});
  let lo=Infinity,hi=-Infinity;
  for(let k=0;k<Vv.nz;k++)for(let j=0;j<Vv.nx;j++)for(let i=0;i<Vv.ny;i++){const q=Vv.at(i,j,k);if(isFinite(q)){if(q<lo)lo=q;if(q>hi)hi=q;}}
  if(!isFinite(lo))throw Error('contourslice: the volume has no finite values.');
  const sp=(hi-lo)||1;let levels;
  if(!lv)levels=Array.from({length:10},(_,k)=>lo+sp*(k+1)/11);
  else if(lv.d.length===1){const n=lv.d[0];if(!(n>=1)||Math.floor(n)!==n)throw Error('contourslice: the number of levels must be a positive integer (or give a vector of levels).');levels=Array.from({length:n},(_,k)=>lo+sp*(k+1)/(n+1));}
  else{if(!lv.d.every(isFinite))throw Error('contourslice: the contour levels must be finite numbers.');levels=Array.from(lv.d).sort((p,q)=>p-q);}
  const f=NV.sampler(Vv,A),rng=[[A.x[0],A.x[Vv.nx-1]],[A.y[0],A.y[Vv.ny-1]],[A.z[0],A.z[Vv.nz-1]]],nmx=['x','y','z'];
  let planes=0;const ax=ensure3(AX()),out=[];
  S3.forEach((sv,dir)=>{sv.d.forEach(val=>{
    const r=rng[dir],mn=Math.min(r[0],r[1]),mx=Math.max(r[0],r[1]);
    if(!(val>=mn&&val<=mx))throw Error('contourslice: s'+nmx[dir]+' value '+val+' is outside the '+nmx[dir]+' range ['+mn+' '+mx+'].');
    planes++;
    const u=dir===0?A.y:A.x,v=dir===2?A.y:A.z,nu=u.length,nv=v.length,G=new Array(nu*nv);
    const pt=(p,q)=>{return dir===0?[val,p,q]:dir===1?[p,val,q]:[p,q,val];};
    for(let q=0;q<nv;q++)for(let p=0;p<nu;p++){const c3=pt(u[p],v[q]);G[q*nu+p]=f(c3[0],c3[1],c3[2]);}
    levels.forEach(L=>{
      const X=[],Y=[],Z=[];
      stitch(contourSegs(G,nv,nu,L)).forEach(sg=>{
        if(X.length){X.push(NaN);Y.push(NaN);Z.push(NaN);}
        sg.forEach(s=>{const c3=pt(interp(u,s[0]),interp(v,s[1]));X.push(c3[0]);Y.push(c3[1]);Z.push(c3[2]);});});
      if(X.length)out.push({t:'line',x:X,y:Y,z:Z,col:cmap((L-lo)/sp),mk:null,dash:false,sci:'contourslice',lw:1.4});
    });
  });});
  if(!planes)throw Error('contourslice: give at least one slice position in sx, sy or sz.');
  out.forEach(p=>ax.sc3.push(p));cview(ax);ax.crange=[lo,hi];Hooks.fig();
  return out.length?mkH('entity3',{ax:ax,p:out[out.length-1]}):null;};
/* int8/uint8/... keep the dimensions of N-d input (uint8(zeros(4,5,3)) is a 4x5x3 image) */
['int8','uint8','int16','uint16','int32','uint32','int64','uint64'].forEach(nm=>{const o=F[nm];if(!o)return;
  F[nm]=a=>{const r=o(a);if(a.length===1&&a[0]&&a[0].dims&&r&&r.d&&!r.dims&&r.d.length===a[0].d.length){r.dims=a[0].dims.slice();}return r;};});
/* ------------------------------------------------------------------ animation state */
const NLA=window.NLAnim={timer:0,fin:null,last:null,
  stop(){if(this.timer){clearTimeout(this.timer);this.timer=0;}const f=this.fin;this.fin=null;if(f){try{f();}catch(e){}}}};
const rawFig=Hooks.fig;
Hooks.fig=function(){NLA.stop();return rawFig.apply(this,arguments);};
/* ------------------------------------------------------------------ drawnow, pause, sleep */
let lastDraw=0;
const DRAWOPTS=/^(limitrate|nocallbacks|update|expose)$/i;
F.drawnow=a=>{
  a.forEach(s=>{if(!isStr(s)||!DRAWOPTS.test(s.str))throw Error('drawnow: unknown option \"'+(isStr(s)?s.str:'?')+'\" (use limitrate, nocallbacks, update or expose)');});
  const now=performance.now();
  if(a.length&&/^limitrate$/i.test(a[0].str)&&now-lastDraw<40){return null;}
  lastDraw=now;if(Hooks.figNow)Hooks.figNow();else rawFig();return null;};
let pauseOn=true;
const op=F.pause;
F.pause=a=>{
  if(!a||!a.length)return op(a);
  const v=a[0];
  if(isStr(v)){const s=v.str.toLowerCase();
    if(s==='on'){pauseOn=true;return null;}if(s==='off'){pauseOn=false;return null;}
    if(s==='query')return STR(pauseOn?'on':'off');
    throw Error('pause: the argument must be a number of seconds, \"on\", \"off\" or \"query\".');}
  if(!num(v)||v.d.length!==1||isNaN(v.d[0])||v.d[0]<0)throw Error('pause: the time must be a single nonnegative number of seconds.');
  if(!isFinite(v.d[0]))return op([]);
  if(pauseOn&&Hooks.figNow&&performance.now()-lastDraw>=40){lastDraw=performance.now();Hooks.figNow();}
  return null;};
const slp=a=>{if(!a.length||!num(a[0])||a[0].d.length!==1||!(a[0].d[0]>=0))throw Error('sleep: usage sleep(milliseconds) with a nonnegative number.');return null;};
F.sleep=slp;F.xpause=a=>{if(!a.length||!num(a[0])||a[0].d.length!==1||!(a[0].d[0]>=0))throw Error('xpause: usage xpause(microseconds) with a nonnegative number.');return null;};
if(window.__cmdSyntax)['drawnow','pause'].forEach(x=>window.__cmdSyntax.add(x));
/* ------------------------------------------------------------------ getframe / frame2im / im2frame */
const frameStruct=cd=>({ct:'struct',names:['cdata','colormap'],items:[cd,M(0,0,[])],r:1,c:1,d:[NaN]});
const isFrame=s=>s&&s.ct==='struct'&&s.names&&s.names.indexOf('cdata')>=0;
const hasPlot=()=>fig.axs.some(a=>a&&(a.series.length||a.image||(a.sc3&&a.sc3.length)));
F.getframe=a=>{
  let cap=320;
  a.forEach(v=>{if(isStr(v))throw Error('getframe: usage getframe([h [, maxpixels]])');
    if(v&&v.gh)return;
    if(num(v)&&v.d.length===1){if(!(v.d[0]>=16&&v.d[0]<=4096))throw Error('getframe: maxpixels must be between 16 and 4096.');cap=Math.floor(v.d[0]);return;}
    if(num(v)&&v.d.length===4)return;
    throw Error('getframe: usage getframe([h [, maxpixels]])');});
  if(!hasPlot())throw Error('getframe: nothing to capture – the figure is empty.');
  const d0=EX.dim(),s=Math.min(1,cap/Math.max(d0.W,d0.H)),o=EX.big(s),c=o.c,R=c.height,C=c.width;
  const px=c.getContext('2d').getImageData(0,0,C,R).data,d=new Array(R*C*3);
  for(let i=0;i<R;i++)for(let j=0;j<C;j++){const p=(i*C+j)*4;for(let k=0;k<3;k++)d[i*C*3+k*C+j]=px[p+k];}
  const cd=M(R,C*3,d);cd.dims=[R,C,3];cd.it='uint8';
  return frameStruct(cd);};
const cdOf=(f,who)=>{if(!isFrame(f))throw Error(who+': the argument must be a frame made by getframe or im2frame.');
  const cd=f.items[f.names.indexOf('cdata')];if(!cd||!cd.dims||cd.dims.length!==3||cd.dims[2]!==3)throw Error(who+': the frame has no valid cdata.');return cd;};
FM.frame2im=(a,nout)=>{if(a.length!==1)throw Error('frame2im: usage X = frame2im(F)');const cd=cdOf(a[0],'frame2im');return nout>=2?[cd,M(0,0,[])]:[cd];};
F.frame2im=a=>FM.frame2im(a,1)[0];
F.im2frame=a=>{
  const n=a.filter(num);if(!n.length||n.length>2)throw Error('im2frame: usage F = im2frame(X) or F = im2frame(X, map)');
  const X=n[0];
  if(n.length===2){
    const map=n[1];if(map.c!==3||map.r<1)throw Error('im2frame: the colormap must have 3 columns (red, green, blue).');
    if(X.dims&&X.dims.length>2)throw Error('im2frame: an indexed image must be a 2-D matrix.');
    const zero=X.it==='uint8'||X.it==='uint16',R=X.r,C=X.c,d=new Array(R*C*3);
    for(let i=0;i<R;i++)for(let j=0;j<C;j++){const q=Math.round(X.d[i*C+j])+(zero?1:0);
      if(!(q>=1&&q<=map.r))throw Error('im2frame: image index '+X.d[i*C+j]+' is outside the colormap ('+map.r+' colours).');
      for(let k=0;k<3;k++)d[i*C*3+k*C+j]=Math.max(0,Math.min(255,Math.round(map.d[(q-1)*3+k]*255)));}
    const cd=M(R,C*3,d);cd.dims=[R,C,3];cd.it='uint8';return frameStruct(cd);}
  if(!X.dims||X.dims.length!==3||X.dims[2]!==3)throw Error('im2frame: an RGB image must be an m-by-n-by-3 array.');
  const sc=X.it==='uint8'?1:(X.d.every(v=>v<=1)?255:1),cd=M(X.r,X.c,X.d.map(v=>Math.max(0,Math.min(255,Math.round(v*sc)))));cd.dims=X.dims.slice();cd.it='uint8';
  return frameStruct(cd);};
/* ------------------------------------------------------------------ movie */
const framesOf=(v,who)=>{
  let L;if(isFrame(v))L=[v];else if(v&&(v.ct==='list'||v.ct==='cell'))L=v.items.slice();
  else throw Error(who+': the first argument must be a frame from getframe, or a list or cell array of frames.');
  if(!L.length)throw Error(who+': there are no frames to play.');
  return L.map((f,i)=>{if(!isFrame(f))throw Error(who+': element '+(i+1)+' is not a frame (use getframe).');return cdOf(f,who);});};
function paintFrame(cd){
  const cv=Hooks.cv,R=cd.dims[0],C=cd.dims[1],id=new ImageData(C,R),d=cd.d;
  for(let i=0;i<R;i++)for(let j=0;j<C;j++){const p=(i*C+j)*4;for(let k=0;k<3;k++)id.data[p+k]=d[i*C*3+k*C+j];id.data[p+3]=255;}
  const off=document.createElement('canvas');off.width=C;off.height=R;off.getContext('2d').putImageData(id,0,0);
  const g=cv.getContext('2d');g.setTransform(1,0,0,1,0,0);g.fillStyle='#fff';g.fillRect(0,0,cv.width,cv.height);
  const sc=Math.min(cv.width/C,cv.height/R),w=C*sc,h=R*sc;g.imageSmoothingEnabled=true;g.drawImage(off,(cv.width-w)/2,(cv.height-h)/2,w,h);}
F.movie=a=>{
  let r=a.slice();if(r.length&&r[0]&&r[0].gh)r=r.slice(1);
  if(!r.length)throw Error('movie: usage movie(frames [, n [, fps]])');
  const cds=framesOf(r[0],'movie');
  let reps=1,fps=12;
  if(r[1]!==undefined){if(!num(r[1])||!r[1].d.length||!(r[1].d[0]>=1)||Math.floor(r[1].d[0])!==r[1].d[0])throw Error('movie: the repeat count n must be a positive integer.');reps=r[1].d[0];}
  if(r[2]!==undefined){if(!num(r[2])||r[2].d.length!==1||!(r[2].d[0]>0))throw Error('movie: fps must be a positive number.');fps=r[2].d[0];}
  NLA.stop();rawFig();
  const total=cds.length*reps,delay=1000/fps,st=document.getElementById('gxy');let k=0;
  NLA.last={frames:cds.length,repeats:reps,fps:fps};
  const done=()=>{NLA.timer=0;NLA.fin=null;if(st)st.textContent='Movie finished.';rawFig();};
  const tick=()=>{if(k>=total){done();return;}
    try{paintFrame(cds[k%cds.length]);}catch(e){done();return;}
    if(st)st.textContent='Movie: frame '+(k%cds.length+1)+' of '+cds.length+(reps>1?' (play '+(Math.floor(k/cds.length)+1)+' of '+reps+')':'');
    k++;NLA.timer=setTimeout(tick,delay);};
  NLA.fin=()=>{if(st)st.textContent='Movie stopped.';};
  NLA.timer=setTimeout(tick,0);
  return null;};
/* ------------------------------------------------------------------ comet3: the existing static drawing, now animated */
const oc3=F.comet3;
F.comet3=a=>{
  const nn=a.filter(num);
  if(nn.length>=3&&nn[0].d.length<2)throw Error('comet3: give at least 2 points.');
  if(nn.length>3&&!(nn[3].d.length===1&&nn[3].d[0]>=0&&nn[3].d[0]<=1))throw Error('comet3: the tail length p must be between 0 and 1.');
  const ax=ensure3(AX()),n0=ax.sc3.length;
  const r=oc3(a);
  if(ax.sc3.length-n0!==3)return r;
  const L=ax.sc3[n0],B=ax.sc3[n0+1],Hd=ax.sc3[n0+2];
  const FX=L.x.slice(),FY=L.y.slice(),FZ=L.z.slice(),N=FX.length,body=Math.max(1,B.x.length),BX=B.x.slice(),BY=B.y.slice(),BZ=B.z.slice(),HX=Hd.x.slice(),HY=Hd.y.slice(),HZ=Hd.z.slice();
  const start=()=>{
    if(!ax.sc3||ax.sc3.indexOf(L)<0||ax.sc3.indexOf(Hd)<0)return;
    const old=[ax.xl,ax.yl,ax.zl],b=window.NL3H?NL3H.bounds(ax):null;
    if(b){ax.xl=[b[0],b[1]];ax.yl=[b[2],b[3]];ax.zl=[b[4],b[5]];}
    const steps=Math.min(N,120);let s=0;
    const rest=()=>{L.x=FX.slice();L.y=FY.slice();L.z=FZ.slice();B.x=BX.slice();B.y=BY.slice();B.z=BZ.slice();Hd.x=HX.slice();Hd.y=HY.slice();Hd.z=HZ.slice();
      ax.xl=old[0];ax.yl=old[1];ax.zl=old[2];rawFig();};
    NLA.fin=rest;
    const tick=()=>{
      if(!ax.sc3||ax.sc3.indexOf(L)<0){NLA.timer=0;NLA.fin=null;return;}
      s++;const k=Math.max(2,Math.ceil(N*s/steps)),k0=Math.max(0,k-body);
      L.x=FX.slice(0,k);L.y=FY.slice(0,k);L.z=FZ.slice(0,k);
      B.x=FX.slice(k0,k);B.y=FY.slice(k0,k);B.z=FZ.slice(k0,k);Hd.x=[FX[k-1]];Hd.y=[FY[k-1]];Hd.z=[FZ[k-1]];
      rawFig();
      if(s>=steps){NLA.timer=0;NLA.fin=null;rest();}else NLA.timer=setTimeout(tick,30);};
    NLA.timer=setTimeout(tick,30);};
  NLA.stop();NLA.timer=setTimeout(start,50);
  return null;};
/* ---- tests ---- */
const t=(c,e)=>nlTest('3d-plan5-step9',c,e);
const G='[X,Y,Z]=meshgrid(-2:0.25:2); V=X.^2+Y.^2+Z.^2; ';
if(window.nlTest){
 t('clf(); '+G+'contourslice(X,Y,Z,V,[],[],0,[1 2 3]); a=gca(); disp(size(a.children))','3');
 t('clf(); '+G+'contourslice(X,Y,Z,V,[],[],0,[1 2 3]); a=gca(); h=a.children(1); disp(h.type)','Polyline');
 t('clf(); '+G+'contourslice(X,Y,Z,V,[],[],0,[1 2 3]); a=gca(); h=a.children(1); disp(abs(max(h.xdata)-sqrt(3))<0.02)','T');
 t('clf(); '+G+'contourslice(X,Y,Z,V,[],[],0,[1 2 3]); a=gca(); h=a.children(1); disp(max(abs(h.zdata))<1e-9)','T');
 t('clf(); '+G+'h=contourslice(X,Y,Z,V,[],[],0,[1 2 3]); disp(h.type)','Polyline');
 t('clf(); '+G+'contourslice(X,Y,Z,V,1,[],[],[1 2]); a=gca(); h=a.children(1); disp(max(abs(h.xdata-1))<1e-9)','T');
 t('clf(); '+G+'contourslice(X,Y,Z,V,[],1,[],[1 2]); a=gca(); h=a.children(1); disp(max(abs(h.ydata-1))<1e-9)','T');
 t('clf(); [X,Y,Z]=meshgrid(-2:0.25:2); V=X; contourslice(X,Y,Z,V,[],0,[],5); a=gca(); disp(size(a.children))','5');
 t('clf(); [X,Y,Z]=meshgrid(-2:0.25:2); V=X; contourslice(X,Y,Z,V,[],0,[]); a=gca(); disp(size(a.children))','10');
 t('clf(); [X,Y,Z]=meshgrid(-2:0.25:2); V=X; contourslice(X,Y,Z,V,[],[],0,[0 0.6]); a=gca(); h=a.children(1); disp(max(abs(h.xdata-0.6))<1e-9)','T');
 t('clf(); [X,Y,Z]=meshgrid(-2:0.25:2); V=X; contourslice(X,Y,Z,V,[],[],0,[0.6 0]); a=gca(); h=a.children(1); disp(max(abs(h.xdata-0.6))<1e-9)','T');
 t('clf(); [X,Y,Z]=meshgrid(-2:0.25:2); V=X; contourslice(X,Y,Z,V,[],[],[0 1],[0.6 0.7]); a=gca(); disp(size(a.children))','4');
 t('clf(); [X,Y,Z]=meshgrid(1:5); contourslice(X+Y+Z,[],[],[2 4],3); a=gca(); disp(size(a.children)>0)','T');
 t('clf(); [X,Y,Z]=meshgrid(0:0.5:2,0:0.5:2,0:0.5:2); V=X+Y+Z; contourslice(X,Y,Z,V,1,[],[],[2 3]); a=gca(); disp(size(a.children))','2');
 t('clf(); '+G+'slice(X,Y,Z,V,0,0,0); contourslice(X,Y,Z,V,[],[],0,[1 2]); a=gca(); disp(size(a.children))','3');
 t('clf(); '+G+'contourslice(X,Y,Z,V,[],[],0,3,"linear"); colorbar(); disp(1)','1');
 t('clf(); '+G+'contourslice(X,Y,Z,V,[],[],0,3); view(40,25); xlabel("x"); title("T"); disp(1)','1');
 t('clf(); '+G+'contourslice(X,Y,Z,V,[],[],0,50); a=gca(); disp(size(a.children)==0)','F');
 t('try, contourslice(1,2,3); catch, disp(lasterror()); end','usage');
 t(G+'try, contourslice(X,Y,Z,V,9,[],[]); catch, disp(lasterror()); end','outside the x range');
 t(G+'try, contourslice(X,Y,Z,V,[],[],[]); catch, disp(lasterror()); end','at least one slice position');
 t(G+'try, contourslice(X,Y,Z,V,[],[],0,0); catch, disp(lasterror()); end','number of levels');
 t(G+'try, contourslice(X,Y,Z,V,[],[],0,2.5); catch, disp(lasterror()); end','number of levels');
 t(G+'try, contourslice(X,Y,Z,V,[],[],0,[1 %nan]); catch, disp(lasterror()); end','finite');
 t(G+'try, contourslice(X,Y,Z,V,[],[],0,3,"spline"); catch, disp(lasterror()); end','unknown option');
 t('try, contourslice(rand(3,3),1,1,1); catch, disp(lasterror()); end','3-D');
 t('clf(); [X,Y,Z]=peaks(20); surf(X,Y,Z); f=getframe(); disp(isstruct(f))','T');
 t('clf(); [X,Y,Z]=peaks(20); surf(X,Y,Z); f=getframe(); disp(size(f.cdata,3))','3');
 t('clf(); [X,Y,Z]=peaks(20); surf(X,Y,Z); f=getframe(); disp(inttype(f.cdata))','11');
 t('clf(); [X,Y,Z]=peaks(20); surf(X,Y,Z); f=getframe(); disp(max(size(f.cdata))<=320)','T');
 t('clf(); [X,Y,Z]=peaks(20); surf(X,Y,Z); f=getframe(); disp(min(double(matrix(f.cdata,-1,1)))<200)','T');
 t('clf(); [X,Y,Z]=peaks(20); surf(X,Y,Z); f=getframe(gcf,100); disp(max(size(f.cdata))<=100)','T');
 t('clf(); [X,Y,Z]=peaks(20); surf(X,Y,Z); f=getframe(gca); disp(size(f.cdata,3))','3');
 t('clf(); plot(1:3); f=getframe(); disp(size(f.cdata,3))','3');
 t('clf(); plot(1:3); f=getframe(); disp(size(f.colormap,"*"))','0');
 t('clf(); try, getframe(); catch, disp(lasterror()); end','empty');
 t('clf(); plot(1:3); try, getframe("x"); catch, disp(lasterror()); end','usage');
 t('clf(); plot(1:3); try, getframe(gcf,3); catch, disp(lasterror()); end','maxpixels');
 t('clf(); [X,Y,Z]=peaks(20); surf(X,Y,Z); F=list(); for k=1:3, view(30+k*20,30); F($+1)=getframe(); end; disp(size(F))','3');
 t('clf(); [X,Y,Z]=peaks(20); surf(X,Y,Z); view(30,30); a=getframe(); view(120,30); b=getframe(); disp(sum(abs(double(matrix(a.cdata,-1,1))-double(matrix(b.cdata,-1,1))))>0)','T');
 t('clf(); plot(1:3); F={}; F{1}=getframe(); F{2}=getframe(); movie(F); disp(1)','1');
 t('clf(); plot(1:3); f=getframe(); movie(f,2,30); disp(1)','1');
 t('clf(); plot(1:3); f=getframe(); movie(gcf,f); disp(1)','1');
 t('try, movie(5); catch, disp(lasterror()); end','frame');
 t('try, movie(list()); catch, disp(lasterror()); end','no frames');
 t('try, movie(list(1)); catch, disp(lasterror()); end','not a frame');
 t('clf(); plot(1:3); f=getframe(); try, movie(f,0); catch, disp(lasterror()); end','repeat count');
 t('clf(); plot(1:3); f=getframe(); try, movie(f,1,-3); catch, disp(lasterror()); end','fps');
 t('try, movie(); catch, disp(lasterror()); end','usage');
 t('clf(); plot(1:3); f=getframe(); X=frame2im(f); disp(size(X,3))','3');
 t('clf(); plot(1:3); f=getframe(); [X,m]=frame2im(f); disp(size(m,"*"))','0');
 t('try, frame2im(5); catch, disp(lasterror()); end','frame');
 t('X=uint8(zeros(4,5,3)); X(1,1,1)=7; f=im2frame(X); disp(size(f.cdata,2))','5');
 t('f=im2frame([1 2;2 1],[1 0 0;0 0 1]); disp(f.cdata(1,1,1))','255');
 t('f=im2frame([1 2;2 1],[1 0 0;0 0 1]); disp(f.cdata(1,2,3))','255');
 t('f=im2frame([1 2;2 1],[1 0 0;0 0 1]); disp(f.cdata(1,2,1))','0');
 t('try, im2frame([1 5],[1 0 0;0 0 1]); catch, disp(lasterror()); end','outside the colormap');
 t('try, im2frame(rand(3,3)); catch, disp(lasterror()); end','m-by-n-by-3');
 t('try, im2frame([1 2],[1 0]); catch, disp(lasterror()); end','3 columns');
 t('clf(); plot(1:3); drawnow(); disp(1)','1');
 t('clf(); plot(1:3); drawnow("limitrate"); disp(1)','1');
 t('clf(); plot(1:3); drawnow update; disp(1)','1');
 t('try, drawnow("zzz"); catch, disp(lasterror()); end','unknown option');
 t('pause(0.01); disp("ok")','ok');
 t('pause(0); disp("ok")','ok');
 t('pause("off"); pause(0.5); pause("on"); disp(pause("query"))','on');
 t('pause("off"); disp(pause("query")); pause("on")','off');
 t('try, pause(-1); catch, disp(lasterror()); end','nonnegative');
 t('try, pause("zzz"); catch, disp(lasterror()); end','seconds');
 t('sleep(10); disp("ok")','ok');
 t('xpause(1000); disp("ok")','ok');
 t('try, sleep(-5); catch, disp(lasterror()); end','nonnegative');
 t('try, sleep("a"); catch, disp(lasterror()); end','usage');
 t('clf(); tt=0:0.1:6; comet3(cos(tt),sin(tt),tt); a=gca(); h=a.children(3); disp(size(h.xdata,"*"))','61');
 t('clf(); tt=0:0.1:6; comet3(cos(tt),sin(tt),tt,0.3); a=gca(); disp(size(a.children))','3');
 t('clf(); tt=0:0.1:6; comet3(cos(tt),sin(tt),tt,0.3); a=gca(); h=a.children(2); disp(size(h.xdata,"*"))','18');
 t('clf(); comet3(1:20); a=gca(); disp(size(a.children))','3');
 t('try, comet3(1:3,1:2,1:3); catch, disp(lasterror()); end','same number');
 t('try, comet3(1,1,1); catch, disp(lasterror()); end','at least 2');
 t('try, comet3(1:3,1:3,1:3,2); catch, disp(lasterror()); end','between 0 and 1');
 t('clf(); comet3(1:3); a=gca(); disp(size(a.children))','3');
 t('s=size(uint8(zeros(2,3,4))); disp(s(3))','4');
 t('s=size(int16(ones(2,2,2))); disp(s(1)*s(2)*s(3))','8');
 t('x=uint8([1 2;3 4]); disp(size(x))','2');
 t('x=rand(1,200000); disp(max(x)>0)','T');
 t('x=rand(1,200000); disp(min(x)>=0)','T');
 t('x=rand(500,400); [m,k]=max(x(:)); disp(m>0); disp(k>0)','T');
 t('x=1:200000; disp(max(x))','200000');
 t('x=-(1:200000); disp(min(x))','-200000');
 t('x=[3 1 2]; disp(max(x))','3');
 t('x=[%nan %nan]; disp(isnan(max(x)))','T');
}
addHelp(`cat:3D graphics
contourslice|contourslice(X,Y,Z,V,sx,sy,sz [,n or levels]) / contourslice(V,sx,sy,sz [,n])|Contour lines on slice planes through 3-D data: planes at x=sx, y=sy, z=sz (vectors, may be empty). n is the number of levels (default 10, spread evenly over the data range) or a vector of levels. Lines are coloured by value; combine with slice or isosurface. Options linear, cubic and nearest are accepted.|[X,Y,Z]=meshgrid(-2:0.25:2); V=X.^2+Y.^2+Z.^2; clf(); contourslice(X,Y,Z,V,[],[],[-1 0 1],[1 2 3])
comet3|comet3(x, y, z [, p])|Animated 3-D trajectory: a comet with a head, a body (fraction p of the path, default 0.1) and the tail drawn so far. The finished figure holds the whole path, and any new plot command stops the animation.|t=0:0.05:8; clf(); comet3(cos(2*t),sin(2*t),t)
getframe|f = getframe([h [, maxpixels]])|Captures the figure (2-D or 3-D) as a frame: a struct with cdata (rows-by-cols-by-3 uint8 image) and colormap (empty). The image is scaled to at most maxpixels on its longest side (default 320, up to 4096), so long movies stay small. Store frames in a list or cell: F($+1)=getframe().|clf(); surf(peaks()); f=getframe(); size(f.cdata)
movie|movie([h,] frames [, n [, fps]])|Plays a list or cell array of frames from getframe in the graphic window, n times (default 1) at fps frames per second (default 12). Playback runs after the script finishes; any new plot stops it and brings the figure back.|F=list(); [X,Y,Z]=peaks(25); surf(X,Y,Z); for k=1:12, view(30*k,30); F($+1)=getframe(); end; movie(F,2,10)
frame2im|X = frame2im(F) / [X,map] = frame2im(F)|Image data (uint8 rows-by-cols-by-3) of a frame; map is empty.|clf(); plot(1:5); f=getframe(); X=frame2im(f); size(X)
im2frame|F = im2frame(X) / F = im2frame(X, map)|Makes a frame from an RGB image (m-by-n-by-3) or an indexed image with a colormap (0..1 per channel). Double indices count from 1, uint8 and uint16 indices from 0.|f=im2frame([1 2;2 1],[1 0 0;0 0 1])
drawnow|drawnow / drawnow limitrate|Draws the pending figure now. limitrate skips the redraw when the last one was less than 40 ms ago; nocallbacks, update and expose are accepted. The window itself repaints when the script yields, so use getframe and movie (or comet3) to watch an animation.|plot(1:5); drawnow
pause|pause / pause(seconds) / pause on / off / query|pause(t) refreshes the figure and returns at once: the console runs a script in one go, so waiting is skipped. pause with no argument still opens the debugger prompt, pause(Inf) too. pause off, pause on and pause query switch and read the setting.|pause(0.05)
sleep|sleep(milliseconds) / xpause(microseconds)|Accepted for compatibility with Scilab scripts; the delay is skipped (see pause).|sleep(100)
`);
addDemo('demo_step193_contourslice_animation.sce',`// Step 193: contourslice and animation
clf();
[X,Y,Z] = meshgrid(-2:0.2:2);
V = X.*exp(-X.^2 - Y.^2 - Z.^2);
slice(X,Y,Z,V,[],[],[-1]);                         // one coloured plane
contourslice(X,Y,Z,V,[],[],[-0.5 0 0.5],8);        // contour lines on three planes
xlabel("x"); ylabel("y"); zlabel("z"); title("contourslice on a volume");
colorbar();
// animation: turn the view, grab a frame each time, then play the film
F = list();
for k = 1:12
  view(30*k, 30);
  F($+1) = getframe();
end
movie(F, 2, 8);                                    // plays after the script ends
figure();
tt = 0:0.05:8;
comet3(cos(2*tt), sin(2*tt), tt);                  // animated 3-D trajectory
`);
addNews('Step 193 – 3D plan V 9/20: contourslice and animation','contourslice draws contour lines on x, y and z slice planes of 3-D data; getframe captures a 2-D or 3-D figure, movie plays the frames, frame2im / im2frame convert them, comet3 animates a trajectory, and drawnow, pause(t) and sleep now work inside animation loops. See demo_step193_contourslice_animation.sce.');
}catch(err){console.error('step193 patch',err);}
})();
