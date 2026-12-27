/* ===== Step 214 (round X, step 5/20): point-cloud fitting – fitplane, fitsphere, kabsch ===== */
(function(){
try{
const num=v=>!!v&&!isStr(v)&&!v.fn&&!v.ct&&!!v.d&&!v.im;
const pts=(v,who,nm,min)=>{if(!num(v)||v.c!==3||v.r<min||v.d.some(x=>!isFinite(x)))throw Error(who+': '+nm+' must be an N-by-3 matrix of finite numbers with N >= '+min+'.');return v;};
/* symmetric 3x3 eigen decomposition (Jacobi); returns {w:[3], V:[3x3 row-major, columns are eigenvectors]} sorted ascending */
const eig3=A=>{A=A.slice();let V=[1,0,0,0,1,0,0,0,1];
  for(let sweep=0;sweep<60;sweep++){let off=Math.abs(A[1])+Math.abs(A[2])+Math.abs(A[5]);if(off<1e-300)break;
    for(const[p,q]of[[0,1],[0,2],[1,2]]){const apq=A[p*3+q];if(Math.abs(apq)<1e-300)continue;
      const th=(A[q*3+q]-A[p*3+p])/(2*apq),t=Math.sign(th||1)/(Math.abs(th)+Math.sqrt(th*th+1)),c=1/Math.sqrt(t*t+1),s=t*c;
      for(let k=0;k<3;k++){const akp=A[k*3+p],akq=A[k*3+q];A[k*3+p]=c*akp-s*akq;A[k*3+q]=s*akp+c*akq;}
      for(let k=0;k<3;k++){const apk=A[p*3+k],aqk=A[q*3+k];A[p*3+k]=c*apk-s*aqk;A[q*3+k]=s*apk+c*aqk;}
      for(let k=0;k<3;k++){const vkp=V[k*3+p],vkq=V[k*3+q];V[k*3+p]=c*vkp-s*vkq;V[k*3+q]=s*vkp+c*vkq;}}}
  const o=[0,1,2].sort((i,j)=>A[i*3+i]-A[j*3+j]);
  return{w:o.map(i=>A[i*3+i]),V:[0,1,2].map(r=>o.map(i=>V[r*3+i])).flat()};};
const col=(V,j)=>[V[j],V[3+j],V[6+j]];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const cen=P=>{const c=[0,0,0];for(let i=0;i<P.r;i++)for(let k=0;k<3;k++)c[k]+=P.d[i*3+k];return c.map(x=>x/P.r);};
/* [n, d, rms] = fitplane(P): plane n.x = d, |n| = 1 (total least squares) */
FM.fitplane=a=>{
  if(a.length!==1)throw Error('fitplane: usage [n, d, rms] = fitplane(P) with P an N-by-3 matrix');
  const P=pts(a[0],'fitplane','P',3),c=cen(P),C=new Array(9).fill(0);
  for(let i=0;i<P.r;i++){const v=[0,1,2].map(k=>P.d[i*3+k]-c[k]);for(let r=0;r<3;r++)for(let q=0;q<3;q++)C[r*3+q]+=v[r]*v[q];}
  const e=eig3(C);if(e.w[1]<=1e-12*Math.max(1,e.w[2]))throw Error('fitplane: the points lie on a line, the plane is not defined.');
  let n=col(e.V,0);const big=n.findIndex(x=>Math.abs(x)>1e-9);if(n[big]<0)n=n.map(x=>-x);
  const d=n[0]*c[0]+n[1]*c[1]+n[2]*c[2];let s=0;for(let i=0;i<P.r;i++){const r=n[0]*P.d[i*3]+n[1]*P.d[i*3+1]+n[2]*P.d[i*3+2]-d;s+=r*r;}
  return[M(1,3,n),S(d),S(Math.sqrt(s/P.r))];};
F.fitplane=a=>FM.fitplane(a)[0];
/* [c, r, rms] = fitsphere(P): algebraic least squares sphere */
FM.fitsphere=a=>{
  if(a.length!==1)throw Error('fitsphere: usage [c, r, rms] = fitsphere(P) with P an N-by-3 matrix');
  const P=pts(a[0],'fitsphere','P',4),c0=cen(P),N=new Array(16).fill(0),rhs=[0,0,0,0];
  /* unknowns (a,b,c,d): x^2+y^2+z^2 = 2ax+2by+2cz+d, with the centroid removed for conditioning */
  for(let i=0;i<P.r;i++){const x=P.d[i*3]-c0[0],y=P.d[i*3+1]-c0[1],z=P.d[i*3+2]-c0[2],row=[2*x,2*y,2*z,1],b=x*x+y*y+z*z;
    for(let r=0;r<4;r++){rhs[r]+=row[r]*b;for(let q=0;q<4;q++)N[r*4+q]+=row[r]*row[q];}}
  const Aug=[];for(let r=0;r<4;r++)Aug.push([N[r*4],N[r*4+1],N[r*4+2],N[r*4+3],rhs[r]]);
  for(let k=0;k<4;k++){let p=k;for(let r=k+1;r<4;r++)if(Math.abs(Aug[r][k])>Math.abs(Aug[p][k]))p=r;
    const sc=Math.max(...Aug.map(r=>Math.abs(r[k])));if(Math.abs(Aug[p][k])<1e-10*Math.max(1,sc)||Math.abs(Aug[p][k])<1e-12)throw Error('fitsphere: the points are coplanar, the sphere is not defined.');
    [Aug[k],Aug[p]]=[Aug[p],Aug[k]];for(let r=k+1;r<4;r++){const f=Aug[r][k]/Aug[k][k];for(let q=k;q<5;q++)Aug[r][q]-=f*Aug[k][q];}}
  const u=[0,0,0,0];for(let k=3;k>=0;k--){let s=Aug[k][4];for(let q=k+1;q<4;q++)s-=Aug[k][q]*u[q];u[k]=s/Aug[k][k];}
  const r2=u[3]+u[0]*u[0]+u[1]*u[1]+u[2]*u[2];if(!(r2>0))throw Error('fitsphere: no sphere fits these points.');
  const ctr=[u[0]+c0[0],u[1]+c0[1],u[2]+c0[2]],r=Math.sqrt(r2);let s=0;
  for(let i=0;i<P.r;i++){const dd=Math.hypot(P.d[i*3]-ctr[0],P.d[i*3+1]-ctr[1],P.d[i*3+2]-ctr[2])-r;s+=dd*dd;}
  return[M(1,3,ctr),S(r),S(Math.sqrt(s/P.r))];};
F.fitsphere=a=>FM.fitsphere(a)[0];
/* [R, t, rms] = kabsch(P, Q): rotation R and translation t (column) minimising |R*p + t - q| */
FM.kabsch=a=>{
  if(a.length!==2)throw Error('kabsch: usage [R, t, rms] = kabsch(P, Q) with P and Q N-by-3 matrices');
  const P=pts(a[0],'kabsch','P',3),Q=pts(a[1],'kabsch','Q',3);if(P.r!==Q.r)throw Error('kabsch: P and Q must have the same number of points.');
  const cp=cen(P),cq=cen(Q),H=new Array(9).fill(0);
  for(let i=0;i<P.r;i++)for(let r=0;r<3;r++)for(let q=0;q<3;q++)H[r*3+q]+=(P.d[i*3+r]-cp[r])*(Q.d[i*3+q]-cq[q]);
  /* SVD of H through the eigen decomposition of H'H */
  const HtH=new Array(9).fill(0);for(let r=0;r<3;r++)for(let q=0;q<3;q++)for(let k=0;k<3;k++)HtH[r*3+q]+=H[k*3+r]*H[k*3+q];
  const e=eig3(HtH),sv=e.w.map(x=>Math.sqrt(Math.max(0,x))).reverse(),Vc=[2,1,0].map(j=>col(e.V,j));
  if(sv[1]<=1e-9*Math.max(1e-300,sv[0]))throw Error('kabsch: the points are collinear, the rotation is not unique.');
  const Uc=[0,1].map(j=>{const v=Vc[j],u=[0,1,2].map(r=>(H[r*3]*v[0]+H[r*3+1]*v[1]+H[r*3+2]*v[2])/sv[j]);return u;});
  Uc[2]=sv[2]>1e-9*sv[0]?[0,1,2].map(r=>(H[r*3]*Vc[2][0]+H[r*3+1]*Vc[2][1]+H[r*3+2]*Vc[2][2])/sv[2]):cross(Uc[0],Uc[1]);
  /* R = V * D * U' with D fixing det = +1 */
  const dd=(()=>{const R=[0,0,0,0,0,0,0,0,0];for(let r=0;r<3;r++)for(let q=0;q<3;q++)for(let k=0;k<3;k++)R[r*3+q]+=Vc[k][r]*Uc[k][q];
    return R[0]*(R[4]*R[8]-R[5]*R[7])-R[1]*(R[3]*R[8]-R[5]*R[6])+R[2]*(R[3]*R[7]-R[4]*R[6])<0?-1:1;})();
  const R=[0,0,0,0,0,0,0,0,0],dg=[1,1,dd];for(let r=0;r<3;r++)for(let q=0;q<3;q++)for(let k=0;k<3;k++)R[r*3+q]+=Vc[k][r]*dg[k]*Uc[k][q];
  const t=[0,1,2].map(r=>cq[r]-(R[r*3]*cp[0]+R[r*3+1]*cp[1]+R[r*3+2]*cp[2]));let s=0;
  for(let i=0;i<P.r;i++)for(let r=0;r<3;r++){const v=R[r*3]*P.d[i*3]+R[r*3+1]*P.d[i*3+1]+R[r*3+2]*P.d[i*3+2]+t[r]-Q.d[i*3+r];s+=v*v;}
  return[M(3,3,R),M(3,1,t),S(Math.sqrt(s/P.r))];};
F.kabsch=a=>FM.kabsch(a)[0];
['fitplane','fitsphere','kabsch'].forEach(n=>{if(window.__cmdSyntax)window.__cmdSyntax.add(n);});
if(window.nlTest){[
 [`x=[0 1 0 1 2 3]'; y=[0 0 1 1 2 1]'; z=0.5*x+0.2*y+1; [n,d,r]=fitplane([x y z]); disp(r<1e-12); disp(abs(n*[0;0;1])>0.8); disp(norm(n)-1<1e-12)`,'T'],
 [`x=[0 1 0 1 2 3]'; y=[0 0 1 1 2 1]'; z=0.5*x+0.2*y+1; [n,d]=fitplane([x y z]); disp(abs(n(3)*1-d+n(1)*0)<2)`,'T'],
 [`P=[0 0 0;1 0 0;0 1 0;1 1 0]; [n,d,r]=fitplane(P); disp(n); disp(d)`,'1.'],
 [`rand("seed",1); P=[rand(20,1)*4 rand(20,1)*4 0.01*rand(20,1)]; [n,d,r]=fitplane(P); disp(r<0.01)`,'T'],
 [`[x,y,z]=sphere(8); P=[x(:)*2+1 y(:)*2+2 z(:)*2+3]; [c,r,e]=fitsphere(P); disp(norm(c-[1 2 3])<1e-9); disp(abs(r-2)<1e-9)`,'T'],
 [`[x,y,z]=sphere(6); P=[x(:)+100 y(:)+100 z(:)+100]; [c,r,e]=fitsphere(P); disp(abs(r-1)<1e-6)`,'T'],
 [`P=[0 0 0;1 0 0;0 1 0;1 1 1]; R=rotz(30)*rotx(20); Q=(R*P')'+[1 2 3;1 2 3;1 2 3;1 2 3]; [R2,t,e]=kabsch(P,Q); disp(norm(R2-R)<1e-9); disp(norm(t-[1;2;3])<1e-9); disp(e<1e-9)`,'T'],
 [`P=[0 0 0;1 0 0;0 1 0;0 0 1;1 1 1]; R=roty(170); Q=(R*P')'; [R2,t,e]=kabsch(P,Q); disp(norm(R2-R)<1e-9)`,'T'],
 [`P=[0 0 0;1 0 0;0 1 0;1 1 0]; R=rotz(75); Q=(R*P')'; [R2,t,e]=kabsch(P,Q); disp(norm(R2-R)<1e-9); disp(det(R2))`,'1'],
 [`P=[0 0 0;1 0 0;0 1 0;1 1 0]; Q=P*diag([1 1 -1]); [R2,t,e]=kabsch(P,Q); disp(det(R2))`,'1'],
 [`try, fitplane([1 2 3;2 4 6;3 6 9]); catch, disp(lasterror()); end`,'line'],
 [`try, fitplane([1 2;3 4;5 6]); catch, disp(lasterror()); end`,'N-by-3'],
 [`try, fitplane(); catch, disp(lasterror()); end`,'usage [n, d, rms]'],
 [`try, fitsphere([0 0 0;1 0 0;0 1 0;1 1 0]); catch, disp(lasterror()); end`,'coplanar'],
 [`try, fitsphere(rand(3,3)); catch, disp(lasterror()); end`,'N >= 4'],
 [`try, kabsch(rand(4,3),rand(5,3)); catch, disp(lasterror()); end`,'same number'],
 [`try, kabsch([0 0 0;1 0 0;2 0 0],[0 0 0;1 0 0;2 0 0]); catch, disp(lasterror()); end`,'collinear'],
 [`try, fitplane([1 2 %nan;1 2 3;4 5 6]); catch, disp(lasterror()); end`,'finite'],
 ].forEach(r=>nlTest('fit-214',r[0],r[1]));}
addHelp(`cat:3D graphics
fitplane|[n, d, rms] = fitplane(P)|Least-squares plane n*x = d (unit normal n) through the N-by-3 points P, with the rms distance of the points to the plane.|[n,d,r] = fitplane([0 0 1;1 0 1;0 1 1;1 1 1.01])
fitsphere|[c, r, rms] = fitsphere(P)|Least-squares sphere (centre c, radius r) through the N-by-3 points P (N >= 4, not coplanar).|[x,y,z]=sphere(10); [c,r]=fitsphere([x(:) y(:) z(:)])
kabsch|[R, t, rms] = kabsch(P, Q)|Best rigid motion (rotation R without reflection, translation t as a column) that maps the points P onto Q: R*P(i,:)' + t ~ Q(i,:)'.|P=[0 0 0;1 0 0;0 1 0;1 1 1]; Q=(rotz(30)*P')'; [R,t]=kabsch(P,Q)
`);
addDemo('demo_step214_fitting.sce',String.raw`// Step 214: fit a plane and a sphere to noisy points, and align two point sets
clf();
rand("seed", 3);
x = rand(60,1)*4-2; y = rand(60,1)*4-2; z = 0.3*x - 0.2*y + 1 + 0.05*(rand(60,1)-0.5);
[n, d, r] = fitplane([x y z]);
mprintf("plane normal = [%.3f %.3f %.3f], d = %.3f, rms = %.4f\n", n(1), n(2), n(3), d, r);
scatter3(x, y, z);
P = [0 0 0; 2 0 0; 0 1 0; 0 0 1; 1 1 1];
Q = (rotz(40)*roty(15)*P')' + ones(5,1)*[1 -1 2];
[R, t, e] = kabsch(P, Q);
mprintf("alignment rms = %g\n", e);
`);
addNews('Step 214 – round X 5/20: point-cloud fitting','New fitplane (total least squares), fitsphere and kabsch (best rotation + translation between two point sets), each returning the rms error. See demo_step214_fitting.sce.');
}catch(err){console.error('step214',err);}
})();


