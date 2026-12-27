/* ===== Step 144 (plan step 3/20): more math – divergence, curl, del2, 2-output gradient, xcov, eigs, svds, agm, ellipj, balanc, interp3 ===== */
try{(function(){
const num1=(v,n)=>{if(!v||isStr(v)||!v.d||v.d.length!==1)throw Error(n+': scalar expected');return v.d[0];};
const rowsM=m=>{const o=[];for(let i=0;i<m.r;i++)o.push(m.d.slice(i*m.c,i*m.c+m.c));return o;};
const fromR=(R)=>M(R.length,R.length?R[0].length:0,[].concat(...R));
/* central-difference derivative along x (columns) or y (rows) with spacing h; one-sided at the borders */
function dX(R,h){return R.map(r=>{const n=r.length;if(n<2)return r.map(()=>0);return r.map((_,j)=>j===0?(r[1]-r[0])/h:j===n-1?(r[n-1]-r[n-2])/h:(r[j+1]-r[j-1])/(2*h));});}
function dY(R,h){const T=R[0].map((_,j)=>R.map(r=>r[j]));return dX(T,h)[0].map((_,i)=>dX(T,h).map(c=>c[i]));}
const hOf=(v,d)=>v&&!isStr(v)&&v.d&&v.d.length===1?v.d[0]:d;
FM.gradient=(a,n)=>{const A=a[0];if(A.r===1||A.c===1)return [F.gradient(a)];
  const R=rowsM(A);return [fromR(dX(R,hOf(a[1],1))),fromR(dY(R,hOf(a[2],hOf(a[1],1))))];};
const g1=F.gradient;F.gradient=a=>{const A=a[0];if(A&&A.r>1&&A.c>1)return FM.gradient(a,1)[0];return g1(a);};
F.divergence=a=>{if(a.length<2)throw Error('divergence: divergence(Fx,Fy [,hx,hy])');
  const hx=hOf(a[2],1),hy=hOf(a[3],hx),X=dX(rowsM(a[0]),hx),Y=dY(rowsM(a[1]),hy);
  return fromR(X.map((r,i)=>r.map((v,j)=>v+Y[i][j])));};
F.curl=a=>{if(a.length<2)throw Error('curl: curl(Fx,Fy [,hx,hy]) (z component of the 2-D curl)');
  const hx=hOf(a[2],1),hy=hOf(a[3],hx),X=dX(rowsM(a[1]),hx),Y=dY(rowsM(a[0]),hy);
  return fromR(X.map((r,i)=>r.map((v,j)=>v-Y[i][j])));};
F.del2=a=>{const A=a[0],h=hOf(a[1],1),R=rowsM(A),nr=A.r,nc=A.c;
  const d2=(v,i,len)=>{ /* second difference with linear extrapolation at borders */
    if(len<3)return 0;const g=k=>v[k];
    if(i===0)return g(0)-2*g(1)+g(2);if(i===len-1)return g(len-1)-2*g(len-2)+g(len-3);return g(i-1)-2*g(i)+g(i+1);};
  const out=R.map((r,i)=>r.map((_,j)=>{const col=R.map(q=>q[j]);
    const ax=nc>=3?d2(r,j,nc):0,ay=nr>=3?d2(col,i,nr):0;
    const dims=(nc>=3?1:0)+(nr>=3?1:0);return (ax+ay)/(h*h)/(dims===2?4:(dims===1?2:1));}));
  return fromR(out);};
F.xcov=a=>{const c=v=>{const m=v.d.reduce((s,x)=>s+x,0)/v.d.length;return M(v.r,v.c,v.d.map(x=>x-m));};
  const b=a.slice();b[0]=c(a[0]);if(b[1]&&!isStr(b[1])&&b[1].d&&b[1].d.length>1)b[1]=c(b[1]);return F.xcorr(b);};
/* eigs / svds */
function fullOf(A){return A&&A.sp&&F.full?F.full([A]):A;}
FM.eigs=(a,nout)=>{const A=fullOf(a[0]);if(!A||A.r!==A.c)throw Error('eigs: square matrix expected');
  let k=6,which='LM',i=1;if(a[i]&&a[i].d&&!isStr(a[i])&&a[i].d.length===1&&A.r>0&&!(a[i].r===A.r&&A.r===1)){if(a[i].r===A.r&&a[i].c===A.c){i++;}}
  /* eigs(A,k,which) or eigs(A,M,k,which) */
  if(a[i]&&!isStr(a[i])&&a[i].d.length>1&&a[i].r===A.r&&a[i].c===A.c)i++;
  if(a[i]&&!isStr(a[i])&&a[i].d.length===1){k=Math.max(1,Math.min(A.r,a[i].d[0]));i++;}
  if(a[i]&&isStr(a[i]))which=a[i].str.toUpperCase();
  const ed=FM.eig([A],2),X=ed[0],D=ed[1],n=A.r;
  const ev=[];for(let t=0;t<n;t++)ev.push({re:D.d[t*n+t],im:D.im?D.im[t*n+t]:0,t});
  const mag=e=>Math.hypot(e.re,e.im);
  const key={LM:e=>-mag(e),SM:e=>mag(e),LA:e=>-e.re,SA:e=>e.re,LR:e=>-e.re,SR:e=>e.re,LI:e=>-e.im,SI:e=>e.im,BE:e=>-mag(e)}[which];
  if(!key)throw Error('eigs: unknown value "'+which+'" for which (LM, SM, LA, SA, LR, SR, LI, SI)');
  ev.sort((p,q)=>key(p)-key(q));const sel=ev.slice(0,k);
  const cplx=sel.some(e=>Math.abs(e.im)>1e-12);
  const dv=M(sel.length,1,sel.map(e=>e.re));if(cplx)dv.im=sel.map(e=>e.im);
  if(nout<2)return [dv];
  if(cplx||(X.im&&X.im.some(x=>x!==0)))throw Error('eigs: eigenvectors for complex eigenvalues are not supported');
  const V=new Array(n*sel.length);for(let c=0;c<sel.length;c++)for(let r=0;r<n;r++)V[r*sel.length+c]=X.d[r*n+sel[c].t];
  return [dv,M(n,sel.length,V)];};
F.eigs=a=>FM.eigs(a,1)[0];
FM.svds=(a,nout)=>{const A=fullOf(a[0]);let k=Math.min(6,Math.min(A.r,A.c));if(a[1]&&!isStr(a[1])&&a[1].d.length===1)k=Math.max(1,Math.min(Math.min(A.r,A.c),a[1].d[0]));
  const t=FM.svd([A]),U=t[0],S=t[1],V=t[2],n=Math.min(A.r,A.c);
  const sv=[];for(let i=0;i<n;i++)sv.push({s:S.d[i*S.c+i],i});sv.sort((p,q)=>q.s-p.s);const sel=sv.slice(0,k);
  if(nout<2)return [M(sel.length,1,sel.map(e=>e.s))];
  const Uk=[],Vk=[];for(let r=0;r<U.r;r++)for(const e of sel)Uk.push(U.d[r*U.c+e.i]);for(let r=0;r<V.r;r++)for(const e of sel)Vk.push(V.d[r*V.c+e.i]);
  const Sk=[];sel.forEach((e,i)=>sel.forEach((_,j)=>Sk.push(i===j?e.s:0)));
  return [M(U.r,sel.length,Uk),M(sel.length,sel.length,Sk),M(V.r,sel.length,Vk)];};
F.svds=a=>FM.svds(a,1)[0];
/* arithmetic-geometric mean and Jacobi elliptic functions */
F.agm=a=>{const f=(x,y)=>{if(x<0||y<0)throw Error('agm: non-negative arguments expected');let p=x,q=y;for(let i=0;i<60&&Math.abs(p-q)>1e-16*Math.max(p,q);i++){const t=(p+q)/2;q=Math.sqrt(p*q);p=t;}return (p+q)/2;};return elem(a[0],a[1],f);};
function ellipj1(u,m){if(m<0||m>1)throw Error('ellipj: parameter m must be in [0,1]');
  if(m<1e-12)return [Math.sin(u),Math.cos(u),1];
  if(m>1-1e-12){const t=Math.tanh(u),s=1/Math.cosh(u);return [t,s,s];}
  const A=[1],B=[Math.sqrt(1-m)],C=[Math.sqrt(m)];let N=0;
  while(Math.abs(C[N])>1e-16&&N<30){A.push((A[N]+B[N])/2);B.push(Math.sqrt(A[N]*B[N]));C.push((A[N]-B[N])/2);N++;}
  let phi=Math.pow(2,N)*A[N]*u;for(let n=N;n>0;n--)phi=(phi+Math.asin(C[n]*Math.sin(phi)/A[n]))/2;
  const sn=Math.sin(phi),cn=Math.cos(phi);return [sn,cn,Math.sqrt(1-m*sn*sn)];}
FM.ellipj=(a,nout)=>{const u=a[0],m=a[1];const f=k=>elem(u,m,(x,y)=>ellipj1(x,y)[k]);return [f(0),f(1),f(2)];};
F.ellipj=a=>FM.ellipj(a,1)[0];
/* balanc: [Ab,X]=balanc(A) (Parlett–Reinsch scaling) */
FM.balanc=(a,nout)=>{const A=a[0];if(A.r!==A.c)throw Error('balanc: square matrix expected');const n=A.r,R=rowsM(A),sc=new Array(n).fill(1);
  let done=false,it=0;while(!done&&it++<100){done=true;for(let i=0;i<n;i++){let c=0,r=0;for(let j=0;j<n;j++)if(j!==i){c+=Math.abs(R[j][i]);r+=Math.abs(R[i][j]);}
    if(c===0||r===0)continue;let g=r/2,f=1,s=c+r;while(c<g){f*=2;c*=4;}g=r*2;while(c>g){f/=2;c/=4;}
    if((c+r)/f<0.95*s){done=false;sc[i]*=f;for(let j=0;j<n;j++)R[i][j]/=f;for(let j=0;j<n;j++)R[j][i]*=f;}}}
  const X=[];for(let i=0;i<n;i++)for(let j=0;j<n;j++)X.push(i===j?sc[i]:0);return [fromR(R),M(n,n,X)];};
F.balanc=a=>FM.balanc(a,1)[0];
/* interp3(x,y,z,v,xi,yi,zi) – trilinear on an ny x nx x nz array (meshgrid ordering) */
F.interp3=a=>{if(a.length<7)throw Error('interp3: interp3(x,y,z,v,xi,yi,zi [,method])');
  const V=a[3],dm=V.dims;if(!dm||dm.length!==3)throw Error('interp3: v must be a 3-D array');
  const [ny,nx,nz]=dm,get=(i,j,k)=>V.d[i*V.c+k*nx+j];
  const ax=a[0].d.length===nx?a[0].d:Array.from({length:nx},(_,i)=>a[0].d[i*1]),axv=a[0].d.length===nx?a[0].d:xs(a[0],1,nx),ayv=a[1].d.length===ny?a[1].d:xs(a[1],0,ny),azv=a[2].d.length===nz?a[2].d:xs(a[2],2,nz);
  function xs(m,ax2,n){const o=[];for(let t=0;t<n;t++){const idx=ax2===0?t*(m.c):ax2===1?t:t*(m.c/ (m.dims?m.dims[1]:1))*0+t*m.c/(m.dims?1:1);o.push(m.d[idx]);}return o;}
  const loc=(v,x)=>{const n=v.length;if(x<v[0]||x>v[n-1]||Number.isNaN(x))return null;let i=0;while(i<n-2&&x>v[i+1])i++;return [i,(x-v[i])/(v[i+1]-v[i])];};
  const xi=a[4],yi=a[5],zi=a[6],n=Math.max(xi.d.length,yi.d.length,zi.d.length),o=[];
  for(let t=0;t<n;t++){const x=xi.d[xi.d.length===1?0:t],y=yi.d[yi.d.length===1?0:t],z=zi.d[zi.d.length===1?0:t];
    const lx=loc(axv,x),ly=loc(ayv,y),lz=loc(azv,z);if(!lx||!ly||!lz){o.push(NaN);continue;}
    let s=0;for(let di=0;di<2;di++)for(let dj=0;dj<2;dj++)for(let dk=0;dk<2;dk++){
      const w=(di?ly[1]:1-ly[1])*(dj?lx[1]:1-lx[1])*(dk?lz[1]:1-lz[1]);if(w)s+=w*get(ly[0]+di,lx[0]+dj,lz[0]+dk);}
    o.push(s);}
  const big=xi.d.length>=yi.d.length&&xi.d.length>=zi.d.length?xi:(yi.d.length>=zi.d.length?yi:zi);return M(big.r,big.c,o);};
addHelp(`cat:Mathematics III
divergence|d = divergence(Fx,Fy [,hx,hy])|Divergence of a 2-D vector field sampled on a grid.|[x,y]=meshgrid(-1:0.5:1); disp(divergence(x,y))
curl|c = curl(Fx,Fy [,hx,hy])|z component of the curl of a 2-D vector field.|[x,y]=meshgrid(-1:0.5:1); disp(curl(-y,x))
del2|L = del2(A [,h])|Discrete Laplacian (one quarter of the 5-point stencil).|del2(magic(4))
xcov|c = xcov(x [,y])|Cross-covariance (cross-correlation of the mean-removed signals).|xcov([1 2 3 4])
eigs|d = eigs(A [,k,which]) / [d,v] = eigs(...)|k eigenvalues of A chosen by which (LM SM LA SA LR SR LI SI).|eigs(diag(1:10),3,"SM")
svds|s = svds(A [,k])  /  [U,S,V] = svds(A,k)|k largest singular values.|svds(magic(4),2)
agm|y = agm(a,b)|Arithmetic–geometric mean.|agm(1,2)
ellipj|[sn,cn,dn] = ellipj(u,m)|Jacobi elliptic functions (parameter m).|[sn,cn,dn]=ellipj(0.5,0.3)
balanc|[Ab,X] = balanc(A)|Balance a matrix by diagonal similarity scaling.|[Ab,X]=balanc([1 100;0.01 1])
interp3|vi = interp3(x,y,z,v,xi,yi,zi)|Trilinear interpolation in a 3-D array.|v=ones(2,2,2); interp3(1:2,1:2,1:2,v,1.5,1.5,1.5)
gradient|[gx,gy] = gradient(A [,hx,hy])|Numerical gradient; two outputs for matrices.|[gx,gy]=gradient([1 2 3;4 5 6;7 8 9])`);
addNews('Step 144 – More math','New: divergence, curl, del2, xcov, eigs, svds, agm, ellipj, balanc, interp3; gradient returns [gx,gy] for matrices.');
nlTest('step144','[gx,gy]=gradient([1 2 3;4 5 6;7 8 10]); disp(gy(1,1))','3.');
nlTest('step144','[x,y]=meshgrid(-1:1,-1:1); disp(divergence(x,y))','2.');
nlTest('step144','[x,y]=meshgrid(-1:1,-1:1); disp(curl(-y,x))','2.');
nlTest('step144','disp(del2([1 4 9 16;1 4 9 16;1 4 9 16;1 4 9 16]))','0.5');
nlTest('step144','disp(eigs(diag(1:10),2))','10.');
nlTest('step144','d=eigs(diag(1:10),2,"SM"); disp(d(1))','1.');
nlTest('step144','[d,v]=eigs([2 0;0 5],1); disp(d)','5.');
nlTest('step144','disp(svds([3 0;0 4],1))','4.');
nlTest('step144','disp(agm(1,2))','1.456791');
nlTest('step144','[sn,cn,dn]=ellipj(0.5,0.3); disp(round(sn*1e6)/1e6)','0.47');
nlTest('step144','[sn,cn,dn]=ellipj(0.7,0); disp(abs(sn-sin(0.7))<1e-12)','T');
nlTest('step144','[Ab,X]=balanc([1 100;0.01 1]); disp(Ab(1,2))','0.78125');
nlTest('step144','v=ones(2,2,2); disp(interp3(1:2,1:2,1:2,v,1.5,1.5,1.5))','1.');
nlTest('step144','disp(xcov([1 2 3 4]))','5.');
})();}catch(e){console.error('step 144 failed',e);}


