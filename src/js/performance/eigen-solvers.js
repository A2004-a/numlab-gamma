/* ===== Step 152 (plan step 1/20): audit + performance – O(n^3) eigenvalues / eigenvectors / Schur / Hessenberg (Householder + shifted QR). spec(rand(80)) used to take 27 s; complex eigenvectors now work ===== */
try{(function(){
const nlz=n=>Array.from({length:n},()=>new Array(n).fill(0));
/* Householder reduction to Hessenberg form: returns {H (clean), V (orthogonal), W (raw, with reflector tails)} */
function orthesN(rows){
  const n=rows.length,H=rows.map(r=>r.slice()),V=nlz(n),ort=new Array(n).fill(0),hi=n-1;
  for(let m=1;m<=hi-1;m++){
    let sc=0;for(let i=m;i<=hi;i++)sc+=Math.abs(H[i][m-1]);
    if(sc!==0){
      let h=0;for(let i=hi;i>=m;i--){ort[i]=H[i][m-1]/sc;h+=ort[i]*ort[i];}
      let g=Math.sqrt(h);if(ort[m]>0)g=-g;
      h-=ort[m]*g;ort[m]-=g;
      for(let j=m;j<n;j++){let f=0;for(let i=hi;i>=m;i--)f+=ort[i]*H[i][j];f/=h;for(let i=m;i<=hi;i++)H[i][j]-=f*ort[i];}
      for(let i=0;i<=hi;i++){let f=0;for(let j=hi;j>=m;j--)f+=ort[j]*H[i][j];f/=h;for(let j=m;j<=hi;j++)H[i][j]-=f*ort[j];}
      ort[m]=sc*ort[m];H[m][m-1]=sc*g;
    }
  }
  for(let i=0;i<n;i++)for(let j=0;j<n;j++)V[i][j]=i===j?1:0;
  for(let m=hi-1;m>=1;m--){
    if(H[m][m-1]!==0){
      for(let i=m+1;i<=hi;i++)ort[i]=H[i][m-1];
      for(let j=m;j<=hi;j++){
        let g=0;for(let i=m;i<=hi;i++)g+=ort[i]*V[i][j];
        g=(g/ort[m])/H[m][m-1];
        for(let i=m;i<=hi;i++)V[i][j]+=g*ort[i];
      }
    }
  }
  for(let i=2;i<n;i++)for(let j=0;j<i-1;j++)H[i][j]=0;
  return{H:H,V:V};
}
/* Francis double-shift QR on Hessenberg H, accumulating V. Leaves the real Schur form in H, eigenvalues in d + i e */
function hqrN(H,V,d,e){
  const nn=H.length,low=0,high=nn-1,eps=Math.pow(2,-52);
  let n=nn-1,exshift=0,p=0,q=0,r=0,s=0,z=0,t,w,x,y,norm=0,iter=0,total=0;
  for(let i=0;i<nn;i++)for(let j=Math.max(i-1,0);j<nn;j++)norm+=Math.abs(H[i][j]);
  while(n>=low){
    let l=n;
    while(l>low){s=Math.abs(H[l-1][l-1])+Math.abs(H[l][l]);if(s===0)s=norm;if(Math.abs(H[l][l-1])<eps*s)break;l--;}
    if(l===n){H[n][n]+=exshift;d[n]=H[n][n];e[n]=0;n--;iter=0;}
    else if(l===n-1){
      w=H[n][n-1]*H[n-1][n];p=(H[n-1][n-1]-H[n][n])/2;q=p*p+w;z=Math.sqrt(Math.abs(q));
      H[n][n]+=exshift;H[n-1][n-1]+=exshift;x=H[n][n];
      if(q>=0){
        z=p>=0?p+z:p-z;d[n-1]=x+z;d[n]=d[n-1];if(z!==0)d[n]=x-w/z;e[n-1]=0;e[n]=0;
        x=H[n][n-1];s=Math.abs(x)+Math.abs(z);p=x/s;q=z/s;r=Math.sqrt(p*p+q*q);p/=r;q/=r;
        for(let j=n-1;j<nn;j++){z=H[n-1][j];H[n-1][j]=q*z+p*H[n][j];H[n][j]=q*H[n][j]-p*z;}
        for(let i=0;i<=n;i++){z=H[i][n-1];H[i][n-1]=q*z+p*H[i][n];H[i][n]=q*H[i][n]-p*z;}
        for(let i=low;i<=high;i++){z=V[i][n-1];V[i][n-1]=q*z+p*V[i][n];V[i][n]=q*V[i][n]-p*z;}
      }else{d[n-1]=x+p;d[n]=x+p;e[n-1]=z;e[n]=-z;}
      n-=2;iter=0;
    }else{
      if(++total>60*nn+200)throw Error('eig: the QR iteration did not converge');
      x=H[n][n];y=0;w=0;
      if(l<n){y=H[n-1][n-1];w=H[n][n-1]*H[n-1][n];}
      if(iter===10){exshift+=x;for(let i=low;i<=n;i++)H[i][i]-=x;s=Math.abs(H[n][n-1])+Math.abs(H[n-1][n-2]);x=y=0.75*s;w=-0.4375*s*s;}
      if(iter===30){s=(y-x)/2;s=s*s+w;if(s>0){s=Math.sqrt(s);if(y<x)s=-s;s=x-w/((y-x)/2+s);for(let i=low;i<=n;i++)H[i][i]-=s;exshift+=s;x=y=w=0.964;}}
      iter++;
      let m=n-2;
      while(m>=l){
        z=H[m][m];r=x-z;s=y-z;p=(r*s-w)/H[m+1][m]+H[m][m+1];q=H[m+1][m+1]-z-r-s;r=H[m+2][m+1];
        s=Math.abs(p)+Math.abs(q)+Math.abs(r);p/=s;q/=s;r/=s;
        if(m===l)break;
        if(Math.abs(H[m][m-1])*(Math.abs(q)+Math.abs(r))<eps*(Math.abs(p)*(Math.abs(H[m-1][m-1])+Math.abs(z)+Math.abs(H[m+1][m+1]))))break;
        m--;
      }
      for(let i=m+2;i<=n;i++){H[i][i-2]=0;if(i>m+2)H[i][i-3]=0;}
      for(let k=m;k<=n-1;k++){
        const notlast=(k!==n-1);
        if(k!==m){p=H[k][k-1];q=H[k+1][k-1];r=notlast?H[k+2][k-1]:0;x=Math.abs(p)+Math.abs(q)+Math.abs(r);if(x!==0){p/=x;q/=x;r/=x;}}
        if(x===0)break;
        s=Math.sqrt(p*p+q*q+r*r);if(p<0)s=-s;
        if(s!==0){
          if(k!==m)H[k][k-1]=-s*x;else if(l!==m)H[k][k-1]=-H[k][k-1];
          p+=s;x=p/s;y=q/s;z=r/s;q/=p;r/=p;
          for(let j=k;j<nn;j++){p=H[k][j]+q*H[k+1][j];if(notlast){p+=r*H[k+2][j];H[k+2][j]-=p*z;}H[k][j]-=p*x;H[k+1][j]-=p*y;}
          for(let i=0;i<=Math.min(n,k+3);i++){p=x*H[i][k]+y*H[i][k+1];if(notlast){p+=z*H[i][k+2];H[i][k+2]-=p*r;}H[i][k]-=p;H[i][k+1]-=p*q;}
          for(let i=low;i<=high;i++){p=x*V[i][k]+y*V[i][k+1];if(notlast){p+=z*V[i][k+2];V[i][k+2]-=p*r;}V[i][k]-=p;V[i][k+1]-=p*q;}
        }
      }
    }
  }
}
function cleanSchur(H,e){
  const n=H.length;
  for(let i=0;i<n;i++)for(let j=0;j<i-1;j++)H[i][j]=0;
  for(let i=0;i<n-1;i++)if(!(e[i]>0&&e[i+1]<0))H[i+1][i]=0;
}
function schurFull(rows){
  const n=rows.length;
  if(n===0)return{T:[],U:[],d:[],e:[]};
  if(n===1)return{T:[[rows[0][0]]],U:[[1]],d:[rows[0][0]],e:[0]};
  const o=orthesN(rows),d=new Array(n).fill(0),e=new Array(n).fill(0);
  hqrN(o.H,o.V,d,e);cleanSchur(o.H,e);
  return{T:o.H,U:o.V,d:d,e:e};
}
/* eigenvectors from the real Schur form: back-substitution with complex shifts, 2x2 blocks handled as units */
function schurVecs(T,U,d,e){
  const n=T.length,VR=nlz(n),VI=nlz(n);
  const tiny=Math.max(1e-300,Math.pow(2,-52)*Math.max(...T.flat().map(Math.abs),1e-300));
  let k=n-1;
  while(k>=0){
    const cpx=(k>0&&e[k-1]>0&&e[k]<0);
    const lr=cpx?d[k]:d[k],li=cpx?e[k-1]:0;
    const xr=new Array(n).fill(0),xi=new Array(n).fill(0);
    let i;
    if(cpx){xr[k-1]=T[k-1][k];xr[k]=lr-T[k-1][k-1];xi[k]=li;i=k-2;}
    else{xr[k]=1;i=k-1;}
    const top=k;
    while(i>=0){
      const blk=(i>0&&T[i][i-1]!==0);
      const lo=blk?i-1:i;
      let r1r=0,r1i=0,r2r=0,r2i=0;
      for(let j=i+1;j<=top;j++){
        const hr=T[lo][j];if(hr!==0){r1r-=hr*xr[j];r1i-=hr*xi[j];}
        if(blk){const h2=T[i][j];if(h2!==0){r2r-=h2*xr[j];r2i-=h2*xi[j];}}
      }
      if(!blk){
        let dr=T[i][i]-lr,di=-li;if(Math.abs(dr)+Math.abs(di)<tiny){dr=tiny;di=0;}
        const den=dr*dr+di*di;xr[i]=(r1r*dr+r1i*di)/den;xi[i]=(r1i*dr-r1r*di)/den;i--;
      }else{
        const a=T[i-1][i-1]-lr,b=T[i-1][i],c=T[i][i-1],dd=T[i][i]-lr,ai=-li,di=-li;
        /* [[a+ai*i, b],[c, dd+di*i]] x = r */
        let detR=(a*dd-ai*di)-b*c,detI=a*di+ai*dd;
        if(Math.abs(detR)+Math.abs(detI)<tiny){detR=tiny;detI=0;}
        const dn=detR*detR+detI*detI;
        /* x1 = (r1*(dd+di i) - b*r2)/det ; x2 = ((a+ai i)*r2 - c*r1)/det */
        const n1r=r1r*dd-r1i*di-b*r2r,n1i=r1r*di+r1i*dd-b*r2i;
        const n2r=a*r2r-ai*r2i-c*r1r,n2i=a*r2i+ai*r2r-c*r1i;
        xr[i-1]=(n1r*detR+n1i*detI)/dn;xi[i-1]=(n1i*detR-n1r*detI)/dn;
        xr[i]=(n2r*detR+n2i*detI)/dn;xi[i]=(n2i*detR-n2r*detI)/dn;
        i-=2;
      }
    }
    const vr=new Array(n).fill(0),vi=new Array(n).fill(0);
    for(let a=0;a<n;a++){const Ua=U[a];let sr=0,si=0;for(let j=0;j<=top;j++){const u=Ua[j];if(u!==0){sr+=u*xr[j];si+=u*xi[j];}}vr[a]=sr;vi[a]=si;}
    let nr=0,big=0,bi=0;for(let a=0;a<n;a++){const m2=vr[a]*vr[a]+vi[a]*vi[a];nr+=m2;if(m2>big){big=m2;bi=a;}}
    nr=Math.sqrt(nr)||1;
    let cr=1,ci=0;if(cpx&&big>0){const mb=Math.sqrt(big);cr=vr[bi]/mb;ci=-vi[bi]/mb;}
    const col=cpx?k-1:k;
    for(let a=0;a<n;a++){
      const pr=(vr[a]*cr-vi[a]*ci)/nr,pi=(vr[a]*ci+vi[a]*cr)/nr;
      VR[a][col]=pr;VI[a][col]=pi;
      if(cpx){VR[a][k]=pr;VI[a][k]=-pi;}
    }
    k-=cpx?2:1;
  }
  return{VR:VR,VI:VI};
}
const flat=a=>{const o=[];for(const r of a)for(const x of r)o.push(x);return o;};
function eigDecomp(rows,wantV){
  const n=rows.length,s=schurFull(rows),d=s.d,e=s.e;
  const cplx=e.some(v=>v!==0);
  let ord=d.map((_,i)=>i);
  if(!cplx)ord.sort((a,b)=>d[a]-d[b]);
  const res={n:n,re:ord.map(i=>d[i]),im:ord.map(i=>e[i]),cplx:cplx};
  if(wantV){
    const v=schurVecs(s.T,s.U,d,e);
    res.VR=v.VR.map(r=>ord.map(i=>r[i]));res.VI=v.VI.map(r=>ord.map(i=>r[i]));
  }
  return res;
}
/* global helper used by roots(), poly, control functions */
eigC=function(rows){const s=schurFull(rows);return{re:s.d,im:s.e};};
const oldF=F.eig,oldFM=FM.eig,oldSchur=FM.schur,oldHess=FM.hess;
const symOf=m=>isSymRows(rowsOf(m));
const prep=a=>{
  if(a.length>=2&&!isStr(a[1])&&a[1].r===a[0].r&&a[1].c===a[0].c)return[matmul(inv(a[1]),a[0])];
  return a;
};
F.eig=a=>{
  if(!a.length||isStr(a[0])||a[0].fn)return oldF(a);
  if(hasIm(a[0]))throw Error('eig: complex matrices are not supported');
  const b=prep(a),m=needSq(b[0],'eig');
  if(m.d.length<=1||symOf(m))return oldF(b);
  if(m.d.some(x=>!isFinite(x)))throw Error('eig: matrix contains Inf or NaN');
  const r=eigDecomp(rowsOf(m),false);
  return r.cplx?CX(r.n,1,r.re,r.im):M(r.n,1,r.re);
};
FM.eig=(a,nout)=>{
  if(!a.length||isStr(a[0])||a[0].fn)return oldFM(a,nout);
  if(hasIm(a[0]))throw Error('eig: complex matrices are not supported');
  const b=prep(a),m=needSq(b[0],'eig');
  if(m.d.length<=1||symOf(m))return oldFM(b,nout);
  if(m.d.some(x=>!isFinite(x)))throw Error('eig: matrix contains Inf or NaN');
  const r=eigDecomp(rowsOf(m),true),n=r.n;
  const diagRe=new Array(n*n).fill(0),diagIm=new Array(n*n).fill(0);
  for(let i=0;i<n;i++){diagRe[i*n+i]=r.re[i];diagIm[i*n+i]=r.im[i];}
  if(r.cplx)return[CX(n,n,flat(r.VR),flat(r.VI)),CX(n,n,diagRe,diagIm)];
  return[M(n,n,flat(r.VR)),M(n,n,diagRe)];
};
F.spec=F.eig;FM.spec=FM.eig;
FM.schur=(a,nout)=>{
  const m=needSq(a[0],'schur'),rows=rowsOf(m);
  if(m.d.length<=1||isSymRows(rows))return oldSchur(a,nout);
  const s=schurFull(rows);return[fromRows(s.U),fromRows(s.T)];
};
F.schur=a=>FM.schur(a,2)[1];
FM.hess=(a,nout)=>{
  const m=needSq(a[0],'hess'),o=orthesN(rowsOf(m));return[fromRows(o.V),fromRows(o.H)];
};
F.hess=a=>FM.hess(a,2)[1];
window.nlSchurFull=schurFull;window.nlSchurVecs=schurVecs;
const t=(c,x)=>nlTest('step152',c,x);
t('A=rand(60,60); [V,D]=spec(A); disp(norm(A*V-V*D,"fro")<1e-8)','T');
t('A=[1 2;3 4]; [V,D]=spec(A); disp(norm(A*V-V*D)<1e-12)','T');
t('A=[0 1;-1 0]; e=spec(A); disp(imag(e(1)))','1.');
t('A=[0 1;-1 0]; [V,D]=spec(A); disp(norm(A*V-V*D,"fro")<1e-12)','T');
t('A=[1 1;0 1]; disp(spec(A))','1.');
t('A=rand(70,70); [U,T]=schur(A); disp(norm(U*T*U\'-A,"fro")<1e-9)','T');
t('A=rand(40,40); [U,T]=schur(A); disp(norm(U\'*U-eye(40,40),"fro")<1e-10)','T');
t('A=rand(30,30); [U,T]=schur(A); disp(norm(tril(T,-2),"fro")==0)','T');
t('A=rand(50,50); [P,H]=hess(A); disp(norm(P*H*P\'-A,"fro")<1e-9)','T');
t('disp(size(spec(rand(100,100))))','100.');
t('disp(roots([1 -6 11 -6]))','3.');
t('A=[2 0 0;1 3 0;4 5 6]; disp(spec(A))','6.');
t('A=[4 1;2 3]; e=spec(A); disp(abs(e(1)-2)<1e-12|abs(e(1)-5)<1e-12)','T');
t('A=rand(30,30); e=spec(A); disp(abs(sum(e)-trace(A))<1e-9)','T');
t('A=rand(30,30); e=spec(A); disp(abs(prod(e)-det(A))<1e-9*max(1,abs(det(A))))','T');
addHelp(`cat:Linear algebra (step 152)\nspec|[V,D] = spec(A)|Eigenvalues/eigenvectors of any real square matrix (fast Hessenberg-QR, O(n^3)); complex eigenvectors are unit-normalised.|[V,D] = spec([0 1;-1 0])\nschur|[U,T] = schur(A)|Real Schur form, U orthogonal, T quasi-triangular; now O(n^3).|[U,T] = schur(rand(5,5))\nhess|[P,H] = hess(A)|Hessenberg form by Householder reflections, now O(n^3).|[P,H] = hess(rand(5,5))`);
addNews('Step 152 – Faster linear algebra','Eigenvalues, eigenvectors, schur and hess now use an O(n^3) Hessenberg + shifted-QR algorithm: spec(rand(80,80)) dropped from 27 s to a few milliseconds. [V,D]=spec(A) now returns complex eigenvectors for matrices with complex eigenvalues.');
})();}catch(e){console.error('step 152 failed',e);}

