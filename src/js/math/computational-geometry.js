/* ===== Step 123 (plan step 5/20): computational geometry – polyarea, convhull, inpolygon, delaunay, griddata ===== */
(function(){
const vec=(x,n)=>{if(!x||isStr(x)||!Array.isArray(x.d))throw Error(n+': numeric argument expected');return x.d;};
const xyOf=(a,n)=>{if(a.length>=2&&!isStr(a[1])&&a[1].d.length===a[0].d.length&&(a[0].r===1||a[0].c===1))return[vec(a[0],n),vec(a[1],n),2];
  const A=a[0];if(A&&A.c===2&&A.r>=1){const x=[],y=[];for(let i=0;i<A.r;i++){x.push(A.d[2*i]);y.push(A.d[2*i+1]);}return[x,y,1];}
  throw Error(n+': x and y vectors (or an n-by-2 matrix) expected');};
F.polyarea=a=>{const[x,y]=xyOf(a,'polyarea');let s=0;for(let i=0;i<x.length;i++){const j=(i+1)%x.length;s+=x[i]*y[j]-x[j]*y[i];}return S(Math.abs(s)/2);};
F.convhull=a=>{const[x,y]=xyOf(a,'convhull'),n=x.length;
  const id=[...Array(n).keys()].sort((p,q)=>x[p]-x[q]||y[p]-y[q]);
  const cr=(o,p,q)=>(x[p]-x[o])*(y[q]-y[o])-(y[p]-y[o])*(x[q]-x[o]);
  const lo=[],up=[];
  for(const i of id){while(lo.length>=2&&cr(lo[lo.length-2],lo[lo.length-1],i)<=0)lo.pop();lo.push(i);}
  for(const i of id.slice().reverse()){while(up.length>=2&&cr(up[up.length-2],up[up.length-1],i)<=0)up.pop();up.push(i);}
  lo.pop();up.pop();const h=lo.concat(up).map(i=>i+1);return M(h.length,1,h);};
const onSeg=(px,py,ax,ay,bx,by)=>{const c=(bx-ax)*(py-ay)-(by-ay)*(px-ax);const sc=Math.max(1,Math.abs(bx-ax)+Math.abs(by-ay));
  return Math.abs(c)<=1e-12*sc*sc&&px>=Math.min(ax,bx)-1e-12&&px<=Math.max(ax,bx)+1e-12&&py>=Math.min(ay,by)-1e-12&&py<=Math.max(ay,by)+1e-12;};
FM.inpolygon=(a,no)=>{const px=a[0],py=a[1],xv=vec(a[2],'inpolygon'),yv=vec(a[3],'inpolygon');
  if(!px||!py||px.d.length!==py.d.length)throw Error('inpolygon: x and y must have the same size');
  const I=[],O=[],n=xv.length;
  px.d.forEach((X,k)=>{const Y=py.d[k];let ins=false,on=false;
    for(let i=0,j=n-1;i<n;j=i++){if(onSeg(X,Y,xv[j],yv[j],xv[i],yv[i]))on=true;
      if((yv[i]>Y)!==(yv[j]>Y)&&X<(xv[j]-xv[i])*(Y-yv[i])/(yv[j]-yv[i])+xv[i])ins=!ins;}
    I.push(ins||on?1:0);O.push(on?1:0);});
  return[M(px.r,px.c,I,true),M(px.r,px.c,O,true)];};
F.inpolygon=a=>FM.inpolygon(a,1)[0];
function tri(x,y){const n=x.length;let mnx=NLMXMIN(x),mxx=NLMXMAX(x),mny=NLMXMIN(y),mxy=NLMXMAX(y);
  const d=Math.max(mxx-mnx,mxy-mny)||1,cx=(mnx+mxx)/2,cy=(mny+mxy)/2;
  const X=x.concat([cx-30*d,cx,cx+30*d]),Y=y.concat([cy-20*d,cy+30*d,cy-20*d]);
  const ccw=(i,j,k)=>(X[j]-X[i])*(Y[k]-Y[i])-(Y[j]-Y[i])*(X[k]-X[i]);
  const cc=(i,j,k)=>{const ax=X[i],ay=Y[i],bx=X[j],by=Y[j],qx=X[k],qy=Y[k],D=2*(ax*(by-qy)+bx*(qy-ay)+qx*(ay-by));
    const ux=((ax*ax+ay*ay)*(by-qy)+(bx*bx+by*by)*(qy-ay)+(qx*qx+qy*qy)*(ay-by))/D,uy=((ax*ax+ay*ay)*(qx-bx)+(bx*bx+by*by)*(ax-qx)+(qx*qx+qy*qy)*(bx-ax))/D;
    return[ux,uy,(ax-ux)**2+(ay-uy)**2];};
  let T=[[n,n+1,n+2]];T[0].c=cc(n,n+1,n+2);
  for(let p=0;p<n;p++){const bad=[],keep=[];
    for(const t of T){const c=t.c;((X[p]-c[0])**2+(Y[p]-c[1])**2<c[2]*(1-1e-12))?bad.push(t):keep.push(t);}
    const ed=new Map();for(const t of bad)for(let e=0;e<3;e++){const u=t[e],v=t[(e+1)%3],k=u<v?u+','+v:v+','+u;ed.set(k,ed.has(k)?null:[u,v]);}
    for(const e of ed.values()){if(!e)continue;let t=[e[0],e[1],p];if(ccw(t[0],t[1],t[2])<0)t=[t[1],t[0],p];
      if(Math.abs(ccw(t[0],t[1],t[2]))<1e-14*d*d)continue;t.c=cc(t[0],t[1],t[2]);keep.push(t);}
    T=keep;}
  return T.filter(t=>t[0]<n&&t[1]<n&&t[2]<n);}
F.delaunay=a=>{const[x,y]=xyOf(a,'delaunay');if(x.length<3)throw Error('delaunay: at least 3 points required');
  const T=tri(x,y),d=[];T.forEach(t=>d.push(t[0]+1,t[1]+1,t[2]+1));return M(T.length,3,d);};
F.griddata=a=>{if(a.length<5)throw Error('griddata: usage griddata(x,y,z,xi,yi[,method])');
  const x=vec(a[0],'griddata'),y=vec(a[1],'griddata'),z=vec(a[2],'griddata');let xi=a[3],yi=a[4];
  const meth=a[5]&&isStr(a[5])?a[5].str:'linear';let XI=xi.d,YI=yi.d,r=xi.r,c=xi.c;
  if(xi.r===1&&yi.c===1&&xi.c>1&&yi.r>1){XI=[];YI=[];for(let i=0;i<yi.r;i++)for(let j=0;j<xi.c;j++){XI.push(xi.d[j]);YI.push(yi.d[i]);}r=yi.r;c=xi.c;}
  else if(XI.length!==YI.length)throw Error('griddata: xi and yi must have the same size');
  const T=meth==='nearest'?null:tri(x,y),out=XI.map((px,k)=>{const py=YI[k];
    if(!T){let b=0,bd=Infinity;x.forEach((v,i)=>{const dd=(v-px)**2+(y[i]-py)**2;if(dd<bd){bd=dd;b=i;}});return z[b];}
    for(const t of T){const[i,j,l]=t,D=(y[j]-y[l])*(x[i]-x[l])+(x[l]-x[j])*(y[i]-y[l]);
      const w1=((y[j]-y[l])*(px-x[l])+(x[l]-x[j])*(py-y[l]))/D,w2=((y[l]-y[i])*(px-x[l])+(x[i]-x[l])*(py-y[l]))/D,w3=1-w1-w2,e=-1e-10;
      if(w1>=e&&w2>=e&&w3>=e)return w1*z[i]+w2*z[j]+w3*z[l];}
    return NaN;});
  return M(r,c,out);};
F.polyperim=a=>{const[x,y]=xyOf(a,'polyperim');let s=0;for(let i=0;i<x.length;i++){const j=(i+1)%x.length;s+=Math.hypot(x[j]-x[i],y[j]-y[i]);}return S(s);};
addHelp(String.raw`cat:Computational geometry (step 123)
polyarea|a = polyarea(x,y)|Area of a polygon from vertex vectors x,y (shoelace formula).|polyarea([0 1 1 0],[0 0 1 1])
polyperim|p = polyperim(x,y)|Perimeter of the closed polygon through the points.|polyperim([0 3 3 0],[0 0 4 4])
convhull|h = convhull(x,y)|Indices (counter-clockwise) of the convex hull of the points. Also convhull([x y]).|convhull([0 1 1 0 .5],[0 0 1 1 .5])
inpolygon|[in,on] = inpolygon(x,y,xv,yv)|Points inside or on the polygon (xv,yv); second output marks points on the edge.|inpolygon(.5,.5,[0 1 1 0],[0 0 1 1])
delaunay|T = delaunay(x,y)|Delaunay triangulation: n-by-3 matrix of point indices per triangle.|delaunay([0 1 0 1],[0 0 1 1])
griddata|zi = griddata(x,y,z,xi,yi,method)|Interpolate scattered data on points or a grid (xi row, yi column). Method: linear (default) or nearest. NaN outside the hull.|griddata([0 1 0 1],[0 0 1 1],[0 1 1 2],.5,.5)`);
addNews('Step 123 – computational geometry','polyarea, polyperim, convhull, inpolygon [in,on], delaunay and griddata (linear / nearest) are available.');
nlTest('step123','disp(polyarea([0 1 1 0],[0 0 1 1]))','1');
nlTest('step123','disp(convhull([0 1 1 0 .5],[0 0 1 1 .5])\')','1.');
nlTest('step123','[i,o]=inpolygon([.5 2 1],[.5 2 .5],[0 1 1 0],[0 0 1 1]); disp(i); disp(o)','T');
nlTest('step123','disp(size(delaunay([0 1 0 1 .5],[0 0 1 1 .5])))','4.   3.');
nlTest('step123','disp(griddata([0 1 0 1],[0 0 1 1],[0 1 1 2],.5,.5))','1');
})();

