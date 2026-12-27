/* ===== Step 103 (plan step 6/20): Scilab graphics primitives – xrect xfrect xrects xpoly xfpoly xpolys xarc xfarc xarcs xstring xnumb xsegs xarrows xset xget isoview Matplot ===== */
(function(){
const SC=['#000000','#0000ff','#00a000','#00c8ff','#ff0000','#ff00ff','#e0a000','#ffffff'];
let cur={color:1,thickness:1};
const colOf=i=>{i=Math.round(i);return i>=1&&i<=8?SC[i-1]:(i<=0?'#ffffff':PALETTE[(i-1)%PALETTE.length]);};
const nums=(a,fn,k)=>{if(a.length<k)throw Error(fn+': wrong number of input arguments');for(let i=0;i<k;i++)if(!a[i]||isStr(a[i])||!a[i].d)throw Error(fn+': numeric arguments expected');};
const push=(x,y,fill,col)=>{const ax=AX(),c=col||colOf(cur.color);
  ax.series.push(fill?{x:x.slice(),y:y.slice(),kind:'fill',style:{color:c,marker:null,line:'-'},alpha:true}:{x:x.slice(),y:y.slice(),kind:'line',style:{color:c,marker:null,line:'-'}});};
const rect=(x,y,w,h)=>[[x,x+w,x+w,x,x],[y,y,y-h,y-h,y]];   // Scilab: (x,y) is the upper-left corner, h goes down
const arc=(x,y,w,h,a1,a2)=>{const cx=x+w/2,cy=y-h/2,t0=a1/64*Math.PI/180,t1=(a1+a2)/64*Math.PI/180,n=Math.max(8,Math.ceil(Math.abs(t1-t0)/(Math.PI/90)));
  const X=[],Y=[];for(let i=0;i<=n;i++){const t=t0+(t1-t0)*i/n;X.push(cx+w/2*Math.cos(t));Y.push(cy+h/2*Math.sin(t));}return[X,Y];};
const done=()=>{Hooks.fig();return null;};
const rows=m=>{const r=[];for(let i=0;i<m.r;i++)r.push(m.d.slice(i*m.c,i*m.c+m.c));return r;};
F.xrect=a=>{let v=a;if(a.length===1&&a[0].d&&a[0].d.length===4)v=a[0].d.map(S);nums(v,'xrect',4);const r=rect(v[0].d[0],v[1].d[0],v[2].d[0],v[3].d[0]);push(r[0],r[1],false);return done();};
F.xfrect=a=>{let v=a;if(a.length===1&&a[0].d&&a[0].d.length===4)v=a[0].d.map(S);nums(v,'xfrect',4);const r=rect(v[0].d[0],v[1].d[0],v[2].d[0],v[3].d[0]);push(r[0],r[1],true);return done();};
F.xrects=a=>{nums(a,'xrects',1);const R=a[0];if(R.r!==4)throw Error('xrects: the first argument must be a 4-row matrix [x;y;w;h]');
  for(let j=0;j<R.c;j++){const r=rect(R.d[j],R.d[R.c+j],R.d[2*R.c+j],R.d[3*R.c+j]);const col=a[1]&&a[1].d?colOf(Math.abs(a[1].d[j%a[1].d.length])):null;push(r[0],r[1],!!(a[1]&&a[1].d&&a[1].d[j%a[1].d.length]>0),col);}return done();};
F.xpoly=a=>{nums(a,'xpoly',2);if(a[0].d.length!==a[1].d.length)throw Error('xpoly: xv and yv must have the same size');
  let X=a[0].d.slice(),Y=a[1].d.slice();const cl=a[3]&&a[3].d&&a[3].d[0]>0;if(cl&&X.length){X.push(X[0]);Y.push(Y[0]);}
  if(a[2]&&isStr(a[2])&&a[2].str==='segs'){const px=[],py=[];for(let i=0;i+1<X.length;i+=2){px.push(X[i],X[i+1],NaN);py.push(Y[i],Y[i+1],NaN);}X=px;Y=py;}
  push(X,Y,false);return done();};
F.xfpoly=a=>{nums(a,'xfpoly',2);if(a[0].d.length!==a[1].d.length)throw Error('xfpoly: xv and yv must have the same size');push(a[0].d,a[1].d,true);return done();};
F.xpolys=a=>{nums(a,'xpolys',2);const X=a[0],Y=a[1];if(X.r!==Y.r||X.c!==Y.c)throw Error('xpolys: xpols and ypols must have the same size');
  for(let j=0;j<X.c;j++){const x=[],y=[];for(let i=0;i<X.r;i++){x.push(X.d[i*X.c+j]);y.push(Y.d[i*X.c+j]);}const s=a[2]&&a[2].d?a[2].d[j%a[2].d.length]:cur.color;push(x,y,false,colOf(Math.abs(s)));}return done();};
F.xarc=a=>{nums(a,'xarc',6);const r=arc(...a.slice(0,6).map(m=>m.d[0]));push(r[0],r[1],false);return done();};
F.xfarc=a=>{nums(a,'xfarc',6);const p=a.slice(0,6).map(m=>m.d[0]),r=arc(...p);const cx=p[0]+p[2]/2,cy=p[1]-p[3]/2;
  push([cx].concat(r[0],[cx]),[cy].concat(r[1],[cy]),true);return done();};
F.xarcs=a=>{nums(a,'xarcs',1);const R=a[0];if(R.r!==6)throw Error('xarcs: the first argument must be a 6-row matrix');
  for(let j=0;j<R.c;j++){const p=[0,1,2,3,4,5].map(i=>R.d[i*R.c+j]),r=arc(...p);push(r[0],r[1],false,a[1]&&a[1].d?colOf(Math.abs(a[1].d[j%a[1].d.length])):null);}return done();};
F.xfarcs=a=>{nums(a,'xfarcs',1);const R=a[0];if(R.r!==6)throw Error('xfarcs: the first argument must be a 6-row matrix');
  for(let j=0;j<R.c;j++){const p=[0,1,2,3,4,5].map(i=>R.d[i*R.c+j]),r=arc(...p),cx=p[0]+p[2]/2,cy=p[1]-p[3]/2;push([cx].concat(r[0],[cx]),[cy].concat(r[1],[cy]),true,a[1]&&a[1].d?colOf(Math.abs(a[1].d[j%a[1].d.length])):null);}return done();};
F.xstring=a=>{if(a.length<3||!isStr(a[2])&&!(a[2]&&a[2].sm))throw Error('xstring: xstring(x, y, str)');
  const s=a[2].str!==undefined?a[2].str:(a[2].d||[]).join(' ');AX().texts.push({x:a[0].d[0],y:a[1].d[0],s:s});return done();};
F.xnumb=a=>{nums(a,'xnumb',3);const x=a[0].d,y=a[1].d,v=a[2].d;v.forEach((t,i)=>AX().texts.push({x:x[i%x.length],y:y[i%y.length],s:String(t)}));return done();};
F.xsegs=a=>{nums(a,'xsegs',2);const X=a[0].d,Y=a[1].d;if(X.length!==Y.length)throw Error('xsegs: xv and yv must have the same size');
  const px=[],py=[];for(let i=0;i+1<X.length;i+=2){px.push(X[i],X[i+1],NaN);py.push(Y[i],Y[i+1],NaN);}push(px,py,false);return done();};
F.xarrows=a=>{nums(a,'xarrows',2);const X=a[0].d,Y=a[1].d;if(X.length!==Y.length||X.length%2)throw Error('xarrows: nx and ny must have an even, equal number of points');
  const ar=a[2]&&a[2].d&&a[2].d.length&&a[2].d[0]>0?a[2].d[0]:0.15;
  for(let i=0;i<X.length;i+=2){const dx=X[i+1]-X[i],dy=Y[i+1]-Y[i],L=Math.hypot(dx,dy)||1,hd=Math.min(ar*L*0.5+0,L*0.3),ang=Math.atan2(dy,dx),x2=X[i+1],y2=Y[i+1];
    push([X[i],x2,NaN,x2-hd*Math.cos(ang-0.45),x2,x2-hd*Math.cos(ang+0.45)],[Y[i],y2,NaN,y2-hd*Math.sin(ang-0.45),y2,y2-hd*Math.sin(ang+0.45)],false);}return done();};
F.xset=a=>{if(!a.length||!isStr(a[0]))throw Error('xset: xset(name, value)');const k=a[0].str;
  if(k==='color'||k==='foreground'||k==='pattern'){cur.color=a[1].d[0];return null;}
  if(k==='thickness'){cur.thickness=a[1].d[0];return null;}
  if(k==='default'){cur={color:1,thickness:1};return null;}
  return null;};
F.xget=a=>{if(!a.length||!isStr(a[0]))throw Error('xget: xget(name)');const k=a[0].str;
  if(k==='color'||k==='foreground'||k==='pattern')return S(cur.color);if(k==='thickness')return S(cur.thickness);
  if(k==='lastpattern')return S(8);throw Error('xget: unknown property "'+k+'"');};
F.isoview=a=>{const ax=AX();ax.equal=true;if(a.length>=4){nums(a,'isoview',4);ax.xl=[a[0].d[0],a[1].d[0]];ax.yl=[a[2].d[0],a[3].d[0]];ax.view=null;}return done();};
// Matplot: draw a matrix as an indexed-colour image
F.Matplot=a=>{nums(a,'Matplot',1);const m=a[0];if(m.r<1||m.c<1)throw Error('Matplot: non-empty matrix expected');
  const lo=NLMXMIN(m.d),hi=NLMXMAX(m.d),sp=hi-lo||1;if(F.imagesc)return F.imagesc([m]);
  const ax=AX();ax.image={r:m.r,c:m.c,d:m.d.slice(),lo,hi};ax.equal=true;return done();};
['xrect','xfrect','xrects','xpoly','xfpoly','xpolys','xarc','xfarc','xarcs','xfarcs','xstring','xnumb','xsegs','xarrows','xset','xget','isoview','Matplot'].forEach(n=>CPASS.add(n));
})();
addHelp(String.raw`cat:Graphics primitives (step 103)
xrect|xrect(x,y,w,h)|Rectangle outline; (x,y) is the upper-left corner and h extends downward (Scilab convention). Also xrect([x y w h]).|xrect(0,1,2,1)
xfrect|xfrect(x,y,w,h)|Filled rectangle.|xfrect(0,1,2,1)
xrects|xrects(rects [,fill])|Several rectangles given as a 4-row matrix [x;y;w;h]; fill>0 fills with that colour.|xrects([0 2;1 1;1 1;1 1],[1 2])
xpoly|xpoly(xv,yv [,"lines"|"segs",close])|Polyline (or separate segments with "segs").|xpoly([0 1 1],[0 0 1],"lines",1)
xfpoly|xfpoly(xv,yv)|Filled polygon.|xfpoly([0 1 1],[0 0 1])
xpolys|xpolys(xpols,ypols [,style])|One polyline per column.|xpolys([0 1;1 2],[0 0;1 1])
xarc|xarc(x,y,w,h,a1,a2)|Ellipse arc in the rectangle with upper-left corner (x,y); angles in 1/64 degree (full circle: 0,360*64).|xarc(-1,1,2,2,0,360*64)
xfarc|xfarc(x,y,w,h,a1,a2)|Filled ellipse sector.|xfarc(-1,1,2,2,0,180*64)
xarcs|xarcs(arcs [,style])|Several arcs as a 6-row matrix.|xarcs([0;1;2;2;0;360*64])
xstring|xstring(x,y,str)|Write text at data coordinates.|xstring(0,0,"hello")
xnumb|xnumb(x,y,nums)|Write numbers at data coordinates.|xnumb([0 1],[0 1],[5 6])
xsegs|xsegs(xv,yv)|Draw segments joining consecutive point pairs.|xsegs([0 1 2 3],[0 1 0 1])
xarrows|xarrows(nx,ny [,arsize])|Arrows from point pairs (start,end).|xarrows([0 1],[0 1])
xset|xset(name,value)|Set drawing state: "color", "thickness", "default".|xset("color",5)
xget|v = xget(name)|Read drawing state.|xget("color")
isoview|isoview([xmin,xmax,ymin,ymax])|Equal-scale axes (optionally with bounds).|isoview(-2,2,-2,2)
Matplot|Matplot(M)|Show a matrix as an indexed-colour image.|Matplot(rand(5,5))
`);
[['xrect(0,1,2,1); disp(size(gca().children,"*")>0)','T'],
 ['clf(); xfpoly([0 1 1],[0 0 1]); disp(1)','1'],
 ['clf(); xarc(-1,1,2,2,0,360*64); xfarc(-1,1,2,2,0,180*64); xpoly([0 1],[0 1]); xstring(0,0,"hi"); xnumb([0 1],[0 1],[5 6]); disp(2)','2'],
 ['clf(); xsegs([0 1 2 3],[0 1 0 1]); xarrows([0 1],[0 1]); xrects([0 2;1 1;1 1;1 1],[1 2]); xarcs([0;1;2;2;0;360*64]); disp(3)','3'],
 ['xset("color",5); disp(xget("color"))','5'],['clf(); isoview(-2,2,-2,2); disp(4)','4'],
 ['clf(); Matplot(rand(4,4)); disp(5)','5'],
 ['try, xrect(1,2); catch, disp("err"); end','err']].forEach(r=>nlTest('prim103',r[0],r[1]));
addNews('Step 103 – Graphics primitives','New Scilab drawing primitives: xrect, xfrect, xrects, xpoly, xfpoly, xpolys, xarc, xfarc, xarcs, xstring, xnumb, xsegs, xarrows, xset, xget, isoview and Matplot.');

