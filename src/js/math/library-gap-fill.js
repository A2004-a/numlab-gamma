/* ===== Step 61: function library gap fill (math, constants, stats, matrices, strings) ===== */
(function(){
const nan=()=>NaN;
const rd=(n)=>{ if(!isS(n)||n.d[0]<0||n.d[0]!==Math.floor(n.d[0])) throw Error('a non-negative integer is expected'); return n.d[0]; };
const colsOf=m=>Array.from({length:m.c},(_,j)=>Array.from({length:m.r},(_,i)=>m.d[i*m.c+j]));
const fromCols=(cols,r)=>{const c=cols.length,d=[];for(let i=0;i<r;i++)for(let j=0;j<c;j++)d.push(cols[j][i]);return M(r,c,d);};
const vecOrCols=(m,nm,f)=>{ if(!m||isStr(m)||m.fn) throw Error(nm+': numeric argument expected');
  if(m.r===1||m.c===1) return S(f(m.d.slice())); return M(1,m.c,colsOf(m).map(f)); };
const mean=v=>v.reduce((s,x)=>s+x,0)/v.length;
// inverse hyperbolic (real domain)
Object.assign(F,{
  asinh:un(Math.asinh,'asinh'),
  acosh:un(x=>x<1?NaN:Math.acosh(x),'acosh'),
  atanh:un(x=>Math.abs(x)>1?NaN:Math.atanh(x),'atanh'),
  sind:un(x=>{const r=x%180===0?0:Math.sin(x*Math.PI/180);return r;},'sind'),
  cosd:un(x=>(x-90)%180===0?0:Math.cos(x*Math.PI/180),'cosd'),
  tand:un(x=>x%180===0?0:(x-90)%180===0?Infinity:Math.tan(x*Math.PI/180),'tand'),
  asec:un(x=>Math.abs(x)<1?NaN:Math.acos(1/x),'asec'),
  acsc:un(x=>Math.abs(x)<1?NaN:Math.asin(1/x),'acsc'),
  acot:un(x=>Math.atan(1/x),'acot'),
  sech:un(x=>1/Math.cosh(x),'sech'), csch:un(x=>1/Math.sinh(x),'csch'), coth:un(x=>1/Math.tanh(x),'coth'),
  asech:un(x=>x<=0||x>1?NaN:Math.acosh(1/x),'asech'),
  acsch:un(x=>Math.asinh(1/x),'acsch'),
  acoth:un(x=>Math.abs(x)<=1?NaN:Math.atanh(1/x),'acoth'),
  // constants / limits
  realmax:()=>S(Number.MAX_VALUE), realmin:()=>S(2.2250738585072014e-308), flintmax:()=>S(9007199254740992),
  intmax:a=>{const t=a[0]?sarg(a,0,'intmax'):'int32';const m={int8:127,uint8:255,int16:32767,uint16:65535,int32:2147483647,uint32:4294967295,int64:9223372036854775807,uint64:18446744073709551615}[t];if(m===undefined)throw Error('intmax: unknown type "'+t+'"');return S(m);},
  intmin:a=>{const t=a[0]?sarg(a,0,'intmin'):'int32';const m={int8:-128,uint8:0,int16:-32768,uint16:0,int32:-2147483648,uint32:0,int64:-9223372036854775808,uint64:0}[t];if(m===undefined)throw Error('intmin: unknown type "'+t+'"');return S(m);},
  eps:a=>{ if(!a[0]) return S(2.220446049250313e-16); return map(a[0],x=>{x=Math.abs(x);if(!isFinite(x))return NaN;if(x<2.2250738585072014e-308)return 5e-324;return Math.pow(2,Math.floor(Math.log2(x))-52);}); },
  // logic
  xor:a=>{const r=elem(a[0],a[1],(x,y)=>(x!==0)!==(y!==0)?1:0);r.b=true;return r;},
  not:a=>{const r=map(a[0],x=>x===0?1:0);r.b=true;return r;},
  isfloat:a=>BOOL(!!a[0]&&!isStr(a[0])&&!a[0].b&&!a[0].fn),
  isinteger:()=>BOOL(false),
  // statistics
  sumsq:a=>vecOrCols(a[0],'sumsq',v=>v.reduce((s,x)=>s+x*x,0)),
  meansq:a=>vecOrCols(a[0],'meansq',v=>v.reduce((s,x)=>s+x*x,0)/v.length),
  geomean:a=>vecOrCols(a[0],'geomean',v=>Math.exp(mean(v.map(Math.log)))),
  harmmean:a=>vecOrCols(a[0],'harmmean',v=>v.length/v.reduce((s,x)=>s+1/x,0)),
  mad:a=>vecOrCols(a[0],'mad',v=>{const m=mean(v);return mean(v.map(x=>Math.abs(x-m)));}),
  center:a=>{const m=a[0];if(m.r===1||m.c===1){const mu=mean(m.d);return M(m.r,m.c,m.d.map(x=>x-mu));}return fromCols(colsOf(m).map(c=>{const mu=mean(c);return c.map(x=>x-mu);}),m.r);},
  unwrap:a=>{const v=a[0].d.slice();for(let i=1;i<v.length;i++){let d=v[i]-v[i-1];d-=2*Math.PI*Math.round(d/(2*Math.PI));v[i]=v[i-1]+d;}return M(a[0].r,a[0].c,v);},
  // special matrices
  compan:a=>{const p=a[0].d,n=p.length-1;if(n<1)throw Error('compan: vector of at least 2 coefficients expected');const A=Array(n*n).fill(0);for(let j=0;j<n;j++)A[j]=-p[j+1]/p[0];for(let i=1;i<n;i++)A[i*n+i-1]=1;return M(n,n,A);},
  circul:a=>{const v=a[0].d,n=v.length,d=[];for(let i=0;i<n;i++)for(let j=0;j<n;j++)d.push(v[(j-i+n)%n]);return M(n,n,d);},
  rosser:()=>M(8,8,[611,196,-192,407,-8,-52,-49,29,196,899,113,-192,-71,-43,-8,-44,-192,113,899,196,61,49,8,52,407,-192,196,611,8,44,59,-23,-8,-71,61,8,411,-599,208,208,-52,-43,49,44,-599,411,208,208,-49,-8,8,59,208,208,99,-911,29,-44,52,-23,208,208,-911,99]),
  invhilb:a=>{const n=rd(a[0]),d=[];const C=(p,k)=>{let r=1;for(let i=1;i<=k;i++)r=r*(p-k+i)/i;return Math.round(r);};for(let i=1;i<=n;i++)for(let j=1;j<=n;j++){d.push(Math.pow(-1,i+j)*(i+j-1)*C(n+i-1,n-j)*C(n+j-1,n-i)*Math.pow(C(i+j-2,i-1),2));}return M(n,n,d);},
  combs:a=>{const v=a[0].d,k=rd(a[1]),out=[];const rec=(s,cur)=>{if(cur.length===k){out.push(cur.slice());return;}for(let i=s;i<v.length;i++){cur.push(v[i]);rec(i+1,cur);cur.pop();}};rec(0,[]);if(!out.length)return M(0,0,[]);return M(out.length,k,[].concat(...out));},
  getcwd:()=>STR('/home/user/numlab-gamma'),
  // strings
  stripblanks:a=>STR(sarg(a,0,'stripblanks').replace(/^[ \t]+|[ \t]+$/g,'')),
  convstr:a=>{const s=sarg(a,0,'convstr'),t=a[1]?sarg(a,1,'convstr')[0]:'l';return STR(t==='u'||t==='U'?s.toUpperCase():s.toLowerCase());},
  strsubst:a=>{const s=sarg(a,0,'strsubst'),o=sarg(a,1,'strsubst'),n=sarg(a,2,'strsubst');const m=o.match(/^\/(.*)\/([a-z]*)$/);return STR(m?s.replace(new RegExp(m[1],m[2].includes('g')?m[2]:m[2]+'g'),n):s.split(o).join(n));},
  nzeros:a=>S(a[0].d.filter(x=>x===0).length)
});
// two-output / extras
FM.givens=a=>{const x=num(a[0],'givens'),y=a[1]?num(a[1],'givens'):0,r=Math.hypot(x,y),c=r?x/r:1,s=r?y/r:0;return[M(2,2,[c,s,-s,c]),S(r)];};
F.givens=a=>FM.givens(a)[0];
addHelp(`cat:Step 61 additions
asinh/acosh/atanh|asinh(x), acosh(x), atanh(x)|Inverse hyperbolic functions (real arguments; NaN outside the real domain).|acosh(2)
sind/cosd/tand|sind(x), cosd(x), tand(x)|Trigonometric functions in degrees; exact at multiples of 90°.|cosd(90)
asec/acsc/acot|asec(x), acsc(x), acot(x)|Inverse secant, cosecant and cotangent.|acot(1)
sech/csch/coth|sech(x), csch(x), coth(x)|Hyperbolic secant, cosecant and cotangent (plus asech, acsch, acoth).|coth(1)
realmax/realmin|realmax(), realmin(), flintmax()|Largest and smallest positive normal double, largest exactly representable integer.|realmax()
intmax/intmin|intmax(\"int8\")|Integer limits for a named integer type (default int32).|intmax(\"uint8\")
eps|eps() / eps(x)|Machine epsilon or the spacing of doubles at x.|eps(1000)
xor/not|xor(a, b), not(a)|Logical exclusive-or and negation.|xor([1 0 1], [1 1 0])
sumsq/meansq|sumsq(x), meansq(x)|Sum and mean of squares (per column for matrices).|sumsq([1 2 3])
geomean/harmmean|geomean(x), harmmean(x)|Geometric and harmonic mean.|geomean([1 4 16])
mad/center|mad(x), center(x)|Mean absolute deviation; subtract the mean (per column).|center([1 2 3])
unwrap|unwrap(phase)|Remove 2π jumps from a phase vector.|unwrap([0 3 6.5 10])
compan/circul|compan(p), circul(v)|Companion matrix of a polynomial; circulant matrix.|compan([1 -3 2])
rosser/invhilb|rosser(), invhilb(n)|Rosser test matrix; exact inverse of the Hilbert matrix.|invhilb(3)
givens|G = givens(x, y)|2x2 Givens rotation that zeroes y.|givens(3, 4)
combs|combs(v, k)|All k-element combinations of the elements of v (one per row).|combs([1 2 3 4], 2)
stripblanks|stripblanks(s)|Remove leading and trailing blanks.|stripblanks(\"  hi  \")
convstr|convstr(s, \"u\" or \"l\")|Convert a string to upper or lower case.|convstr(\"Ab\", \"u\")
strsubst|strsubst(s, old, new)|Replace text; use /regex/ for a regular expression.|strsubst(\"a1b2\", \"/\\\\d/\", \"#\")
nzeros|nzeros(x)|Number of zero entries.|nzeros([0 1 0])
`);
})();
addDemo('demo_step61_library.sce',String.raw`// Step 61: new library functions
disp(acosh(2), asinh(1), atanh(0.5))
disp(cosd(90), sind(30), tand(45))
disp(intmax("int8"), intmin("int8"), realmax())
disp(xor([1 0 1], [1 1 0]))
disp(geomean([1 4 16]), harmmean([1 2 4]), meansq([1 2 3]))
disp(center([1 2 3; 4 5 9]))
disp(compan([1 -3 2]))
disp(invhilb(3))
disp(combs([1 2 3 4], 2))
disp(convstr("hello", "u"), strsubst("a1b22", "/\\d+/", "#"))
`);
addNews('Step 61 – Library gap fill','Added inverse hyperbolic and degree trig functions, realmax/intmax/eps(x), xor/not, geomean/harmmean/meansq/mad/center, compan/circul/rosser/invhilb/givens/combs, stripblanks/convstr/strsubst. See demo_step61_library.sce.');

