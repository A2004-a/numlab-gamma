/* ===== Step 173 (plan step 6/20, 3D round): bar3, hist3d, stem3, pie3 ===== */
(function(){
try{
const num=v=>!!v&&!isStr(v)&&!v.fn&&!v.ct&&!!v.d;
const ensure3=ax=>{if(!ax.is3d){ax.is3d=true;ax.sc3=[];}return ax;};
const scal=v=>num(v)&&v.d.length===1;
const CC={r:'rgb(214,39,40)',g:'rgb(44,160,44)',b:'rgb(31,63,255)',k:'rgb(17,17,17)',m:'rgb(204,0,204)',c:'rgb(23,190,207)',y:'rgb(201,160,0)'};
const PAL=['rgb(31,119,180)','rgb(255,127,14)','rgb(44,160,44)','rgb(214,39,40)','rgb(148,103,189)','rgb(140,86,75)','rgb(227,119,194)','rgb(127,127,127)','rgb(188,189,34)','rgb(23,190,207)'];
const view=ax=>{if(ax.az==null){ax.az=125;ax.el=45;}};
function opts(ax,a){if(num(a[0])&&num(a[1])){ax.az=a[0].d[0]+90;ax.el=90-a[1].d[0];}
  if(a[2]&&isStr(a[2])){const p=a[2].str.split('@');if(p[0])ax.xlabel=p[0];if(p[1])ax.ylabel=p[1];if(p[2])ax.zlabel=p[2];}}
/* bars from a matrix: x has c entries, y has r entries, width w (fraction of the spacing) */
function bars(nm,x,y,Z,w,mesh){
  const r=Z.r,c=Z.c,X=[],Y=[],V=[],f=[],cols=[],fin=Z.d.filter(isFinite);
  if(!fin.length)throw Error(nm+': no finite values to draw.');
  const lo=Math.min(0,...fin),hi=Math.max(0,...fin),sp=(hi-lo)||1;
  const dx=c>1?Math.abs(x[1]-x[0]):1,dy=r>1?Math.abs(y[1]-y[0]):1,hx=dx*w/2,hy=dy*w/2;
  for(let i=0;i<r;i++)for(let j=0;j<c;j++){const h=Z.d[i*c+j];if(!isFinite(h))continue;
    const b=X.length,x0=x[j]-hx,x1=x[j]+hx,y0=y[i]-hy,y1=y[i]+hy,col=cmapB((h-lo)/sp);
    [[x0,y0,0],[x1,y0,0],[x1,y1,0],[x0,y1,0],[x0,y0,h],[x1,y0,h],[x1,y1,h],[x0,y1,h]].forEach(p=>{X.push(p[0]);Y.push(p[1]);V.push(p[2]);});
    [[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7],[0,3,2,1]].forEach(q=>{f.push(q.map(k=>b+k));cols.push(col);});}
  const ax=ensure3(AX());view(ax);
  ax.sc3.push({t:'fac',X:X,Y:Y,Z:V,f:f,cols:cols,mode:mesh?'mesh':'surf',sci:nm});
  ax.crange=[lo,hi];Hooks.fig();return null;}
const cmapB=t=>cmap(Math.max(0,Math.min(1,t)));
const axisv=(v,n,nm)=>{if(!v)return Array.from({length:n},(_,i)=>i+1);if(!num(v)||v.d.length!==n)throw Error(nm+': the position vector must have '+n+' elements.');return v.d.slice();};
function barArgs(nm,a,defW){
  const n=a.filter(num);if(!n.length)throw Error(nm+': usage '+nm+'(Z) or '+nm+'(x, y, Z [,width])');
  let x,y,Z,w=defW;
  if(n.length===1)Z=n[0];
  else if(n.length===2){Z=n[0];if(!scal(n[1]))throw Error(nm+': the second argument must be the bar width (a number).');w=n[1].d[0];}
  else{x=n[0];y=n[1];Z=n[2];if(n.length>3){if(!scal(n[3]))throw Error(nm+': width must be a number.');w=n[3].d[0];}}
  if(!(w>0&&w<=1))throw Error(nm+': the width must be in ]0, 1].');
  if(Z.r<1||Z.c<1)throw Error(nm+': empty matrix.');
  return{x:axisv(x,Z.c,nm),y:axisv(y,Z.r,nm),Z:Z,w:w};}
F.bar3=a=>{const g=barArgs('bar3',a,0.8);return bars('bar3',g.x,g.y,g.Z,g.w,false);};
F.bar3d=F.bar3;
/* hist3d(f [,theta, alpha, leg]) – touching bars, Scilab style */
F.hist3d=a=>{if(!a.length||!num(a[0]))throw Error('hist3d: usage hist3d(f [,theta, alpha, leg])');
  const Z=a[0],x=axisv(null,Z.c,'hist3d'),y=axisv(null,Z.r,'hist3d');bars('hist3d',x,y,Z,1,false);opts(ensure3(AX()),a.slice(1));Hooks.fig();return null;};
/* stem3(x,y,z [,style]) / stem3(Z) */
F.stem3=a=>{
  const n=a.filter(num),st=a.find(isStr);let x,y,z;
  if(n.length===1){const Z=n[0];x=[];y=[];z=[];for(let i=0;i<Z.r;i++)for(let j=0;j<Z.c;j++){x.push(j+1);y.push(i+1);z.push(Z.d[i*Z.c+j]);}}
  else if(n.length>=3){x=n[0].d;y=n[1].d;z=n[2].d;if(x.length!==y.length||x.length!==z.length)throw Error('stem3: x, y and z must have the same number of elements.');}
  else throw Error('stem3: usage stem3(x, y, z [,style]) or stem3(Z)');
  let col=PAL[0],ch='o';if(st){for(const k of st.str){if(CC[k])col=CC[k];}if(/[*+x.]/.test(st.str))ch=st.str.match(/[*+x.]/)[0];}
  const ax=ensure3(AX());view(ax);
  const base=ax.sc3.length;
  for(let i=0;i<x.length;i++){if(!isFinite(x[i]+y[i]+z[i]))continue;ax.sc3.push({t:'line',x:[x[i],x[i]],y:[y[i],y[i]],z:[0,z[i]],col:col,dash:false,mk:null});}
  ax.sc3.push({t:'pts',x:x.slice(),y:y.slice(),z:z.slice(),col:col,sz:9,sci:'stem3'});
  Hooks.fig();return null;};
/* pie3(x [,explode] [,labels]) */
F.pie3=a=>{
  const n=a.filter(num);if(!n.length)throw Error('pie3: usage pie3(x [,explode])');
  const x=n[0].d;if(x.some(v=>!(v>=0)||!isFinite(v)))throw Error('pie3: the values must be non-negative numbers.');
  const tot=x.reduce((s,v)=>s+v,0);if(!(tot>0))throw Error('pie3: the sum of the values must be positive.');
  const ex=n[1]&&n[1].d.length===x.length?n[1].d:null,X=[],Y=[],Z=[],f=[],cols=[],H=0.35;
  let a0=Math.PI/2;
  x.forEach((v,k)=>{if(!(v>0))return;const sw=2*Math.PI*v/tot,m=Math.max(3,Math.ceil(sw/(Math.PI/36))),mid=a0-sw/2;
    const ox=ex&&ex[k]?0.18*Math.cos(mid):0,oy=ex&&ex[k]?0.18*Math.sin(mid):0,col=PAL[k%PAL.length];
    const ring=[];for(let q=0;q<=m;q++){const t=a0-sw*q/m;ring.push([ox+Math.cos(t),oy+Math.sin(t)]);}
    const b=X.length;X.push(ox,ox);Y.push(oy,oy);Z.push(0,H);          /* centre bottom (b), centre top (b+1) */
    ring.forEach(p=>{X.push(p[0],p[0]);Y.push(p[1],p[1]);Z.push(0,H);});  /* 2 verts per ring point: bottom, top */
    const bt=q=>b+2+2*q,tp=q=>b+3+2*q;
    f.push([b+1].concat(ring.map((_,q)=>tp(q))));cols.push(col);        /* top fan */
    f.push([b].concat(ring.map((_,q)=>bt(q))));cols.push(col);          /* bottom fan */
    for(let q=0;q<m;q++){f.push([bt(q),bt(q+1),tp(q+1),tp(q)]);cols.push(col);}  /* rim */
    f.push([b,b+1,tp(0),bt(0)]);cols.push(col);f.push([b,b+1,tp(m),bt(m)]);cols.push(col);  /* radial walls */
    a0-=sw;});
  const ax=ensure3(AX());view(ax);ax.az=90;ax.el=55;ax.box3=false;
  ax.sc3.push({t:'fac',X:X,Y:Y,Z:Z,f:f,cols:cols,mode:'surf',sci:'pie3'});ax.crange=[0,H];ax.equal3=true;Hooks.fig();return null;};
if(window.nlTest){[
 ['clf(); bar3([1 2 3;4 5 6]); disp(gca().children(1).type)','Plot3d'],
 ['clf(); bar3(1:3,1:2,[1 2 3;4 5 6],0.5); disp(1)','1'],
 ['try, bar3(1:3,1:3,ones(2,2)); catch, disp(lasterror()); end','must have'],
 ['clf(); hist3d(rand(5,5)); disp(2)','2'],
 ['clf(); stem3(1:5,1:5,(1:5).^2); disp(size(gca().children))','6'],
 ['clf(); pie3([3 2 1],[0 1 0]); disp(3)','3'],
 ['try, pie3([1 -2]); catch, disp(lasterror()); end','non-negative'],
].forEach(r=>nlTest('3d-bars',r[0],r[1]));}
addHelp(`cat:3D graphics
bar3|bar3(Z) / bar3(x, y, Z [,width])|3D bar chart of the matrix Z; bars are coloured by height, width in ]0,1] (default 0.8).|clf(); bar3(rand(4,5))
hist3d|hist3d(f [,theta, alpha, leg])|Histogram-style 3D bars (touching) of the matrix f.|clf(); hist3d(abs(rand(6,6)), 60, 55)
stem3|stem3(x, y, z [,style]) / stem3(Z)|Vertical stems from z=0 to the data points with a marker on top.|clf(); t=0:0.3:6; stem3(cos(t), sin(t), t, "r")
pie3|pie3(x [,explode])|3D pie chart; a non-zero entry in explode pulls that slice out.|clf(); pie3([4 3 2 1], [0 1 0 0])`);
addDemo('demo_step173_bars3d.sce',String.raw`// Step 173: bar3, hist3d, stem3, pie3
clf();
subplot(2,2,1); bar3([3 5 2 4; 6 1 7 3; 2 8 4 5]); title("bar3");
subplot(2,2,2); hist3d(abs(sin((1:6)'*(1:6)/4)), 60, 55); title("hist3d");
t = 0:0.25:6;
subplot(2,2,3); stem3(cos(t), sin(t), t, "r"); title("stem3");
subplot(2,2,4); pie3([4 3 2 1], [0 1 0 0]); title("pie3");
`);
addNews('Step 173 – 3D round 6/20: bar3, hist3d, stem3, pie3','3D bar charts coloured by height, touching-bar histograms, stems and pie charts with exploded slices, all drawn with the depth-buffer renderer. See demo_step173_bars3d.sce.');
}catch(err){console.error('step173 patch',err);}
})();

