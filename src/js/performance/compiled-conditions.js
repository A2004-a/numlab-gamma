/* ===== Step 218 (round XI, step 4/20): speed III – compiled if / while / elseif conditions (comparisons, & | && || ~, modulo), boolean results in assignments, faster expression parser. (Builds on steps 216-217: compiled scalar and indexed statements.) "x = expr" with plain real scalars is turned into a JS function once and then runs without the parser or the 15 wrapper layers of runStatement; anything unusual (complex, strings, matrices, errors, division by zero, sqrt of a negative ...) falls back to the normal path, so results are identical ===== */
(function(){
try{
const BAIL={},FAST=window.__nlFast=window.__nlFast||{on:true,hits:0,miss:0};
const bail=()=>{throw BAIL;};
const H={
  dv:(a,b)=>b===0?bail():a/b,
  pw:(a,b)=>(a<0&&!Number.isInteger(b))?bail():Math.pow(a,b),
  sqrt:x=>x<0?bail():Math.sqrt(x),
  log:x=>x<0?bail():Math.log(x),
  asin:x=>(x>1||x<-1)?bail():Math.asin(x),
  acos:x=>(x>1||x<-1)?bail():Math.acos(x),
  rnd:x=>x<0?-Math.round(-x):Math.round(x),
  md:(a,b)=>b===0||!isFinite(a)||!isFinite(b)?bail():a-b*Math.floor(a/b),
  mt:(a,b)=>b===0||!isFinite(a)||!isFinite(b)?bail():a-b*Math.trunc(a/b),
  mp:(a,b)=>b===0||!isFinite(a)||!isFinite(b)?bail():a-Math.abs(b)*Math.floor(a/Math.abs(b)),
  tr:x=>x!==0&&x===x,
  an:(x,y)=>(x!==0&&y!==0)?1:0,
  or:(x,y)=>(x!==0||y!==0)?1:0,
  sc:o=>o!==undefined&&!o.cz&&o.d!==undefined&&o.d.length===1&&o.r===1&&o.c===1&&(Object.keys(o).length===3||(o.b===true&&Object.keys(o).length===4)),
  mx:(a,b)=>(a!==a||b!==b)?bail():Math.max(a,b),
  mn:(a,b)=>(a!==a||b!==b)?bail():Math.min(a,b)
};
const F1={sin:'Math.sin',cos:'Math.cos',tan:'Math.tan',exp:'Math.exp',atan:'Math.atan',sinh:'Math.sinh',cosh:'Math.cosh',tanh:'Math.tanh',
  abs:'Math.abs',floor:'Math.floor',ceil:'Math.ceil',sqrt:'H.sqrt',log:'H.log',asin:'H.asin',acos:'H.acos',round:'H.rnd',fix:'Math.trunc'};
const F2={max:'H.mx',min:'H.mn',modulo:'H.mt',pmodulo:'H.mp',mod:'H.md'};
const CONST={'%pi':'Math.PI','%e':'Math.E','%eps':'2.220446049250313e-16','%inf':'Infinity','%nan':'NaN','%t':'/*B*/1','%f':'/*B*/0','%T':'/*B*/1','%F':'/*B*/0'};
const KW=new Set('if then else elseif end for while do select case function endfunction return break continue try catch global clear'.split(' '));
function lex(s){const t=[];let i=0;
  while(i<s.length){const c=s[i];
    if(c===' '||c==='\t'){i++;continue;}
    let m=/^(?:\d+\.\d*|\.\d+|\d+)(?:[eEdD][+-]?\d+)?/.exec(s.slice(i,i+40));
    if(m){let x=m[0].replace(/[dD]/,'e');if(/\.$/.test(x)&&/[*\/^\\']/.test(s[i+x.length]||''))x=x.slice(0,-1);t.push({k:'n',v:x});i+=x.length;continue;}
    m=/^%?[A-Za-z_]\w*/.exec(s.slice(i,i+60));
    if(m){t.push({k:'i',v:m[0]});i+=m[0].length;continue;}
    m=/^(\.\^|\.\*|\.\/|\*\*|==|~=|<>|<=|>=|&&|\|\||[-+*\/^(),<>&|~])/.exec(s.slice(i,i+2));
    if(m){let v=m[0];v=v==='.^'||v==='**'?'^':v==='.*'?'*':v==='./'?'/':v;t.push({k:'o',v});i+=m[0].length;continue;}
    return null;}
  return t;}
function ixr(m,a,bq){
  if(m===undefined||m.d===undefined||Object.keys(m).length!==3)bail();
  if(bq===undefined){const n=m.d.length;if(!(a>=1&&a<=n&&a===Math.floor(a)))bail();
    return(m.r>1&&m.c>1)?m.d[((a-1)%m.r)*m.c+Math.floor((a-1)/m.r)]:m.d[a-1];}
  if(!(a>=1&&a<=m.r&&a===Math.floor(a)&&bq>=1&&bq<=m.c&&bq===Math.floor(bq)))bail();
  return m.d[(a-1)*m.c+(bq-1)];}
H.ix=ixr;
/* a(i) = x, A(i,j) = x on a matrix that one variable owns (see step 112); a(n+1) = x appends to a row or column vector */
H.st=(o,OWN,a,bq,x)=>{
  if(o===undefined||o.d===undefined||!OWN.has(o)||Object.keys(o).length!==3)bail();
  if(bq===undefined){const n=o.d.length;if(!(a>=1&&a===Math.floor(a)))bail();
    if(a<=n){o.d[(o.r>1&&o.c>1)?((a-1)%o.r)*o.c+Math.floor((a-1)/o.r):a-1]=x;return;}
    if(a===n+1&&n>0&&o.r===1){o.d.push(x);o.c=o.d.length;return;}
    if(a===n+1&&n>0&&o.c===1){o.d.push(x);o.r=o.d.length;return;}
    bail();}
  if(!(a>=1&&a<=o.r&&a===Math.floor(a)&&bq>=1&&bq<=o.c&&bq===Math.floor(bq)))bail();
  o.d[(a-1)*o.c+(bq-1)]=x;};
function topEq(s){let d=0;for(let i=0;i<s.length;i++){const c=s[i];
  if(c==='"'||c==="'")return -1;
  if(c==='(')d++;else if(c===')')d--;
  else if(c==='='&&d===0){const pv=s[i-1],nx=s[i+1];if(nx==='='||pv==='='||pv==='<'||pv==='>'||pv==='~'||pv==='!')return -1;return i;}}
  return -1;}
function compile(src,cond){
  let s=src.trim();if(s.endsWith(';'))s=s.slice(0,-1).trim();
  let lm,rhs;
  if(cond){rhs=s;lm=[null,null,undefined];if(!rhs)return null;}
  else{const q=topEq(s);if(q<1)return null;
    const lhs=s.slice(0,q).trim();rhs=s.slice(q+1).trim();
    lm=/^([A-Za-z_]\w*)\s*(?:\(([\s\S]*)\))?$/.exec(lhs);if(!lm||KW.has(lm[1])||!rhs)return null;}
  const vars=new Map(),fns=new Set();let bad=false,p=0,t=null;
  const isO=v=>t[p]&&t[p].k==='o'&&t[p].v===v;
  function args(){const a=[];if(!isO(')')){a.push(raw(full()));while(isO(',')){p++;a.push(raw(full()));}}
    if(!isO(')')){bad=true;return a;}p++;return a;}
  function prim(){const x=t[p++];if(!x){bad=true;return '0';}
    if(x.k==='n')return x.v;
    if(x.k==='o'&&x.v==='('){const e=full();if(!isO(')')){bad=true;return '0';}p++;return isB(e)?BM+'('+raw(e)+')':'('+e+')';}
    if(x.k==='i'){
      if(isO('(')){const nm=x.v;p++;const a=args();if(bad)return '0';
        const f=a.length===1?F1[nm]:a.length===2?F2[nm]:null;
        if(f){fns.add(nm);return f+'('+a.join(',')+')';}
        if(KW.has(nm)||nm[0]==='%'||a.length<1||a.length>2||F1[nm]||F2[nm]){bad=true;return '0';}
        return 'H.ix(scope.get('+JSON.stringify(nm)+'),'+a.join(',')+')';}
      if(CONST[x.v])return CONST[x.v];
      if(x.v[0]==='%'||KW.has(x.v)){bad=true;return '0';}
      let id=vars.get(x.v);if(!id){id='v'+vars.size;vars.set(x.v,id);}return id;}
    bad=true;return '0';}
  const BM='/*B*/',isB=c=>c.startsWith(BM),raw=c=>isB(c)?c.slice(5):c;
  function pow(){let l=prim();if(isO('^')){p++;let neg=false;if(isO('-')||isO('+')){if(t[p].v==='-')neg=true;p++;if(isO('-')||isO('+')){bad=true;return '0';}}
      let r=pow();if(neg)r='(-'+r+')';l='H.pw('+l+','+r+')';}return l;}
  function un(){if(isO('~')){p++;const e=un();return BM+'(('+e+')===0?1:0)';}
    if(isO('-')||isO('+')){const neg=t[p].v==='-';p++;if(isO('-')||isO('+')){bad=true;return '0';}const e=pow();return neg?'(-'+e+')':e;}return pow();}
  function mul(){let l=un();while(isO('*')||isO('/')){const o=t[p++].v;const r=un();l=o==='*'?'('+l+'*'+r+')':'H.dv('+l+','+r+')';}return l;}
  function add(){let l=mul();while(isO('+')||isO('-')){const o=t[p++].v;const r=mul();l='('+l+o+r+')';}return l;}
  const CMP={'==':'===','~=':'!==','<>':'!==','<':'<','>':'>','<=':'<=','>=':'>='};
  function cmp(){let l=add();while(t[p]&&t[p].k==='o'&&CMP[t[p].v]){const o=CMP[t[p++].v];const r=add();l=BM+'(('+l+')'+o+'('+r+')?1:0)';}return l;}
  function band(){let l=cmp();while(isO('&')){p++;const r=cmp();l=BM+'H.an('+l+','+r+')';}return l;}
  function bor(){let l=band();while(isO('|')){p++;const r=band();l=BM+'H.or('+l+','+r+')';}return l;}
  function aa(){let l=bor();while(isO('&&')){p++;const r=bor();l=BM+'(((('+l+')!==0)&&(('+r+')!==0))?1:0)';}return l;}
  function oo(){let l=aa();while(isO('||')){p++;const r=aa();l=BM+'(((('+l+')!==0)||(('+r+')!==0))?1:0)';}return l;}
  const full=oo;
  let ia=null;
  if(lm[2]!==undefined){const ta=lex(lm[2]);if(!ta||!ta.length)return null;ta.push({k:'o',v:')'});t=ta;p=0;ia=args();if(bad||p!==t.length||ia.length<1||ia.length>2)return null;}
  t=lex(rhs);if(!t||!t.length)return null;p=0;
  const e0=full();if(bad||p!==t.length)return null;
  const eB=isB(e0),e=raw(e0);if(ia&&eB)return null;
  if(vars.size>12)return null;
  let code='';
  vars.forEach((id,nm)=>{code+='const o_'+id+'=scope.get('+JSON.stringify(nm)+');if(!H.sc(o_'+id+'))return false;const '+id+'=o_'+id+'.d[0];if(typeof '+id+'!==\'number\')return false;';});
  fns.forEach(nm=>{code+='if(funcs.size&&funcs.has('+JSON.stringify(nm)+')||scope.get('+JSON.stringify(nm)+')!==undefined)return false;';});
  if(cond)code+='return H.tr('+e+')?1:0;';
  else if(ia){code+='const r='+e+';H.st(ownHas(scope,'+JSON.stringify(lm[1])+')?scope.get('+JSON.stringify(lm[1])+'):undefined,OWN,'+ia.join(',')+(ia.length===1?',undefined':'')+',r);return true;';}
  else code+='const r='+e+';scope.set('+JSON.stringify(lm[1])+','+(eB?'BOOL':'S')+'(r));return true;';
  try{return new Function('scope','funcs','H','S','OWN','ownHas','BOOL',code);}catch(err){return null;}}
const CACHE=new Map(),rsO=runStatement;
runStatement=function(s,sup){
  if(sup&&FAST.on){let c=CACHE.get(s);
    if(c===undefined){c=compile(s);if(CACHE.size>4000)CACHE.clear();CACHE.set(s,c);}
    if(c!==null){try{if(c(scope,funcs,H,S,OWN,ownHas,BOOL)){FAST.hits++;c.h=(c.h|0)+1;return;}}catch(e){if(e!==BAIL)throw e;}
      FAST.miss++;if((c.m=(c.m|0)+1)>64&&!c.h)CACHE.set(s,null);}}
  return rsO(s,sup);};
const CC=new Map();
window.__cond=function(src){
  if(FAST.on){let c=CC.get(src);
    if(c===undefined){c=compile(src,true);if(CC.size>2000)CC.clear();CC.set(src,c);}
    if(c!==null){try{const r=c(scope,funcs,H,S,OWN,ownHas,BOOL);if(r!==false){FAST.hits++;c.h=(c.h|0)+1;return r===1;}}catch(e){if(e!==BAIL)throw e;}
      FAST.miss++;if((c.m=(c.m|0)+1)>64&&!c.h)CC.set(src,null);}}
  return truthy(evaluate(src));};
F.nlfast=a=>{if(a.length){const v=a[0];FAST.on=isStr(v)?!/^(off|false|0)$/i.test(v.str):!!v.d[0];}
  Hooks.emit(' compiled scalar/indexed statements: '+(FAST.on?'on':'off')+'  (fast: '+FAST.hits+', fallback: '+FAST.miss+')\n');return null;};
F.nlfast_hits=()=>S(FAST.hits);
if(window.nlTest){[
 ['nlfast("on"); h0=nlfast_hits(); v=zeros(1,50); v(1)=1; for i=2:50, v(i)=v(i-1)+i; end; disp(nlfast_hits()-h0>40)','T'],
 ['nlfast("off"); h0=nlfast_hits(); s=0; for i=1:20, s=s+i; end; nlfast("on"); disp(nlfast_hits()-h0)','0'],
 ['x=3; y=x^2+sin(x)*2-1; disp(y>8 & y<9)','T'],
 ['a=2; b=a^3^2; disp(b)','512'],
 ['a=2; b=-a^2; disp(b)','-4'],
 ['a=2; b=2^-a; disp(b)','0.25'],
 ['a=-8; b=a^(1/3); disp(imag(b)>1)','T'],
 ['a=-4; b=sqrt(a); disp(imag(b))','2'],
 ['a=0; b=1/a; disp(b)','Inf'],
 ['s=0; for i=1:1000, s=s+i*2; end; disp(s)','1001000'],
 ['s=0; for i=1:10, s=s+i.^2./2; end; disp(s)','192.5'],
 ['x=int8(100); y=x+x; disp(y)','-56'],
 ['x=%t; y=x+1; disp(y)','2'],
 ['x=[1 2 3]; y=x*2; disp(y)','6'],
 ['z=1+2*%i; w=z*z; disp(real(w))','-3'],
 ['function y=sin(x), y=42; endfunction; a=1; b=sin(a); disp(b)','42'],
 ['a=2.5; b=round(a)+round(-a)+fix(-2.7); disp(b)','-2'],
 ['a=3; b=max(a,7)+min(a,7); disp(b)','10'],
 ['a=zeros(1,5); for i=1:5, a(i)=i^2; end; disp(a)','1.    4.    9.   16.   25.'],
 ['a=[]; for i=1:5, a(i)=i*2; end; disp(a)','2.    4.    6.    8.   10.'],
 ['a=zeros(1,3); a(1)=1; for i=2:6, a(i)=a(i-1)*2; end; disp(a(6))','32'],
 ['a=zeros(1,3); a(1)=1; for i=2:6, a(i)=a(i-1)*2; end; disp(size(a))','1.   6.'],
 ['A=zeros(3,3); A(1,1)=1; for i=1:3, for j=1:3, A(i,j)=i*10+j; end; end; disp(A(3,2))','32'],
 ['A=zeros(2,3); A(1,1)=1; for k=1:6, A(k)=k; end; disp(A)','1.   3.   5.'],
 ['a=[1 2 3]; a(1)=5; b=a; for i=1:3, a(i)=a(i)*2; end; disp(b)','5.   2.   3.'],
 ['a=[1 2 3]; a(2)=7; f=a; a(2)=9; disp(f(2))','7.'],
 ['a=[1 2 3]; a(1)=1; try, a(5)=1; disp(size(a)); catch, disp("e"); end','1.   5.'],
 ['a=[1 2 3]; a(1)=1; a(0.5)=1','index'],
 ['v=1:5; s=0; for k=1:5, s=s+v(k)*v(6-k); end; disp(s)','35'],
 ['function r=f(v), for i=1:3, v(i)=i; end; r=v; endfunction; a=[9 9 9]; a(1)=9; b=f(a); disp(a)','9.   9.   9.'],
 ['g=[4 5 6]; function r=h(), r=g(2)+1; endfunction; disp(h())','6'],
 ['s=0; for i=1:3, s=s+i; end; disp(i)','3'],
 ['s=0; for i=[1 2;3 4], s=s+i(1)*10+i(2); end; disp(s)','37.'],
 ['n=0; for i=int8(1:3), n=n+1; end; disp(typeof(i))','int8'],
 ['n=0; for i=1:0, n=n+1; end; disp(n)','0'],
 ['n=0; for i=1:100, if modulo(i,3)==0 & i>5, n=n+1; end, end; disp(n)','32'],
 ['n=0; k=0; while k<50, k=k+1; if k<10 | k>40, n=n+1; end, end; disp(n)','19'],
 ['x=5; if x>3 && x<10, disp("in"); else disp("out"); end','in'],
 ['x=5; if x>3 && x<4, disp("in"); elseif x==5, disp("five"); else disp("out"); end','five'],
 ['done=%f; k=0; while ~done, k=k+1; done=k>=7; end; disp(k)','7'],
 ['a=3>2; disp(typeof(a))','boolean'],
 ['a=3>2; b=a+1; disp(b)','2'],
 ['a=%nan; if a<1 | a>=1, disp("t"); else disp("f"); end','f'],
 ['a=%nan; if a, disp("t"); else disp("f"); end','f'],
 ['a=%nan; if a&a, disp("t"); else disp("f"); end','t'],
 ['x=[1 2 3]; if x>0, disp("all"); end','all'],
 ['x="a"; if x=="a", disp("str"); end','str'],
 ['if 0, disp(1); elseif 1, disp(2); end','2'],
 ['k=0; while 1, k=k+1; if k>=5, break; end, end; disp(k)','5'],
 ['x=1; if ~x==0, disp("a"); else disp("b"); end','a'],
 ['disp(round([-2.5 -1.5 1.5 2.5]))','-3.  -2.   2.   3.'],
 ['a=1; b=--a; disp(b)','1'],
 ['a=1;a=a+1;a=a*5;disp(a)','10'],
 ['u=5; v=u*(2+3)/5-1; disp(v)','4'],
 ['x=2; y=x; y=y+0.5; disp(x, y)','2.5'],
].forEach(r=>nlTest('fast-216',r[0],r[1]));}
addHelp(`cat:System
nlfast|nlfast("on"|"off")|Switches the compiled scalar fast path for statements such as s = s + i^2 on or off and shows how often it was used. Results are identical either way.|nlfast("off"); tic(); s=0; for i=1:1e5, s=s+i; end; toc()
`);
addNews('Step 218 – round XI 4/20: speed III','if / elseif / while conditions (x > 3 & modulo(i,3) == 0, ~done, a || b ...) and boolean assignments (ok = a < b) are compiled too, and the expression parser is lighter. Unusual cases fall back to the normal path; nlfast("off") disables the fast paths.');
}catch(err){console.error('step218',err);}
})();

