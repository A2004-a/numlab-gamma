/* ===== Step 65 (plan step 2/20): integer types int8 ... uint32, wrapping on overflow ===== */
(function(){
const IT={int8:[-128,127,1],uint8:[0,255,11],int16:[-32768,32767,2],uint16:[0,65535,12],int32:[-2147483648,2147483647,4],uint32:[0,4294967295,14],int64:[-9223372036854775808,9223372036854775807,8],uint64:[0,18446744073709551615,18]};
const CODE={};Object.keys(IT).forEach(k=>CODE[IT[k][2]]=k);
const cv=(t,x)=>{ if(x!==x) return 0; const lo=IT[t][0],hi=IT[t][1]; if(x===Infinity) return hi; if(x===-Infinity) return lo; x=Math.trunc(x); if(x>=lo&&x<=hi) return x||0;
  if(hi>2**53) return x<lo?lo:hi; /* 64-bit values are kept as doubles, so they stop at the limits */
  const n=hi-lo+1; return x-n*Math.floor((x-lo)/n); }; /* Scilab wraps: uint8(256) is 0 */
const tag=(t,m)=>{ const o=M(m.r,m.c,m.d.map(x=>cv(t,x))); o.it=t; return o; };
const raw=v=>v&&v.it?M(v.r,v.c,v.d.slice()):v;
const isNumV=v=>!!v&&!isStr(v)&&!v.fn&&Array.isArray(v.d);
const same=(a,b)=>{ if(a&&b&&a.it&&b.it&&a.it!==b.it) throw Error('Undefined operation for the given operands: '+a.it+' and '+b.it+' cannot be mixed, convert one of them first'); return (a&&a.it)||(b&&b.it)||null; };

/* conversions */
Object.keys(IT).forEach(t=>{ F[t]=a=>{ const x=a[0]; if(!x||!isNumV(x)) throw Error(t+': numeric argument expected'); if(x.im) throw Error(t+': complex values cannot be converted to integers'); return tag(t,x); }; });
F.iconvert=a=>{ const t=CODE[a[1]&&a[1].d?a[1].d[0]:NaN]; if(!t) throw Error('iconvert: type code must be 1 (int8), 2 (int16), 4 (int32), 8 (int64), 11 (uint8), 12 (uint16), 14 (uint32) or 18 (uint64)'); return F[t]([a[0]]); };
F.inttype=a=>S(a[0]&&a[0].it?IT[a[0].it][2]:1);
F.isinteger=a=>BOOL(!!(a[0]&&a[0].it));
const dbl0=F.double;
F.double=a=>a[0]&&a[0].it?M(a[0].r,a[0].c,a[0].d.slice()):(dbl0?dbl0(a):a[0]);
const im0=F.intmax,in0=F.intmin;
F.intmax=a=>{ const t=a[0]&&isStr(a[0])?a[0].str:'int32'; if(IT[t]){ const o=M(1,1,[IT[t][1]]); o.it=t; return o; } return im0(a); };
F.intmin=a=>{ const t=a[0]&&isStr(a[0])?a[0].str:'int32'; if(IT[t]){ const o=M(1,1,[IT[t][0]]); o.it=t; return o; } return in0(a); };

/* type queries */
const ty0=F.typeof,tp0=F.type;
F.typeof=a=>a[0]&&a[0].it?STR(a[0].it):ty0(a);
F.type=a=>a[0]&&a[0].it?S(8):tp0(a);
const cl0=F.class;
F.class=a=>a[0]&&a[0].it?STR(a[0].it):(cl0?cl0(a):STR(isStr(a[0])?'char':a[0]&&a[0].b?'logical':'double'));

/* arithmetic: the result type is the integer type; every result is truncated and wrapped */
const el1=elem;
elem=function(a,b,f){
  if(!(a&&a.it)&&!(b&&b.it)) return el1(a,b,f);
  const t=same(a,b), op=f(6,2);
  if(![8,4,12,3,36].includes(op)) return el1(raw(a),raw(b),f);
  return tag(t,el1(raw(a),raw(b),f));
};
const mm1=matmul;
matmul=function(a,b){ if(!(a&&a.it)&&!(b&&b.it)) return mm1(a,b); const t=same(a,b); return tag(t,mm1(raw(a),raw(b))); };
const pw1=power;
power=function(a,b){ if(!(a&&a.it)&&!(b&&b.it)) return pw1(a,b); const t=same(a,b); return tag(t,pw1(raw(a),raw(b))); };
neg=(n=>v=>v&&v.it?tag(v.it,M(v.r,v.c,v.d.map(x=>-x))):n(v))(neg);
const tr1=transpose;
transpose=function(a){ const r=tr1(raw(a)); return a&&a.it?tag(a.it,r):r; };

/* concatenation, indexing, assignment */
const hc1=hcat,vc1=vcat,ix1=indexM,as1=assignIndex;
const cat=(f1,l)=>{ if(!l.some(v=>v&&v.it)) return f1(l); let t=null; l.forEach(v=>{ if(v&&v.it){ if(t&&t!==v.it) throw Error('cannot concatenate '+t+' and '+v.it); t=v.it; } }); return tag(t,f1(l.map(raw))); };
hcat=l=>cat(hc1,l); vcat=l=>cat(vc1,l);
indexM=function(m,args){ const r=ix1(raw(m),args); return m&&m.it&&isNumV(r)?tag(m.it,r):r; };
assignIndex=function(name,argStr,rhsStr,sup){
  const base=scope.get(name);
  if(!(base&&base.it)||typeof rhsStr!=='string'){
    if((base&&!(base.d&&base.r===0&&base.c===0&&base.ct===undefined))||typeof rhsStr!=='string'||argStr.indexOf(',')<0&&base&&base.sm) return as1(name,argStr,rhsStr,sup);
    const v=evaluate(rhsStr); scope.set('__it_r__',v); try{ if(!v||!v.it||!isNumV(v)) return as1(name,argStr,'__it_r__',sup); /* a new or empty variable takes the integer type */
      scope.set('__it_r__',raw(v)); as1(name,argStr,'__it_r__',true); const res=tag(v.it,scope.get(name)); setVar(name,res); if(!sup) Hooks.emit(fmtVal(name,res)); return; } finally{ scope.delete('__it_r__'); }
  }
  const rhs=evaluate(rhsStr);
  if(!isNumV(rhs)) return as1(name,argStr,rhsStr,sup);
  if(rhs.it&&rhs.it!==base.it) throw Error('Undefined operation for the given operands: cannot store '+rhs.it+' into '+base.it);
  scope.set('__it_b__',raw(base)); scope.set('__it_r__',raw(rhs));
  try{ as1('__it_b__',argStr,'__it_r__',true); const res=tag(base.it,scope.get('__it_b__')); setVar(name,res); if(!sup) Hooks.emit(fmtVal(name,res)); }
  finally{ scope.delete('__it_b__'); scope.delete('__it_r__'); }
};

/* functions whose result keeps the integer type of their first argument */
['abs','sign','floor','ceil','round','fix','real','max','min','sum','cumsum','prod','cumprod','sort','gsort','flipud','fliplr','diag','triu','tril','matrix','resize_matrix','repmat','unique','cat','squeeze','permute'].forEach(n=>{
  const o=F[n]; if(typeof o!=='function') return;
  F[n]=a=>{ const t=a[0]&&a[0].it||(a[1]&&a[1].it)||null; const r=o(t?a.map(x=>x&&x.it?raw(x):x):a); return t&&isNumV(r)&&!r.b?tag(t,r):r; };
});
['sort','gsort','max','min'].forEach(n=>{
  const o=FM[n]; if(typeof o!=='function') return;
  FM[n]=(a,k)=>{ const t=a[0]&&a[0].it; const r=o(t?a.map(x=>x&&x.it?raw(x):x):a,k); if(t&&Array.isArray(r)&&isNumV(r[0])) r[0]=tag(t,r[0]); return r; };
});

/* display */
const fb1=fmtBody,ds1=dispStr,vv1=varVal,sv1=serVal,dv1=desVal;
fmtBody=function(m){
  if(!(m&&m.it)) return fb1(m);
  const s=m.d.map(String), w=NLMXMAX(s.map(x=>x.length)), L=[];
  for(let i=0;i<m.r;i++) L.push('  '+s.slice(i*m.c,i*m.c+m.c).map(x=>x.padStart(w)).join('  '));
  return L.join('\n');
};
dispStr=function(v){ if(v&&v.it&&isS(v)) return ' '+v.d[0]; return ds1(v); };
{ const vt1=varType; varType=function(v){ return v&&v.it&&!v.fn?v.it:vt1(v); }; }
varVal=function(v){ if(v&&v.it){ return isS(v)?String(v.d[0]):'['+v.d.slice(0,4).join(' ')+(v.d.length>4?' …':'')+']'; } return vv1(v); };
serVal=function(v){ const r=sv1(v); if(v&&v.it&&r&&typeof r==='object') r.it=v.it; return r; };
desVal=function(o){ const r=dv1(o); if(o&&o.it&&r&&r.d) r.it=o.it; return r; };

addHelp(`cat:Integer types
int8|y = int8(x)|Convert to signed 8-bit integers (-128..127). Fractions are truncated, out-of-range values wrap around, as in Scilab: int8(128) is -128.|int8([100 -3.7 300])
uint8|y = uint8(x)|Unsigned 8-bit integers (0..255).|uint8([-5 12 999])
int16/uint16|y = int16(x)|16-bit signed (-32768..32767) and unsigned (0..65535) integers.|int16(40000)
int32/uint32|y = int32(x)|32-bit signed and unsigned integers.|uint32(-1)
iconvert|y = iconvert(x, code)|Convert with a Scilab type code: 1 int8, 2 int16, 4 int32, 11 uint8, 12 uint16, 14 uint32.|iconvert(300, 11)
inttype|c = inttype(x)|Scilab type code of x (1 for ordinary doubles).|inttype(int16(5))
isinteger|b = isinteger(x)|True when x has an integer type.|isinteger(uint8(1))
intmax/intmin|intmax('int8')|Largest/smallest value as a typed integer.|intmax('uint16')
double|y = double(x)|Convert integers back to ordinary doubles.|double(int8(5))/2
`);
})();
addDemo('demo_step65_integers.sce',String.raw`// Step 65: integer types
a = int8([100 50 -3.7])
b = a + int8(100)          // wraps around past 127
c = uint8(250) + 10        // wraps: 4
d = uint8(5) - uint8(10)   // wraps: 251
e = int16(7) / int16(2)    // truncated: 3
disp(typeof(a), inttype(a))
x = double(a) / 2          // back to doubles
v = uint8([1 2 3]);
v(2) = 200;
disp(v)
disp([intmin('int8') intmax('int8')])
`);
addNews('Step 65 – Integer types','New: int8, uint8, int16, uint16, int32, uint32, iconvert, inttype, isinteger, typed intmax/intmin. Integer arithmetic, indexing, concatenation and display keep the type; fractions are truncated and out-of-range results saturate. See demo_step65_integers.');


