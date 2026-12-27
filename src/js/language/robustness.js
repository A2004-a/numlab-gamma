/* ===== Step 111 (plan step 1/20): robustness – gcd/lcm of vectors, more compat functions, header layout fix ===== */
(function(){
const num1=(v,fn)=>{if(!v||isStr(v)||!v.d)throw Error(fn+': numeric argument expected');return v;};
// gcd / lcm of a whole vector or of several arguments
const redu=f0=>a=>{
  if(a.length===1&&a[0]&&!isStr(a[0])&&a[0].d){const d=a[0].d;if(!d.length)return S(0);let r=S(d[0]);for(let i=1;i<d.length;i++)r=f0([r,S(d[i])]);return r;}
  if(a.length>2){let r=f0([a[0],a[1]]);for(let i=2;i<a.length;i++)r=f0([r,a[i]]);return r;}
  return f0(a);};
F.gcd=redu(F.gcd);F.lcm=redu(F.lcm);
// no-ops / path helpers
F.addpath=a=>null;F.rmpath=a=>null;
F.filesep=a=>STR('/');
F.resize_matrix=a=>{const m=num1(a[0],'resize_matrix'),r=Math.max(0,num1(a[1],'resize_matrix').d[0]|0),c=Math.max(0,a[2]?a[2].d[0]|0:m.c),fill=a[3]&&a[3].d?a[3].d[0]:0;
  const d=new Array(r*c).fill(fill);for(let i=0;i<Math.min(r,m.r);i++)for(let j=0;j<Math.min(c,m.c);j++)d[i*c+j]=m.d[i*m.c+j];return M(r,c,d);};
F.bitset=a=>{const x=num1(a[0],'bitset'),p=num1(a[1],'bitset'),v=a[2]?a[2].d[0]:1;
  return elem(x,p,(n,k)=>{if(k<1||k>52)throw Error('bitset: bit position must be in 1..52');const b=Math.pow(2,k-1),has=Math.floor(n/b)%2===1;return v?(has?n:n+b):(has?n-b:n);});};
// NaN-ignoring helpers
const finite=d=>d.filter(x=>!Number.isNaN(x));
F.nanmedian=a=>{const d=finite(num1(a[0],'nanmedian').d).sort((x,y)=>x-y),n=d.length;return S(n?(n%2?d[(n-1)/2]:(d[n/2-1]+d[n/2])/2):NaN);};
F.nanstdev=a=>{const d=finite(num1(a[0],'nanstdev').d),n=d.length;if(n<2)return S(NaN);const m=d.reduce((s,x)=>s+x,0)/n;return S(Math.sqrt(d.reduce((s,x)=>s+(x-m)*(x-m),0)/(n-1)));};
F.nancumsum=a=>{const m=num1(a[0],'nancumsum');let s=0;return M(m.r,m.c,m.d.map(x=>Number.isNaN(x)?s:(s+=x)));};
F.ssort=a=>{const m=num1(a[0],'ssort');return M(m.r,m.c,m.d.slice().sort((x,y)=>y-x));};
addHelp(`cat:Robustness & compatibility
gcd/lcm|gcd(v) or gcd(a,b,c)|Greatest common divisor / least common multiple of a vector or of several arguments.|lcm([4 6 10])
resize_matrix|resize_matrix(m,r,c,fill)|Resize a matrix, padding with fill (default 0).|resize_matrix([1 2;3 4],3,3)
bitset|bitset(x,pos,v)|Set or clear bit number pos of x.|bitset(8,1)
nanmedian|nanmedian(x)|Median ignoring NaN values.|nanmedian([1 %nan 3])
nanstdev|nanstdev(x)|Standard deviation ignoring NaN values.|nanstdev([1 %nan 3 5])
nancumsum|nancumsum(x)|Cumulative sum that skips NaN values.|nancumsum([1 %nan 2])
addpath|addpath(dir)|Accepted for compatibility (NumLab Gamma uses one virtual file system).|addpath("/home/user")`);
nlTest('step111','disp(lcm([4 6 10]))','60');
nlTest('step111','disp(gcd([12 18 30]))','6');
nlTest('step111','disp(lcm(2,3,4))','12');
nlTest('step111','disp(resize_matrix([1 2;3 4],3,3))','0.');
nlTest('step111','disp(bitset(8,1))','9');
nlTest('step111','disp(nanmedian([1 %nan 3]))','2');
nlTest('step111','addpath("x"); disp(filesep())','/');
addNews('Step 111 – Robustness','gcd/lcm accept vectors, resize_matrix, bitset, nanmedian/nanstdev/nancumsum, addpath/filesep; header layout fixed.');
})();


