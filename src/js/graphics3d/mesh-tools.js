/* ===== Step 197 (3D plan V, step 13/20): mesh generators and patch tools – surf2patch, patchnormals, shrinkfaces, 3-D convhull / convhulln (with volume), tetramesh, triplot, revolve, icosphere ===== */
(function(){
try{
const num=v=>!!v&&!isStr(v)&&!v.fn&&!v.ct&&!!v.d;
const mkS=(names,items)=>({ct:'struct',names:names,items:items,r:1,c:1,d:[NaN]});
const fvOf=(a,who)=>{
  if(a.length&&a[0]&&a[0].ct==='struct'&&a[0].names){const s=a[0],fi=s.names.indexOf('faces'),vi=s.names.indexOf('vertices');
    if(fi<0||vi<0)throw Error(who+': the struct needs the fields faces and vertices.');return{F:s.items[fi],V:s.items[vi],rest:a.slice(1),st:true};}
  if(a.length>=2&&num(a[0])&&num(a[1]))return{F:a[0],V:a[1],rest:a.slice(2),st:false};
  throw Error(who+': give a struct with faces and vertices, or the faces matrix and the vertices matrix.');};
const checkFV=(Fm,Vm,who)=>{
  if(!num(Fm)||!num(Vm))throw Error(who+': faces and vertices must be numeric matrices.');
  if(Vm.c!==3)throw Error(who+': the vertices need 3 columns (x, y, z).');
  if(Fm.c<3)throw Error(who+': each face needs at least 3 vertices.');
  for(let k=0;k<Fm.d.length;k++){const q=Fm.d[k];if(!(q>=1&&q<=Vm.r&&Math.floor(q)===q))throw Error(who+': a face refers to vertex '+q+', but there are only '+Vm.r+' vertices.');}};
/* ------------------------------------------------------------------ surf2patch */
const s2p=(a,nout)=>{
  const tri=a.some(v=>isStr(v)&&v.str.toLowerCase()==='triangles');
  a.forEach(v=>{if(isStr(v)&&v.str.toLowerCase()!=='triangles')throw Error('surf2patch: unknown option \"'+v.str+'\" (use \"triangles\").');});
  const n=a.filter(num);let X,Y,Z,C;
  if(n.length===1){Z=n[0];}else if(n.length===2){Z=n[0];C=n[1];}
  else if(n.length===3||n.length===4){X=n[0];Y=n[1];Z=n[2];C=n[3];}
  else throw Error('surf2patch: usage [f,v,c] = surf2patch(X, Y, Z [, C] [, \"triangles\"])');
  const r=Z.r,c=Z.c;if(r<2||c<2)throw Error('surf2patch: the surface needs at least 2 rows and 2 columns.');
  const same=m=>m.r===r&&m.c===c;
  if((X&&!same(X))||(Y&&!same(Y)))throw Error('surf2patch: X, Y and Z must be matrices of the same size.');
  if(C&&!same(C))throw Error('surf2patch: C must be the same size as Z.');
  const V=[],Cd=[];
  for(let j=0;j<c;j++)for(let i=0;i<r;i++){const k=i*c+j;V.push(X?X.d[k]:j+1,Y?Y.d[k]:i+1,Z.d[k]);Cd.push(C?C.d[k]:Z.d[k]);}
  const Fd=[],id=(i,j)=>j*r+i+1;let nf=0;
  for(let j=0;j<c-1;j++)for(let i=0;i<r-1;i++){const q=[id(i,j),id(i+1,j),id(i+1,j+1),id(i,j+1)];
    if(tri){Fd.push(q[0],q[1],q[2],q[0],q[2],q[3]);nf+=2;}else{Fd.push(...q);nf++;}}
  const Fm=M(nf,tri?3:4,tri?Fd:Fd);
  if(tri){const T=[];for(let k=0;k<nf;k++)T.push(Fd[k*3],Fd[k*3+1],Fd[k*3+2]);Fm.d=T;}
  const Vm=M(r*c,3,V),Cm=M(r*c,1,Cd);
  return nout>=2?[Fm,Vm,Cm]:[mkS(['faces','vertices','facevertexcdata'],[Fm,Vm,Cm])];};
FM.surf2patch=(a,nout)=>s2p(a,nout);F.surf2patch=a=>s2p(a,1)[0];
/* ------------------------------------------------------------------ patchnormals */
F.patchnormals=a=>{
  const o=fvOf(a,'patchnormals');checkFV(o.F,o.V,'patchnormals');
  const Fm=o.F,V=o.V.d,N=new Array(V.length).fill(0),k=Fm.c;
  for(let i=0;i<Fm.r;i++){
    const ix=[];for(let q=0;q<k;q++)ix.push(Fm.d[i*k+q]-1);
    let nx=0,ny=0,nz=0;
    for(let q=0;q<k;q++){const p=ix[q]*3,s=ix[(q+1)%k]*3;
      nx+=(V[p+1]-V[s+1])*(V[p+2]+V[s+2]);ny+=(V[p+2]-V[s+2])*(V[p]+V[s]);nz+=(V[p]-V[s])*(V[p+1]+V[s+1]);}
    ix.forEach(j=>{N[j*3]+=nx;N[j*3+1]+=ny;N[j*3+2]+=nz;});}
  for(let j=0;j<o.V.r;j++){const l=Math.hypot(N[j*3],N[j*3+1],N[j*3+2]);if(l>0){N[j*3]/=l;N[j*3+1]/=l;N[j*3+2]/=l;}}
  return M(o.V.r,3,N);};
/* ------------------------------------------------------------------ shrinkfaces */
const shrink=(a,nout)=>{
  const o=fvOf(a,'shrinkfaces');checkFV(o.F,o.V,'shrinkfaces');
  const sf=o.rest[0];if(!num(sf)||sf.d.length!==1||!(sf.d[0]>0&&sf.d[0]<=1))throw Error('shrinkfaces: the shrink factor must be a number between 0 and 1.');
  const s=sf.d[0],Fm=o.F,V=o.V.d,k=Fm.c,NV=[],NF=[];
  for(let i=0;i<Fm.r;i++){
    const ix=[];for(let q=0;q<k;q++)ix.push(Fm.d[i*k+q]-1);
    const cx=ix.reduce((t,j)=>t+V[j*3],0)/k,cy=ix.reduce((t,j)=>t+V[j*3+1],0)/k,cz=ix.reduce((t,j)=>t+V[j*3+2],0)/k;
    ix.forEach(j=>{NV.push(cx+s*(V[j*3]-cx),cy+s*(V[j*3+1]-cy),cz+s*(V[j*3+2]-cz));NF.push(NV.length/3);});}
  const nf=M(Fm.r,k,NF),nv=M(NV.length/3,3,NV);
  if(o.st)return[mkS(['faces','vertices'],[nf,nv])];
  return nout>=2?[nf,nv]:[mkS(['faces','vertices'],[nf,nv])];};
FM.shrinkfaces=(a,nout)=>shrink(a,nout);F.shrinkfaces=a=>shrink(a,1)[0];
/* ------------------------------------------------------------------ 3-D convex hull */
const hull3=(P,who)=>{
  const n=P.length;if(n<4)throw Error(who+': at least 4 points are needed for a 3-D hull.');
  let sc=0;P.forEach(p=>{sc=Math.max(sc,Math.abs(p[0]),Math.abs(p[1]),Math.abs(p[2]));});
  if(!isFinite(sc))throw Error(who+': the points must be finite.');
  const eps=1e-10*(sc||1);
  const sub=(p,q)=>[p[0]-q[0],p[1]-q[1],p[2]-q[2]],cr=(p,q)=>[p[1]*q[2]-p[2]*q[1],p[2]*q[0]-p[0]*q[2],p[0]*q[1]-p[1]*q[0]],dot=(p,q)=>p[0]*q[0]+p[1]*q[1]+p[2]*q[2],len=p=>Math.hypot(p[0],p[1],p[2]);
  let i0=0;for(let i=1;i<n;i++)if(P[i][0]<P[i0][0])i0=i;
  let i1=-1,b=eps;for(let i=0;i<n;i++){const d=len(sub(P[i],P[i0]));if(d>b){b=d;i1=i;}}
  const bad=()=>{throw Error(who+': the points are coplanar or collinear – there is no 3-D hull.');};
  if(i1<0)bad();
  let i2=-1;b=eps*sc;for(let i=0;i<n;i++){const d=len(cr(sub(P[i1],P[i0]),sub(P[i],P[i0])));if(d>b){b=d;i2=i;}}
  if(i2<0)bad();
  let i3=-1;b=eps*sc*sc;const n0=cr(sub(P[i1],P[i0]),sub(P[i2],P[i0]));for(let i=0;i<n;i++){const d=Math.abs(dot(n0,sub(P[i],P[i0])));if(d>b){b=d;i3=i;}}
  if(i3<0)bad();
  const S=[i0,i1,i2,i3],C=[0,1,2].map(d=>(P[i0][d]+P[i1][d]+P[i2][d]+P[i3][d])/4);
  const mkF=(a,b2,c)=>{let v=[a,b2,c],nn=cr(sub(P[b2],P[a]),sub(P[c],P[a])),l=len(nn);
    if(dot(nn,sub(C,P[a]))>0){v=[a,c,b2];nn=nn.map(x=>-x);}
    return{v:v,n:l>0?nn.map(x=>x/l):[0,0,0],a:P[a]};};
  let faces=[mkF(i0,i1,i2),mkF(i0,i1,i3),mkF(i0,i2,i3),mkF(i1,i2,i3)];
  for(let i=0;i<n;i++){
    if(S.indexOf(i)>=0)continue;
    const vis=new Set();faces.forEach((f,k)=>{if(dot(f.n,sub(P[i],f.a))>eps)vis.add(k);});
    if(!vis.size)continue;
    const E=new Set();vis.forEach(k=>{const v=faces[k].v;for(let q=0;q<3;q++)E.add(v[q]+','+v[(q+1)%3]);});
    const nw=[];vis.forEach(k=>{const v=faces[k].v;for(let q=0;q<3;q++){const a=v[q],b2=v[(q+1)%3];if(!E.has(b2+','+a)){const nn=cr(sub(P[b2],P[a]),sub(P[i],P[a])),l=len(nn);if(l>1e-14)nw.push({v:[a,b2,i],n:nn.map(x=>x/l),a:P[a]});}}});
    faces=faces.filter((f,k)=>!vis.has(k)).concat(nw);}
  let vol=0;faces.forEach(f=>{const p=sub(P[f.v[0]],C),q=sub(P[f.v[1]],C),r=sub(P[f.v[2]],C);vol+=dot(p,cr(q,r))/6;});
  return{faces:faces.map(f=>f.v),vol:Math.abs(vol)};};
const pts3=a=>{
  const n=a.filter(num);
  if(n.length===3&&n.every(v=>v.d.length===n[0].d.length)){const L=n[0].d.length,P=[];for(let i=0;i<L;i++)P.push([n[0].d[i],n[1].d[i],n[2].d[i]]);return P;}
  if(n.length===1&&n[0].c===3){const P=[];for(let i=0;i<n[0].r;i++)P.push([n[0].d[i*3],n[0].d[i*3+1],n[0].d[i*3+2]]);return P;}
  return null;};
const hullOut=(h,nout)=>{const d=[];h.faces.forEach(f=>d.push(f[0]+1,f[1]+1,f[2]+1));const K=M(h.faces.length,3,d);return nout>=2?[K,M(1,1,[h.vol])]:[K];};
const och=F.convhull;
F.convhull=a=>{const P=pts3(a);if(!P)return och(a);return hullOut(hull3(P,'convhull'),1)[0];};
FM.convhull=(a,nout)=>{const P=pts3(a);
  if(P)return hullOut(hull3(P,'convhull'),nout);
  const idx=och(a);if(nout<2)return[idx];
  const n=a.filter(num),x=n[0].d,y=n[1]?n[1].d:null;let A=0;
  if(y){for(let k=0;k<idx.d.length;k++){const p=idx.d[k]-1,q=idx.d[(k+1)%idx.d.length]-1;A+=x[p]*y[q]-x[q]*y[p];}}
  return[idx,M(1,1,[Math.abs(A)/2])];};
const hulln=(a,nout)=>{const n=a.filter(num);
  if(n.length!==1||(n[0].c!==2&&n[0].c!==3))throw Error('convhulln: usage K = convhulln(P) with P an n-by-2 or n-by-3 matrix of points.');
  if(n[0].c===3)return hullOut(hull3(pts3(a),'convhulln'),nout);
  const P=n[0],x=[],y=[];for(let i=0;i<P.r;i++){x.push(P.d[i*2]);y.push(P.d[i*2+1]);}
  const idx=och([M(P.r,1,x),M(P.r,1,y)]),L=idx.d.length,E=[];for(let k=0;k<L;k++)E.push(idx.d[k],idx.d[(k+1)%L]);
  return[M(L,2,E)].concat(nout>=2?[M(1,1,[0])]:[]);};
FM.convhulln=hulln;F.convhulln=a=>hulln(a,1)[0];
/* ------------------------------------------------------------------ tetramesh, triplot */
F.tetramesh=a=>{
  const n=a.filter(num);if(n.length<2)throw Error('tetramesh: usage tetramesh(T, X [, c]) – T is m-by-4 (one tetrahedron per row), X is n-by-3.');
  const T=n[0],X=n[1],c=n[2];
  if(T.c!==4)throw Error('tetramesh: T must have 4 columns (one tetrahedron per row).');
  if(X.c!==3)throw Error('tetramesh: X must have 3 columns (x, y, z).');
  for(let k=0;k<T.d.length;k++){const q=T.d[k];if(!(q>=1&&q<=X.r&&Math.floor(q)===q))throw Error('tetramesh: T refers to point '+q+', but there are only '+X.r+' points.');}
  if(c&&c.d.length!==T.r)throw Error('tetramesh: c must have one value per tetrahedron ('+T.r+').');
  const fd=[],cd=[];
  for(let i=0;i<T.r;i++){const t=[0,1,2,3].map(k=>T.d[i*4+k]);
    [[0,1,2],[0,1,3],[0,2,3],[1,2,3]].forEach(f=>{fd.push(t[f[0]],t[f[1]],t[f[2]]);cd.push(c?c.d[i]:i+1);});}
  return F.patch([STR('Faces'),M(fd.length/3,3,fd),STR('Vertices'),X,STR('FaceVertexCData'),M(cd.length,1,cd),STR('FaceColor'),STR('flat')]);};
F.triplot=a=>{
  const n=a.filter(num),s=a.find(isStr);
  if(n.length!==3)throw Error('triplot: usage triplot(T, x, y [, \"style\"]) – T is m-by-3 with 1-based indices.');
  const T=n[0],x=n[1].d,y=n[2].d;
  if(T.c!==3)throw Error('triplot: T must have 3 columns (one triangle per row).');
  if(x.length!==y.length)throw Error('triplot: x and y must have the same number of points.');
  for(let k=0;k<T.d.length;k++){const q=T.d[k];if(!(q>=1&&q<=x.length&&Math.floor(q)===q))throw Error('triplot: T refers to point '+q+', but there are only '+x.length+' points.');}
  const X=[],Y=[];
  for(let i=0;i<T.r;i++){const t=[0,1,2].map(k=>T.d[i*3+k]-1);X.push(x[t[0]],x[t[1]],x[t[2]],x[t[0]],NaN);Y.push(y[t[0]],y[t[1]],y[t[2]],y[t[0]],NaN);}
  F.plot([M(1,X.length,X),M(1,Y.length,Y),STR(s?s.str:'b-')]);return null;};
/* ------------------------------------------------------------------ revolve, icosphere */
const rev=a=>{
  const n=a.filter(num);if(n.length<2||n.length>4)throw Error('revolve: usage [X,Y,Z] = revolve(r, z [, n [, angle]]) – r and z describe the profile, n the number of steps (default 30), angle in radians (default 2*pi).');
  const r=n[0].d,z=n[1].d,m=r.length;
  if(z.length!==m||m<2)throw Error('revolve: r and z must have the same number of points (at least 2).');
  if(!r.every(v=>isFinite(v)&&v>=0)||!z.every(isFinite))throw Error('revolve: the radii must be finite and non-negative.');
  const cnt=n[2]?n[2].d[0]:30,ang=n[3]?n[3].d[0]:2*Math.PI;
  if(!(cnt>=3&&cnt<=500&&Math.floor(cnt)===cnt))throw Error('revolve: n must be a whole number between 3 and 500.');
  if(!(ang>0&&ang<=2*Math.PI+1e-9))throw Error('revolve: the angle must be between 0 and 2*pi.');
  const X=[],Y=[],Z=[];
  for(let i=0;i<m;i++)for(let j=0;j<=cnt;j++){const th=ang*j/cnt;X.push(r[i]*Math.cos(th));Y.push(r[i]*Math.sin(th));Z.push(z[i]);}
  return[M(m,cnt+1,X),M(m,cnt+1,Y),M(m,cnt+1,Z)];};
FM.revolve=(a,nout)=>{const o=rev(a);if(nout>=1)return o;F.surf(o);return[];};
F.revolve=a=>{F.surf(rev(a));return null;};
const ico=lv=>{
  const t=(1+Math.sqrt(5))/2,nz=p=>{const l=Math.hypot(p[0],p[1],p[2]);return[p[0]/l,p[1]/l,p[2]/l];};
  let V=[[-1,t,0],[1,t,0],[-1,-t,0],[1,-t,0],[0,-1,t],[0,1,t],[0,-1,-t],[0,1,-t],[t,0,-1],[t,0,1],[-t,0,-1],[-t,0,1]].map(nz);
  let Fc=[[0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],[1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],[3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],[4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]];
  for(let s=0;s<lv;s++){const cache=new Map(),mid=(i,j)=>{const k=i<j?i+','+j:j+','+i;if(cache.has(k))return cache.get(k);
      const p=nz([(V[i][0]+V[j][0])/2,(V[i][1]+V[j][1])/2,(V[i][2]+V[j][2])/2]);V.push(p);cache.set(k,V.length-1);return V.length-1;};
    const nf=[];Fc.forEach(f=>{const a=mid(f[0],f[1]),b=mid(f[1],f[2]),c=mid(f[2],f[0]);nf.push([f[0],a,c],[f[1],b,a],[f[2],c,b],[a,b,c]);});Fc=nf;}
  const Vd=[],Fd=[];V.forEach(p=>Vd.push(p[0],p[1],p[2]));Fc.forEach(f=>Fd.push(f[0]+1,f[1]+1,f[2]+1));
  return{F:M(Fc.length,3,Fd),V:M(V.length,3,Vd)};};
const icoArgs=a=>{const n=a.filter(num);if(n.length>1)throw Error('icosphere: usage [f,v] = icosphere(level) with level between 0 and 5.');
  const lv=n[0]?n[0].d[0]:2;if(!(lv>=0&&lv<=5&&Math.floor(lv)===lv))throw Error('icosphere: level must be a whole number between 0 and 5.');return ico(lv);};
FM.icosphere=(a,nout)=>{const o=icoArgs(a);
  if(nout>=2)return[o.F,o.V];
  const fv=mkS(['faces','vertices'],[o.F,o.V]);
  if(nout===1)return[fv];F.patch([fv]);return[];};
F.icosphere=a=>{const o=icoArgs(a);F.patch([mkS(['faces','vertices'],[o.F,o.V])]);return null;};
/* ------------------------------------------------------------------ tests */
const t=(c,e)=>nlTest('3d-plan5-step13',c,e);
const OUT=w=>'exportgraphics(gcf(),\"'+w+'\",\"Download\",\"off\"); i=exportinfo(); disp(i.bytes>500)';
const G='[X,Y]=meshgrid(1:4,1:3); Z=X+Y; ',CUBE='P=[0 0 0;1 0 0;0 1 0;1 1 0;0 0 1;1 0 1;0 1 1;1 1 1;0.5 0.5 0.5]; ';
if(window.nlTest){
 t(G+'[f,v]=surf2patch(X,Y,Z); disp(size(f,1))','6');
 t(G+'[f,v]=surf2patch(X,Y,Z); disp(size(f,2))','4');
 t(G+'[f,v]=surf2patch(X,Y,Z); disp(size(v,1))','12');
 t('[X,Y]=meshgrid(1:3); [f,v]=surf2patch(X,Y,X.*0); disp(sum(f(1,:)))','12');
 t('[X,Y]=meshgrid(1:3); [f,v]=surf2patch(X,Y,X.*0); disp(v(4,1))','2');
 t('[X,Y]=meshgrid(1:3); [f,v]=surf2patch(X,Y,X.*0); disp(v(2,2))','2');
 t(G+'[f,v]=surf2patch(X,Y,Z,\"triangles\"); disp(size(f,1))','12');
 t(G+'[f,v]=surf2patch(X,Y,Z,\"triangles\"); disp(size(f,2))','3');
 t(G+'fv=surf2patch(X,Y,Z); disp(size(fv.faces,1))','6');
 t(G+'[f,v,c]=surf2patch(X,Y,Z); disp(numel(c))','12');
 t(G+'[f,v,c]=surf2patch(X,Y,Z,Z*2); disp(max(c))','14');
 t('[f,v]=surf2patch(magic(3)); disp(size(f,1))','4');
 t(G+'fv=surf2patch(X,Y,Z); clf(); patch(fv); '+OUT('m1.png'),'T');
 t('try, surf2patch(1); catch, disp(lasterror()); end','at least 2 rows');
 t('try, surf2patch([1 2;3 4],[1 2],[1 2;3 4]); catch, disp(lasterror()); end','same size');
 t('try, surf2patch([1 2;3 4],\"quads\"); catch, disp(lasterror()); end','unknown option');
 t('[f,v]=icosphere(0); disp(size(v,1))','12');
 t('[f,v]=icosphere(0); disp(size(f,1))','20');
 t('[f,v]=icosphere(1); disp(size(v,1))','42');
 t('[f,v]=icosphere(1); disp(size(f,1))','80');
 t('[f,v]=icosphere(2); disp(size(f,1))','320');
 t('[f,v]=icosphere(2); disp(size(v,1))','162');
 t('[f,v]=icosphere(3); disp(abs(max(sqrt(sum(v.^2,2)))-1)<1e-9)','T');
 t('[f,v]=icosphere(2); disp(abs(min(sqrt(sum(v.^2,2)))-1)<1e-9)','T');
 t('s=icosphere(1); disp(size(s.faces,1))','80');
 t('clf(); icosphere(2); '+OUT('m2.png'),'T');
 t('try, icosphere(7); catch, disp(lasterror()); end','between 0 and 5');
 t('try, icosphere(1.5); catch, disp(lasterror()); end','whole number');
 t('[f,v]=icosphere(1); n=patchnormals(f,v); disp(min(sum(n.*v,2))>0.9)','T');
 t('[f,v]=icosphere(1); n=patchnormals(f,v); disp(abs(max(sqrt(sum(n.^2,2)))-1)<1e-9)','T');
 t('s=icosphere(1); n=patchnormals(s); disp(size(n,1))','42');
 t('f=[1 2 3]; v=[0 0 0;1 0 0;0 1 0]; n=patchnormals(f,v); disp(n(1,3))','1');
 t('f=[1 3 2]; v=[0 0 0;1 0 0;0 1 0]; n=patchnormals(f,v); disp(n(1,3))','-1');
 t('try, patchnormals([1 2 9],[0 0 0;1 0 0;0 1 0]); catch, disp(lasterror()); end','only 3 vertices');
 t('try, patchnormals([1 2 3],[0 0;1 0;0 1]); catch, disp(lasterror()); end','3 columns');
 t('try, patchnormals(1); catch, disp(lasterror()); end','struct');
 t('[f,v]=icosphere(0); [nf,nv]=shrinkfaces(f,v,0.5); disp(size(nv,1))','60');
 t('[f,v]=icosphere(0); [nf,nv]=shrinkfaces(f,v,0.5); disp(size(nf,1))','20');
 t('[f,v]=icosphere(0); [nf,nv]=shrinkfaces(f,v,0.5); disp(max(sqrt(sum(nv.^2,2)))<1)','T');
 t('[f,v]=icosphere(0); [nf,nv]=shrinkfaces(f,v,1); disp(abs(max(sqrt(sum(nv.^2,2)))-1)<1e-9)','T');
 t('s=icosphere(0); r=shrinkfaces(s,0.5); disp(size(r.vertices,1))','60');
 t('s=icosphere(1); r=shrinkfaces(s,0.7); clf(); patch(r); '+OUT('m3.png'),'T');
 t('[f,v]=icosphere(0); try, shrinkfaces(f,v,0); catch, disp(lasterror()); end','between 0 and 1');
 t('[f,v]=icosphere(0); try, shrinkfaces(f,v,1.5); catch, disp(lasterror()); end','between 0 and 1');
 t(CUBE+'k=convhull(P(:,1),P(:,2),P(:,3)); disp(size(k,2))','3');
 t(CUBE+'k=convhull(P(:,1),P(:,2),P(:,3)); disp(max(k(:))<=8)','T');
 t(CUBE+'[k,vol]=convhull(P(:,1),P(:,2),P(:,3)); disp(abs(vol-1)<1e-9)','T');
 t(CUBE+'[k,vol]=convhulln(P); disp(abs(vol-1)<1e-9)','T');
 t(CUBE+'k=convhulln(P); disp(size(k,2))','3');
 t('P=[0 0 0;1 0 0;0 1 0;0 0 1]; k=convhull(P); disp(size(k,1))','4');
 t('P=[0 0 0;1 0 0;0 1 0;0 0 1]; [k,vol]=convhull(P); disp(abs(vol-1/6)<1e-9)','T');
 t('[X,Y,Z]=sphere(10); [k,vol]=convhull(X(:),Y(:),Z(:)); disp(vol>3.5 && vol<4.2)','T');
 t('[f,v]=icosphere(2); [k,vol]=convhull(v); disp(size(k,1))','320');
 t(CUBE+'k=convhull(P(:,1),P(:,2),P(:,3)); clf(); trisurf(k,P(:,1),P(:,2),P(:,3)); '+OUT('m4.png'),'T');
 t('k=convhull([0 1 1 0 0.5],[0 0 1 1 0.5]); disp(size(k,1))','4');
 t('[k,a]=convhull([0 1 1 0 0.5],[0 0 1 1 0.5]); disp(a)','1');
 t('k=convhulln([0 0;1 0;1 1;0 1;0.5 0.5]); disp(size(k,2))','2');
 t('try, convhull([0 1 2 3],[0 1 2 3],[0 1 2 3]); catch, disp(lasterror()); end','coplanar or collinear');
 t('try, convhull([0 1 0],[0 0 1],[0 0 0]); catch, disp(lasterror()); end','at least 4 points');
 t('try, convhull([0 1 1 0],[0 0 1 1],[0 0 0 0]); catch, disp(lasterror()); end','coplanar or collinear');
 t('try, convhulln(1); catch, disp(lasterror()); end','usage');
 t('clf(); T=[1 2 3 4]; X=[0 0 0;1 0 0;0 1 0;0 0 1]; tetramesh(T,X); '+OUT('m5.png'),'T');
 t('clf(); T=[1 2 3 4;2 3 4 5]; X=[0 0 0;1 0 0;0 1 0;0 0 1;1 1 1]; tetramesh(T,X,[1 2]); '+OUT('m6.png'),'T');
 t('try, tetramesh([1 2 3],[0 0 0;1 0 0;0 1 0]); catch, disp(lasterror()); end','4 columns');
 t('try, tetramesh([1 2 3 4],[0 0;1 0;0 1;1 1]); catch, disp(lasterror()); end','3 columns');
 t('try, tetramesh([1 2 3 9],[0 0 0;1 0 0;0 1 0;0 0 1]); catch, disp(lasterror()); end','only 4 points');
 t('try, tetramesh([1 2 3 4],[0 0 0;1 0 0;0 1 0;0 0 1],[1 2]); catch, disp(lasterror()); end','one value per tetrahedron');
 t('clf(); x=[0 1 0 1]; y=[0 0 1 1]; T=[1 2 3;2 4 3]; triplot(T,x,y); '+OUT('m7.png'),'T');
 t('clf(); x=[0 1 0 1]; y=[0 0 1 1]; T=[1 2 3;2 4 3]; triplot(T,x,y,\"r-\"); disp(1)','1');
 t('clf(); x=rand(1,12); y=rand(1,12); T=delaunay(x,y); triplot(T,x,y); disp(1)','1');
 t('try, triplot([1 2 3],[0 1],[0 1]); catch, disp(lasterror()); end','only 2 points');
 t('try, triplot([1 2],[0 1],[0 1]); catch, disp(lasterror()); end','3 columns');
 t('try, triplot(1); catch, disp(lasterror()); end','usage');
 t('[X,Y,Z]=revolve([1 2 1],[0 1 2],8); disp(size(X,2))','9');
 t('[X,Y,Z]=revolve([1 2 1],[0 1 2],8); disp(size(X,1))','3');
 t('[X,Y,Z]=revolve([1 2 1],[0 1 2],8); disp(round(max(X(2,:).^2+Y(2,:).^2)))','4');
 t('[X,Y,Z]=revolve([1 2 1],[0 1 2],8); disp(Z(3,1))','2');
 t('[X,Y,Z]=revolve([1 2 1],[0 1 2]); disp(size(X,2))','31');
 t('[X,Y,Z]=revolve([1 1],[0 1],4,%pi); disp(abs(Y(1,5))<1e-9)','T');
 t('[X,Y,Z]=revolve([1 1],[0 1],4,%pi); disp(X(1,5))','-1');
 t('clf(); revolve([0.2 1 0.5 1 0.2],[0 0.5 1 1.5 2],40); '+OUT('m8.png'),'T');
 t('try, revolve([1 2],[1 2 3]); catch, disp(lasterror()); end','same number of points');
 t('try, revolve([1 -2],[1 2]); catch, disp(lasterror()); end','non-negative');
 t('try, revolve([1 2],[1 2],2); catch, disp(lasterror()); end','between 3 and 500');
 t('try, revolve([1 2],[1 2],8,10); catch, disp(lasterror()); end','between 0 and 2*pi');
 t('try, revolve(1); catch, disp(lasterror()); end','usage');
}
addHelp(`cat:Mesh generators and patch tools
surf2patch|[f,v,c] = surf2patch(X,Y,Z [,C] [,\"triangles\"]) / fv = surf2patch(...)|Converts a surface grid into patch data: v holds the grid points column by column (n-by-3), f the quadrilateral faces (or triangles with \"triangles\"), c one colour value per vertex (C or Z). With one output you get a struct with the fields faces, vertices and facevertexcdata that patch(fv) draws.|[X,Y,Z]=peaks(10); fv=surf2patch(X,Y,Z); patch(fv)
patchnormals|n = patchnormals(f,v) / n = patchnormals(fv)|Unit normal at each vertex: the average of the face normals around it, weighted by face area. Faces listed counter-clockwise give normals pointing outwards.|[f,v]=icosphere(2); n=patchnormals(f,v)
shrinkfaces|[nf,nv] = shrinkfaces(f,v,sf) / nfv = shrinkfaces(fv,sf)|Shrinks every face towards its centre by the factor sf (0 to 1) so the faces separate, an exploded view. Each face gets its own vertices.|clf(); [f,v]=icosphere(1); [nf,nv]=shrinkfaces(f,v,0.7); patch("Faces",nf,"Vertices",nv,"FaceColor","c")
convhull3d|k = convhull(x,y,z) / [k,vol] = convhull(x,y,z) / k = convhulln(P)|Convex hull of 3-D points: k holds triangles (rows of point numbers, counter-clockwise seen from outside) and vol the enclosed volume; draw it with trisurf(k,x,y,z). Coplanar points give an error. In 2-D, [k,area] = convhull(x,y) also returns the area; convhulln(P) with two columns returns the hull edges.|P=rand(30,3); k=convhull(P(:,1),P(:,2),P(:,3)); trisurf(k,P(:,1),P(:,2),P(:,3))
tetramesh|tetramesh(T,X [,c])|Draws a tetrahedral mesh: T is m-by-4 (point numbers), X is n-by-3, c an optional value per tetrahedron for the colours.|T=[1 2 3 4]; X=[0 0 0;1 0 0;0 1 0;0 0 1]; tetramesh(T,X)
triplot|triplot(T,x,y [,\"style\"])|Draws the edges of a triangulation (T from delaunay) in 2-D axes.|x=rand(1,15); y=rand(1,15); triplot(delaunay(x,y),x,y)
revolve|[X,Y,Z] = revolve(r,z [,n [,angle]]) / revolve(r,z)|Surface of revolution: the profile points (r(i), z(i)) are turned around the z axis in n steps (default 30, 3 to 500) through angle radians (default 2*pi). Without output arguments it draws the surface; surf(X,Y,Z) draws returned data.|revolve([0.2 1 0.5 1 0.2],[0 0.5 1 1.5 2],40)
icosphere|[f,v] = icosphere(level) / fv = icosphere(level)|Geodesic sphere from a subdivided icosahedron (level 0 to 5, default 2): 12, 42, 162, 642 ... points of radius 1 and triangles of nearly equal size, as patch data. Without output arguments it draws the sphere.|icosphere(3)
`);
addDemo('demo_step197_mesh_tools.sce',`// Step 197: mesh generators and patch tools
clf();
[f,v] = icosphere(2);                       // geodesic sphere as patch data
subplot(2,2,1); patch(\"Faces\",f,\"Vertices\",v,\"FaceColor\",\"flat\"); title(\"icosphere(2)\");
fv = icosphere(1);
subplot(2,2,2); patch(shrinkfaces(fv,0.7)); title(\"shrinkfaces\");
[X,Y,Z] = peaks(20);
subplot(2,2,3); patch(surf2patch(X,Y,Z)); title(\"surf2patch\");
P = rand(40,3);
[k,vol] = convhull(P(:,1),P(:,2),P(:,3));
subplot(2,2,4); trisurf(k,P(:,1),P(:,2),P(:,3)); title(\"convex hull\");
disp(vol);
figure();
revolve([0.2 1 0.5 1 0.2],[0 0.5 1 1.5 2],40);   // vase
n = patchnormals(f,v);
disp(size(n));
`);
addNews('Step 197 – 3D plan V 13/20: mesh generators and patch tools','New: surf2patch (grid to faces and vertices), patchnormals, shrinkfaces (exploded view), 3-D convhull and convhulln with the enclosed volume (and the area in 2-D), tetramesh, triplot, revolve (surface of revolution) and icosphere (geodesic sphere). They work together: patch(fv), trisurf(k,x,y,z). See demo_step197_mesh_tools.sce.');
}catch(err){console.error('step197 patch',err);}
})();

