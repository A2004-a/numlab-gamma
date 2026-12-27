/* ===== Step 210 (round X, step 1/20): free-position axes – newaxes, axes('Position',..), sca, copy, swap_handles, axes_bounds ===== */
(function(){
try{
const num=v=>!!v&&!isStr(v)&&!v.fn&&!v.ct&&!!v.d;
const isAxH=h=>!!h&&h.gh==='axes'&&!!h.ax;
const gridN=()=>(fig.rows||1)*(fig.cols||1);
const idxOf=ax=>fig.axs.indexOf(ax);
/* figure fractions, origin top-left: [x y w h]; grid axes get their cell */
const rectOf=ax=>{if(ax.rect)return ax.rect.slice();const i=idxOf(ax),c=fig.cols||1,r=fig.rows||1;if(i<0||i>=c*r)return[0,0,1,1];return[(i%c)/c,Math.floor(i/c)/r,1/c,1/r];};
/* -------- layout: axes with a rectangle are placed freely, the others stay on the subplot grid -------- */
window.NLfig=(g,W,H,reg)=>{
  const sT=fig.sup?26:0,cw=W/fig.cols,ch=(H-sT)/fig.rows,hh=H-sT;
  const put=(ax,x,y,w,h)=>{const lay=drawAxes(g,ax,x,y,w,h);if(lay&&reg)lays.push(lay);};
  fig.axs.forEach((ax,i)=>{if(!ax||ax.rect)return;put(ax,(i%fig.cols)*cw,sT+Math.floor(i/fig.cols)*ch,cw,ch);});
  fig.axs.forEach(ax=>{if(!ax||!ax.rect)return;const r=ax.rect,x=r[0]*W,y=sT+r[1]*hh,w=r[2]*W,h=r[3]*hh;
    if(r[2]*r[3]<0.95&&ax.bgfill!==false){g.save();g.fillStyle='#fff';g.fillRect(x,y,w,h);g.strokeStyle='#bbb';g.lineWidth=1;g.strokeRect(x+0.5,y+0.5,w-1,h-1);g.restore();}
    put(ax,x,y,w,h);});
  if(fig.sup){g.save();g.fillStyle='#111';g.font='bold 16px system-ui, sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(fig.sup,W/2,14);g.restore();}
};
const checkRect=(r,who)=>{if(!r||r.length!==4||r.some(v=>!isFinite(v)))throw Error(who+': the rectangle must be 4 finite numbers [x y w h].');
  if(!(r[2]>0&&r[3]>0))throw Error(who+': the width and the height must be positive.');
  if(r[0]<-1e-9||r[1]<-1e-9||r[0]+r[2]>1+1e-9||r[1]+r[3]>1+1e-9)throw Error(who+': the rectangle must lie inside the figure: 0 <= x, x+w <= 1 and 0 <= y, y+h <= 1.');};
const addAxes=rect=>{const ax=blankAx();ax.rect=rect;ax.extra=true;fig.axs.push(ax);fig.cur=fig.axs.length-1;return ax;};
const handle=ax=>{fig.cur=idxOf(ax);return F.gca([]);};
/* newaxes([parent [, bounds]]) – Scilab: bounds [x y w h] with the origin at the top-left */
F.newaxes=a=>{
  let r=[0,0,1,1];const n=a.filter(num);
  if(n.length)r=Array.from(n[n.length-1].d);
  if(a.some(v=>isStr(v)))throw Error('newaxes: usage newaxes([figure] [, [x y w h]])');
  checkRect(r,'newaxes');
  if(fig.axs.length>=gridN()+16)throw Error('newaxes: at most 16 free axes per figure.');
  const ax=addAxes(r);Hooks.fig();return handle(ax);};
/* axes() / axes('Position',[x y w h]) / axes(h) – MATLAB style, origin at the bottom-left */
F.axes=a=>{
  if(a.length===1&&isAxH(a[0]))return F.sca(a);
  let r=null;
  for(let i=0;i<a.length;i++){if(isStr(a[i])){const k=a[i].str.toLowerCase();
    if(k==='position'||k==='outerposition'){const v=a[i+1];if(!num(v))throw Error('axes: the Position needs a 4-element vector.');r=Array.from(v.d);checkRect(r,'axes');r=[r[0],1-r[1]-r[3],r[2],r[3]];i++;}
    else if(k==='units'||k==='parent'||k==='visible'||k==='color'){i++;}}}
  if(!r)r=[0.1,0.1,0.8,0.8];
  const ax=addAxes(r);Hooks.fig();return handle(ax);};
F.sca=a=>{
  if(a.length!==1||!isAxH(a[0]))throw Error('sca: usage sca(axes_handle)');
  const i=idxOf(a[0].ax);if(i<0)throw Error('sca: this axes does not belong to the current figure.');
  fig.cur=i;Hooks.fig();return null;};
/* copy(h) – a duplicate of an axes; the copy is a free axes at the same place (shifted a little when it would hide the original) */
const cl=(o,seen)=>{if(o===null||typeof o!=='object')return typeof o==='function'?undefined:o;
  if(ArrayBuffer.isView(o))return o.slice();if(seen.has(o))return seen.get(o);
  if(Array.isArray(o)){const r=[];seen.set(o,r);for(let i=0;i<o.length;i++)r[i]=cl(o[i],seen);return r;}
  const r={};seen.set(o,r);for(const k of Object.keys(o)){const v=cl(o[k],seen);if(v!==undefined||o[k]===undefined)r[k]=v;}return r;};
const copy0=F.copy;
F.copy=a=>{
  if(a.length>=1&&isAxH(a[0])){
    if(fig.axs.length>=gridN()+16)throw Error('copy: at most 16 free axes per figure.');
    const src=a[0].ax,ax=cl(src,new Map());ax.rect=rectOf(src);ax.extra=true;
    if(src.rect&&src.extra){const r=ax.rect;ax.rect=[Math.min(r[0]+0.05,1-r[2]),Math.min(r[1]+0.05,1-r[3]),r[2],r[3]];}
    fig.axs.push(ax);fig.cur=fig.axs.length-1;Hooks.fig();return handle(ax);}
  if(copy0)return copy0(a);
  throw Error('copy: usage h2 = copy(axes_handle)');};
/* swap_handles(h1, h2) – the two axes exchange their places in the figure */
F.swap_handles=a=>{
  if(a.length!==2||!isAxH(a[0])||!isAxH(a[1]))throw Error('swap_handles: usage swap_handles(axes1, axes2)');
  const i=idxOf(a[0].ax),j=idxOf(a[1].ax);if(i<0||j<0)throw Error('swap_handles: both axes must belong to the current figure.');
  if(i===j)return null;
  const A=a[0].ax,B=a[1].ax,ra=A.rect,rb=B.rect,ea=A.extra,eb=B.extra;
  fig.axs[i]=B;fig.axs[j]=A;
  /* free axes carry their rectangle with them, grid axes take the place of the other one */
  if(A.rect||B.rect){const ca=rectOf2(i,A,ra),cb=rectOf2(j,B,rb);A.rect=cb;B.rect=ca;}
  if(fig.cur===i)fig.cur=j;else if(fig.cur===j)fig.cur=i;
  Hooks.fig();return null;};
const rectOf2=(i,ax,r)=>{if(r)return r.slice();const c=fig.cols||1,rr=fig.rows||1;return[(i%c)/c,Math.floor(i/c)/rr,1/c,1/rr];};
/* a free axes is removed by delete; a grid axes is just emptied (the old behaviour) */
const del0=F.delete;
F.delete=a=>{
  if(a.length&&isAxH(a[0])&&a[0].ax.extra){const i=idxOf(a[0].ax);if(i>=0){fig.axs.splice(i,1);if(fig.cur>=fig.axs.length||fig.cur===i)fig.cur=Math.min(fig.cur,fig.axs.length-1);if(fig.cur<0)fig.cur=0;}Hooks.fig();return null;}
  return del0(a);};
/* clf removes the free axes as well */
const clf0=F.clf;
F.clf=a=>{const r=clf0(a);fig.axs=fig.axs.filter((x,i)=>!(x&&x.extra));if(!fig.axs.length)fig.axs=[blankAx()];if(fig.cur>=fig.axs.length)fig.cur=0;return r;};
/* a.axes_bounds ([x y w h], top-left origin) and a.position (bottom-left origin) */
const g0=NL3H.aget,s0=NL3H.aset;
NL3H.aget=function(ax,key,u){
  if(key==='axes_bounds'){return u.mat(1,4,rectOf(ax));}
  if(key==='position'){const r=rectOf(ax);return u.mat(1,4,[r[0],1-r[1]-r[3],r[2],r[3]]);}
  return g0.apply(this,arguments);};
NL3H.aset=function(ax,key,v,u){
  if(key==='axes_bounds'||key==='position'){
    if(!num(v))throw Error('set: '+key+' must be a 4-element vector [x y w h].');
    let r=Array.from(v.d);checkRect(r,'set');if(key==='position')r=[r[0],1-r[1]-r[3],r[2],r[3]];
    ax.rect=r;Hooks.fig();return true;}
  return s0.apply(this,arguments);};
if(window.PROPS&&Array.isArray(PROPS.axes)){['axes_bounds','position'].forEach(k=>{if(!PROPS.axes.includes(k))PROPS.axes.push(k);});}
['newaxes','sca','swap_handles'].forEach(n=>{if(window.__cmdSyntax)window.__cmdSyntax.add(n);});
if(window.nlTest){[
 [`clf(); plot(1:3); h=newaxes(); h.axes_bounds=[0.5 0.1 0.4 0.4]; plot(3:-1:1); disp(h.axes_bounds(1))`,'0.5'],
 [`clf(); plot(1:3); h=newaxes([0.5 0 0.5 0.5]); disp(h.axes_bounds)`,'0.5'],
 [`clf(); plot(1:3); h=axes("Position",[0.2 0.2 0.3 0.3]); disp(h.position(2))`,'0.2'],
 [`clf(); plot(1:3); h=axes("Position",[0.2 0.2 0.3 0.3]); disp(h.axes_bounds(2))`,'0.5'],
 [`clf(); subplot(1,2,1); plot(1:3); a1=gca(); subplot(1,2,2); plot(3:-1:1); a2=gca(); sca(a1); title("first"); disp(a1.title.text)`,'first'],
 [`clf(); plot(1:3); a=gca(); b=copy(a); disp(b.axes_bounds(3))`,'1'],
 [`clf(); plot(1:3); h=newaxes([0.5 0.5 0.4 0.4]); plot(1:3); g=copy(h); disp(g.axes_bounds(1)>0.5)`,'T'],
 [`clf(); subplot(1,2,1); plot(1:3); a1=gca(); subplot(1,2,2); plot(1,1); a2=gca(); swap_handles(a1,a2); disp(a1.axes_bounds(1))`,'0.5'],
 [`clf(); plot(1:3); h=newaxes([0.5 0.5 0.4 0.4]); delete(h); disp(1)`,'1'],
 [`clf(); plot(1:3); h=newaxes([0.5 0.5 0.4 0.4]); clf(); plot(1:2); disp(gca().axes_bounds)`,'1.'],
 [`try, newaxes([0.5 0.5 0.6 0.4]); catch, disp(lasterror()); end`,'inside the figure'],
 [`try, newaxes([0.5 0.5 0 0.4]); catch, disp(lasterror()); end`,'positive'],
 [`try, sca(5); catch, disp(lasterror()); end`,'usage sca'],
 [`try, swap_handles(1,2); catch, disp(lasterror()); end`,'usage swap_handles'],
 [`clf(); plot(1:3); h=gca(); h.axes_bounds=[0 0 0.5 0.5]; disp(h.axes_bounds(3))`,'0.5'],
 [`clf(); for k=1:16, newaxes([0 0 0.1 0.1]); end; try, newaxes([0 0 0.1 0.1]); catch, disp(lasterror()); end`,'at most 16'],
 ].forEach(r=>nlTest('axes-free',r[0],r[1]));}
addHelp(`cat:Graphics
newaxes|h = newaxes([[x y w h]])|Creates a new axes in the current figure at the rectangle [x y w h] (fractions of the window, origin at the top-left; default the whole window) and makes it current. Small rectangles get a white background, so they work as inset plots.|clf(); plot(1:10); h=newaxes([0.55 0.1 0.35 0.35]); plot(rand(1,10))
axes|h = axes(\"Position\", [x y w h]) / axes(h)|MATLAB style: a new axes at the position [x y w h] (origin at the bottom-left), or make the axes h current.|clf(); plot(1:10); axes(\"Position\",[0.2 0.55 0.3 0.3]); plot(rand(1,10))
sca|sca(h)|Makes the axes h current in its figure.|clf(); subplot(1,2,1); a=gca(); subplot(1,2,2); plot(1:3); sca(a); plot(3:-1:1)
copy|h2 = copy(h)|Duplicates the axes h (with its curves, labels and view) as a new axes in the same figure.|clf(); plot(1:5); b=copy(gca()); b.axes_bounds=[0.5 0.5 0.4 0.4]
swap_handles|swap_handles(h1, h2)|The two axes exchange their places in the figure.|clf(); subplot(1,2,1); a=gca(); plot(1:3); subplot(1,2,2); b=gca(); plot(3:-1:1); swap_handles(a,b)
axes_bounds|a=gca(); a.axes_bounds=[x y w h]|Axes property: position of the axes in the figure (fractions, top-left origin). a.position is the same with the origin at the bottom-left.|a=gca(); a.axes_bounds=[0 0 0.5 1]
`);
addDemo('demo_step210_insets.sce',String.raw`// Step 210: free-position axes - an inset plot, a copy, sca and swap_handles
clf();
t = linspace(0, 10, 200);
plot(t, sin(t) .* exp(-t/6)); title("main plot");
inset = newaxes([0.55 0.08 0.4 0.38]);
plot(t, cos(3*t)); title("inset");
c = copy(inset); c.axes_bounds = [0.08 0.12 0.3 0.3];
sca(c); title("copy of the inset");
`);
addNews('Step 210 – round X 1/20: free-position axes','New newaxes([x y w h]), axes("Position",...), sca, copy, swap_handles and the axes properties axes_bounds / position. Small axes get a white background, so they work as inset plots. See demo_step210_insets.sce.');
}catch(err){console.error('step210 axes',err);}
})();


