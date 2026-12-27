/* ===== Step 128 (plan step 10/20): interactive plot tools – zoom box, pan, datatips, 3D rotate, zoom/pan/datacursormode/rotate3d commands ===== */
(function(){
const T={mode:'pan',hover:null,box:null,raf:0};
const MODES={pan:'Pan',zoom:'Zoom box',tip:'Datatip',rot:'Rotate 3D'};
const st=document.createElement('style');
st.textContent='#gfx .wm button.tool.on{background:var(--accent,#0f766e);color:#fff;border-color:transparent}#cv{touch-action:none;outline:none}';
document.head.appendChild(st);
const rb=$('#gfxReset'),wm=rb.parentNode,tbtn={};
[['pan','Pan','Pan: drag to move the plot (mouse wheel zooms)'],['zoom','Zoom','Zoom box: drag a rectangle, click = zoom in, Shift+click = zoom out'],['tip','Datatip','Datatips: hover to preview, click to pin or remove a data tip'],['rot','Rotate','Rotate 3D: drag a 3D plot to change its view']].forEach(([m,t,h])=>{
  const b=document.createElement('button');b.className='tool';b.textContent=t;b.title=h;b.onclick=()=>setMode(m);wm.insertBefore(b,rb);tbtn[m]=b;});
const clearTipsBtn=document.createElement('button');clearTipsBtn.textContent='Clear tips';clearTipsBtn.title='Remove all datatips';clearTipsBtn.onclick=()=>{clearTips();};wm.insertBefore(clearTipsBtn,rb);
function status(t){const g=$('#gxy');if(g)g.textContent=t;}
function setMode(m){T.mode=m;T.hover=null;T.box=null;for(const k in tbtn)tbtn[k].className='tool'+(k===m?' on':'');
  cv.style.cursor=m==='zoom'?'zoom-in':m==='tip'?'crosshair':'';
  status('Mode: '+MODES[m]+(m==='zoom'?' – drag a box, click to zoom in, Shift+click to zoom out':m==='tip'?' – hover to preview, click to pin a datatip':m==='rot'?' – drag 3D plots to rotate':' – drag pans 2-D plots and rotates 3-D plots (Shift+drag pans 3-D), wheel zooms'));redraw();}
setMode('pan');
function redraw(){if(gfx.style.display==='flex')drawSoon();}
function sched(){if(T.raf)return;T.raf=1;requestAnimationFrame(()=>{T.raf=0;redraw();});}
/* data <-> pixel helpers (lay coordinates are in transformed – log10 – space for log axes) */
const txf=ax=>ax.logx?(x=>x>0?Math.log10(x):NaN):(x=>x),tyf=ax=>ax.logy?(y=>y>0?Math.log10(y):NaN):(y=>y);
function toPx(l,x,y){const ax=l.ax,X=txf(ax)(x),Y=tyf(ax)(y);if(!isFinite(X)||!isFinite(Y))return null;
  const fx=(X-l.xmin)/(l.xmax-l.xmin),fy=(Y-l.ymin)/(l.ymax-l.ymin);return{x:l.ox+l.L+fx*l.pw,y:l.oy+l.T+(l.img?fy:1-fy)*l.ph};}
function nearest(l,px,py,maxd){let best=null;const ax=l.ax;
  ax.series.forEach((sr,si)=>{if(!sr.x||!sr.y||sr.kind==='image')return;
    for(let k=0;k<sr.x.length;k++){const p=toPx(l,sr.x[k],sr.y[k]);if(!p)continue;const d=Math.hypot(p.x-px,p.y-py);
      if(d<=maxd&&(!best||d<best.d))best={d,si,k,x:sr.x[k],y:sr.y[k],px:p.x,py:p.y};}});
  return best;}
const fmt=v=>{if(v===0)return'0';const a=Math.abs(v);return(a>=1e5||a<1e-3)?v.toExponential(4):String(+v.toPrecision(5));};
function pos(e){const r=cv.getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top};}
function hit(e){return layAt(e);}
/* ---- overlay: datatips, hover marker, zoom box (drawn inside every 2-D axes, also in exports) ---- */
const dA=drawAxes;
drawAxes=function(g,ax,ox,oy,W,H){
  const lay=dA(g,ax,ox,oy,W,H);
  try{if(lay&&!lay.is3d){
    const tips=ax.tips||[];
    if(tips.length||(T.hover&&T.hover.ax===ax)||(T.box&&T.box.ax===ax)){
      g.save();g.beginPath();g.rect(ox+lay.L,oy+lay.T,lay.pw,lay.ph);g.clip();
      tips.forEach((t,i)=>drawTip(g,lay,t,i));
      const h=T.hover;if(h&&h.ax===ax){const p=toPx(lay,h.x,h.y);if(p){g.strokeStyle='#d62728';g.lineWidth=1.5;g.beginPath();g.arc(p.x,p.y,6,0,6.2832);g.stroke();
        g.setLineDash&&g.setLineDash([3,3]);g.beginPath();g.moveTo(p.x,oy+lay.T);g.lineTo(p.x,oy+lay.T+lay.ph);g.moveTo(ox+lay.L,p.y);g.lineTo(ox+lay.L+lay.pw,p.y);g.stroke();g.setLineDash&&g.setLineDash([]);}}
      const b=T.box;if(b&&b.ax===ax){const x0=Math.min(b.x0,b.x1),y0=Math.min(b.y0,b.y1),w=Math.abs(b.x1-b.x0),hh=Math.abs(b.y1-b.y0);
        g.fillStyle='rgba(15,118,110,0.12)';g.fillRect(x0,y0,w,hh);g.strokeStyle='#0f766e';g.lineWidth=1;g.setLineDash&&g.setLineDash([5,3]);g.strokeRect(x0,y0,w,hh);g.setLineDash&&g.setLineDash([]);}
      g.restore();}
  }}catch(e){}
  return lay;};
function drawTip(g,l,t,i){const p=toPx(l,t.x,t.y);if(!p)return;if(t.sr&&window.nlEnt&&nlEnt.tip){nlEnt.tip(g,l,t,p,fmt,toPx);return;}
  g.fillStyle='#fff';g.strokeStyle='#d62728';g.lineWidth=2;g.beginPath();g.arc(p.x,p.y,4.5,0,6.2832);g.fill();g.stroke();
  const lines=['X: '+fmt(t.x),'Y: '+fmt(t.y)];if(l.ax.series.length>1)lines.unshift('Series '+(t.si+1)+' · #'+(t.k+1));
  g.font='11px system-ui, sans-serif';g.textAlign='left';g.textBaseline='middle';
  let w=0;lines.forEach(s=>{w=Math.max(w,g.measureText?g.measureText(s).width:s.length*6.2);});w+=12;const h=lines.length*15+6;
  let bx=p.x+10,by=p.y-h-8;if(bx+w>l.ox+l.L+l.pw)bx=p.x-w-10;if(by<l.oy+l.T)by=p.y+10;
  g.fillStyle='rgba(255,255,225,0.96)';g.strokeStyle='#888';g.lineWidth=1;g.fillRect(bx,by,w,h);g.strokeRect(bx,by,w,h);
  g.fillStyle='#111';lines.forEach((s,j)=>g.fillText(s,bx+6,by+3+7.5+j*15));}
/* ---- pointer handling (capture phase so it runs before the built-in pan) ---- */
let drag=null;
cv.tabIndex=0;
cv.addEventListener('pointerdown',e=>{
  if(T.mode==='pan')return;const h=hit(e);if(!h)return;
  e.stopImmediatePropagation();e.preventDefault&&e.preventDefault();
  const p=pos(e);
  if(T.mode==='zoom'){drag={l:h.l,x0:p.x,y0:p.y,id:e.pointerId};T.box={ax:h.l.ax,x0:p.x,y0:p.y,x1:p.x,y1:p.y};try{cv.setPointerCapture(e.pointerId);}catch(_){}}
  else if(T.mode==='tip'){const l=h.l,ax=l.ax,tips=ax.tips||(ax.tips=[]);
    for(let i=0;i<tips.length;i++){const q=toPx(l,tips[i].x,tips[i].y);if(q&&Math.hypot(q.x-p.x,q.y-p.y)<10){tips.splice(i,1);redraw();status('Datatip removed ('+tips.length+' left)');return;}}
    const n=nearest(l,p.x,p.y,40);if(n){tips.push({si:n.si,k:n.k,x:n.x,y:n.y});T.hover=null;redraw();status('Datatip: x = '+fmt(n.x)+'   y = '+fmt(n.y)+'   ('+tips.length+' pinned)');}
    else status('No data point near the cursor');}
},true);
cv.addEventListener('pointermove',e=>{
  if(T.mode==='zoom'&&drag){const p=pos(e);T.box.x1=p.x;T.box.y1=p.y;sched();e.stopImmediatePropagation();return;}
  if(T.mode==='tip'){const h=hit(e);if(!h){if(T.hover){T.hover=null;sched();}return;}const p=pos(e),n=nearest(h.l,p.x,p.y,40);
    if(n){T.hover={ax:h.l.ax,x:n.x,y:n.y};status('x = '+fmt(n.x)+'   y = '+fmt(n.y)+'   (click to pin a datatip)');}else T.hover=null;sched();}
},true);
function finishZoom(e,cancel){
  if(!drag)return;const d=drag,b=T.box;drag=null;T.box=null;try{cv.releasePointerCapture(d.id);}catch(_){}
  if(cancel){redraw();return;}
  const l=d.l,p=pos(e),w=Math.abs(p.x-d.x0),hh=Math.abs(p.y-d.y0),v=l.ax.view||{xmin:l.xmin,xmax:l.xmax,ymin:l.ymin,ymax:l.ymax};
  const dx=(px)=>l.xmin+(px-l.ox-l.L)/l.pw*(l.xmax-l.xmin),dy=(py)=>{const f=(py-l.oy-l.T)/l.ph;return l.ymin+(l.img?f:1-f)*(l.ymax-l.ymin);};
  if(w<5||hh<5){const f=e.shiftKey?2:0.5,cx=dx(p.x),cy=dy(p.y);
    l.ax.view={xmin:cx-(cx-l.xmin)*f,xmax:cx+(l.xmax-cx)*f,ymin:cy-(cy-l.ymin)*f,ymax:cy+(l.ymax-cy)*f};}
  else{const xa=dx(d.x0),xb=dx(p.x),ya=dy(d.y0),yb=dy(p.y);l.ax.view={xmin:Math.min(xa,xb),xmax:Math.max(xa,xb),ymin:Math.min(ya,yb),ymax:Math.max(ya,yb)};}
  redraw();}
cv.addEventListener('pointerup',e=>{if(T.mode==='zoom'&&drag){finishZoom(e,false);e.stopImmediatePropagation();}},true);
cv.addEventListener('pointercancel',e=>{finishZoom(e,true);},true);
cv.addEventListener('pointerleave',e=>{if(T.hover){T.hover=null;sched();}},true);
/* ---- keyboard: arrows rotate 3D / pan 2D, +/- zoom, 0 reset, Delete clears tips, 1-4 pick tool ---- */
cv.addEventListener('keydown',e=>{
  const ax=AX(),k=e.key;let used=true;
  if(k==='1')setMode('pan');else if(k==='2')setMode('zoom');else if(k==='3')setMode('tip');else if(k==='4')setMode('rot');
  else if(k==='Delete'||k==='Backspace')clearTips();
  else if(k==='0'||k==='Home'){fig.axs.forEach(a=>{if(a){a.view=null;if(a.is3d){a.az=-37.5;a.el=30;a.z3=1;}}});redraw();}
  else if(k==='+'||k==='='){zoomBy(1.25);}else if(k==='-'||k==='_'){zoomBy(0.8);}
  else if(k.startsWith('Arrow')){
    if(ax.is3d){const az=ax.az==null?-37.5:ax.az,el=ax.el==null?30:ax.el;
      if(k==='ArrowLeft')ax.az=az-5;if(k==='ArrowRight')ax.az=az+5;if(k==='ArrowUp')ax.el=Math.min(90,el+5);if(k==='ArrowDown')ax.el=Math.max(-90,el-5);}
    else{const L=lays.find(q=>q.ax===ax);if(!L){used=false;}else{const v=ax.view||{xmin:L.xmin,xmax:L.xmax,ymin:L.ymin,ymax:L.ymax},sx=(v.xmax-v.xmin)*0.1,sy=(v.ymax-v.ymin)*0.1;
      const dx=k==='ArrowLeft'?-sx:k==='ArrowRight'?sx:0,dy=k==='ArrowDown'?-sy:k==='ArrowUp'?sy:0;ax.view={xmin:v.xmin+dx,xmax:v.xmax+dx,ymin:v.ymin+dy,ymax:v.ymax+dy};}}
    redraw();}
  else used=false;
  if(used)e.preventDefault();});
function zoomBy(f,axI){const targets=axI!==undefined?[fig.axs[axI]]:fig.axs.filter(a=>a&&!a.is3d);
  targets.forEach(ax=>{if(!ax)return;const L=lays.find(q=>q.ax===ax);if(!L)return;const v=ax.view||{xmin:L.xmin,xmax:L.xmax,ymin:L.ymin,ymax:L.ymax},cx=(v.xmin+v.xmax)/2,cy=(v.ymin+v.ymax)/2,hw=(v.xmax-v.xmin)/2/f,hh=(v.ymax-v.ymin)/2/f;
    ax.view={xmin:cx-hw,xmax:cx+hw,ymin:cy-hh,ymax:cy+hh};});
  fig.axs.forEach(ax=>{if(ax&&ax.is3d)ax.z3=Math.max(0.3,Math.min(5,(ax.z3||1)*f));});redraw();}
function clearTips(){let n=0;fig.axs.forEach(a=>{if(a&&a.tips){n+=a.tips.length;a.tips=[];}});T.hover=null;redraw();status(n?n+' datatip(s) cleared':'No datatips');}
/* 3-D view buttons: top / side / iso */
[['⤒ Top',[0,90]],['Side',[0,0]],['Iso',[-37.5,30]]].forEach(([t,[az,el]])=>{const b=document.createElement('button');b.textContent=t;b.title='3-D view '+t;
  b.onclick=()=>{fig.axs.forEach(a=>{if(a&&a.is3d){a.az=az;a.el=el;}});redraw();};wm.insertBefore(b,rb);});
/* ---- script commands ---- */
const onoff=(a,nm)=>{const v=a.length&&isStr(a[0])?a[0].str.toLowerCase():'';if(v!=='on'&&v!=='off'&&v!=='toggle')throw Error(nm+': usage '+nm+' on | '+nm+' off');return v;};
const showFig=()=>{if(Hooks.fig)Hooks.fig();};
F.zoom=a=>{
  if(!a.length){setMode(T.mode==='zoom'?'pan':'zoom');showFig();return null;}
  if(isStr(a[0])){const v=a[0].str.toLowerCase();
    if(v==='on')setMode('zoom');else if(v==='off')setMode('pan');else if(v==='in')zoomBy(2);else if(v==='out')zoomBy(0.5);
    else if(v==='reset'||v==='off all'){fig.axs.forEach(x=>{if(x)x.view=null;});redraw();}
    else if(v==='xon'||v==='yon')setMode('zoom');
    else throw Error('zoom: usage zoom on|off|in|out|reset  or  zoom(factor)');showFig();return null;}
  const f=a[0].d[0];if(!(f>0))throw Error('zoom: the zoom factor must be positive');zoomBy(f);showFig();return null;};
F.pan=a=>{if(a.length)onoff(a,'pan');setMode('pan');showFig();return null;};
F.rotate3d=a=>{const v=a.length?onoff(a,'rotate3d'):'toggle';setMode(v==='off'?'pan':v==='on'?'rot':(T.mode==='rot'?'pan':'rot'));showFig();return null;};
F.datacursormode=a=>{const v=a.length?onoff(a,'datacursormode'):'toggle';setMode(v==='off'?'pan':v==='on'?'tip':(T.mode==='tip'?'pan':'tip'));showFig();return null;};
F.datatip=a=>{if(a.length<2)throw Error('datatip: usage datatip(x, y)  – pins a datatip at the data point nearest to (x, y)');
  const ax=AX(),x0=a[0].d[0],y0=a[1].d[0];let best=null;
  ax.series.forEach((sr,si)=>{if(!sr.x||!sr.y)return;for(let k=0;k<sr.x.length;k++){const d=Math.hypot(sr.x[k]-x0,sr.y[k]-y0);if(!isFinite(d))continue;if(!best||d<best.d)best={d,si,k,x:sr.x[k],y:sr.y[k]};}});
  if(!best)throw Error('datatip: no data in the current axes');(ax.tips||(ax.tips=[])).push({si:best.si,k:best.k,x:best.x,y:best.y});showFig();return M(1,2,[best.x,best.y]);};
F.getdatatips=a=>{const t=AX().tips||[];if(!t.length)return M(0,0,[]);const d=[];t.forEach(q=>d.push(q.x));t.forEach(q=>d.push(q.y));return M(t.length,2,t.flatMap(q=>[q.x,q.y]));};
F.cleardatatips=a=>{clearTips();return null;};
F.camorbit=a=>{if(a.length<2)throw Error('camorbit: usage camorbit(dAz, dEl)');const ax=AX();if(!ax.is3d)throw Error('camorbit: the current axes are not 3-D');
  ax.az=(ax.az==null?-37.5:ax.az)+a[0].d[0];ax.el=Math.max(-90,Math.min(90,(ax.el==null?30:ax.el)+a[1].d[0]));showFig();return null;};
F.interactmode=a=>{const m=a.length&&isStr(a[0])?a[0].str.toLowerCase():'';const map={pan:'pan',zoom:'zoom',datatip:'tip',tip:'tip',rotate:'rot',rotate3d:'rot'};if(!map[m])throw Error('interactmode: usage interactmode("pan"|"zoom"|"datatip"|"rotate")');setMode(map[m]);showFig();return null;};
/* command syntax: zoom on, pan off, rotate3d on, datacursormode on */
const CW2=new Set(['zoom','pan','rotate3d','datacursormode','interactmode']),pp=preprocess;
preprocess=function(text){const s=pp(text);
  s.forEach(q=>{const m=/^([a-z0-9]+)\s+([A-Za-z]+)$/.exec(q.text);if(m&&CW2.has(m[1])&&!/\s*=/.test(q.text))q.text=m[1]+'("'+m[2]+'")';});return s;};
addHelp(String.raw`cat:Interactive plot tools (step 128)
zoom|zoom on / off / in / out / reset, or zoom(factor)|Interactive zoom. "zoom on" lets you drag a rectangle on the plot (click = zoom in, Shift+click = zoom out); zoom(2) zooms in 2x.|plot(sin(1:100)); zoom on
pan|pan on / pan off|Selects the pan tool: drag the plot to move it. The mouse wheel always zooms.|pan on
datacursormode|datacursormode on / off|Datatips: hover shows the nearest data point, click pins a label with x and y, click a pinned tip to remove it.|plot(rand(1,20)); datacursormode on
datatip|datatip(x, y)|Pins a datatip at the data point nearest to (x, y) in the current axes and returns its [x y].|plot(1:5,[1 4 9 16 25]); datatip(3,8)
getdatatips|T = getdatatips()|Returns the pinned datatips of the current axes as an n-by-2 matrix [x y].|T = getdatatips()
cleardatatips|cleardatatips()|Removes all datatips.|cleardatatips()
rotate3d|rotate3d on / off|Selects the 3-D rotate tool. Drag a 3-D plot to rotate it; arrow keys also rotate when the plot has focus.|surf(peaks()); rotate3d on
camorbit|camorbit(dAz, dEl)|Rotates the 3-D camera by the given azimuth and elevation angles in degrees.|surf(peaks()); camorbit(30,10)
interactmode|interactmode("pan"|"zoom"|"datatip"|"rotate")|Sets the active interactive tool by name.|interactmode("zoom")`);
addDemo('demo_step128_interactive.sce',String.raw`// Step 128: interactive plot tools
x = linspace(0, 4*%pi, 80);
plot(x, sin(x), x, cos(x));
title("Try: zoom box, datatips, pan");
datatip(%pi/2, 1);        // pin a tip from a script
disp(getdatatips());
zoom on                    // drag a rectangle on the plot
// datacursormode on        // hover + click to pin tips
// keys inside the plot: 1 pan, 2 zoom, 3 datatip, 4 rotate, arrows move, + - zoom, 0 reset, Delete clears tips
`);
addNews('Step 128 – interactive plot tools','Pan / Zoom box / Datatip / Rotate toolbar, datatips with x-y labels that also appear in exported SVG/PNG, keyboard control (arrows, + -, 0), 3-D Top/Side/Iso buttons and the commands zoom, pan, datacursormode, datatip, getdatatips, rotate3d, camorbit.');
})();
