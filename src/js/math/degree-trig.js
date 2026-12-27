/* ===== Step 154 (plan step 3/20): missing math functions – degree trig (cotd secd cscd acotd asecd acscd), cotg, harmean, uplus, airy(k,z), nchoosek(v,k) combinations, integer-typed bitand/bitor/bitxor/bitcmp, funm(A,"name") ===== */
try{(function(){
const real=(a,n)=>{const x=a[0];if(!x||isStr(x)||x.fn||!x.d)throw Error(n+': Wrong type for input argument #1: real matrix expected.');return x;};
const ew=(n,f)=>{F[n]=a=>{const x=real(a,n),o=M(x.r,x.c,x.d.map(f));if(x.dims)o.dims=x.dims.slice();return o;};};
const D=Math.PI/180,rd=x=>{let r=x%360;if(r<0)r+=360;return r;};
const sd=x=>{const r=rd(x);return r===0||r===180?0:r===90?1:r===270?-1:Math.sin(r*D);};
const cd=x=>{const r=rd(x);return r===90||r===270?0:r===0?1:r===180?-1:Math.cos(r*D);};
ew('cotd',x=>cd(x)/sd(x));ew('secd',x=>1/cd(x));ew('cscd',x=>1/sd(x));
ew('acotd',x=>Math.atan(1/x)/D);ew('asecd',x=>Math.acos(1/x)/D);ew('acscd',x=>Math.asin(1/x)/D);
ew('cotg',x=>1/Math.tan(x));
F.uplus=a=>a[0];
F.harmean=a=>{
  const x=real(a,'harmean');let o=a[1],dim=0;
  if(o&&isStr(o))dim=o.str==='r'?1:o.str==='c'?2:0;else if(o&&o.d&&o.d.length)dim=o.d[0];
  const h=v=>v.length/v.reduce((s,t)=>s+1/t,0);
  if(dim===1){const r=[];for(let j=0;j<x.c;j++){const v=[];for(let i=0;i<x.r;i++)v.push(x.d[i*x.c+j]);r.push(h(v));}return M(1,x.c,r);}
  if(dim===2){const r=[];for(let i=0;i<x.r;i++)r.push(h(x.d.slice(i*x.c,i*x.c+x.c)));return M(x.r,1,r);}
  return S(h(x.d));
};
/* nchoosek(vector,k): all combinations, one per row, in lexicographic order */
const nck0=F.nchoosek;
F.nchoosek=a=>{
  const v=a[0];
  if(v&&!isStr(v)&&v.d&&v.d.length>1){
    const k=Math.round(num(a[1],'nchoosek')),n=v.d.length;
    if(k<0||k>n)throw Error('nchoosek: k must be between 0 and the number of elements');
    if(k===0)return M(0,0,[]);
    const rows=[],cur=[];
    (function rec(s){if(cur.length===k){rows.push(cur.slice());return;}for(let i=s;i<n;i++){cur.push(v.d[i]);rec(i+1);cur.pop();}})(0);
    const o=M(rows.length,k,rows.flat());if(v.it)o.it=v.it;return o;
  }
  return nck0(a);
};
/* integer-typed bit operations */
const IW={int8:8,uint8:8,int16:16,uint16:16,int32:32,uint32:32};
['bitand','bitor','bitxor'].forEach(n=>{const o=F[n];F[n]=a=>{const r=o(a),t=(a[0]&&a[0].it)||(a[1]&&a[1].it);if(t&&r&&r.d){if(t==='uint32')r.d=r.d.map(x=>x>>>0);r.it=t;}return r;};});
const bc0=F.bitcmp;
F.bitcmp=a=>{
  const x=a[0];
  if(x&&x.it&&!a[1]&&IW[x.it]){const un=x.it[0]==='u',w=IW[x.it],o=M(x.r,x.c,x.d.map(v=>un?Math.pow(2,w)-1-v:-v-1));o.it=x.it;return o;}
  return bc0(a);
};
const fm0=F.funm;
F.funm=a=>{if(a[1]&&isStr(a[1]))a=[a[0],{fn:true,name:a[1].str}];return fm0(a);};
/* Airy functions: Maclaurin series for |x|<=2.5, Bessel relations (DLMF 9.6) outside */
const C1=0.355028053887817239,C2=0.258819403792806798,S3=Math.sqrt(3);
function airyOne(k,x){
  if(Math.abs(x)<=2.5){
    const x3=x*x*x;let f=1,g=x,fp=0,gp=1,t=1,u=x,w=0,v=1;
    for(let j=1;j<60;j++){
      t*=x3/((3*j-1)*(3*j));u*=x3/((3*j)*(3*j+1));
      f+=t;g+=u;
      w=(j===1?x*x/6:w*x3/((3*j-1)*(3*j)));fp+=3*j*w;
      v*=x3/((3*j)*(3*j+1));gp+=(3*j+1)*v;
      if(Math.abs(t)+Math.abs(u)+Math.abs(w)+Math.abs(v)<1e-18)break;
    }
    if(k===0)return C1*f-C2*g;
    if(k===1)return C1*fp-C2*gp;
    if(k===2)return S3*(C1*f+C2*g);
    return S3*(C1*fp+C2*gp);
  }
  const B=(n,nu,z)=>F[n]([S(nu),S(z)]).d[0],z=Math.abs(x),zt=2/3*Math.pow(z,1.5);
  if(x>0){
    if(k===0)return Math.sqrt(z/3)/Math.PI*B('besselk',1/3,zt);
    if(k===1)return -z/(Math.PI*S3)*B('besselk',2/3,zt);
    if(k===2)return Math.sqrt(z/3)*(B('besseli',-1/3,zt)+B('besseli',1/3,zt));
    return z/S3*(B('besseli',-2/3,zt)+B('besseli',2/3,zt));
  }
  if(k===0)return Math.sqrt(z)/3*(B('besselj',1/3,zt)+B('besselj',-1/3,zt));
  if(k===1)return z/3*(B('besselj',2/3,zt)-B('besselj',-2/3,zt));
  if(k===2)return Math.sqrt(z/3)*(B('besselj',-1/3,zt)-B('besselj',1/3,zt));
  return z/S3*(B('besselj',-2/3,zt)+B('besselj',2/3,zt));
}
F.airy=a=>{
  let k=0,z;
  if(a.length>=2&&a[0]&&!isStr(a[0])&&a[0].d&&a[0].d.length===1&&a[1]&&!isStr(a[1])){k=Math.round(a[0].d[0]);z=a[1];}else z=a[0];
  if(!z||isStr(z)||z.fn||!z.d)throw Error('airy: Wrong type for input argument: real matrix expected.');
  if(![0,1,2,3].includes(k))throw Error('airy: Wrong value for input argument #1: 0, 1, 2 or 3 expected.');
  const o=M(z.r,z.c,z.d.map(v=>airyOne(k,v)));return o;
};
const t=(c,x)=>nlTest('step154',c,x);
t('disp(cotd(45))','1.');t('disp(cotd(90))','0.');t('disp(secd(60))','2');t('disp(cscd(30))','2');
t('disp(acotd(1))','45');t('disp(asecd(2))','60');t('disp(acscd(2))','30');t('disp(cotg(%pi/4))','1.');
t('disp(harmean([1 2 4]))','1.7142857');t('disp(harmean([1 2;4 4],"r"))','1.6');t('disp(uplus(5))','5.');
t('disp(size(nchoosek(1:5,3)))','10.   3.');t('x=nchoosek(1:4,2); disp(x(3,:))','1.   4.');t('disp(nchoosek(5,2))','10.');
t('x=bitand(uint8(12),uint8(10)); disp(typeof(x))','uint8');t('disp(bitcmp(uint8(5)))','250');t('disp(typeof(bitor(int16(1),int16(2))))','int16');
t('disp(funm([1 0;0 2],"exp")(2,2))','7.389056');
t('disp(airy(0,1))','0.1352924');t('disp(airy(0,-1))','0.5355609');t('disp(airy(1,0))','-0.2588194');
t('disp(airy(2,1))','1.2074236');t('disp(airy(3,1))','0.9324359');t('disp(airy(0,5))','0.0001083');
t('disp(airy(0,-5))','0.3507610');t('disp(airy(2,-5))','-0.1383691');t('disp(airy(2,5))','657.79');t('disp(airy(1,-3))','-0.3');
addHelp(`cat:Elementary math (step 154)\ncotd|cotd(x)|Cotangent of x in degrees (exact at multiples of 90).|cotd(45)\nsecd|secd(x)|Secant, degrees.|secd(60)\ncscd|cscd(x)|Cosecant, degrees.|cscd(30)\nacotd|acotd(x)|Inverse cotangent in degrees.|acotd(1)\nasecd|asecd(x)|Inverse secant in degrees.|asecd(2)\nacscd|acscd(x)|Inverse cosecant in degrees.|acscd(2)\ncotg|cotg(x)|Cotangent, radians.|cotg(%pi/4)\nuplus|uplus(x)|Unary plus.|uplus(5)\ncat:Statistics (step 154)\nharmean|harmean(x[,orient])|Harmonic mean; orient is "r"/1 (per column), "c"/2 (per row) or omitted for all elements.|harmean([1 2 4])\ncat:Special functions (step 154)\nairy|airy([k,]z)|Airy functions for real z: k=0 Ai, 1 Ai', 2 Bi, 3 Bi'.|airy(0,1)\ncat:Combinatorics (step 154)\nnchoosek|nchoosek(v,k)|With a vector v: all k-element combinations, one per row.|nchoosek(1:4,2)`);
addNews('Step 154 – More math','Degree trig (cotd, secd, cscd, acotd, asecd, acscd), cotg, harmean, uplus, airy(k,z), nchoosek(v,k) combinations; bitand/bitor/bitxor/bitcmp keep the integer type; funm accepts a function name.');
})();}catch(e){console.error('step 154 failed',e);}

