/* ===== Step 133 (plan step 3/20): bdiag quapro sinm cosm partfrac househ digamma ===== */
try{(function(){
/* Step 3: bdiag, quapro, sinm, cosm, partfrac, househ, digamma */
const hasC=m=>!!(m&&m.im&&m.im.some(x=>x!==0));
FM.bdiag=(a,k)=>{const A=a[0];if(A.r!==A.c)throw Error('bdiag: square matrix expected');
  const e=FM.spec([A],2),X=e[0],D=e[1];if(hasC(X)||hasC(D))throw Error('bdiag: complex eigenvalues are not supported');
  const n=A.r,ev=[];for(let i=0;i<n;i++)ev.push(D.d[i*n+i]);
  for(let i=0;i<n;i++)for(let j=i+1;j<n;j++)if(Math.abs(ev[i]-ev[j])<1e-9*(1+Math.abs(ev[i])))throw Error('bdiag: repeated eigenvalues are not supported');
  return[D,X];};
F.bdiag=a=>FM.bdiag(a,1)[0];
FM.quapro=(a,k)=>{const b=a.slice();while(b.length<4)b.push(M(0,0,[]));if(b[2]&&b[2].d&&b[2].d.length)b[2]=transpose(b[2]);
  const r=FM.qpsolve(b,3);return[r[0],r[2],r[1]];};
F.quapro=a=>FM.quapro(a,1)[0];
function scaled(A,f){const n=A.r;let nm=0;for(let i=0;i<n;i++){let s=0;for(let j=0;j<n;j++)s+=Math.abs(A.d[i*n+j]);nm=Math.max(nm,s);}
  let s=0;while(nm>0.5&&s<60){nm/=2;s++;}
  const B=M(n,n,A.d.map(x=>x/Math.pow(2,s)));
  const I=M(n,n,Array.from({length:n*n},(_,k)=>k%(n+1)===0?1:0));
  let T=B,Sn=B,Cn=I,Bp=I,fact=1;const B2=matmul(B,B);
  /* series: sin=B-B^3/3!+..., cos=I-B^2/2!+... */
  let pw=I,sin=M(n,n,new Array(n*n).fill(0)),cos=sin;
  let term=I;
  for(let k=0;k<14;k++){const sign=(k%2?-1:1);
    const t=M(n,n,term.d.map(x=>x*sign));
    cos=M(n,n,cos.d.map((x,i)=>x+t.d[i]));
    const ts=matmul(t,B);const tsd=ts.d.map(x=>x/((2*k+1)));
    sin=M(n,n,sin.d.map((x,i)=>x+tsd[i]));
    term=M(n,n,matmul(term,B2).d.map(x=>x/((2*k+1)*(2*k+2))));
    /* keep sin factorial consistent */
    term=term;
  }
  return{S:sin,C:cos,s};}
function sc(A){ /* direct, well-conditioned scaling and squaring */
  const n=A.r,I=M(n,n,Array.from({length:n*n},(_,k)=>k%(n+1)===0?1:0));
  let nm=0;for(let i=0;i<n;i++){let s=0;for(let j=0;j<n;j++)s+=Math.abs(A.d[i*n+j]);nm=Math.max(nm,s);}
  let s=0;while(nm>0.5&&s<60){nm/=2;s++;}
  const B=M(n,n,A.d.map(x=>x/Math.pow(2,s))),B2=matmul(B,B);
  let sin=M(n,n,B.d.slice()),cos=M(n,n,I.d.slice()),ts=B,tc=I;
  for(let k=1;k<14;k++){
    tc=M(n,n,matmul(tc,B2).d.map(x=>-x/((2*k-1)*(2*k))));cos=M(n,n,cos.d.map((x,i)=>x+tc.d[i]));
    ts=M(n,n,matmul(ts,B2).d.map(x=>-x/((2*k)*(2*k+1))));sin=M(n,n,sin.d.map((x,i)=>x+ts.d[i]));}
  for(let i=0;i<s;i++){const S2=M(n,n,matmul(sin,cos).d.map(x=>2*x)),C2=M(n,n,matmul(cos,cos).d.map((x,j)=>x-matmul(sin,sin).d[j]));sin=S2;cos=C2;}
  return{S:sin,C:cos};}
const sqm=(A,nm)=>{if(isStr(A)||A.r!==A.c)throw Error(nm+': square matrix expected');return A;};
F.sinm=a=>isS(a[0])?map(a[0],Math.sin):sc(sqm(a[0],'sinm')).S;
F.cosm=a=>isS(a[0])?map(a[0],Math.cos):sc(sqm(a[0],'cosm')).C;
F.househ=a=>{const x=a[0].d,n=x.length;let nm=Math.sqrt(x.reduce((s,v)=>s+v*v,0));if(!nm)return M(n,1,new Array(n).fill(0));
  const al=x[0]>=0?-nm:nm,v=x.slice();v[0]-=al;const vn=Math.sqrt(v.reduce((s,t)=>s+t*t,0))||1;return M(n,1,v.map(t=>t/vn));};
function dg(x){let r=0;if(x<=0&&Number.isInteger(x))return NaN;if(x<0)return dg(1-x)-Math.PI/Math.tan(Math.PI*x);
  while(x<6){r-=1/x;x+=1;}const f=1/(x*x);return r+Math.log(x)-0.5/x-f*(1/12-f*(1/120-f*(1/252-f*(1/240-f/132))));}
F.digamma=F.dlgamma=a=>map(a[0],dg);
FM.partfrac=a=>{const r=FM.residue(a,3);const R=r[0],P=r[1],K=r[2],t=[];
  if(K&&K.d&&K.d.length){t.push(K.d.map((c,i)=>{const p=K.d.length-1-i;return fmtPlain(c)+(p?'*s'+(p>1?'^'+p:''):'');}).join(' + '));}
  for(let i=0;i<R.d.length;i++){const p=P.d[i],c=R.d[i];if(Math.abs(c)<1e-12)continue;t.push(fmtPlain(c)+'/(s'+(p>0?' - '+fmtPlain(p):' + '+fmtPlain(-p))+')');}
  return[STR(t.join(' + ').replace(/\+ -/g,'- ')||'0')];};
F.partfrac=a=>FM.partfrac(a,1)[0];
addNews('Step 3 – math functions','New bdiag, quapro, sinm, cosm, partfrac, househ, digamma/dlgamma.');

})();}catch(e){console.error('patch failed',e);}
