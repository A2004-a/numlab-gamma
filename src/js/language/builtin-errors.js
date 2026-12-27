/* ===== Step 146 (plan step 1/20): audit fixes – ls()/dir()/findfiles() return values, built-ins raise Scilab-style errors instead of raw JavaScript ones, testmatrix, sysdiag, isalphanumeric-free string helpers ===== */
try{(function(){
const colS=arr=>arr.length?{ct:'cell',sm:true,r:arr.length,c:1,items:arr.map(STR),names:null,d:[NaN]}:M(0,0,[]);
const rowS=arr=>arr.length?{ct:'cell',sm:true,r:1,c:arr.length,items:arr.map(STR),names:null,d:[NaN]}:M(0,0,[]);
const baseOf=p=>{p=String(p||'*');if(/[*?]/.test(p))return p.slice(0,p.lastIndexOf('/')+1);return F.isdir([STR(p)]).d[0]?p.replace(/\/?$/,'/'):p.slice(0,p.lastIndexOf('/')+1);};
const names=a=>{const v=F.listfiles(a);return v.items?v.items.map(x=>x.str):[];};
/* ls(): Scilab returns a column of names (and prints it as ans) */
F.ls=a=>F.listfiles(a);
F.findfiles=a=>{const dir=a.length?toS(a[0]):'.';const pat=a.length>1?toS(a[1]):'*';const d=dir.replace(/\/$/,'')||'.';return F.listfiles([STR((d==='.'?'':d+'/')+pat)]);};
/* dir(): tlist("dir", name, date, bytes, isdir) */
F.dir=a=>{const p=a.length?toS(a[0]):'*',nm=names([STR(p)]),b=baseOf(p);
  const bytes=nm.map(n=>{const fi=F.fileinfo([STR(b+n)]);return fi&&fi.d&&fi.d.length?fi.d[0]:0;});
  const isd=nm.map(n=>F.isdir([STR(b+n)]).d[0]?1:0);
  const day=new Date().toDateString();
  const colV=v=>M(v.length,1,v);
  return F.tlist([rowS(['dir','name','date','bytes','isdir']),colS(nm),colS(nm.map(()=>day)),colV(bytes),{r:isd.length,c:1,d:isd,b:true}]);};
/* testmatrix("hilb"|"magi"|"frk", n) */
F.testmatrix=a=>{const t=toS(a[0]),n=a[1].d[0]|0;
  if(t==='hilb'){const d=new Array(n*n);for(let i=0;i<n;i++)for(let j=0;j<n;j++)d[i*n+j]=1/(i+j+1);return M(n,n,d);}
  if(t==='magi')return F.magic([S(n)]);
  if(t==='frk'){const d=new Array(n*n).fill(0);for(let i=0;i<n;i++)for(let j=0;j<n;j++)if(j>=i-1)d[i*n+j]=n-Math.max(i,j);return M(n,n,d);}
  throw Error('testmatrix: Wrong value for input argument #1: "hilb", "magi" or "frk" expected.');};
/* sysdiag(A,B,...) for numeric matrices = block diagonal */
const oldSD=F.sysdiag;
F.sysdiag=a=>{if(oldSD&&a.some(x=>x&&(x.kind||x.tl||x.it)))return oldSD(a);
  const ms=a.map(x=>{if(!x||!x.d||x.fn||isStr(x))throw Error('sysdiag: matrix arguments expected');return x;});
  const R=ms.reduce((s,m)=>s+m.r,0),C=ms.reduce((s,m)=>s+m.c,0),d=new Array(R*C).fill(0);let r0=0,c0=0;
  ms.forEach(m=>{for(let i=0;i<m.r;i++)for(let j=0;j<m.c;j++)d[(r0+i)*C+c0+j]=m.d[i*m.c+j];r0+=m.r;c0+=m.c;});return M(R,C,d);};
/* tests */
nlTest('step146','x=ls(); disp(typeof(x))','string');
nlTest('step146','mkdir("/tmp/n146"); mputl("hi","/tmp/n146/a.txt"); d=dir("/tmp/n146"); disp(d.name)','a.txt');
nlTest('step146','disp(testmatrix("hilb",2))','1.          0.5      \n   0.5         0.3333333');
nlTest('step146','disp(sysdiag([1 2],[3;4]))','1.   2.   0.\n   0.   0.   3.\n   0.   0.   4.');
nlTest('step146','try; x=inv(); catch; disp("caught"); end','caught');
nlTest('step146','try; zeros(%nan); catch; disp(lasterror()); end','zeros: Wrong value for input argument(s): invalid size.');
})();}catch(e){console.error('step 146 failed',e);}

