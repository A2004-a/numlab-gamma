/* ===== Step 181 (3D plan 3/20): vector fields in 3-D – stream3, streamline, streamtube, coneplot ===== */
(function(){
try{
const num=v=>!!v&&!isStr(v)&&!v.fn&&!v.ct&&!!v.d;
const ensure3=ax=>{if(!ax.is3d){ax.is3d=true;ax.sc3=[];}return ax;};

/* engine fix: unary minus and ones/zeros/rand(A) keep hypermatrix dimensions */
{const n0=neg;neg=function(v){if(v&&v.dims&&!v.im&&!v.pl){const y=Object.assign({},v);delete y.dims;const r=n0(y);r.dims=v.dims.slice();return r;}return n0(v);};
 ['ones','zeros','rand'].forEach(nm=>{const o=F[nm];if(typeof o!=='function')return;
  F[nm]=a=>(a.length===1&&a[0]&&a[0].dims)?o(a[0].dims.map(q=>S(q))):o(a);});}
const VOL=window.NLVOL;if(!VOL)throw Error('NLVOL missing');
const PAL=['rgb(31,119,180)','rgb(255,127,14)','rgb(44,160,44)','rgb(214,39,40)','rgb(148,103,189)'];
const view=ax=>{if(ax.az==null){ax.az=125;ax.el=45;}};
/* parse (X,Y,Z,U,V,W,sx,sy,sz,...) or (U,V,W,sx,sy,sz,...) */
function field(a,nm){const n=a.filter(num);let X,Y,Z,U,V,W,rest;
  if(n.length>=6&&n[0].dims&&n[3].dims&&n[4]&&n[4].dims&&n[5]&&n[5].dims){X=n[0];Y=n[1];Z=n[2];U=n[3];V=n[4];W=n[5];rest=n.slice(6);}
  else if(n.length>=6&&n[0].dims){U=n[0];V=n[1];W=n[2];rest=n.slice(3);}
  else throw Error('usage: '+nm+'(X,Y,Z,U,V,W, ...) — U, V and W must be 3-D arrays (from meshgrid with three vectors).');
  const gu=VOL.vol(U,nm),gv=VOL.vol(V,nm),gw=VOL.vol(W,nm);
  if(gv.nx!==gu.nx||gv.ny!==gu.ny||gv.nz!==gu.nz||gw.nx!==gu.nx||gw.ny!==gu.ny||gw.nz!==gu.nz)throw Error(nm+': U, V and W must have the same size.');
  const A=X?VOL.axesOf([X,Y,Z],gu,nm):VOL.axesOf([],gu,nm),su=VOL.sampler(gu,A),sv=VOL.sampler(gv,A),sw=VOL.sampler(gw,A);
  const rg=s=>[Math.min(s[0],s[s.length-1]),Math.max(s[0],s[s.length-1])],R=[rg(A.x),rg(A.y),rg(A.z)];
  const cell=NLMXMIN([A.x,A.y,A.z].map(s=>Math.abs(s[s.length-1]-s[0])/Math.max(1,s.length-1)));
  const diag=Math.hypot(R[0][1]-R[0][0],R[1][1]-R[1][0],R[2][1]-R[2][0]);
  const ins=(p)=>p[0]>=R[0][0]&&p[0]<=R[0][1]&&p[1]>=R[1][0]&&p[1]<=R[1][1]&&p[2]>=R[2][0]&&p[2]<=R[2][1];
  const vel=p=>[su(p[0],p[1],p[2]),sv(p[0],p[1],p[2]),sw(p[0],p[1],p[2])];
  return{A:A,R:R,cell:cell,diag:diag,ins:ins,vel:vel,rest:rest};}
const seeds=(r,nm)=>{if(r.length<3)throw Error(nm+': start points sx, sy, sz are required.');
  const sx=r[0].d,sy=r[1].d,sz=r[2].d;if(sx.length!==sy.length||sx.length!==sz.length)throw Error(nm+': sx, sy and sz must have the same number of elements.');
  return sx.map((_,i)=>[sx[i],sy[i],sz[i]]);};
/* RK4 on the direction field (arc-length steps) */
function trace(fd,p0,h,maxv,sgn){const out=[],dir=p=>{const v=fd.vel(p),l=Math.hypot(v[0],v[1],v[2]);return l>1e-12&&isFinite(l)?[sgn*v[0]/l,sgn*v[1]/l,sgn*v[2]/l]:null;};
  let p=p0.slice();
  for(let i=0;i<maxv;i++){const k1=dir(p);if(!k1)break;
    const k2=dir([p[0]+h*k1[0]/2,p[1]+h*k1[1]/2,p[2]+h*k1[2]/2])||k1,k3=dir([p[0]+h*k2[0]/2,p[1]+h*k2[1]/2,p[2]+h*k2[2]/2])||k2,k4=dir([p[0]+h*k3[0],p[1]+h*k3[1],p[2]+h*k3[2]])||k3;
    const q=[p[0]+h*(k1[0]+2*k2[0]+2*k3[0]+k4[0])/6,p[1]+h*(k1[1]+2*k2[1]+2*k3[1]+k4[1])/6,p[2]+h*(k1[2]+2*k2[2]+2*k3[2]+k4[2])/6];
    if(!fd.ins(q))break;out.push(q);p=q;}
  return out;}
function lines(fd,S,opts){const h=(opts.step>0?opts.step:0.1)*fd.cell,mv=opts.maxv>0?Math.floor(opts.maxv):2000,L=[];
  S.forEach(s=>{if(!fd.ins(s))return;const bw=trace(fd,s,h,mv,-1).reverse(),fw=trace(fd,s,h,mv,1),l=bw.concat([s],fw);if(l.length>=2)L.push(l);});
  return L;}
const optsOf=(r)=>({step:r[3]?r[3].d[0]:0.1,maxv:r[4]?r[4].d[0]:2000});
/* stream3(X,Y,Z,U,V,W,sx,sy,sz [,step,maxverts]) -> cell array of N-by-3 vertex lists */
F.stream3=a=>{const fd=field(a,'stream3'),S=seeds(fd.rest,'stream3'),L=lines(fd,S,optsOf(fd.rest));
  const items=L.map(l=>M(l.length,3,[].concat(...l)));
  return{ct:'cell',r:1,c:items.length,items:items,names:null,d:[null]};};
/* streamline: all lines in one entity (NaN gaps) */
F.streamline=a=>{const fd=field(a,'streamline'),S=seeds(fd.rest,'streamline'),L=lines(fd,S,optsOf(fd.rest));
  if(!L.length)throw Error('streamline: none of the start points is inside the volume.');
  const X=[],Y=[],Z=[];L.forEach(l=>{l.forEach(p=>{X.push(p[0]);Y.push(p[1]);Z.push(p[2]);});X.push(NaN);Y.push(NaN);Z.push(NaN);});
  const ax=ensure3(AX());view(ax);ax.sc3.push({t:'line',x:X,y:Y,z:Z,col:PAL[0],dash:false,mk:null,sci:'streamline'});Hooks.fig();return null;};
/* streamtube(X,Y,Z,U,V,W,sx,sy,sz [,radius]) */
F.streamtube=a=>{const fd=field(a,'streamtube'),r=fd.rest;if(r.length<3)throw Error('streamtube: start points sx, sy, sz are required.');
  const rad=r[3]&&r[3].d.length===1&&r[3].d[0]>0?r[3].d[0]:0.012*fd.diag,NS=10,L=lines(fd,seeds(r,'streamtube'),{step:0.2,maxv:1500});
  if(!L.length)throw Error('streamtube: none of the start points is inside the volume.');
  const X=[],Y=[],Z=[],faces=[],sp=[];let smin=Infinity,smax=-Infinity;
  L.forEach(l=>{const n=l.length;let t0=[l[1][0]-l[0][0],l[1][1]-l[0][1],l[1][2]-l[0][2]];let tl=Math.hypot(...t0)||1;t0=t0.map(q=>q/tl);
    const ref=Math.abs(t0[2])<0.9?[0,0,1]:[1,0,0];let nn=[t0[1]*ref[2]-t0[2]*ref[1],t0[2]*ref[0]-t0[0]*ref[2],t0[0]*ref[1]-t0[1]*ref[0]];let nl=Math.hypot(...nn)||1;nn=nn.map(q=>q/nl);
    const base=X.length;
    for(let k=0;k<n;k++){const p=l[k],q=l[Math.min(n-1,k+1)],o=l[Math.max(0,k-1)];let t=[q[0]-o[0],q[1]-o[1],q[2]-o[2]];tl=Math.hypot(...t)||1;t=t.map(c=>c/tl);
      const dp=nn[0]*t[0]+nn[1]*t[1]+nn[2]*t[2];nn=[nn[0]-dp*t[0],nn[1]-dp*t[1],nn[2]-dp*t[2]];nl=Math.hypot(...nn)||1;nn=nn.map(c=>c/nl);
      const bb=[t[1]*nn[2]-t[2]*nn[1],t[2]*nn[0]-t[0]*nn[2],t[0]*nn[1]-t[1]*nn[0]];
      const v=fd.vel(p),s=Math.hypot(v[0],v[1],v[2]);if(s<smin)smin=s;if(s>smax)smax=s;
      for(let m=0;m<NS;m++){const ph=2*Math.PI*m/NS,c=Math.cos(ph),sn=Math.sin(ph);
        X.push(p[0]+rad*(c*nn[0]+sn*bb[0]));Y.push(p[1]+rad*(c*nn[1]+sn*bb[1]));Z.push(p[2]+rad*(c*nn[2]+sn*bb[2]));}
      sp.push(s);}
    for(let k=0;k<n-1;k++)for(let m=0;m<NS;m++){const m2=(m+1)%NS,i0=base+k*NS;
      faces.push({f:[i0+m,i0+m2,i0+NS+m2,i0+NS+m],s:(sp[sp.length-n+k]+sp[sp.length-n+k+1])/2});}
  });
  const lo=smin,span=(smax-smin)||1,cols=faces.map(q=>cmap((q.s-lo)/span));
  const ax=ensure3(AX());view(ax);ax.sc3.push({t:'fac',X:X,Y:Y,Z:Z,f:faces.map(q=>q.f),cols:cols,mode:'surf',sci:'streamtube',noedge:true});
  ax.crange=[smin,smax];Hooks.fig();return null;};
/* coneplot(X,Y,Z,U,V,W,cx,cy,cz [,scale]) */
F.coneplot=a=>{const fd=field(a,'coneplot'),r=fd.rest;if(r.length<3)throw Error('coneplot: cone positions cx, cy, cz are required.');
  const P=seeds(r,'coneplot'),sc=r[3]&&r[3].d.length===1&&r[3].d[0]>0?r[3].d[0]:1,NS=10;
  const vs=P.map(p=>fd.vel(p)),sp=vs.map(v=>Math.hypot(v[0],v[1],v[2])),mx=NLMXMAX(sp)||1,smin=NLMXMIN(sp);
  const cx=P.map(p=>p[0]),sx=NLMXMAX(cx)-NLMXMIN(cx),sy=NLMXMAX(P.map(p=>p[1]))-NLMXMIN(P.map(p=>p[1])),sz=NLMXMAX(P.map(p=>p[2]))-NLMXMIN(P.map(p=>p[2]));
  const spc=Math.max(sx,sy,sz,fd.cell)/Math.max(2,Math.cbrt(P.length)+1),k=sc*0.9*spc/mx;
  const X=[],Y=[],Z=[],faces=[],cols=[],span=(NLMXMAX(sp)-smin)||1;
  P.forEach((p,i)=>{const v=vs[i],L=sp[i]*k;if(!(L>0))return;const e=v.map(q=>q*k/L),ref=Math.abs(e[2])<0.9?[0,0,1]:[1,0,0];
    let u=[e[1]*ref[2]-e[2]*ref[1],e[2]*ref[0]-e[0]*ref[2],e[0]*ref[1]-e[1]*ref[0]];const ul=Math.hypot(...u)||1;u=u.map(q=>q/ul);
    const w=[e[1]*u[2]-e[2]*u[1],e[2]*u[0]-e[0]*u[2],e[0]*u[1]-e[1]*u[0]],R=0.3*L,b0=X.length;
    X.push(p[0]+e[0]*L);Y.push(p[1]+e[1]*L);Z.push(p[2]+e[2]*L);
    for(let m=0;m<NS;m++){const ph=2*Math.PI*m/NS,c=Math.cos(ph),s=Math.sin(ph);X.push(p[0]+R*(c*u[0]+s*w[0]));Y.push(p[1]+R*(c*u[1]+s*w[1]));Z.push(p[2]+R*(c*u[2]+s*w[2]));}
    const cc=cmap((sp[i]-smin)/span);
    for(let m=0;m<NS;m++){const m2=(m+1)%NS;faces.push([b0,b0+1+m,b0+1+m2]);cols.push(cc);}
    const cb=X.length;X.push(p[0]);Y.push(p[1]);Z.push(p[2]);
    for(let m=0;m<NS;m++){const m2=(m+1)%NS;faces.push([cb,b0+1+m2,b0+1+m]);cols.push(cc);}});
  if(!faces.length)throw Error('coneplot: all vectors at the cone positions are zero.');
  const ax=ensure3(AX());view(ax);ax.sc3.push({t:'fac',X:X,Y:Y,Z:Z,f:faces,cols:cols,mode:'surf',sci:'coneplot',noedge:true});
  ax.crange=[smin,NLMXMAX(sp)];Hooks.fig();return null;};
const FLD='[x,y,z]=meshgrid(-1:0.5:1); u=-y; v=x; w=0*z+0.2;';
if(window.nlTest){[
 [FLD+' c=stream3(x,y,z,u,v,w,0.5,0,-1); p=c{1}; disp(size(p,2)); disp(size(p,1)>5)','T'],
 [FLD+' c=stream3(x,y,z,u,v,w,0.5,0,-1); p=c{1}; r=sqrt(p(:,1).^2+p(:,2).^2); disp(max(r)-min(r)<0.05)','T'],
 [FLD+' c=stream3(x,y,z,u,v,w,[0.5 0.2],[0 0],[-1 -1]); disp(size(c,2))','2.'],
 [FLD+' clf(); streamline(x,y,z,u,v,w,0.5,0,-1); a=gca(); disp(a.children(1).type)','Polyline'],
 [FLD+' clf(); streamtube(x,y,z,u,v,w,0.5,0,-1,0.05); a=gca(); disp(a.children(1).type)','Plot3d'],
 [FLD+' clf(); coneplot(x,y,z,u,v,w,x(:),y(:),z(:)); a=gca(); disp(a.children(1).type)','Plot3d'],
 ['[x,y,z]=meshgrid(1:3); u=-x; disp(size(u)); w=ones(u); disp(size(w))','3.   3.   3.'],
 ['try, streamline(rand(3,3),rand(3,3),rand(3,3),1,1,1); catch, disp(lasterror()); end','3-D arrays'],
 [FLD+' try, streamline(x,y,z,u,v,w,5,5,5); catch, disp(lasterror()); end','inside the volume'],
 [FLD+' try, coneplot(x,y,z,u,v,w,0,0); catch, disp(lasterror()); end','cx, cy, cz'],
].forEach(r=>nlTest('3d-step181',r[0],r[1]));}
addHelp(`cat:3D graphics
stream3|C = stream3(X,Y,Z,U,V,W,sx,sy,sz [,step,maxverts])|Streamlines of a 3-D vector field as a cell array of N-by-3 vertex lists (RK4, both directions from each start point, trilinear interpolation).|[x,y,z]=meshgrid(-1:0.5:1); C=stream3(x,y,z,-y,x,0*z+0.2,0.5,0,-1); size(C{1})
streamline|streamline(X,Y,Z,U,V,W,sx,sy,sz [,step,maxverts])|Draws streamlines of a 3-D vector field from the start points.|[x,y,z]=meshgrid(-1:0.25:1); clf(); streamline(x,y,z,-y,x,0*z+0.2,[0.3 0.6],[0 0],[-1 -1])
streamtube|streamtube(X,Y,Z,U,V,W,sx,sy,sz [,radius])|Tubes around the streamlines, coloured by speed.|[x,y,z]=meshgrid(-1:0.25:1); clf(); streamtube(x,y,z,-y,x,0*z+0.2,0.5,0,-1,0.05)
coneplot|coneplot(X,Y,Z,U,V,W,cx,cy,cz [,scale])|Cones pointing along the field at the given points, coloured by speed.|[x,y,z]=meshgrid(-1:0.5:1); clf(); coneplot(x,y,z,-y,x,0*z+0.2,x(:),y(:),z(:))`);
addDemo('demo_step181_vectorfield.sce',`// Step 181: 3-D vector field - streamline, streamtube, coneplot
[x,y,z] = meshgrid(-1:0.25:1);
u = -y; v = x; w = 0.3*ones(z);
clf();
subplot(1,3,1); streamline(x,y,z,u,v,w,[0.3 0.6 0.9],[0 0 0],[-1 -1 -1]); title("streamline");
subplot(1,3,2); streamtube(x,y,z,u,v,w,[0.3 0.6],[0 0],[-1 -1],0.04); title("streamtube");
[cx,cy,cz] = meshgrid(-1:0.5:1);
subplot(1,3,3); coneplot(x,y,z,u,v,w,cx(:),cy(:),cz(:)); title("coneplot");
`);
addNews('Step 181 – 3D plan 3/20: 3-D vector fields','stream3 (cell of vertex lists), streamline, streamtube (tubes coloured by speed) and coneplot, all with RK4 integration and trilinear interpolation on 3-D meshgrid data. See demo_step181_vectorfield.sce.');
}catch(err){console.error('step181 patch',err);}
})();

