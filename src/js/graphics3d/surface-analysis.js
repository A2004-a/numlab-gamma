/* ===== Step 199 (3D plan VI, step 15/20): surface analysis – surfarea, patcharea, surfcurvature (Gaussian and mean), surfslope (slope and aspect) ===== */
(function(){
try{
const num=v=>!!v&&!isStr(v)&&!v.fn&&!v.ct&&!!v.d;
const getXYZ=(a,who)=>{
  const n=a.filter(num);let X,Y,Z;
  if(n.length===1)Z=n[0];else if(n.length===3){X=n[0];Y=n[1];Z=n[2];}
  else throw Error('usage: '+who+'(Z) or '+who+'(X, Y, Z) with Z a matrix');
  const r=Z.r,c=Z.c;
  if(r<2||c<2)throw Error(who+': the surface needs at least 2 rows and 2 columns.');
  const pick=(A,len,byRow,nm)=>{const o=new Array(r*c);
    if(!A){for(let i=0;i<r;i++)for(let j=0;j<c;j++)o[i*c+j]=byRow?i+1:j+1;return o;}
    if(A.r===r&&A.c===c){for(let k=0;k<r*c;k++)o[k]=A.d[k];return o;}
    if((A.r===1||A.c===1)&&A.d.length===len){for(let i=0;i<r;i++)for(let j=0;j<c;j++)o[i*c+j]=A.d[byRow?i:j];return o;}
    throw Error(who+': '+nm+' must be a matrix the size of Z or a vector with '+len+' elements.');};
  return{r:r,c:c,x:pick(X,c,false,'X'),y:pick(Y,r,true,'Y'),z:Array.from(Z.d)};};
const cross=(u,v)=>[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
const sub=(p,q)=>[p[0]-q[0],p[1]-q[1],p[2]-q[2]];
const triA=(p,q,s)=>{const w=cross(sub(q,p),sub(s,p));return Math.hypot(w[0],w[1],w[2])/2;};
/* ------------------------------------------------------------------ surfarea */
FM.surfarea=(a,nout)=>{
  const g=getXYZ(a,'surfarea'),r=g.r,c=g.c,P=k=>[g.x[k],g.y[k],g.z[k]],Q=[];let tot=0;
  for(let i=0;i<r-1;i++)for(let j=0;j<c-1;j++){
    const k00=i*c+j,k01=k00+1,k10=k00+c,k11=k10+1,ks=[k00,k01,k10,k11];
    if(ks.some(k=>!isFinite(g.x[k]+g.y[k]+g.z[k]))){Q.push(0);continue;}
    const p00=P(k00),p01=P(k01),p10=P(k10),p11=P(k11);
    const a1=triA(p00,p01,p11)+triA(p00,p11,p10),a2=triA(p00,p01,p10)+triA(p01,p11,p10),q=(a1+a2)/2;
    Q.push(q);tot+=q;}
  return nout>=2?[M(1,1,[tot]),M(r-1,c-1,Q)]:[M(1,1,[tot])];};
F.surfarea=a=>FM.surfarea(a,1)[0];
/* ------------------------------------------------------------------ patcharea */
FM.patcharea=(a,nout)=>{
  let Fm,Vm;
  if(a.length&&a[0]&&a[0].ct==='struct'&&a[0].names){const s=a[0],fi=s.names.indexOf('faces'),vi=s.names.indexOf('vertices');
    if(fi<0||vi<0)throw Error('patcharea: the struct needs the fields faces and vertices.');Fm=s.items[fi];Vm=s.items[vi];}
  else if(a.length>=2&&num(a[0])&&num(a[1])){Fm=a[0];Vm=a[1];}
  else throw Error('usage: [A, perFace] = patcharea(faces, vertices) or patcharea(fv)');
  if(!num(Fm)||!num(Vm)||Vm.c!==3||Fm.c<3)throw Error('patcharea: faces needs 3 or more columns and vertices needs 3 columns (x, y, z).');
  for(let k=0;k<Fm.d.length;k++){const q=Fm.d[k];
    if(!(q>=1&&q<=Vm.r&&Math.floor(q)===q))throw Error('patcharea: a face refers to vertex '+q+', but there are only '+Vm.r+' vertices.');}
  const k=Fm.c,V=Vm.d,per=[];let tot=0;
  for(let i=0;i<Fm.r;i++){let nx=0,ny=0,nz=0;
    for(let q=0;q<k;q++){const p=(Fm.d[i*k+q]-1)*3,s=(Fm.d[i*k+(q+1)%k]-1)*3;
      nx+=V[p+1]*V[s+2]-V[p+2]*V[s+1];ny+=V[p+2]*V[s]-V[p]*V[s+2];nz+=V[p]*V[s+1]-V[p+1]*V[s];}
    const ar=Math.hypot(nx,ny,nz)/2;per.push(ar);tot+=ar;}
  return nout>=2?[M(1,1,[tot]),M(Fm.r,1,per)]:[M(1,1,[tot])];};
F.patcharea=a=>FM.patcharea(a,1)[0];
/* ------------------------------------------------------------------ derivatives on the grid (index parameters) */
const D1=(A,r,c,dir)=>{const o=new Array(r*c),n=dir===0?c:r;
  for(let i=0;i<r;i++)for(let j=0;j<c;j++){const t=dir===0?j:i,at=s=>dir===0?A[i*c+s]:A[s*c+j];
    o[i*c+j]=t===0?(-3*at(0)+4*at(1)-at(2))/2:t===n-1?(3*at(n-1)-4*at(n-2)+at(n-3))/2:(at(t+1)-at(t-1))/2;}
  return o;};
const D2=(A,r,c,dir)=>{const o=new Array(r*c),n=dir===0?c:r;
  for(let i=0;i<r;i++)for(let j=0;j<c;j++){let t=dir===0?j:i;const at=s=>dir===0?A[i*c+s]:A[s*c+j];
    t=Math.max(1,Math.min(n-2,t));o[i*c+j]=at(t+1)-2*at(t)+at(t-1);}
  return o;};
const needGrid3=(g,who)=>{if(g.r<3||g.c<3)throw Error(who+': the surface needs at least 3 rows and 3 columns.');};
/* ------------------------------------------------------------------ surfcurvature */
FM.surfcurvature=(a,nout)=>{
  const g=getXYZ(a,'surfcurvature'),r=g.r,c=g.c;needGrid3(g,'surfcurvature');
  const co=[g.x,g.y,g.z],Xu=co.map(A=>D1(A,r,c,0)),Xv=co.map(A=>D1(A,r,c,1)),
    Xuu=co.map(A=>D2(A,r,c,0)),Xvv=co.map(A=>D2(A,r,c,1)),Xuv=Xu.map(A=>D1(A,r,c,1));
  const K=new Array(r*c),H=new Array(r*c);
  for(let k=0;k<r*c;k++){
    const u=[Xu[0][k],Xu[1][k],Xu[2][k]],v=[Xv[0][k],Xv[1][k],Xv[2][k]],n=cross(u,v),ln=Math.hypot(n[0],n[1],n[2]);
    if(!(ln>0)||!isFinite(ln)){K[k]=NaN;H[k]=NaN;continue;}
    const nn=[n[0]/ln,n[1]/ln,n[2]/ln],dot=(p,q)=>p[0]*q[0]+p[1]*q[1]+p[2]*q[2];
    const E=dot(u,u),Fv=dot(u,v),G=dot(v,v),
      L=dot([Xuu[0][k],Xuu[1][k],Xuu[2][k]],nn),Mm=dot([Xuv[0][k],Xuv[1][k],Xuv[2][k]],nn),N=dot([Xvv[0][k],Xvv[1][k],Xvv[2][k]],nn),
      den=E*G-Fv*Fv;
    K[k]=(L*N-Mm*Mm)/den;H[k]=(E*N-2*Fv*Mm+G*L)/(2*den);}
  return nout>=2?[M(r,c,K),M(r,c,H)]:[M(r,c,K)];};
F.surfcurvature=a=>FM.surfcurvature(a,1)[0];
/* ------------------------------------------------------------------ surfslope */
FM.surfslope=(a,nout)=>{
  const g=getXYZ(a,'surfslope'),r=g.r,c=g.c;needGrid3(g,'surfslope');
  const co=[g.x,g.y,g.z],Xu=co.map(A=>D1(A,r,c,0)),Xv=co.map(A=>D1(A,r,c,1)),S=new Array(r*c),As=new Array(r*c);
  for(let k=0;k<r*c;k++){
    let n=cross([Xu[0][k],Xu[1][k],Xu[2][k]],[Xv[0][k],Xv[1][k],Xv[2][k]]);const ln=Math.hypot(n[0],n[1],n[2]);
    if(!(ln>0)||!isFinite(ln)){S[k]=NaN;As[k]=NaN;continue;}
    if(n[2]<0)n=[-n[0],-n[1],-n[2]];
    S[k]=Math.acos(Math.min(1,n[2]/ln))*180/Math.PI;
    if(S[k]<1e-9)As[k]=NaN;else{let d=Math.atan2(n[0],n[1])*180/Math.PI;if(d<0)d+=360;As[k]=d;}}
  return nout>=2?[M(r,c,S),M(r,c,As)]:[M(r,c,S)];};
F.surfslope=a=>FM.surfslope(a,1)[0];
if(window.nlTest){[
 ['[X,Y]=meshgrid(0:0.25:1); Z=X+Y; disp(abs(surfarea(X,Y,Z)-sqrt(3))<1e-9)','T'],
 ['T=linspace(0,2*%pi,80); P=linspace(0.5,2.5,60); [T,P]=meshgrid(T,P); X=2*sin(P).*cos(T); Y=2*sin(P).*sin(T); Z=2*cos(P); A=surfarea(X,Y,Z); disp(abs(A/(8*%pi*(cos(0.5)-cos(2.5)))-1)<0.01)','T'],
 ['[X,Y]=meshgrid(0:1:3); Z=X*0; [A,q]=surfarea(X,Y,Z); disp(size(q,1)); disp(A)','9'],
 ['disp(surfarea(ones(3,4)))','6'],
 ['try, surfarea(1:5); catch, disp(lasterror()); end','at least 2 rows'],
 ['try, surfarea(1:3,1:3,ones(4,4)); catch, disp(lasterror()); end','vector with'],
 ['[f,v]=icosphere(3); disp(abs(patcharea(f,v)-4*%pi)<0.2)','T'],
 ['fv=icosphere(1); [A,q]=patcharea(fv); disp(size(q,1)); disp(abs(sum(q)-A)<1e-12)','T'],
 ['try, patcharea([1 2 9],[0 0 0; 1 0 0; 0 1 0]); catch, disp(lasterror()); end','only 3 vertices'],
 ['f=[1 2 3 4]; v=[0 0 0; 2 0 0; 2 3 0; 0 3 0]; disp(patcharea(f,v))','6'],
 ['T=linspace(0,2*%pi,80); P=linspace(0.5,2.5,60); [T,P]=meshgrid(T,P); X=2*sin(P).*cos(T); Y=2*sin(P).*sin(T); Z=2*cos(P); [K,H]=surfcurvature(X,Y,Z); disp(abs(K(30,40)-0.25)<0.01); disp(abs(abs(H(30,40))-0.5)<0.02)','T'],
 ['[X,Y]=meshgrid(0:0.5:2); Z=X+Y; [K,H]=surfcurvature(X,Y,Z); disp(max(abs(K(:)))<1e-9); disp(max(abs(H(:)))<1e-9)','T'],
 ['try, surfcurvature(ones(2,5)); catch, disp(lasterror()); end','at least 3 rows'],
 ['[X,Y]=meshgrid(0:0.5:2); Z=X+Y; [S,A]=surfslope(X,Y,Z); disp(abs(S(2,2)-atan(sqrt(2))*180/%pi)<1e-6); disp(round(A(2,2)))','225'],
 ['[X,Y]=meshgrid(0:0.5:2); S=surfslope(X,Y,X*0); disp(max(S(:)))','0'],
].forEach(r=>nlTest('3d-step199',r[0],r[1]));}
addHelp(`cat:3D graphics
surfarea|[A, q] = surfarea(X,Y,Z) / surfarea(Z)|Area of a gridded surface. Every grid cell is split into triangles along both diagonals and the two results are averaged. X and Y may be matrices or vectors (as in surf); with Z only the grid spacing is 1. q is the (rows-1)-by-(columns-1) matrix of cell areas; cells with NaN are skipped.|[X,Y]=meshgrid(0:0.1:1); A=surfarea(X,Y,X+Y)
patcharea|[A, perFace] = patcharea(faces, vertices) / patcharea(fv)|Total and per-face area of triangle or polygon patch data, for example from isosurface, icosphere or surf2patch.|[f,v]=icosphere(3); A=patcharea(f,v)
surfcurvature|[K, H] = surfcurvature(X,Y,Z)|Gaussian curvature K and mean curvature H at every grid point (first and second fundamental forms, finite differences along the grid; needs 3 or more rows and columns). The sign of H follows the normal dX/dcolumn x dX/drow. A plane gives 0, a sphere of radius r gives K = 1/r^2 and abs(H) = 1/r.|[X,Y,Z]=sphere(30); [K,H]=surfcurvature(X,Y,Z)
surfslope|[S, A] = surfslope(X,Y,Z)|Slope angle S in degrees (0 flat, 90 vertical) and aspect A, the downhill compass direction in degrees (0 = +y, 90 = +x; NaN where flat) at every grid point.|[X,Y]=meshgrid(0:0.5:2); [S,A]=surfslope(X,Y,X+Y)`);
addDemo('demo_step199_surface_analysis.sce',`// Step 199: surface analysis
[T,P] = meshgrid(linspace(0,2*%pi,80), linspace(0.5,2.5,60));
X = 2*sin(P).*cos(T); Y = 2*sin(P).*sin(T); Z = 2*cos(P);
A = surfarea(X,Y,Z);
disp([A, 8*%pi*(cos(0.5)-cos(2.5))]);       // numeric and exact area
[K,H] = surfcurvature(X,Y,Z);
disp([K(30,40), abs(H(30,40))]);            // 1/r^2 = 0.25 and 1/r = 0.5
clf();
subplot(1,2,1); surf(X,Y,Z,K); title("Gaussian curvature"); colorbar();
[U,V] = meshgrid(-2:0.1:2);
W = U.*exp(-U.^2-V.^2);
[S,As] = surfslope(U,V,W);
subplot(1,2,2); surf(U,V,W,S); title("slope (deg)"); colorbar();
[f,v] = icosphere(3);
disp(patcharea(f,v));                       // near 4*pi
`);
addNews('Step 199 – 3D plan VI 15/20: surface analysis','New: surfarea (area of a gridded surface, with per-cell areas), patcharea (area of patch data such as isosurface and icosphere), surfcurvature (Gaussian and mean curvature), surfslope (slope and aspect). See demo_step199_surface_analysis.sce.');
}catch(err){console.error('step199 surface analysis',err);}
})();

