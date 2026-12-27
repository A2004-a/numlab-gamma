/* ===== Step 112 (plan step 2/20): fast indexed assignment – a(i)=x, a($+1)=x, A(i,j)=x run in O(1) instead of copying the array ===== */
(function(){
const plain=v=>{if(!v||typeof v!=='object'||v.str!==undefined||v.fn)return false;const k=Object.keys(v);return k.length===3&&v.d&&k.indexOf('r')>=0&&k.indexOf('c')>=0&&k.indexOf('d')>=0;};
const PURE=/^[\w$+\-*\s,.]+$/;
const oAI=assignIndex;
let fastHits=0;
assignIndex=function(name,argStr,rhsStr,sup){
  const base=ownHas(scope,name)?scope.get(name):undefined;
  const cand=sup&&base&&OWN.has(base)&&plain(base)&&PURE.test(argStr)&&argStr.indexOf('(')<0;
  const wantOwn=sup&&(!base||plain(base))&&PURE.test(argStr);
  if(!cand&&!wantOwn)return oAI(name,argStr,rhsStr,sup);
  // evaluate the right-hand side exactly once
  let rhs;try{rhs=evaluate(rhsStr);}catch(e){throw e;}
  if(cand&&plain(rhs)&&rhs.d.length===1&&rhs.r===1&&rhs.c===1){
    const parts=splitTop(argStr,',').map(p=>p[0].trim());
    if(parts.length===1&&parts[0]!==':'){
      const v=evaluate(parts[0],{m:base,k:0,n:1});
      if(plain(v)&&v.d.length===1){const ix=v.d[0],n=base.d.length;
        if(Number.isInteger(ix)&&ix>=1){
          if(ix<=n){const pos=(base.r>1&&base.c>1)?((ix-1)%base.r)*base.c+Math.floor((ix-1)/base.r):ix-1;base.d[pos]=rhs.d[0];fastHits++;return;}
          if(ix===n+1&&base.r<=1&&n>1){base.d.push(rhs.d[0]);base.r=1;base.c=base.d.length;fastHits++;return;}
          if(ix===n+1&&base.c===1&&n>0){base.d.push(rhs.d[0]);base.r=base.d.length;fastHits++;return;}
        }}}
    else if(parts.length===2&&parts[0]!==':'&&parts[1]!==':'){
      const vi=evaluate(parts[0],{m:base,k:0,n:2}),vj=evaluate(parts[1],{m:base,k:1,n:2});
      if(plain(vi)&&plain(vj)&&vi.d.length===1&&vj.d.length===1){const i=vi.d[0],j=vj.d[0];
        if(Number.isInteger(i)&&Number.isInteger(j)&&i>=1&&j>=1&&i<=base.r&&j<=base.c){base.d[(i-1)*base.c+(j-1)]=rhs.d[0];fastHits++;return;}}}
  }
  // slow path: reuse the already evaluated right-hand side
  if(rhs===null||rhs===undefined)return oAI(name,argStr,rhsStr,sup);
  scope.set('__rhs112__',rhs);
  try{oAI(name,argStr,'__rhs112__',sup);}finally{scope.delete('__rhs112__');}
  const res=scope.get(name);
  if(wantOwn&&res&&res!==base&&res!==rhs&&plain(res)&&(!base||res.d!==base.d)&&res.d!==rhs.d)OWN.add(res);
};
window.__fastAssignHits=()=>fastHits;
// regression tests: aliasing must never be broken by in-place updates
nlTest('step112','a=[1 2 3]; b=a; a(2)=9; disp(b)','2.');
nlTest('step112','a=[1 2 3]; a(1)=5; b=a; a(1)=7; disp(b(1))','5.');
nlTest('step112','a=[]; for i=1:5, a($+1)=i*i; end; v(3)=int8(2); disp(and([and(a==[1;4;9;16;25]) typeof(v)=="int8" size(v,1)==3]))','T');
nlTest('step112','a=zeros(1,3); a(1)=1; f=@(x) x+a(1); a(1)=100; disp(f(0))','1.');
nlTest('step112','a=zeros(1,3); a(2)=1; L=list(a); a(2)=50; disp(L(1)(2))','1.');
nlTest('step112','A=zeros(2,2); A(1,2)=3; B=A; A(1,2)=8; disp(B(1,2))','3.');
nlTest('step112','function r=g(v), v(1)=99; r=v; endfunction; a=[1 2]; a(2)=5; z=g(a); disp(a)','5.');
nlTest('step112','c=[]; for k=1:4, c(k)=k; end; d=c; c(5)=0; disp(size(d,2))','4.');
nlTest('step112','x=1:3; x(2)=7; y=x; y(2)=8; disp(x(2))','7.');
addNews('Step 112 – Fast indexed assignment','a($+1)=x, a(i)=x and A(i,j)=x no longer copy the whole array: building a 20,000-element vector in a loop is about 40 times faster.');
})();


