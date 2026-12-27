/* ---- Step 54: number theory and discrete maths ---- */
const intArg=(v,nm)=>{const x=num(v,nm);if(!Number.isInteger(x))throw Error(nm+': an integer is required');return x;};
const mapInt=(a,nm,f)=>{if(!a[0]||isStr(a[0])||a[0].fn)throw Error(nm+': numeric argument expected');return map(a[0],x=>{if(!Number.isInteger(x))throw Error(nm+': integer arguments are required');return f(x);});};
function egcdN(a,b){let x0=1,y0=0,x1=0,y1=1;while(b!==0){const q=Math.floor(a/b);[a,b]=[b,a-q*b];[x0,x1]=[x1,x0-q*x1];[y0,y1]=[y1,y0-q*y1];}return a<0?[-a,-x0,-y0]:[a,x0,y0];}
const DIG='0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
function ratN(x,tol){
  if(!isFinite(x))return[x,1];
  const sg=x<0?-1:1,ax=Math.abs(x);let h1=1,h0=0,k1=0,k0=1,b=ax;
  for(let i=0;i<40;i++){
    const a0=Math.floor(b),h=a0*h1+h0,k=a0*k1+k0;h0=h1;k0=k1;h1=h;k1=k;
    if(Math.abs(ax-h1/k1)<=tol)break;
    const fr=b-a0;if(fr<1e-15)break;b=1/fr;
  }
  return[sg*h1,k1];
}
const modPowBig=(b,e,m)=>{let r=1n,x=((BigInt(b)%m)+m)%m,n=BigInt(e);while(n>0n){if(n&1n)r=r*x%m;x=x*x%m;n>>=1n;}return r;};
Object.assign(F,{
  fibonacci:a=>mapInt(a,'fibonacci',n=>{if(n<0)throw Error('fibonacci: n must be non-negative');if(n>78)throw Error('fibonacci: n up to 78 is exact in double precision');let p=0,q=1;for(let i=0;i<n;i++)[p,q]=[q,p+q];return p;}),
  catalan:a=>mapInt(a,'catalan',n=>{let r=1;for(let i=0;i<n&&r<Infinity;i++)r=r*2*(2*i+1)/(i+2);return Math.round(r);}),
  triangular:a=>mapInt(a,'triangular',n=>n*(n+1)/2),
  eulerphi:a=>mapInt(a,'eulerphi',n=>{let r=n,m=n;for(let p=2;p*p<=m;p++)if(m%p===0){while(m%p===0)m/=p;r-=r/p;}if(m>1)r-=r/m;return r;}),
  isperfect:a=>mapB(a[0],n=>{if(n<2||!Number.isInteger(n))return 0;let s=1;for(let d=2;d*d<=n;d++)if(n%d===0){s+=d;if(d*d!==n)s+=n/d;}return s===n?1:0;}),
  divisors:a=>{const n=intArg(a[0],'divisors');if(n<1)throw Error('divisors: a positive integer is required');const lo=[],hi=[];for(let d=1;d*d<=n;d++)if(n%d===0){lo.push(d);if(d*d!==n)hi.unshift(n/d);}const r=lo.concat(hi);return M(1,r.length,r);},
  primepi:a=>mapInt(a,'primepi',n=>{if(n<2)return 0;const sv=new Uint8Array(n+1);let c=0;for(let i=2;i<=n;i++)if(!sv[i]){c++;for(let j=i*i;j<=n;j+=i)sv[j]=1;}return c;}),
  nextprime:a=>mapInt(a,'nextprime',n=>{let k=n+1;while(!isPrimeN(k))k++;return k;}),
  prevprime:a=>mapInt(a,'prevprime',n=>{let k=n-1;while(k>=2&&!isPrimeN(k))k--;if(k<2)throw Error('prevprime: there is no prime below '+n);return k;}),
  sumdigits:a=>{const b=a[1]?intArg(a[1],'sumdigits'):10;return mapInt(a,'sumdigits',n=>{n=Math.abs(n);let s=0;while(n>0){s+=n%b;n=Math.floor(n/b);}return s;});},
  collatz:a=>{let n=intArg(a[0],'collatz');if(n<1)throw Error('collatz: a positive integer is required');const r=[n];while(n!==1&&r.length<10000){n=n%2?3*n+1:n/2;r.push(n);}return M(1,r.length,r);},
  modpow:a=>{
    const b=intArg(a[0],'modpow'),e=intArg(a[1],'modpow'),m=intArg(a[2],'modpow');
    if(e<0)throw Error('modpow: the exponent must be non-negative');if(m<1)throw Error('modpow: the modulus must be positive');
    return S(Number(modPowBig(b,e,BigInt(m))));
  },
  modinv:a=>{const x=intArg(a[0],'modinv'),m=intArg(a[1],'modinv'),r=egcdN(((x%m)+m)%m,m);if(r[0]!==1)throw Error('modinv: '+x+' has no inverse modulo '+m);return S(((r[1]%m)+m)%m);},
  egcd:a=>FM.egcd(a)[0],
  crt:a=>{
    const r=a[0].d,m=a[1].d;if(r.length!==m.length||!r.length)throw Error('crt: remainders and moduli must have the same length');
    let x=0n,M0=1n;
    r.forEach((ri,i)=>{
      const mi=BigInt(m[i]),rr=((BigInt(ri)%mi)+mi)%mi,g=egcdN(Number(M0%mi),Number(mi));
      if(g[0]!==1)throw Error('crt: the moduli must be pairwise coprime');
      const inv=BigInt(((g[1]%Number(mi))+Number(mi))%Number(mi));
      const t=(((rr-x)%mi+mi)%mi)*inv%mi;x=x+M0*t;M0*=mi;
    });
    return S(Number(x));
  },
  dec2base:a=>{let n=intArg(a[0],'dec2base');const b=intArg(a[1],'dec2base');if(b<2||b>36)throw Error('dec2base: the base must be between 2 and 36');if(n<0)throw Error('dec2base: n must be non-negative');let s='';do{s=DIG[n%b]+s;n=Math.floor(n/b);}while(n>0);return STR(s.padStart(a[2]?num(a[2],'dec2base'):0,'0'));},
  base2dec:a=>{const s=sarg(a,0,'base2dec').toUpperCase(),b=intArg(a[1],'base2dec');let r=0;for(const ch of s){const d=DIG.indexOf(ch);if(d<0||d>=b)throw Error("base2dec: invalid digit '"+ch+"' for base "+b);r=r*b+d;}return S(r);},
  bitshift:a=>elem(a[0],a[1],(x,n)=>n>=0?x*Math.pow(2,n):Math.floor(x/Math.pow(2,-n))),
  rat:a=>{const x=num(a[0],'rat'),r=ratN(x,a[1]?num(a[1],'rat'):1e-6*Math.abs(x));return STR(r[1]===1?String(r[0]):r[0]+'/'+r[1]);}
});
FM.egcd=a=>{const r=egcdN(intArg(a[0],'egcd'),intArg(a[1],'egcd'));return[S(r[0]),S(r[1]),S(r[2])];};
FM.rat=a=>{const x=num(a[0],'rat'),r=ratN(x,a[1]?num(a[1],'rat'):1e-6*Math.abs(x));return[S(r[0]),S(r[1])];};
addHelp(String.raw`cat:Number theory (step 54)
fibonacci|fibonacci(n)|n-th Fibonacci number (exact up to n = 78); works element-wise.|fibonacci(0:10)
catalan/triangular|catalan(n)|Catalan numbers and triangular numbers n(n+1)/2.|catalan(0:6)
eulerphi|eulerphi(n)|Euler's totient: how many integers up to n are coprime to n.|eulerphi(36)
isperfect|isperfect(n)|True for perfect numbers such as 6 and 28.|isperfect([6 28 12])
divisors|divisors(n)|All positive divisors of n.|divisors(36)
primepi|primepi(n)|Number of primes up to n.|primepi(100)
nextprime/prevprime|nextprime(n)|Smallest prime above n, or largest prime below n.|nextprime(100)
sumdigits|sumdigits(n, base)|Sum of the digits of n (decimal by default).|sumdigits(98765)
collatz|collatz(n)|The Collatz sequence from n down to 1.|collatz(6)
modpow|modpow(b, e, m)|b^e mod m for huge exponents (exact, uses big integers).|modpow(2, 100, 1000007)
modinv|modinv(a, m)|Modular inverse of a modulo m.|modinv(3, 11)
egcd|[g, x, y] = egcd(a, b)|Extended Euclid: g = gcd(a, b) = a*x + b*y.|[g, x, y] = egcd(240, 46)
crt|crt(r, m)|Chinese remainder theorem: x with x = r(i) mod m(i), for pairwise coprime moduli.|crt([2 3 2], [3 5 7])
dec2base/base2dec|dec2base(n, b, len)|Convert to and from a string in base 2..36.|dec2base(255, 16)
bitshift|bitshift(x, n)|Multiply by 2^n (shift left) or divide for negative n (shift right).|bitshift(5, 3)
rat|[n, d] = rat(x, tol)|Rational approximation by continued fractions; rat(x) alone returns the text n/d.|rat(%pi)
`);
addDemo('demo_numbertheory.sce',String.raw`// Step 54: number theory
disp(fibonacci(1:12));
printf('primes below 100: %d\n', primepi(100));
printf('phi(36) = %d, divisors of 36: ', eulerphi(36)); disp(divisors(36));
printf('perfect numbers up to 10000: ');
k = find(isperfect(1:10000)); disp(k);
printf('2^1000 mod 1000007 = %d\n', modpow(2, 1000, 1000007));
[g, x, y] = egcd(240, 46)
printf('crt: x = %d\n', crt([2 3 2], [3 5 7]));
printf('255 in base 2 = %s, in hex = %s\n', dec2base(255, 2), dec2base(255, 16));
printf('pi ~ %s\n', rat(%pi));
c = collatz(27);
printf('collatz(27): %d steps, peak %d\n', length(c) - 1, max(c));
`);
addNews('Step 54 – Number theory','fibonacci, catalan, eulerphi, divisors, primepi, nextprime, modpow (big integers), modinv, egcd, crt, dec2base/base2dec, bitshift, rat, collatz. See demo_numbertheory.sce.');

