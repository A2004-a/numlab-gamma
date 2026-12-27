/* ===== Step 105 (plan step 1/20): function gap fill I – degree inverse trig, bit ops, stats, combinatorics, struct<->cell, platform queries ===== */
(function(){
const num=(v,fn)=>{if(!v||isStr(v)||v.fn||!v.d)throw Error(fn+': numeric argument expected');return v;};
const un=(f,fn)=>a=>{if(!a.length)throw Error(fn+': not enough input arguments');return map(num(a[0],fn),f);};
Object.assign(F,{
  acosd:un(x=>Math.acos(x)*180/Math.PI,'acosd'),asind:un(x=>Math.asin(x)*180/Math.PI,'asind'),atand:un(x=>Math.atan(x)*180/Math.PI,'atand'),
  pow2:a=>a[1]?elem(num(a[0],'pow2'),num(a[1],'pow2'),(f,e)=>f*Math.pow(2,e)):map(num(a[0],'pow2'),x=>Math.pow(2,x)),
  bitget:a=>{if(a.length<2)throw Error('bitget: bitget(x,n)');return elem(num(a[0],'bitget'),num(a[1],'bitget'),(x,n)=>{if(n<1||n>53||n!==Math.floor(n))throw Error('bitget: bit index must be an integer from 1 to 53');return Math.floor(x/Math.pow(2,n-1))%2;});},
  bitcmp:a=>{const n=a[1]?a[1].d[0]:32;if(n<1||n>32)throw Error('bitcmp: number of bits must be from 1 to 32');const mask=Math.pow(2,n)-1;return map(num(a[0],'bitcmp'),x=>mask-x);},
  normalize:a=>{const x=num(a[0],'normalize'),d=x.d,n=d.length,mu=d.reduce((s,v)=>s+v,0)/n,sd=Math.sqrt(d.reduce((s,v)=>s+(v-mu)*(v-mu),0)/Math.max(n-1,1));return map(x,v=>sd?(v-mu)/sd:0);},
  rescale:a=>{const x=num(a[0],'rescale'),lo=a[1]?a[1].d[0]:0,hi=a[2]?a[2].d[0]:1,mn=NLMXMIN(x.d),mx=NLMXMAX(x.d);return map(x,v=>mx===mn?lo:lo+(v-mn)/(mx-mn)*(hi-lo));},
  moment:a=>{if(a.length<2)throw Error('moment: moment(x,order)');const d=num(a[0],'moment').d,k=a[1].d[0],mu=d.reduce((s,v)=>s+v,0)/d.length;
    const central=a[2]&&isStr(a[2])&&/^c/i.test(a[2].str);return S(d.reduce((s,v)=>s+Math.pow(central?v-mu:v,k),0)/d.length);},
  meanf:a=>{const x=num(a[0],'meanf').d,f=num(a[1],'meanf').d;if(x.length!==f.length)throw Error('meanf: x and f must have the same size');const w=f.reduce((s,v)=>s+v,0);return S(x.reduce((s,v,i)=>s+v*f[i],0)/w);},
  stdevf:a=>{const x=num(a[0],'stdevf').d,f=num(a[1],'stdevf').d;if(x.length!==f.length)throw Error('stdevf: x and f must have the same size');const w=f.reduce((s,v)=>s+v,0),mu=x.reduce((s,v,i)=>s+v*f[i],0)/w;return S(Math.sqrt(x.reduce((s,v,i)=>s+f[i]*(v-mu)*(v-mu),0)/(w-1)));},
  nanmax:a=>{const d=num(a[0],'nanmax').d.filter(v=>!isNaN(v));return S(d.length?NLMXMAX(d):NaN);},
  nanmin:a=>{const d=num(a[0],'nanmin').d.filter(v=>!isNaN(v));return S(d.length?NLMXMIN(d):NaN);},
  accumarray:a=>{if(a.length<2)throw Error('accumarray: accumarray(subs,vals)');const s=num(a[0],'accumarray').d,v=num(a[1],'accumarray'),n=NLMXMAX(s);
    if(s.some(x=>x<1||x!==Math.floor(x)))throw Error('accumarray: subscripts must be positive integers');
    const out=new Array(n).fill(0);s.forEach((k,i)=>{out[k-1]+=v.d.length===1?v.d[0]:v.d[i];});return M(n,1,out);},
  binomial:a=>{if(a.length<2)throw Error('binomial: binomial(p,n)');const p=a[0].d[0],n=a[1].d[0];if(p<0||p>1||n<0||n!==Math.floor(n))throw Error('binomial: p in [0,1] and n a non-negative integer expected');
    const c=[];let b=1;for(let k=0;k<=n;k++){c.push(b*Math.pow(p,k)*Math.pow(1-p,n-k));b=b*(n-k)/(k+1);}return M(1,n+1,c);},
  ntuples:a=>{if(a.length<2)throw Error('ntuples: ntuples(n,k)');return S(Math.pow(a[0].d[0],a[1].d[0]));},
  permutation:a=>{if(a.length<2)throw Error('permutation: permutation(n,k)');let n=a[0].d[0],k=a[1].d[0],r=1;if(k>n)return S(0);for(let i=0;i<k;i++)r*=(n-i);return S(r);},
  combinations:a=>{if(a.length<2)throw Error('combinations: combinations(n,k)');const n=a[0].d[0],k=a[1].d[0];if(k>n||k<0)return S(0);let r=1;for(let i=1;i<=k;i++)r=r*(n-k+i)/i;return S(Math.round(r));},
  ispc:()=>BOOL(0),isunix:()=>BOOL(1),ismac:()=>BOOL(0),
  computer:()=>STR('x86_64-web-browser'),
  single:a=>map(num(a[0],'single'),x=>Math.fround(x)),
  display:a=>{a.forEach(v=>Hooks.write(dispStr(v)+'\n'));return null;},
  isbanded:a=>{const A=num(a[0],'isbanded'),lo=a[1]?a[1].d[0]:0,up=a[2]?a[2].d[0]:0;for(let i=0;i<A.r;i++)for(let j=0;j<A.c;j++)if(A.d[i*A.c+j]!==0&&(i-j>lo||j-i>up))return BOOL(0);return BOOL(1);},
  ishermitian:a=>{const A=num(a[0],'ishermitian');if(A.r!==A.c)return BOOL(0);for(let i=0;i<A.r;i++)for(let j=i+1;j<A.c;j++)if(Math.abs(A.d[i*A.c+j]-A.d[j*A.c+i])>1e-12*(1+Math.abs(A.d[i*A.c+j])))return BOOL(0);return BOOL(1);},
  struct2cell:a=>{const s=a[0];if(!s||s.ct!=='struct')throw Error('struct2cell: struct expected');return {ct:'cell',r:s.items.length,c:1,items:s.items.slice(),names:null,d:[NaN]};},
  cell2struct:a=>{if(a.length<2)throw Error('cell2struct: cell2struct(c,fields)');const c=a[0],f=a[1];if(!c||c.ct!=='cell')throw Error('cell2struct: cell expected');
    const names=f.ct==='cell'?f.items.map(x=>x.str):[f.str];if(names.length!==c.items.length)throw Error('cell2struct: number of fields must equal number of cell elements');
    return {ct:'struct',r:1,c:1,items:c.items.slice(),names:names,d:[NaN]};},
  regexpi:a=>{const b=a.slice(0,3);if(b.length<3)b.push(STR('start'));return F.regexp(b.concat(a.slice(3),[STR('ignorecase')]));},
  cd:a=>{Hooks.write('cd: the web workspace has a single directory\n');return null;},
  chdir:a=>F.cd(a),
  setenv:a=>BOOL(1),
  host:a=>{throw Error('host: external commands are not available in the browser');},
  unix_g:a=>{throw Error('unix_g: external commands are not available in the browser');}
});
FM.frexp=a=>{const x=num(a[0],'frexp'),f=[],e=[];x.d.forEach(v=>{if(v===0||!isFinite(v)){f.push(v);e.push(0);return;}let ex=Math.floor(Math.log2(Math.abs(v)))+1,fr=v/Math.pow(2,ex);if(Math.abs(fr)>=1){fr/=2;ex++;}else if(Math.abs(fr)<0.5){fr*=2;ex--;}f.push(fr);e.push(ex);});return[M(x.r,x.c,f),M(x.r,x.c,e)];};
F.frexp=a=>FM.frexp(a)[0];
FM.bounds=a=>{const d=num(a[0],'bounds').d.filter(v=>!isNaN(v));return[S(NLMXMIN(d)),S(NLMXMAX(d))];};
F.bounds=a=>FM.bounds(a)[0];
['acosd','asind','atand','pow2','bitget','bitcmp','normalize','rescale','moment','meanf','stdevf','nanmax','nanmin','accumarray','binomial','ntuples','permutation','combinations','ispc','isunix','ismac','computer','single','display','isbanded','ishermitian','struct2cell','cell2struct','regexpi','frexp','bounds'].forEach(n=>CPASS.add(n));
})();
addHelp(String.raw`cat:Function gap fill I (step 105)
acosd/asind/atand|acosd(x)|Inverse trigonometric functions returning degrees.|acosd(0.5)
pow2|pow2(x) or pow2(f,e)|2^x, or f.*2^e.|pow2(3)
bitget|bitget(x,n)|Value (0 or 1) of bit n of the integer x (bit 1 is the least significant).|bitget(5,1)
bitcmp|bitcmp(x,n)|Bitwise complement of x on n bits (default 32).|bitcmp(5,8)
frexp|[f,e]=frexp(x)|Splits x into mantissa f (0.5 <= abs(f) < 1) and exponent e with x=f*2^e.|[f,e]=frexp(8)
normalize|normalize(x)|Centres x and scales it to unit standard deviation.|normalize([1 2 3 4])
rescale|rescale(x,lo,hi)|Linearly maps x to [lo, hi] (default [0, 1]).|rescale([1 2 3])
bounds|[lo,hi]=bounds(x)|Smallest and largest non-NaN elements.|[a,b]=bounds([3 1 2])
moment|moment(x,k,"c")|k-th raw moment of x, or central moment with "c".|moment([1 2 3 4],2)
meanf/stdevf|meanf(x,f)|Weighted mean and standard deviation with frequencies f.|meanf([1 2 3],[1 2 1])
nanmax/nanmin|nanmax(x)|Maximum / minimum ignoring NaN values.|nanmax([1 %nan 3])
accumarray|accumarray(subs,vals)|Sums the values vals for each integer subscript in subs.|accumarray([1;2;1],[10;20;30])
binomial|binomial(p,n)|Binomial probability vector P(X=0..n).|binomial(0.5,4)
combinations/permutation/ntuples|combinations(n,k)|Number of combinations C(n,k), arrangements A(n,k) and n^k tuples.|combinations(5,2)
ispc/isunix/ismac/computer|computer()|Platform queries (NumLab Gamma runs in a web browser).|isunix()
single|single(x)|Rounds values to single precision.|single(0.1)
struct2cell/cell2struct|struct2cell(s)|Converts between a struct and a cell of its values.|struct2cell(struct("a",1,"b",2))
isbanded/ishermitian|isbanded(A,lo,up)|Tests matrix band structure and (real) Hermitian symmetry.|isbanded(eye(3,3),0,0)
regexpi|regexpi(str,pat)|Case-insensitive regexp.|regexpi("ABC","b")
display|display(x)|Shows a variable like disp.|display(1:3)
`);
[['disp(acosd(0.5))','60'],['disp(asind(1))','90'],['disp(atand(1))','45'],['disp(pow2(3))','8'],['disp(pow2(3,2))','12'],
 ['disp(bitget(5,1), bitget(5,2), bitget(5,3))','1'],['disp(bitcmp(5,8))','250'],['[f,e]=frexp(8); disp(f, e)','0.5'],
 ['disp(rescale([1 2 3]))','0.5'],['[a,b]=bounds([3 1 2]); disp(a, b)','1'],['disp(moment([1 2 3 4],2))','7.5'],['disp(meanf([1 2 3],[1 2 1]))','2'],
 ['disp(nanmax([1 %nan 3]))','3'],['disp(nanmin([4 %nan 3]))','3'],['disp(accumarray([1;2;1],[10;20;30])(1))','40'],
 ['disp(combinations(5,2))','10'],['disp(permutation(5,2))','20'],['disp(ntuples(2,3))','8'],['disp(sum(binomial(0.5,4)))','1'],
 ['disp(isunix())','T'],['s=struct("a",1,"b",2); c=struct2cell(s); disp(c{2})','2'],['c={1,2}; s=cell2struct(c,["x";"y"]); disp(s.y)','2'],
 ['disp(regexpi("ABC","b"))','2'],['disp(isbanded(eye(3,3),0,0))','T'],['try, bitget(5,0); catch, disp("err"); end','err'],['try, acosd("a"); catch, disp("err"); end','err']].forEach(r=>nlTest('gap105',r[0],r[1]));
addNews('Step 105 – Function gap fill I','New acosd/asind/atand, pow2, bitget, bitcmp, frexp, normalize, rescale, bounds, moment, accumarray, combinatorics, struct2cell/cell2struct and platform queries.');

