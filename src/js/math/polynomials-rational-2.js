/* ===== Step 145 (plan step 4/20): polynomials & rational functions III – polyder(a,b,c)/[q,d]=polyder(b,a), polyint(p,k), varn(p,"t") renames, [n,d]=simp(n,d), gcd/lcm of 3+ polynomials, bezout, invr/inv of polynomials and rational functions, tf("s")/tf("z") ===== */
try{(function(){
const asP=(x,n)=>{if(isPl(x))return x;if(x&&!isStr(x)&&!x.fn&&x.d&&x.d.length===1&&!x.im)return PLV([x.d[0]],[1],null);throw Error(n+': polynomial expected');};
const num1=(v,n)=>{if(!v||isStr(v)||!v.d||v.d.length!==1)throw Error(n+': scalar expected');return v.d[0];};
const dvec=(v,n)=>{if(!v||isStr(v)||!v.d||v.fn)throw Error(n+': numeric vector expected');return v.d.slice();};
const vec=c=>M(1,c.length,c);
/* previous implementation of n: polynomial arguments go to PF[n] directly (the generic guard wrapper dispatches back to PF) */
const prev=n=>{const f=F[n],q=PF[n];return a=>(q&&a.some(isPl))?q(a):f(a);};
/* descending-order helpers (Matlab convention) */
const dMul=(a,b)=>{const r=new Array(a.length+b.length-1).fill(0);a.forEach((x,i)=>b.forEach((y,j)=>{r[i+j]+=x*y;}));return r;};
const dAdd=(a,b)=>{const n=Math.max(a.length,b.length),r=new Array(n).fill(0);a.forEach((x,i)=>{r[n-a.length+i]+=x;});b.forEach((x,i)=>{r[n-b.length+i]+=x;});return r;};
const dDer=c=>{const n=c.length-1;return n<=0?[0]:c.slice(0,n).map((x,i)=>x*(n-i));};
const dTrim=c=>{let i=0;while(i<c.length-1&&c[i]===0)i++;return c.slice(i);};
/* polyder */
const pd0=prev('polyder');
F.polyder=a=>{
  if(!a.length)throw Error('polyder: Wrong number of input arguments.');
  if(a.some(isPl)){
    if(a.length===1){const p=a[0];return p.dn.length>1?PF.derivat([p]):pd0([p]);}
    let r=asP(a[0],'polyder');for(let i=1;i<a.length;i++)r=plOp('mul',r,asP(a[i],'polyder'));
    return PF.derivat([r]);}
  if(a.length===1)return pd0(a);
  let c=dvec(a[0],'polyder');for(let i=1;i<a.length;i++)c=dMul(c,dvec(a[i],'polyder'));
  return vec(dTrim(dDer(c)));};
FM.polyder=(a,nout)=>{
  if(nout<2)return [F.polyder(a)];
  if(a.length!==2)throw Error('polyder: [q, d] = polyder(b, a) needs exactly two input arguments.');
  const b=dvec(a[0],'polyder'),d=dvec(a[1],'polyder');
  const q=dAdd(dMul(dDer(b),d),dMul(dDer(d),b).map(x=>-x));
  return [vec(dTrim(q)),vec(dTrim(dMul(d,d)))];};
/* polyint(p,k) */
const pi0=prev('polyint');
F.polyint=a=>{
  if(a.length&&isPl(a[0])){const r=pi0([a[0]]);if(a[1]){const k=num1(a[1],'polyint');return plOp('add',r,PLV([k],[1],r.v));}return r;}
  return pi0(a);};
/* varn(p,"t") renames the variable */
const vn0=prev('varn');
F.varn=a=>{
  if(a[0]&&a[0].pm)return STR((a[0].pm.find(p=>p&&p.v&&p.pl&&p.pl.length>1)||a[0].pm.find(p=>p&&p.v)||{v:'x'}).v);
  if(a.length>=2&&isPl(a[0])){
    if(!isStr(a[1])||!/^[A-Za-z_][A-Za-z0-9_]*$/.test(a[1].str))throw Error('varn: Wrong type for input argument #2: a valid variable name expected.');
    const p=a[0];return{pl:p.pl.slice(),dn:p.dn.slice(),v:a[1].str,r:1,c:1,d:[NaN]};}
  return vn0(a);};
/* simp(n,d) and [n,d]=simp(n,d) */
const sp0=prev('simp');
const simp2=(x,y)=>{
  const v=x.v||y.v;if(x.dn.length>1||y.dn.length>1)throw Error('simp: polynomial numerator and denominator expected');
  const g=pGcd(x.pl,y.pl);let n=pDiv(x.pl,g)[1],d=pDiv(y.pl,g)[1];
  return [n,d,v];};
F.simp=a=>{
  if(a.length>=2){const t=simp2(asP(a[0],'simp'),asP(a[1],'simp'));return PLV(t[0],t[1],t[2]);}
  return sp0(a);};
FM.simp=(a,nout)=>{
  if(a.length>=2){const t=simp2(asP(a[0],'simp'),asP(a[1],'simp'));
    if(nout>=2)return [PLV(t[0],[1],t[2]),PLV(t[1],[1],t[2])];return [PLV(t[0],t[1],t[2])];}
  const r=sp0(a);if(nout>=2&&isPl(r))return [PLV(r.pl,[1],r.v),PLV(r.dn,[1],r.v)];return [r];};
/* gcd / lcm of three or more polynomials */
const g0=prev('gcd'),l0=prev('lcm');
F.gcd=a=>{if(a.length>2&&a.some(isPl)){let r=a[0];for(let i=1;i<a.length;i++)r=g0([r,a[i]]);return r;}return g0(a);};
F.lcm=a=>{if(a.length>2&&a.some(isPl)){let r=a[0];for(let i=1;i<a.length;i++)r=l0([r,a[i]]);return r;}return l0(a);};
/* bezout: extended Euclid on polynomials */
const tolT=c=>{const m=Math.max(1,...c.map(Math.abs));return pTrim(c.map(v=>Math.abs(v)<1e-10*m?0:v));};
FM.bezout=(a,nout)=>{
  if(a.length<2)throw Error('bezout: [g, a, b] = bezout(p, q)');
  if(nout===2)throw Error('bezout: polynomial matrices are not supported, use [g, a, b] = bezout(p, q) with a*p + b*q = g');
  const x=asP(a[0],'bezout'),y=asP(a[1],'bezout');
  if(x.dn.length>1||y.dn.length>1)throw Error('bezout: polynomial arguments expected');
  const v=x.v||y.v;
  let r0=x.pl.slice(),r1=y.pl.slice(),s0=[1],s1=[0],t0=[0],t1=[1];
  while(!pIsZero(r1)){
    const dv=pDiv(r0,r1),rem=tolT(dv[0]),qq=dv[1];
    const s2=pAdd(s0,pNeg(pMul(qq,s1))),t2=pAdd(t0,pNeg(pMul(qq,t1)));
    r0=r1;r1=rem;s0=s1;s1=s2;t0=t1;t1=t2;}
  const l=r0[r0.length-1]||1,sc=c=>c.map(z=>z/l);
  return [PLV(sc(r0),[1],v),PLV(sc(s0),[1],v),PLV(sc(t0),[1],v)];};
F.bezout=a=>FM.bezout(a,1)[0];
/* inverse of a polynomial / rational function */
F.invr=a=>{if(!a.length||!isPl(a[0])){if(a.length&&a[0]&&a[0].d&&a[0].d.length===1&&!isStr(a[0]))return S(1/a[0].d[0]);if(a.length)return F.inv(a);throw Error('invr: Wrong number of input arguments.');}
  const p=a[0];return plOp('div',PLV([1],[1],p.v),p);};
const inv0=prev('inv');
F.inv=a=>a.length&&isPl(a[0])?F.invr([a[0]]):inv0(a);
['polyder','polyint','varn','simp','gcd','lcm','bezout','invr','inv'].forEach(k=>{PF[k]=F[k];});
addHelp(`cat:Polynomials III (step 145)
polyder|q = polyder(p) / q = polyder(a,b,c) / [q,d] = polyder(b,a)|Derivative of a coefficient vector (highest power first), of a product of several polynomials, or of the quotient b/a (numerator q, denominator d). Also accepts polynomial and rational objects.|polyder([1 2],[1 3])
polyint|q = polyint(p) / q = polyint(p,k)|Integral of a coefficient vector or a polynomial, with optional integration constant k.|polyint(3*%s^2, 5)
varn|varn(p) / q = varn(p,"t")|Name of the polynomial variable, or the same polynomial renamed to variable t.|varn(%s^2+1, "t")
simp|r = simp(r) / [n,d] = simp(n,d)|Cancels common factors of a rational function, or of a numerator/denominator pair.|[n,d] = simp(%s^2-1, %s-1)
gcd/lcm|g = gcd(p,q,r) / m = lcm(p,q,r)|Greatest common divisor and least common multiple of two or more polynomials.|gcd(%s^2-1, %s^2-3*%s+2, %s-1)
bezout|g = bezout(p,q) / [g,a,b] = bezout(p,q)|Extended Euclid algorithm for polynomials: g is the monic gcd and a*p + b*q = g.|[g,a,b] = bezout(%s^2-1, %s^2-3*%s+2)
invr/inv|r = invr(p) / inv(p)|Inverse 1/p of a polynomial or rational function.|inv(%s+1)
tf|s = tf("s") / z = tf("z")|Polynomial variable, like Matlab tf(\"s\"); same as poly(0,\"s\") or %s.|s = tf("s"); g = 1/(s^2+s+1)
`);
addNews('Step 145 – Polynomials III','polyder(a,b,c) and [q,d]=polyder(b,a), polyint(p,k), varn(p,"t"), [n,d]=simp(n,d), gcd/lcm of several polynomials, bezout, invr and inv of polynomials, help pages for all of them.');
nlTest('step145','disp(polyder([1 2],[1 3]))','2.   5.');
nlTest('step145','disp(polyder([1 1],[1 2],[1 3]))','3.   12.   11.');
nlTest('step145','[q,d]=polyder([1],[1 1]); disp(q); disp(d)','1.   2.   1.');
nlTest('step145','[q,d]=polyder([1],[1 1]); disp(q)','-1.');
nlTest('step145','s=%s; disp(polyint(3*s^2,5))','5 +');
nlTest('step145','disp(polyint([3 2 1],5))','1.   1.   1.   5.');
nlTest('step145','x=%s; p=varn(x^2+1,"t"); disp(varn(p))','t');
nlTest('step145','s=%s; [n,d]=simp(s^2-1,s-1); disp(n)','1 + s');
nlTest('step145','s=%s; [n,d]=simp(s^2-1,s-1); disp(coeff(d))','1.');
nlTest('step145','s=%s; disp(gcd(s^2-1,s^2-3*s+2,s-1))','-1 + s');
nlTest('step145','s=%s; [g,a,b]=bezout(s^2-1,s^2-3*s+2); disp(g)','-1 + s');
nlTest('step145','s=%s; p=s^2-1; q=s^2-3*s+2; [g,a,b]=bezout(p,q); disp(degree(clean(a*p+b*q-g,1e-9)))','0.');
nlTest('step145','s=%s; disp(inv(s+1))','1 + s');
nlTest('step145','s=%s; disp(typeof(invr(s+1)))','rational');
nlTest('step145','s=tf("z"); disp(varn(s+1))','z');
})();}catch(e){console.error('step 145 failed',e);}

