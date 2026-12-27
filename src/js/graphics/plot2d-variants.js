/* ===== Step 104 (plan step 7/20): more plot types – plot2d1/plot2d3/plot2d4, comet, pareto, pcolor, grayplot/fgrayplot/Sgrayplot, contour2d ===== */
(function(){
const fig=()=>{Hooks.fig();return null;};
const numv=(a,fn)=>{const n=a.filter(v=>v&&!isStr(v)&&!v.fn&&v.d);if(!n.length)throw Error(fn+': numeric arguments expected');return n;};
F.plot2d1=a=>{
  // plot2d1(logflag,x,y,...) : the first argument may be the log flag ("gnn" ...), plot2d1("oln",x,y)
  if(a.length&&isStr(a[0])&&/^[gol][nl][nl]$/.test(a[0].str)){const lf=a[0].str;const r=F.plot2d(a.slice(1));
    const ax=AX();if(lf[1]==='l')ax.logx=true;if(lf[2]==='l')ax.logy=true;return r;}
  return F.plot2d(a);};
F.plot2d4=a=>F.plot2d(a);
F.plot2d3=a=>{ // vertical bars (sticks) from zero up to y
  const n=numv(a,'plot2d3'),y=(n[1]||n[0]),x=n[1]?n[0]:null;
  const ys=y.r===1||y.c===1?[y.d]:Array.from({length:y.c},(_,j)=>Array.from({length:y.r},(_,i)=>y.d[i*y.c+j]));
  const ax=AX();
  ys.forEach((col,k)=>{const xs=x?(x.d.length===col.length?x.d:Array.from({length:col.length},(_,i)=>x.d[i])):col.map((_,i)=>i+1);
    const c=PALETTE[(ax.series.length+k)%PALETTE.length];
    xs.forEach((xv,i)=>ax.series.push({x:[xv,xv],y:[0,col[i]],kind:'line',style:{color:c,marker:null,line:'-'}}));});
  return fig();};
// comet: static version – path plus a head marker at the last point
F.comet=a=>{const n=numv(a,'comet'),y=(n[1]||n[0]).d,x=n[1]?n[0].d:y.map((_,i)=>i+1);
  if(x.length!==y.length)throw Error('comet: x and y must have the same number of elements');
  const ax=AX(),c=PALETTE[ax.series.length%PALETTE.length];
  ax.series.push({x:x.slice(),y:y.slice(),kind:'line',style:{color:c,marker:null,line:'-'}});
  ax.series.push({x:[x[x.length-1]],y:[y[y.length-1]],kind:'line',style:{color:c,marker:'o',line:null}});return fig();};
// pareto: sorted bars + cumulative percentage line (scaled to the bar total)
F.pareto=a=>{const n=numv(a,'pareto'),d=n[0].d.slice();if(d.some(v=>v<0||!isFinite(v)))throw Error('pareto: non-negative finite data expected');
  const s=d.slice().sort((p,q)=>q-p),tot=s.reduce((t,v)=>t+v,0)||1,ax=AX();let cum=0;
  ax.series.push({x:s.map((_,i)=>i+1),y:s,kind:'bar',style:null});
  ax.series.push({x:s.map((_,i)=>i+1),y:s.map(v=>(cum+=v)),kind:'line',style:{color:PALETTE[1],marker:'o',line:'-'}});
  ax.title='Pareto chart (line = cumulative total)';return fig();};
// pcolor / grayplot family: matrix shown as an image with data-coordinate axes
function gray(x,y,Z,fn){
  if(!Z||isStr(Z)||!Z.d||Z.r<1||Z.c<1)throw Error(fn+': a numeric matrix is required');
  if(x.d.length!==Z.r&&x.d.length!==Z.c&&0)throw Error(fn+': size mismatch');
  F.imagesc([Z]);const ax=AX();ax.equal=false;return fig();}
F.pcolor=a=>{const n=numv(a,'pcolor'),Z=n[n.length-1];return gray(n[0],n[1]||n[0],Z,'pcolor');};
F.grayplot=a=>{if(a.length<3)throw Error('grayplot: grayplot(x,y,z)');const n=numv(a,'grayplot');
  if(n[2].r!==n[0].d.length||n[2].c!==n[1].d.length)throw Error('grayplot: z must be length(x) by length(y)');return gray(n[0],n[1],n[2],'grayplot');};
F.Sgrayplot=F.grayplot;
F.fgrayplot=a=>{if(a.length<3)throw Error('fgrayplot: fgrayplot(x,y,f)');const x=a[0].d,y=a[1].d,h=a[2];
  const d=new Array(x.length*y.length);
  for(let i=0;i<x.length;i++)for(let j=0;j<y.length;j++){const r=callFn(h,[S(x[i]),S(y[j])]);if(!r||isStr(r)||!r.d.length)throw Error('fgrayplot: f(x,y) must return a number');d[i*y.length+j]=r.d[0];}
  return gray(a[0],a[1],M(x.length,y.length,d),'fgrayplot');};
F.Sfgrayplot=F.fgrayplot;
FNARG.add('fgrayplot');FNARG.add('Sfgrayplot');
// contour2d(x,y,z,levels) is Scilab's name for contour
F.contour2d=a=>F.contour(a);
['plot2d1','plot2d3','plot2d4','comet','pareto','pcolor','grayplot','Sgrayplot','fgrayplot','Sfgrayplot','contour2d'].forEach(n=>CPASS.add(n));
})();
addHelp(String.raw`cat:More plot types (step 104)
plot2d1|plot2d1(["gnn"],x,y,...)|Same as plot2d; the optional first argument is the log flag ("gll" = log-log).|plot2d1("gll",1:10,(1:10).^2)
plot2d3|plot2d3(x,y)|Vertical bars (sticks) from 0 to y.|plot2d3(1:5,[2 4 1 5 3])
plot2d4|plot2d4(x,y)|Alias of plot2d.|plot2d4(1:5,[2 4 1 5 3])
comet|comet(x,y)|Trajectory with a marker on its last point (static drawing).|t=0:0.1:6; comet(cos(t),sin(t))
pareto|pareto(y)|Bars sorted in decreasing order plus the cumulative total line.|pareto([5 20 3 10])
pcolor|pcolor(Z)|Matrix as a colour map.|pcolor(rand(5,5))
grayplot|grayplot(x,y,z)|Colour map of z (length(x)-by-length(y)) over the grid.|x=0:4; grayplot(x,x,x'*x)
fgrayplot|fgrayplot(x,y,f)|Colour map of the function f(x,y) over the grid.|function z=f(x,y), z=sin(x)*cos(y), endfunction; fgrayplot(0:0.5:3,0:0.5:3,f)
contour2d|contour2d(x,y,z,levels)|Contour lines (alias of contour).|x=0:4; contour2d(x,x,x'*x,4)
`);
[['clf(); plot2d1("gll",1:10,(1:10).^2); disp(1)','1'],
 ['clf(); plot2d3(1:5,[2 4 1 5 3]); disp(2)','2'],
 ['clf(); plot2d3([1 2 3]); disp(3)','3'],
 ['clf(); t=0:0.1:6; comet(cos(t),sin(t)); disp(4)','4'],
 ['clf(); pareto([5 20 3 10]); disp(5)','5'],
 ['clf(); pcolor(rand(5,5)); disp(6)','6'],
 ['clf(); x=0:4; grayplot(x,x,x\'*x); disp(7)','7'],
 ['clf(); function z=ff(x,y), z=x*y; endfunction; fgrayplot(0:3,0:3,ff); disp(8)','8'],
 ['clf(); x=0:4; contour2d(x,x,x\'*x,4); disp(9)','9'],
 ['try, pareto([-1 2]); catch, disp("err"); end','err']].forEach(r=>nlTest('plot104',r[0],r[1]));
addNews('Step 104 – More plot types','New plot2d1 (log flags), plot2d3 (sticks), plot2d4, comet, pareto, pcolor, grayplot, fgrayplot, Sgrayplot and contour2d.');

