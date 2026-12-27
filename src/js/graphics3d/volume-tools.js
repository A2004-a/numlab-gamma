/* ===== Step 186 (3D plan III, step 2/20): volume tools – isocaps, isocolors, smooth3, reducepatch ===== */
(function(){
try{
const num=v=>!!v&&!isStr(v)&&!v.fn&&!v.ct&&!!v.d;
const isTxt=v=>!!v&&isStr(v);
function vol(v,nm){if(!num(v)||!v.dims||v.dims.length!==3)throw Error(nm+': the volume data must be a 3-D array, e.g. from [X,Y,Z]=meshgrid(...).');
  const ny=v.dims[0],nx=v.dims[1],nz=v.dims[2],C=v.c;return{ny,nx,nz,at:(i,j,k)=>v.d[i*C+(j+nx*k)]};}
function axes(n,V,nm){
  if(!n.length)return{x:Array.from({length:V.nx},(_,i)=>i+1),y:Array.from({length:V.ny},(_,i)=>i+1),z:Array.from({length:V.nz},(_,i)=>i+1)};
  const[X,Y,Z]=n,gx=X.dims?vol(X,nm):null,gy=Y.dims?vol(Y,nm):null,gz=Z.dims?vol(Z,nm):null;
  const x=gx?Array.from({length:V.nx},(_,j)=>gx.at(0,j,0)):X.d.slice(),y=gy?Array.from({length:V.ny},(_,i)=>gy.at(i,0,0)):Y.d.slice(),z=gz?Array.from({length:V.nz},(_,k)=>gz.at(0,0,k)):Z.d.slice();
  if(x.length!==V.nx||y.length!==V.ny||z.length!==V.nz)throw Error(nm+': X, Y, Z do not match the size of V ('+V.ny+'-by-'+V.nx+'-by-'+V.nz+').');
  return{x,y,z};}
const fvStruct=(Fm,Vm)=>({ct:'struct',names:['faces','vertices'],items:[Fm,Vm],r:1,c:1,d:[null]});
const fvOf=(s,nm)=>{const fi=s.names.indexOf('faces'),vi=s.names.indexOf('vertices');if(fi<0||vi<0)throw Error(nm+': the struct needs the fields faces and vertices.');return[s.items[fi],s.items[vi]];};
const loc=(v,t)=>{const n=v.length;if(n<2)return 0;if(t<=v[0])return 0;if(t>=v[n-1])return n-1;let lo=0,hi=n-1;while(hi-lo>1){const m=(lo+hi)>>1;if(v[m]<=t)lo=m;else hi=m;}return lo+(t-v[lo])/(v[hi]-v[lo]);};
const sample=(V,A)=>(x,y,z)=>{const fj=loc(A.x,x),fi=loc(A.y,y),fk=loc(A.z,z);
  const j=Math.min(V.nx-2,Math.floor(fj)),i=Math.min(V.ny-2,Math.floor(fi)),k=Math.min(V.nz-2,Math.floor(fk)),u=fj-j,v=fi-i,w=fk-k;let s=0;
  for(let c=0;c<8;c++){const dx=c&1,dy=(c>>1)&1,dz=(c>>2)&1;s+=V.at(i+dy,j+dx,k+dz)*(dx?u:1-u)*(dy?v:1-v)*(dz?w:1-w);}return s;};

/* ---- smooth3: box / gaussian filter, zero padded like MATLAB ---- */
FM.smooth3=(a,nout)=>{
  const V0=a[0];const V=vol(V0,'smooth3');let kind='box',sz=[3,3,3],sg=0.65;
  for(let q=1;q<a.length;q++){const v=a[q];if(isTxt(v)){const s=v.str.toLowerCase();if(s==='box'||s==='gaussian')kind=s;else throw Error('smooth3: the filter must be \"box\" or \"gaussian\"');}
    else if(num(v)&&q<=2){if(v.d.length===1)sz=[v.d[0],v.d[0],v.d[0]];else if(v.d.length===3)sz=v.d.slice();else throw Error('smooth3: size must be a scalar or [sx sy sz]');}
    else if(num(v))sg=v.d[0];}
  sz.forEach(s=>{if(!(s>=1)||Math.round(s)!==s||s%2===0)throw Error('smooth3: the filter size must be odd positive integers');});
  const taps=(n)=>{const h=(n-1)/2,w=[];for(let t=-h;t<=h;t++)w.push(kind==='box'?1:Math.exp(-t*t/(2*sg*sg)));const s=w.reduce((p,q)=>p+q,0);return w.map(q=>q/s);};
  const wx=taps(sz[0]),wy=taps(sz[1]),wz=taps(sz[2]);
  let d=V0.d.slice();const C=V0.c,nx=V.nx,ny=V.ny,nz=V.nz,idx=(i,j,k)=>i*C+(j+nx*k);
  const pass=(src,w,axis)=>{const out=new Array(src.length).fill(0),h=(w.length-1)/2;
    for(let i=0;i<ny;i++)for(let j=0;j<nx;j++)for(let k=0;k<nz;k++){let s=0;
      for(let t=-h;t<=h;t++){const ii=axis===0?i+t:i,jj=axis===1?j+t:j,kk=axis===2?k+t:k;
        if(ii<0||ii>=ny||jj<0||jj>=nx||kk<0||kk>=nz)continue;s+=w[t+h]*src[idx(ii,jj,kk)];}
      out[idx(i,j,k)]=s;}return out;};
  d=pass(pass(pass(d,wy,0),wx,1),wz,2);
  const o=M(V0.r,V0.c,d);o.dims=V0.dims.slice();return[o];};
F.smooth3=a=>FM.smooth3(a,1)[0];

/* ---- isocaps ---- */
const FACES={xmin:[1,0],xmax:[1,1],ymin:[0,0],ymax:[0,1],zmin:[2,0],zmax:[2,1]};
function caps(V,A,level,which,below){
  const P=[],T=[],key=new Map(),dimN=[V.ny,V.nx,V.nz]; /* index axes: 0=i(y) 1=j(x) 2=k(z) */
  const pid=(p)=>{const k=p[0].toPrecision(12)+'|'+p[1].toPrecision(12)+'|'+p[2].toPrecision(12);let id=key.get(k);if(id===undefined){id=P.length;P.push(p);key.set(k,id);}return id;};
  const names=which==='all'?Object.keys(FACES):[which];
  for(const nm of names){
    const f=FACES[nm];if(!f)throw Error('isocaps: plane must be \"all\", \"xmin\", \"xmax\", \"ymin\", \"ymax\", \"zmin\" or \"zmax\"');
    const fixAxisIdx=f[0]===1?1:f[0]===0?0:2; /* x<->j, y<->i, z<->k */
    const fixed=f[1]?dimN[fixAxisIdx]-1:0,others=[0,1,2].filter(q=>q!==fixAxisIdx);
    const out=[0,0,0];out[f[0]===1?0:f[0]===0?1:2]=f[1]?1:-1; /* outward normal in (x,y,z) */
    const ci=(u,v)=>{const idx=[0,0,0];idx[fixAxisIdx]=fixed;idx[others[0]]=u;idx[others[1]]=v;
      const i=idx[0],j=idx[1],k=idx[2];return{p:[A.x[j],A.y[i],A.z[k]],s:(V.at(i,j,k)-level)*(below?-1:1)};};
    for(let u=0;u<dimN[others[0]]-1;u++)for(let v=0;v<dimN[others[1]]-1;v++){
      const q=[ci(u,v),ci(u+1,v),ci(u+1,v+1),ci(u,v+1)];if(q.some(c=>!isFinite(c.s)))continue;
      for(const tr of[[0,1,2],[0,2,3]]){
        const poly=[];const c=tr.map(m=>q[m]);
        for(let m=0;m<3;m++){const p=c[m],n=c[(m+1)%3];
          if(p.s>=0)poly.push(p.p);
          if((p.s>=0)!==(n.s>=0)){const t=p.s/(p.s-n.s);poly.push([p.p[0]+t*(n.p[0]-p.p[0]),p.p[1]+t*(n.p[1]-p.p[1]),p.p[2]+t*(n.p[2]-p.p[2])]);}}
        if(poly.length<3)continue;
        const ids=poly.map(pid);
        for(let m=1;m<ids.length-1;m++){const a=ids[0],b=ids[m],d=ids[m+1];if(a===b||b===d||a===d)continue;
          const u1=[P[b][0]-P[a][0],P[b][1]-P[a][1],P[b][2]-P[a][2]],w1=[P[d][0]-P[a][0],P[d][1]-P[a][1],P[d][2]-P[a][2]];
          const nr=[u1[1]*w1[2]-u1[2]*w1[1],u1[2]*w1[0]-u1[0]*w1[2],u1[0]*w1[1]-u1[1]*w1[0]];
          T.push(nr[0]*out[0]+nr[1]*out[1]+nr[2]*out[2]<0?[a,d,b]:[a,b,d]);}}}}
  return{P,T};}
FM.isocaps=(a,nout)=>{
  const n=a.filter(num),t=a.filter(isTxt).map(s=>s.str.toLowerCase());let V,A,level;
  if(n.length===2){V=vol(n[0],'isocaps');A=axes([],V,'isocaps');level=n[1];}
  else if(n.length===5){V=vol(n[3],'isocaps');A=axes(n.slice(0,3),V,'isocaps');level=n[4];}
  else throw Error('usage: isocaps(V, isovalue [,which]) or isocaps(X, Y, Z, V, isovalue [,which])');
  if(level.d.length!==1||!isFinite(level.d[0]))throw Error('isocaps: the isovalue must be one finite number.');
  const below=t.includes('below'),which=t.find(s=>s!=='below'&&s!=='above')||'all';
  const r=caps(V,A,level.d[0],which,below);
  const Fm=M(r.T.length,3,[].concat(...r.T.map(q=>q.map(z=>z+1)))),Vm=M(r.P.length,3,[].concat(...r.P));
  return nout>=2?[Fm,Vm]:[fvStruct(Fm,Vm)];};
F.isocaps=a=>FM.isocaps(a,1)[0];

/* ---- isocolors: colour data sampled at vertices ---- */
F.isocolors=a=>{
  const n=a.filter(x=>num(x)||(x&&x.ct==='struct'));let P=n[n.length-1];
  if(P&&P.ct==='struct')P=fvOf(P,'isocolors')[1];
  const d=n.slice(0,-1).filter(num);
  let X=[],cs;
  if(d.length===1||d.length===3)cs=d;else if(d.length===4||d.length===6){X=d.slice(0,3);cs=d.slice(3);}else throw Error('usage: isocolors(X, Y, Z, C, vertices) or isocolors(X, Y, Z, R, G, B, vertices); X, Y, Z are optional');
  if(!num(P)||P.c!==3)throw Error('isocolors: vertices must be an N-by-3 matrix.');
  const out=new Array(P.r*cs.length);
  cs.forEach((C,c)=>{const V=vol(C,'isocolors'),A=axes(X,V,'isocolors'),f=sample(V,A);
    for(let r=0;r<P.r;r++)out[r*cs.length+c]=f(P.d[r*3],P.d[r*3+1],P.d[r*3+2]);});
  return M(P.r,cs.length,out);};

/* ---- reducepatch: greedy shortest-edge collapse ---- */
FM.reducepatch=(a,nout)=>{
  let Fm,Vm,r;
  if(a[0]&&a[0].ct==='struct'){[Fm,Vm]=fvOf(a[0],'reducepatch');r=a[1];}
  else if(a.length>=3){Fm=a[0];Vm=a[1];r=a[2];}
  else throw Error('usage: reducepatch(fv, r) or [nf,nv] = reducepatch(f, v, r)');
  if(!num(Fm)||Fm.c<3||!num(Vm)||Vm.c!==3)throw Error('reducepatch: faces must be N-by-3 and vertices N-by-3.');
  if(!num(r)||r.d.length!==1||!(r.d[0]>0))throw Error('reducepatch: r must be a positive number (a fraction below 1, or a face count)');
  const nF=Fm.r,target=Math.max(1,Math.round(r.d[0]<1?nF*r.d[0]:Math.min(nF,r.d[0])));
  let F2=[];for(let i=0;i<nF;i++)F2.push([Fm.d[i*Fm.c]-1,Fm.d[i*Fm.c+1]-1,Fm.d[i*Fm.c+2]-1]);
  const P=[];for(let i=0;i<Vm.r;i++)P.push([Vm.d[i*3],Vm.d[i*3+1],Vm.d[i*3+2]]);
  const rep=P.map((_,i)=>i),root=i=>{while(rep[i]!==i){rep[i]=rep[rep[i]];i=rep[i];}return i;};
  let guard=0;
  while(F2.length>target&&guard++<60){
    const E=new Map();
    F2.forEach(f=>{for(let m=0;m<3;m++){const p=f[m],q=f[(m+1)%3],k=p<q?p*1e7+q:q*1e7+p;if(!E.has(k))E.set(k,[Math.min(p,q),Math.max(p,q)]);}});
    const L=[...E.values()].map(e=>[Math.hypot(P[e[0]][0]-P[e[1]][0],P[e[0]][1]-P[e[1]][1],P[e[0]][2]-P[e[1]][2]),e[0],e[1]]).sort((x,y)=>x[0]-y[0]);
    const used=new Set();let removed=0,need=F2.length-target;
    for(const[,p,q]of L){if(removed>=need)break;if(used.has(p)||used.has(q))continue;
      used.add(p);used.add(q);
      P[p]=[(P[p][0]+P[q][0])/2,(P[p][1]+P[q][1])/2,(P[p][2]+P[q][2])/2];rep[q]=p;removed+=2;}
    if(!used.size)break;
    F2=F2.map(f=>f.map(root)).filter(f=>f[0]!==f[1]&&f[1]!==f[2]&&f[0]!==f[2]);
  }
  const map=new Map(),V2=[];
  const F3=F2.map(f=>f.map(v=>{let id=map.get(v);if(id===undefined){id=V2.length;V2.push(P[v]);map.set(v,id);}return id+1;}));
  const nf=M(F3.length,3,[].concat(...F3)),nv=M(V2.length,3,[].concat(...V2));
  return nout>=2?[nf,nv]:[fvStruct(nf,nv)];};
F.reducepatch=a=>FM.reducepatch(a,1)[0];

addHelp(`cat:3D volume tools
smooth3|W = smooth3(V [,\"box\"|\"gaussian\" [,size [,sigma]]])|Smooths 3-D data with a separable box (default size 3) or Gaussian filter. Edges are zero padded like MATLAB.|[x,y,z]=meshgrid(-2:.5:2); v=smooth3(x.^2+y.^2+z.^2); disp(size(v))
isocaps|fv = isocaps(X,Y,Z,V,isovalue [,which]) / [f,v] = isocaps(...)|Triangles that close an isosurface where the volume touches its boundary. which = \"all\" (default), \"xmin\", \"xmax\", \"ymin\", \"ymax\", \"zmin\", \"zmax\"; add \"below\" to cap the region below the isovalue.|[x,y,z]=meshgrid(-2:.5:2); v=x.^2+y.^2+z.^2; fv=isocaps(x,y,z,v,2); patch(fv)
isocolors|c = isocolors(X,Y,Z,C,vertices) / isocolors(C,vertices) / isocolors(X,Y,Z,R,G,B,vertices)|Samples colour data C at isosurface vertices; gives N-by-1 (or N-by-3 for R,G,B). vertices can also be the isosurface struct.|[x,y,z]=meshgrid(-2:.5:2); v=x.^2+y.^2+z.^2; fv=isosurface(x,y,z,v,2); c=isocolors(x,y,z,z,fv); disp(size(c))
reducepatch|nfv = reducepatch(fv, r) / [nf,nv] = reducepatch(f,v,r)|Reduces the number of faces: r < 1 keeps that fraction, r >= 1 is a target face count. Uses shortest-edge collapse.|[x,y,z]=meshgrid(-2:.25:2); fv=isosurface(x,y,z,x.^2+y.^2+z.^2,2); nfv=reducepatch(fv,0.25); patch(nfv)
`);
if(window.nlTest){[
 ['[x,y,z]=meshgrid(1:3); v=x*0+1; s=smooth3(v); disp(sum(s(:)))','12.70'],
 ['[x,y,z]=meshgrid(1:5); v=x*0+1; s=smooth3(v,\"box\",1); disp(sum(s(:)))','125'],
 ['[x,y,z]=meshgrid(1:4); s=smooth3(x+y+z,\"gaussian\"); disp(size(s))','4.'],
 ['[x,y,z]=meshgrid(1:3); try, smooth3(x,\"box\",2); catch, disp(lasterror()); end','odd'],
 ['[x,y,z]=meshgrid(-2:.5:2); [f,v]=isocaps(x,y,z,x,0); a=v(f(:,2),:)-v(f(:,1),:); b=v(f(:,3),:)-v(f(:,1),:); disp(0.5*sum(sqrt((a(:,2).*b(:,3)-a(:,3).*b(:,2)).^2+(a(:,3).*b(:,1)-a(:,1).*b(:,3)).^2+(a(:,1).*b(:,2)-a(:,2).*b(:,1)).^2)))','48'],
 ['[x,y,z]=meshgrid(-2:.5:2); [f,v]=isocaps(x,y,z,x,0,\"xmax\"); disp(size(f,1))','128'],
 ['[x,y,z]=meshgrid(-2:.5:2); [f,v]=isocaps(x,y,z,x,0,\"xmin\"); disp(size(f,1))','0'],
 ['[x,y,z]=meshgrid(-2:.5:2); [f,v]=isocaps(x,y,z,x,0,\"xmin\",\"below\"); disp(size(f,1))','128'],
 ['[x,y,z]=meshgrid(-2:.5:2); fv=isocaps(x,y,z,x.^2+y.^2+z.^2,2); clf(); patch(fv); disp(1)','1'],
 ['[x,y,z]=meshgrid(-2:.5:2); try, isocaps(x,y,z,x,0,\"bad\"); catch, disp(lasterror()); end','plane must be'],
 ['[x,y,z]=meshgrid(-2:.5:2); fv=isosurface(x,y,z,x.^2+y.^2+z.^2,2); c=isocolors(x,y,z,z,fv); disp(size(c))','1.'],
 ['[x,y,z]=meshgrid(0:2); c=isocolors(x,y,z,x+2*y,[0.5 1.5 0]); disp(c)','3.5'],
 ['[x,y,z]=meshgrid(0:2); c=isocolors(x,y,z,x,y,z,[0.5 1.5 0.25]); disp(size(c))','3.'],
 ['[x,y,z]=meshgrid(-2:.25:2); [f,v]=isosurface(x,y,z,x.^2+y.^2+z.^2,2); [f2,v2]=reducepatch(f,v,0.25); disp(size(f2,1)<=ceil(size(f,1)*0.27))','T'],
 ['[x,y,z]=meshgrid(-2:.25:2); fv=isosurface(x,y,z,x.^2+y.^2+z.^2,2); n=reducepatch(fv,300); disp(size(n.faces,1)<=330)','T'],
 ['[x,y,z]=meshgrid(-2:.25:2); [f,v]=isosurface(x,y,z,x.^2+y.^2+z.^2,2); [f2,v2]=reducepatch(f,v,0.5); disp(max(f2(:))<=size(v2,1))','T'],
 ['[x,y,z]=meshgrid(-2:.25:2); fv=isosurface(x,y,z,x.^2+y.^2+z.^2,2); n=reducepatch(fv,0.3); clf(); patch(n); disp(1)','1'],
 ['try, reducepatch(1,2); catch, disp(lasterror()); end','usage'],
].forEach(r=>nlTest('3d-plan3-step2',r[0],r[1]));}
addDemo('demo_step186_volume_tools.sce',`// Step 186: volume tools
[x,y,z]=meshgrid(-2:.25:2);
v=smooth3(x.^2+y.^2+z.^2-0.5*x.*y);
fv=isosurface(x,y,z,v,2);
fv=reducepatch(fv,0.5);
c=isocolors(x,y,z,z,fv);
clf(); patch(fv); view(3);
`);
addNews('Step 186 – 3D plan III 2/20: volume tools','smooth3 (box / gaussian), isocaps (closing faces of an isosurface, any boundary plane, above / below), isocolors (colour values at vertices, scalar or RGB) and reducepatch (fewer faces by edge collapse). See demo_step186_volume_tools.sce.');
}catch(err){console.error('step186 patch',err);}
})();


