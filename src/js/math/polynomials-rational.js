/* ===== Step 121 (plan step 4/20): polynomials & rational functions II – polyder/polyint on polynomials, horner(p,q) composition, gcd/lcm of two polynomials, ldiv, sylvester, factors, tf("s") ===== */
(function(){
const asP=(x,n)=>{if(isPl(x))return x;if(x&&!isStr(x)&&!x.fn&&isS(x))return PLV([x.d[0]],[1],'s');throw Error(n+': polynomial expected');};
const pOnly=(x,n)=>{const p=asP(x,n);if(p.dn.length>1)throw Error(n+': polynomial (not rational) expected');return p;};
const pfh=PF.horner;
const old={polyder:F.polyder,polyint:F.polyint,horner:F.horner,gcd:F.gcd,lcm:F.lcm,tf:F.tf};
F.polyder=a=>{if(isPl(a[0])){const p=pOnly(a[0],'polyder');const c=p.pl.slice(1).map((x,i)=>x*(i+1));return PLV(c.length?c:[0],[1],p.v);}return old.polyder(a);};
F.polyint=a=>{if(isPl(a[0])){const p=pOnly(a[0],'polyint');return PLV([0].concat(p.pl.map((x,i)=>x/(i+1))),[1],p.v);}return old.polyint(a);};
const comp=(c,q)=>{let r=PLV([0],[1],q.v);for(let k=c.length-1;k>=0;k--){r=plOp('mul',r,q);r=plOp('add',r,PLV([c[k]],[1],q.v));}return r;};
F.horner=a=>{
  if(a.length>=2&&isPl(a[0])&&isPl(a[1])){const p=a[0],q=a[1];const n=comp(p.pl,q);if(p.dn.length===1)return n;return plOp('div',n,comp(p.dn,q));}
  return a.some(isPl)?pfh(a):old.horner(a);};
const gl=(name,fn)=>a=>{if(a.length===2&&(isPl(a[0])||isPl(a[1]))){const p=pOnly(a[0],name),q=pOnly(a[1],name);return fn(p,q);}return (name==='gcd'?old.gcd:old.lcm)(a);};
F.gcd=gl('gcd',(p,q)=>PLV(pGcd(p.pl,q.pl),[1],p.v));
F.lcm=gl('lcm',(p,q)=>{const g=pGcd(p.pl,q.pl);return PLV(pMul(pDiv(p.pl,g)[1],q.pl),[1],p.v);});
F.ldiv=a=>{
  const nP=asP(a[0],'ldiv'),k=Math.round(a[a.length-1].d[0]);if(!(k>=1&&k<=1e6))throw Error('ldiv: Wrong value for the number of coefficients: Must be between 1 and 1e6.');const d0=a.length>=3?a[1]:null;
  let num,den;if(d0){num=asP(a[0],'ldiv').pl.slice().reverse();den=asP(d0,'ldiv').pl.slice().reverse();}else{num=nP.pl.slice().reverse();den=nP.dn.slice().reverse();}
  const m=den.length-1;if(num.length-1>m)throw Error('ldiv: the rational function must be proper');
  num=new Array(den.length-num.length).fill(0).concat(num);
  const out=[];let rem=num.slice();
  for(let i=0;i<=k;i++){const c=rem[0]/den[0];if(i>0)out.push(c);for(let j=0;j<den.length;j++)rem[j]-=c*den[j];rem.shift();rem.push(0);}
  return M(k,1,out);};
F.sylvester=a=>{const p=pOnly(a[0],'sylvester').pl.slice().reverse(),q=pOnly(a[1],'sylvester').pl.slice().reverse();
  const m=p.length-1,n=q.length-1,N=m+n,rows=[];
  for(let i=0;i<n;i++){const r=new Array(N).fill(0);p.forEach((x,j)=>{r[i+j]=x;});rows.push(r);}
  for(let i=0;i<m;i++){const r=new Array(N).fill(0);q.forEach((x,j)=>{r[i+j]=x;});rows.push(r);}
  return fromRows(rows);};
F.factors=a=>{
  const p=pOnly(a[0],'factors');const r=F.roots([M(1,p.pl.length,p.pl.slice().reverse())]);
  const re=r.d,im=r.im||re.map(()=>0),used=new Array(re.length).fill(false),out=[];
  for(let i=0;i<re.length;i++){if(used[i])continue;used[i]=true;
    if(Math.abs(im[i])<1e-9){out.push(PLV([-re[i],1],[1],p.v));continue;}
    for(let j=i+1;j<re.length;j++)if(!used[j]&&Math.abs(re[j]-re[i])<1e-7&&Math.abs(im[j]+im[i])<1e-7){used[j]=true;break;}
    out.push(PLV([re[i]*re[i]+im[i]*im[i],-2*re[i],1],[1],p.v));}
  return {ct:'list',items:out,names:null,r:1,c:1,d:[NaN]};};
F.tf=a=>{if(a.length===1&&isStr(a[0])&&/^[A-Za-z]\w*$/.test(a[0].str))return PLV([0,1],[1],a[0].str);return old.tf(a);};
['polyder','polyint','horner','gcd','lcm','ldiv','sylvester','factors'].forEach(k=>{PF[k]=F[k];});
addNews('Step 121 – Polynomials II','polyder/polyint accept polynomials, horner(p,q) composes polynomials, gcd(p,q)/lcm(p,q), ldiv (Markov parameters), sylvester, factors (real irreducible factors), tf("s").');
nlTest('step121','s=%s; disp(polyder(s^3+s))','1 + 3s');
nlTest('step121','s=%s; disp(polyint(3*s^2))','s');
nlTest('step121','s=%s; disp(horner(s^2,s+1))','1 + 2s');
nlTest('step121','s=%s; disp(gcd(s^2-1,s+1))','1 + s');
nlTest('step121','s=%s; disp(lcm(s+1,s-1))','-1');
nlTest('step121','s=%s; disp(sum(ldiv(1/(s+1),3)))','1.');
nlTest('step121','s=%s; disp(sylvester(s+1,s^2+1))','1.');
nlTest('step121','s=%s; L=factors(s^2+3*s+2); disp(size(L))','2.');
nlTest('step121','s=tf("s"); disp(s^2)','s');
})();
