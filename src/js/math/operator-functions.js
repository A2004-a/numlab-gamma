/* ===== Step 120 (plan step 3/20): function gap fill – operator functions (plus, mldivide...), cart2pol/pol2cart/cart2sph/sph2cart, residue, polyvalm, vecnorm, totient, moebius, lambertw, ellipke, zeta, repelem ... ===== */
(function(){
const chk=(v,n)=>{if(!v||isStr(v)||v.fn||!Array.isArray(v.d))throw Error(n+': numeric argument expected');return v;};
/* ---- operators as functions ---- */
const OPS={plus:'+',minus:'-',times:'.*',rdivide:'./',power:'.^',mtimes:'*',mrdivide:'/',mldivide:'\\',mpower:'^',eq:'==',ne:'~=',lt:'<',le:'<=',gt:'>',ge:'>=',and:'&',or:'|'};
const bin=(op,x,y)=>{scope.set('__o1_',x);scope.set('__o2_',y);try{return evaluate('__o1_'+op+'__o2_');}finally{scope.delete('__o1_');scope.delete('__o2_');}};
Object.keys(OPS).forEach(k=>{if(k==='and'||k==='or')return;const op=OPS[k];
  F[k]=a=>{if(a.length<2)throw Error(k+': at least two arguments expected');let r=a[0];for(let i=1;i<a.length;i++)r=bin(op,r,a[i]);return r;};});
F.uminus=a=>{scope.set('__o1_',a[0]);try{return evaluate('-__o1_');}finally{scope.delete('__o1_');}};
/* ---- coordinates ---- */
const e2=(a,b,f)=>elem(chk(a,'coord'),chk(b,'coord'),f);
const hyp=(a,b)=>e2(a,b,Math.hypot);
FM.cart2pol=(a,n)=>{if(a.length<2)throw Error('cart2pol: cart2pol(x,y[,z])');const th=e2(a[1],a[0],Math.atan2),r=hyp(a[0],a[1]);return a[2]?[th,r,a[2]]:[th,r];};
FM.pol2cart=(a,n)=>{if(a.length<2)throw Error('pol2cart: pol2cart(theta,rho[,z])');const x=e2(a[1],a[0],(r,t)=>r*Math.cos(t)),y=e2(a[1],a[0],(r,t)=>r*Math.sin(t));return a[2]?[x,y,a[2]]:[x,y];};
FM.cart2sph=(a,n)=>{if(a.length<3)throw Error('cart2sph: cart2sph(x,y,z)');const h=hyp(a[0],a[1]);return [e2(a[1],a[0],Math.atan2),e2(a[2],h,Math.atan2),hyp(h,a[2])];};
FM.sph2cart=(a,n)=>{if(a.length<3)throw Error('sph2cart: sph2cart(azimuth,elevation,r)');
  const rc=e2(a[2],a[1],(r,e)=>r*Math.cos(e));return [e2(rc,a[0],(q,t)=>q*Math.cos(t)),e2(rc,a[0],(q,t)=>q*Math.sin(t)),e2(a[2],a[1],(r,e)=>r*Math.sin(e))];};
['cart2pol','pol2cart','cart2sph','sph2cart'].forEach(k=>{F[k]=a=>FM[k](a,1)[0];});
F.atan2d=a=>elem(chk(a[0],'atan2d'),chk(a[1],'atan2d'),(y,x)=>Math.atan2(y,x)*180/Math.PI);
/* ---- partial fractions ---- */
const trim=v=>{v=v.slice();while(v.length>1&&v[0]===0)v.shift();return v;};
function pdiv(b,a){b=b.slice();const q=[];const n=b.length-a.length;if(n<0)return{q:[0],r:b};for(let i=0;i<=n;i++){const c=b[i]/a[0];q.push(c);for(let j=0;j<a.length;j++)b[i+j]-=c*a[j];}return{q:q,r:trim(b.slice(n+1))};}
const cmul=(x,y)=>[x[0]*y[0]-x[1]*y[1],x[0]*y[1]+x[1]*y[0]];
const cdiv=(x,y)=>{const d=y[0]*y[0]+y[1]*y[1];return[(x[0]*y[0]+x[1]*y[1])/d,(x[1]*y[0]-x[0]*y[1])/d];};
const pev=(c,z)=>{let r=[0,0];for(const k of c){r=cmul(r,z);r[0]+=k;}return r;};
FM.residue=(a,n)=>{
  const b=trim(chk(a[0],'residue').d),d=trim(chk(a[1],'residue').d);
  if(d.length<2||d[0]===0)throw Error('residue: denominator must be a polynomial of degree >= 1');
  const dv=pdiv(b,d),rem=dv.r.length?dv.r:[0];
  const pr=F.roots([M(1,d.length,d)]);const P=pr.d.map((x,i)=>[x,pr.im?pr.im[i]:0]);
  for(let i=0;i<P.length;i++)for(let j=i+1;j<P.length;j++)if(Math.hypot(P[i][0]-P[j][0],P[i][1]-P[j][1])<1e-6*(1+Math.hypot(P[i][0],P[i][1])))throw Error('residue: repeated poles are not supported');
  const dd=d.slice(0,-1).map((c,i)=>c*(d.length-1-i));
  const R=P.map(p=>cdiv(pev(rem,p),pev(dd,p)));
  const k=(b.length>=d.length)?dv.q:[];
  return [CX(R.length,1,R.map(x=>x[0]),R.map(x=>x[1])),CX(P.length,1,P.map(x=>x[0]),P.map(x=>x[1])),k.length?M(1,k.length,k):M(0,0,[])];};
F.residue=a=>FM.residue(a,1)[0];
F.polyvalm=a=>{const p=chk(a[0],'polyvalm'),A=chk(a[1],'polyvalm');if(A.r!==A.c)throw Error('polyvalm: square matrix expected');
  const n=A.r,I=M(n,n,Array.from({length:n*n},(_,i)=>i%(n+1)===0?1:0));let R=M(n,n,new Array(n*n).fill(0));
  p.d.forEach(c=>{R=matmul(R,A);R=M(n,n,R.d.map((x,i)=>x+c*I.d[i]));});return R;};
/* ---- misc ---- */
F.vecnorm=a=>{const A=chk(a[0],'vecnorm'),p=a[1]&&!isStr(a[1])&&a[1].d.length?a[1].d[0]:2,dim=a[2]?a[2].d[0]:(A.r===1?2:1);
  const nrm=v=>p===Infinity?NLMXMAX(v.map(Math.abs)):p===1?v.reduce((s,x)=>s+Math.abs(x),0):Math.pow(v.reduce((s,x)=>s+Math.pow(Math.abs(x),p),0),1/p);
  const rows=rowsOf(A);if(dim===1){const o=[];for(let j=0;j<A.c;j++)o.push(nrm(rows.map(r=>r[j])));return M(1,A.c,o);}return M(A.r,1,rows.map(nrm));};
const phi=n=>{let r=n,m=n;for(let p=2;p*p<=m;p++)if(m%p===0){while(m%p===0)m/=p;r-=r/p;}if(m>1)r-=r/m;return r;};
F.totient=a=>map(chk(a[0],'totient'),x=>phi(Math.round(x)));
F.moebius=a=>map(chk(a[0],'moebius'),x=>{let n=Math.round(x),c=0;if(n<1)return 0;for(let p=2;p*p<=n;p++)if(n%p===0){n/=p;if(n%p===0)return 0;c++;}if(n>1)c++;return c%2?-1:1;});
F.realsqrt=a=>map(chk(a[0],'realsqrt'),x=>{if(x<0)throw Error('realsqrt: argument must be >= 0');return Math.sqrt(x);});
F.reallog=a=>map(chk(a[0],'reallog'),x=>{if(x<0)throw Error('reallog: argument must be >= 0');return Math.log(x);});
F.realpow=a=>elem(chk(a[0],'realpow'),chk(a[1],'realpow'),(x,y)=>{const r=Math.pow(x,y);if(Number.isNaN(r)&&!Number.isNaN(x)&&!Number.isNaN(y))throw Error('realpow: result would be complex');return r;});
if(!F.phase&&F.angle)F.phase=F.angle;
const lw=x=>{if(x<-1/Math.E)return NaN;if(x===0)return 0;let w=x<1?(x<-0.3?-0.5:x):Math.log(x)-Math.log(Math.log(x)+1);if(x>3)w=Math.log(x)-Math.log(Math.log(x));for(let i=0;i<60;i++){const e=Math.exp(w),f=w*e-x,d=e*(w+1)-(w+2)*f/(2*w+2||1e-300);const nw=w-f/d;if(Math.abs(nw-w)<1e-15*(1+Math.abs(nw))){w=nw;break;}w=nw;}return w;};
F.lambertw=a=>map(chk(a[0],'lambertw'),lw);
FM.ellipke=(a,n)=>{const m=chk(a[0],'ellipke');const K=x=>{if(x>=1)return Infinity;let A=1,B=Math.sqrt(1-x);for(let i=0;i<40&&Math.abs(A-B)>1e-16;i++){const t=(A+B)/2;B=Math.sqrt(A*B);A=t;}return Math.PI/(2*A);};
  const E=x=>{if(x===1)return 1;let A=1,B=Math.sqrt(1-x),C=Math.sqrt(x),s=x/2,p=0.5;for(let i=0;i<40&&Math.abs(C)>1e-17;i++){const t=(A+B)/2,c=(A-B)/2;B=Math.sqrt(A*B);A=t;C=c;p*=2;s+=p*c*c;}return Math.PI/(2*A)*(1-s);};
  return [map(m,K),map(m,E)];};
F.ellipke=a=>FM.ellipke(a,1)[0];
F.zeta=a=>map(chk(a[0],'zeta'),s=>{if(s<=1)return s===1?Infinity:NaN;const N=12;let t=0;for(let k=1;k<N;k++)t+=Math.pow(k,-s);t+=Math.pow(N,1-s)/(s-1)+0.5*Math.pow(N,-s);
  const B=[1/6,-1/30,1/42,-1/30,5/66,-691/2730];let f=s,pw=Math.pow(N,-s-1),fac=2;for(let j=0;j<B.length;j++){t+=B[j]/fac*f*pw;f*=(s+2*j+1)*(s+2*j+2);fac*=(2*j+3)*(2*j+4);pw/=N*N;}return t;});
F.repelem=a=>{const A=chk(a[0],'repelem');const rr=a[1]?a[1].d[0]:1;
  if(a.length===2||!a[2]){if(A.r===1||A.c===1){const o=[];A.d.forEach(x=>{for(let i=0;i<rr;i++)o.push(x);});return A.c===1&&A.r>1?M(o.length,1,o):M(1,o.length,o);}return F.repmat([A,M(1,1,[rr])]);}
  const cc=a[2].d[0],rows=rowsOf(A),o=[];rows.forEach(r=>{const line=[];r.forEach(x=>{for(let j=0;j<cc;j++)line.push(x);});for(let i=0;i<rr;i++)o.push(line);});return fromRows(o);};
addNews('Step 120 – Function gap fill','plus/minus/times/rdivide/mtimes/mldivide/mrdivide/power/mpower/eq/ne/lt/le/gt/ge/uminus as functions; cart2pol, pol2cart, cart2sph, sph2cart, [r,p,k]=residue(b,a), polyvalm, vecnorm, totient, moebius, realsqrt/reallog/realpow, lambertw, ellipke, zeta, repelem, atan2d.');
nlTest('step120','disp(plus(1,2,3))','6.');
nlTest('step120','disp(mldivide([2 0;0 4],[2;4]))','1.');
nlTest('step120','[t,r]=cart2pol(1,1); disp(round(r*1000))','1414.');
nlTest('step120','[x,y]=pol2cart(0,2); disp(x)','2.');
nlTest('step120','[r,p,k]=residue([1],[1 3 2]); disp(r\')','-1.   1.');
nlTest('step120','disp(polyvalm([1 0 1],[1 2;3 4]))','8.');
nlTest('step120','disp(vecnorm([3 4;0 0]))','3.   4.');
nlTest('step120','disp(totient(10))','4.');
nlTest('step120','disp(round(lambertw(1)*1e6))','567143.');
nlTest('step120','disp(round(zeta(2)*1e6))','1644934.');
nlTest('step120','disp(repelem([1 2],2))','1.   1.   2.   2.');
})();


