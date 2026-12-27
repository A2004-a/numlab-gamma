/* ===== Step 98 (plan step 1/20): audit fixes – [v,d]=spec(A), balanc, householder, number_properties, nearfloat, basename, about/banner, mtlb_ aliases ===== */
(function(){
// [R,D] = spec(A) used to fail: spec had no multi-output form
FM.spec=a=>FM.eig(a);
// ---- balanc: Parlett-Reinsch diagonal scaling,  [Ab,X]=balanc(A)  with Ab = inv(X)*A*X ----
FM.balanc=a=>{
  const m=needSq(a[0],'balanc'),n=m.r,A=rowsOf(m).map(r=>r.slice()),X=new Array(n).fill(1),R=2;
  let done=false,guard=0;
  while(!done&&guard++<100){done=true;
    for(let i=0;i<n;i++){
      let c=0,r=0;for(let j=0;j<n;j++)if(j!==i){c+=Math.abs(A[j][i]);r+=Math.abs(A[i][j]);}
      if(c===0||r===0)continue;
      let g=r/R,f=1,s=c+r;
      while(c<g){f*=R;c*=R*R;}
      g=r*R;
      while(c>g){f/=R;c/=R*R;}
      if((c+r)/f<0.95*s){done=false;X[i]*=f;
        for(let j=0;j<n;j++)A[i][j]/=f;for(let j=0;j<n;j++)A[j][i]*=f;}
    }}
  const Xm=M(n,n,Array.from({length:n*n},(_,k)=>Math.floor(k/n)===k%n?X[k%n]:0));
  return [fromRows(A),Xm];};
F.balanc=a=>FM.balanc(a)[0];
// ---- householder(u [,v]) : unit vector w so that (I-2ww')u is parallel to v (default e1) ----
F.householder=a=>{
  if(!a.length||isStr(a[0]))throw Error('householder: householder(u [, v])');
  const u=a[0].d.slice(),n=u.length;let v=a[1]?a[1].d.slice():u.map((_,i)=>i===0?1:0);
  const nu=Math.hypot(...u),nv=Math.hypot(...v);
  if(nu===0)throw Error('householder: u must be non-zero');
  v=v.map(x=>x*nu/nv);
  let w=u.map((x,i)=>x-v[i]);const nw=Math.hypot(...w);
  if(nw<1e-14)w=u.map(()=>0);else w=w.map(x=>x/nw);
  return M(n,1,w);};
// ---- IEEE machine properties ----
const f64=new Float64Array(1),u64=new BigUint64Array(f64.buffer);
function nextF(x,dir){
  if(isNaN(x)||(!isFinite(x)&&(x>0)===(dir>0)))return x;
  if(x===0)return dir>0?Number.MIN_VALUE:-Number.MIN_VALUE;
  f64[0]=x;const up=(x>0)===(dir>0);u64[0]=up?u64[0]+1n:u64[0]-1n;return f64[0];}
F.nearfloat=a=>{
  if(a.length<2||!isStr(a[0]))throw Error("nearfloat: nearfloat('succ'|'pred', x)");
  const k=a[0].str.toLowerCase();if(k!=='succ'&&k!=='pred')throw Error("nearfloat: first argument must be 'succ' or 'pred'");
  return map(a[1],x=>nextF(x,k==='succ'?1:-1));};
F.number_properties=a=>{
  if(!a.length||!isStr(a[0]))throw Error("number_properties: number_properties('radix'|'digits'|'huge'|'tiny'|'denorm'|'minexp'|'maxexp'|'eps')");
  const k=a[0].str;
  const t={radix:2,digits:53,huge:Number.MAX_VALUE,tiny:2.2250738585072014e-308,denorm:true,minexp:-1021,maxexp:1024,eps:Number.EPSILON}[k];
  if(t===undefined)throw Error('number_properties: unknown property "'+k+'"');
  return k==='denorm'?BOOL(true):S(t);};
// ---- paths ----
F.basename=a=>{
  if(!a.length||!isStr(a[0]))throw Error('basename: string expected');
  const p=a[0].str.replace(/[\\/]+$/,'').split(/[\\/]/).pop();
  const noext=a[1]&&a[1].d&&a[1].d[0]!==0?p.replace(/\.[^.]*$/,''):p;
  return STR(noext);};
// ---- about / banner ----
F.banner=()=>{Hooks.emit('\n                    ___________________________________________\n\n                           NumLab Gamma version '+VERSION+'\n                         Numerical computing environment\n                    ___________________________________________\n');return null;};
F.about=()=>{Hooks.emit(' NumLab Gamma by amiyo – Numerical Computing IDE, version '+VERSION+'\n Single-file Scilab-style environment; runs entirely in your browser.');return null;};
// ---- Matlab-compat aliases ----
['fliplr','flipud','sort','find','cumsum','max','min','sum','prod','mean','median','strcat','strrep'].forEach(n=>{if(F[n]&&!F['mtlb_'+n])F['mtlb_'+n]=F[n];});
F.mtlb_mode=a=>BOOL(false);
['balanc','householder','nearfloat','number_properties','basename','banner','about'].forEach(n=>CPASS.add(n));
})();
addHelp(String.raw`cat:Audit fixes (step 98)
spec|[R,D] = spec(A)|Eigenvalues; with two outputs returns the eigenvector matrix R and diagonal matrix D (symmetric or general real-eigenvalue matrices).|[R,D]=spec([2 1;1 2])
balanc|[Ab,X] = balanc(A)|Balance a square matrix by diagonal similarity scaling so that Ab = inv(X)*A*X has rows and columns of comparable norm.|[Ab,X]=balanc([1 100;0.01 1])
householder|w = householder(u [,v])|Unit vector w of the Householder reflection (I-2*w*w') that maps u onto the direction of v (default e1).|w=householder([3;4])
nearfloat|y = nearfloat("succ"|"pred", x)|Next / previous representable double after x.|nearfloat("succ",1)-1
number_properties|v = number_properties(name)|IEEE double properties: radix, digits, huge, tiny, denorm, minexp, maxexp, eps.|number_properties("huge")
basename|b = basename(path [,%f])|File name of a path; with %f the extension is removed.|basename("/a/b.txt")
banner|banner()|Print the NumLab Gamma start-up banner.|banner()
about|about()|Show version information.|about()
`);
[['[v,d]=spec([2 0;0 3]); disp(d(2,2))','3'],
 ['[R,D]=spec([2 1;1 2]); disp(norm([2 1;1 2]*R-R*D)<1e-9)','T'],
 ['[Ab,X]=balanc([1 100;0.01 1]); disp(norm(inv(X)*[1 100;0.01 1]*X-Ab)<1e-9)','T'],
 ['[Ab,X]=balanc([1 100;0.01 1]); disp(abs(Ab(1,2)/Ab(2,1))<10)','T'],
 ['w=householder([3;4]); H=eye(2,2)-2*w*w\'; disp(abs(H*[3;4]-[5;0])<1e-9)','T'],
 ['disp(nearfloat("succ",1)>1)','T'],['disp(nearfloat("pred",1)<1)','T'],
 ['disp(number_properties("radix"))','2'],['disp(number_properties("digits"))','53'],
 ['disp(basename("/a/b.txt"))','b.txt'],['disp(basename("/a/b.txt",%t))','b']].forEach(r=>nlTest('fix98',r[0],r[1]));
addNews('Step 98 – Audit fixes','Fixed [R,D]=spec(A). New: balanc, householder, nearfloat, number_properties, basename, about, banner and mtlb_ aliases.');

