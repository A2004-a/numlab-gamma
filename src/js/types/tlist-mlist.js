/* ===== Step 94 (plan step 2/20): tlist / mlist with Scilab operator overloading (%type_a_type, %type_p, %type_e, %type_i_type ...) ===== */
(function(){
const isC=v=>!!v&&v.ct!==undefined;
const isTL=v=>isC(v)&&v.ct==='struct'&&v.ty!==undefined;
const isSMx=v=>!!v&&v.ct==='cell'&&v.sm===true;
const mkT=(kind,ty,names,items)=>{const o={ct:'struct',items:items,names:names,r:1,c:1,d:[NaN]};o.ty=ty;o.kind=kind;return o;};
const retag=(nv,ov)=>{ // keep tlist/mlist tags (also in nested fields) after struct-style updates
  if(!isC(nv)||nv.ct!=='struct')return nv;
  if(isTL(ov)&&!isTL(nv)){nv.ty=ov.ty;nv.kind=ov.kind;if(ov.pr)nv.pr=ov.pr;}
  if(isC(ov)&&ov.ct==='struct'&&nv.names)nv.items=nv.items.map((x,i)=>{const k=ov.names?ov.names.indexOf(nv.names[i]):-1;return k>=0?retag(x,ov.items[k]):x;});
  return nv;};
const tcode=v=>{
  if(isTL(v))return v.ty;
  if(isStr(v)||isSMx(v))return 'c';
  if(isC(v))return v.ct==='struct'?'st':v.ct==='list'?'l':v.ct==='cell'?'ce':'l';
  if(!v)return 's';if(v.fn)return 'fptr';if(v.pl)return v.dn&&v.dn.length===1?'p':'r';if(v.b)return 'b';
  if(v.it)return 'i';if(v.sp)return 'sp';return 's';};
const find=(name)=>funcs.has(name)?name:null;
const callOv=(name,args,nout)=>{const r=callUser(name,args,nout||1);return r.length?r[0]:null;};
const noOv=(ta,op,tb)=>Error('Undefined operation for the given operands.\ncheck or define function %'+ta+'_'+op+'_'+tb+' for overloading.');
const bin=(op,a,b,alts)=>{
  const ta=tcode(a),tb=tcode(b);
  for(const o of (alts||[op])){const n=find('%'+ta+'_'+o+'_'+tb);if(n)return callOv(n,[a,b]);}
  return undefined;};
const eqV=(a,b)=>{
  if(isTL(a)||isTL(b)){if(!(isTL(a)&&isTL(b)&&a.ty===b.ty&&a.names.length===b.names.length))return false;
    return a.names.every((n,i)=>n===b.names[i]&&eqV(a.items[i],b.items[i]));}
  if(isStr(a)&&isStr(b))return a.str===b.str;
  if(isC(a)||isC(b)){if(!(isC(a)&&isC(b)&&a.ct===b.ct&&a.items.length===b.items.length))return false;return a.items.every((x,i)=>eqV(x,b.items[i]));}
  if(isStr(a)||isStr(b))return false;
  if(a.r!==b.r||a.c!==b.c)return false;return a.d.every((x,i)=>x===b.d[i]);};
// ---- constructors ----
const mk=(kind,a)=>{
  if(!a.length)throw Error(kind+': wrong number of input arguments');
  const t=a[0];let nm;
  if(isStr(t))nm=[t.str];else if(isSMx(t))nm=t.items.map(x=>x.str);else throw Error(kind+': Wrong type for input argument #1: String expected.');
  if(a.length-1>nm.length-1)throw Error(kind+': Wrong number of input arguments: '+nm.length+' expected.');
  const fields=nm.slice(1),items=fields.map((_,i)=>a[i+1]!==undefined?a[i+1]:M(0,0,[]));
  return mkT(kind,nm[0],fields,items);};
const typeRow=v=>({ct:'cell',sm:true,r:1,c:v.names.length+1,items:[STR(v.ty)].concat(v.names.map(STR)),names:null,d:[NaN]});
const capture=fn=>{let buf='';const oe=Hooks.emit,ow=Hooks.write;Hooks.emit=t=>{buf+=t.endsWith('\n')?t:t+'\n';};Hooks.write=t=>{buf+=t;};try{fn();}finally{Hooks.emit=oe;Hooks.write=ow;}return buf;};
const busy=new Set();
const ovShow=(v)=>{const n=find('%'+v.ty+'_p');if(!n||busy.has(v))return null;busy.add(v);try{return capture(()=>callUser(n,[v],0));}finally{busy.delete(v);}};
const defShow=(nm,v)=>{
  const pad=nm?nm:'';const lines=[];
  const head=(k)=>'       '+(pad?pad:'')+'('+k+')\n';
  lines.push(head(1)+'\n'+'   '+dispStr(typeRow(v)).replace(/\n/g,'\n   ').replace(/\s+$/,'')+'\n');
  v.items.forEach((x,i)=>{lines.push(head(i+2)+'\n'+'   '+dispStr(x).replace(/\n/g,'\n   ').replace(/\s+$/,'')+'\n');});
  return lines.join('\n');};
const ds0=dispStr;dispStr=function(v){if(isTL(v)){const o=ovShow(v);if(o!==null)return o.replace(/\n$/,'');return defShow('',v);}return ds0(v);};
const fv0=fmtVal;fmtVal=function(n,v){if(isTL(v)){const o=ovShow(v);if(o!==null)return o;return ' '+n+'  =\n\n'+defShow(n,v)+'\n';}return fv0(n,v);};
const vv0=varVal;varVal=function(v){return isTL(v)?'<'+v.kind+' '+v.ty+', '+v.items.length+' fields>':vv0(v);};
const vt0=varType;varType=function(v){return isTL(v)?v.kind:vt0(v);};
// ---- operators ----
const ek0=elemK;elemK=function(msg,a,b,f){
  if(isTL(a)||isTL(b)){const op=/addition/.test(msg)?'a':'s';const r=bin(op,a,b);if(r!==undefined)return r;throw noOv(tcode(a),op,tcode(b));}
  return ek0(msg,a,b,f);};
const el0=elem;elem=function(a,b,f){
  if(isTL(a)||isTL(b)){
    let alts,probe;try{probe=f(6,3);}catch(e){probe=NaN;}
    alts=probe===18?['x']:probe===2?['r','d']:probe===216?['j']:probe===1?['o']:null;
    if(alts){const r=bin(alts[0],a,b,alts);if(r!==undefined)return r;}
    throw noOv(tcode(a),alts?alts[0]:'?',tcode(b));}
  return el0(a,b,f);};
const mm0=matmul;matmul=function(a,b){
  if(isTL(a)||isTL(b)){const r=bin('m',a,b);if(r!==undefined)return r;throw noOv(tcode(a),'m',tcode(b));}
  return mm0(a,b);};
const pw0=power;power=function(a,b){
  if(isTL(a)||isTL(b)){const r=bin('p',a,b);if(r!==undefined)return r;throw noOv(tcode(a),'p',tcode(b));}
  return pw0(a,b);};
const sl0=solveLin;solveLin=function(l,r){
  if(isTL(l)||isTL(r)){const x=bin('l',l,r);if(x!==undefined)return x;throw noOv(tcode(l),'l',tcode(r));}
  return sl0(l,r);};
const tr0=transpose;transpose=function(a){
  if(isTL(a)){const n=find('%'+a.ty+'_t');if(n)return callOv(n,[a]);throw Error('Undefined operation for the given operand.\ncheck or define function %'+a.ty+'_t for overloading.');}
  return tr0(a);};
const ng0=neg;neg=function(v){
  if(isTL(v)){const n=find('%'+v.ty+'_s')||find('%'+v.ty+'_u');if(n)return callOv(n,[v]);throw Error('Undefined operation for the given operand.\ncheck or define function %'+v.ty+'_s for overloading.');}
  return ng0(v);};
const cp0=compare;compare=function(op,l,r){
  if(isTL(l)||isTL(r)){
    const code=op==='=='?'o':(op==='~='||op==='<>')?'n':null;
    if(!code)throw noOv(tcode(l),'?',tcode(r));
    const x=bin(code,l,r);if(x!==undefined)return x;
    const alt=bin(code==='o'?'n':'o',l,r);
    if(alt!==undefined)return M(alt.r,alt.c,alt.d.map(v=>v?0:1),true);
    const e=eqV(l,r);return BOOL(code==='o'?e:!e);}
  return cp0(op,l,r);};
const hc0=hcat,vc0=vcat;
hcat=function(l){if(l.length===2&&(isTL(l[0])||isTL(l[1]))){const r=bin('c',l[0],l[1]);if(r!==undefined)return r;throw noOv(tcode(l[0]),'c',tcode(l[1]));}return hc0(l);};
vcat=function(l){if(l.length===2&&(isTL(l[0])||isTL(l[1]))){const r=bin('f',l[0],l[1]);if(r!==undefined)return r;throw noOv(tcode(l[0]),'f',tcode(l[1]));}return vc0(l);};
// ---- extraction t(i) / %type_e ----
const ix0=indexM;indexM=function(m,args){
  if(!isTL(m))return ix0(m,args);
  const n=find('%'+m.ty+'_e');
  if(n)return callOv(n,args.map(x=>x==='all'?STR(':'):x).concat([m]));
  if(args.length!==1||args[0]==='all'||isStr(args[0]))throw Error('Invalid index.');
  const i=args[0].d[0];
  if(!Number.isInteger(i)||i<1||i>m.items.length+1)throw Error('Invalid index.');
  return i===1?typeRow(m):m.items[i-2];};
// ---- insertion t(i)=x, t.f=x ----
const splitArgs=s=>{const out=[];let d=0,q=null,cur='';for(const ch of s){if(q){cur+=ch;if(ch===q)q=null;continue;}
  if(ch==='"'||ch==="'"){q=ch;cur+=ch;continue;}if('([{'.includes(ch))d++;if(')]}'.includes(ch))d--;
  if(ch===','&&d===0){out.push(cur);cur='';}else cur+=ch;}out.push(cur);return out;};
const rs0=runStatement;runStatement=function(s,sup){
  const t=s.trim();let m;
  if((m=t.match(/^([A-Za-z_]\w*)((?:\.[A-Za-z_]\w*)+)\s*=(?!=)\s*([\s\S]+)$/))){
    const root=scope.get(m[1]);
    if(isTL(root)){rs0(s,true);const nv=scope.get(m[1]);retag(nv,root);if(!sup)Hooks.emit(fmtVal(m[1],nv));return;}}
  if((m=t.match(/^([A-Za-z_]\w*)\(([^=]*?)\)\s*=(?!=)\s*([\s\S]+)$/))&&scope.has(m[1])&&isTL(scope.get(m[1]))){
    const root=scope.get(m[1]),rhs=evaluate(m[3]);if(rhs===null)throw Error('Expression has no value');
    const idx=splitArgs(m[2]).map(x=>{x=x.trim();return x===':'?STR(':'):evaluate(x);});
    const n=find('%'+tcode(rhs)+'_i_'+root.ty);let nv;
    if(n)nv=callOv(n,idx.concat([rhs,root]));
    else{const i=idx.length===1&&!isStr(idx[0])?idx[0].d[0]:NaN;
      if(!Number.isInteger(i)||i<2||i>root.items.length+1)throw Error('Invalid index.');
      const it=root.items.slice();it[i-2]=rhs;nv=mkT(root.kind,root.ty,root.names.slice(),it);}
    setVar(m[1],nv);if(!sup)Hooks.emit(fmtVal(m[1],nv));return;}
  return rs0(s,sup);};
// ---- functions ----
const wrapKeep=(name,pos)=>{const o=F[name];if(!o)return;F[name]=function(a){const r=o(a);return isTL(a[pos])?retag(r,a[pos]):r;};};
F.tlist=a=>mk('tlist',a);F.mlist=a=>mk('mlist',a);
F.typeof=(o=>a=>isTL(a[0])?STR(a[0].ty):o(a))(F.typeof);
F.type=(o=>a=>isTL(a[0])?S(a[0].kind==='mlist'?17:16):o(a))(F.type);
F.istlist=a=>BOOL(isTL(a[0])&&a[0].kind==='tlist');
F.ismlist=a=>BOOL(isTL(a[0])&&a[0].kind==='mlist');
F.isstruct=(o=>a=>isTL(a[0])?BOOL(0):o(a))(F.isstruct);
F.islist=(o=>a=>isTL(a[0])?BOOL(0):o(a))(F.islist);
F.definedfields=a=>{const v=a[0];if(!isTL(v))throw Error('definedfields: tlist or mlist expected');return M(1,v.items.length+1,Array.from({length:v.items.length+1},(_,i)=>i+1));};
['size','length'].forEach(n=>{const o=F[n];F[n]=function(a){
  if(a.length&&isTL(a[0])){const v=a[0],ov=find('%'+v.ty+'_'+n);if(ov)return callOv(ov,a);return S(v.items.length+1);}
  return o(a);};});
F.isempty=(o=>a=>isTL(a[0])?BOOL(0):o(a))(F.isempty);
wrapKeep('setfield',2);wrapKeep('rmfield',0);
/* %type_fun: the user's version of an existing function. For tlists and mlists it is used at once; for the other types only where the function itself refuses the argument */
const ovd=new Set(),fset=funcs.set.bind(funcs);funcs.set=(n,v)=>{const m=/^%([A-Za-z]\w*?)_([A-Za-z]\w+)$/.exec(n);if(m)[m[2],m[2].replace(/^[^_]*_/,'')].forEach(ovWrap);return fset(n,v);};
function ovWrap(k){if(ovd.has(k)||k==='size'||k==='length'||!(k in F)&&!(k in FM))return;ovd.add(k);
  const pick=a=>a.length&&a[0]&&funcs.has('%'+tcode(a[0])+'_'+k)?'%'+tcode(a[0])+'_'+k:null,mk1=(o,one)=>{const w=function(a,n){const q=pick(a);if(!q)return o(a,n);const go=()=>{const r=callUser(q,a,one?1:Math.max(1,n||1));return one?r[0]:r;};if(isTL(a[0]))return go();try{return o(a,n);}catch(e){return go();}};Object.assign(w,o);return w;};
  if(F[k])F[k]=mk1(F[k],true);if(FM[k])FM[k]=mk1(FM[k],false);if(!CPASS.has(k)){CPASS.add(k);}}
F.fieldnames=(o=>a=>{if(isTL(a[0])){const r={ct:'cell',sm:true,r:a[0].names.length,c:1,items:a[0].names.map(STR),names:null,d:[NaN]};return r;}return o(a);})(F.fieldnames);
F.isfield=(o=>a=>isTL(a[0])&&isStr(a[1])?BOOL(a[0].names.indexOf(a[1].str)>=0):o(a))(F.isfield);
F.numfields=(o=>a=>isTL(a[0])?S(a[0].names.length):o(a))(F.numfields);
['tlist','mlist','istlist','ismlist','definedfields','typeof','type'].forEach(n=>CPASS.add(n));
})();
addHelp(String.raw`cat:Data types (step 94)
tlist|tlist(["type","f1","f2"], v1, v2)|Typed list: a record whose first element names its type. Access fields with t.f1, t(2) or t(1) (the type/field names). Overload operators by defining %type_a_type, %type_m_type, %type_p, %type_e ...|t=tlist(["pt","x","y"],1,2); disp(t.x+t.y)
mlist|mlist(["type","f1"], v1)|Matrix-oriented list; like tlist but t(i) is extraction handled by %type_e when defined.|m=mlist(["mm","f"],5); disp(m.f)
definedfields|definedfields(t)|Indices of the defined fields of a tlist/mlist (1 is the type vector).|definedfields(tlist(["a","b"],1))
istlist|istlist(x)|True for a tlist.|istlist(tlist(["a"]))
ismlist|ismlist(x)|True for an mlist.|ismlist(mlist(["a"]))
`);
addDemo('demo_step94_overloading.sce',String.raw`// Step 94: tlist and operator overloading (a Scilab "class")
function r=%cplx_a_cplx(a,b)
  r = tlist(["cplx","re","im"], a.re+b.re, a.im+b.im);
endfunction
function r=%cplx_m_cplx(a,b)
  r = tlist(["cplx","re","im"], a.re*b.re-a.im*b.im, a.re*b.im+a.im*b.re);
endfunction
function %cplx_p(a)
  mprintf("(%g + %gi)\n", a.re, a.im);
endfunction
function r=%cplx_e(i, a)
  if i==1 then r=a.re; else r=a.im; end
endfunction
z1 = tlist(["cplx","re","im"], 1, 2);
z2 = tlist(["cplx","re","im"], 3, -1);
z1
disp(z1 + z2);
disp(z1 * z2);
disp(typeof(z1));
disp(z1(2));
z1.re = 10;
z1
`);
[['t=tlist(["pt","x","y"],1,2); disp(t.x+t.y)','3'],
 ['t=tlist(["pt","x","y"],1,2); disp(typeof(t))','pt'],
 ['t=tlist(["pt","x","y"],1,2); t.x=7; disp(t.x)','7'],
 ['t=tlist(["pt","x","y"],1,2); t(3)=9; disp(t.y)','9'],
 ['t=tlist(["pt","x","y"],1,2); disp(size(t))','3'],
 ['t=tlist(["pt","x","y"],1,2); disp(t(2))','1'],
 ['t=tlist(["pt","x","y"],1,2); disp(typeof(t))','pt'],
 ['t=tlist(["pt","x","y"],1,2); disp(istlist(t))','T'],
 ['m=mlist(["mm","f"],5); disp(ismlist(m))','T'],
 ['t=tlist(["pt","x"],1); disp(isstruct(t))','F'],
 ['function r=%pt_a_pt(a,b), r=tlist(["pt","x"],a.x+b.x), endfunction; a=tlist(["pt","x"],1); b=tlist(["pt","x"],4); c=a+b; disp(c.x)','5'],
 ['function r=%pt_s_pt(a,b), r=tlist(["pt","x"],a.x-b.x), endfunction; a=tlist(["pt","x"],1); b=tlist(["pt","x"],4); c=a-b; disp(c.x)','-3'],
 ['function r=%pt_m_s(a,b), r=tlist(["pt","x"],a.x*b), endfunction; a=tlist(["pt","x"],3); c=a*5; disp(c.x)','15'],
 ['function r=%s_m_pt(a,b), r=tlist(["pt","x"],b.x*a), endfunction; a=tlist(["pt","x"],3); c=2*a; disp(c.x)','6'],
 ['function r=%pt_x_pt(a,b), r=tlist(["pt","x"],a.x*b.x), endfunction; a=tlist(["pt","x"],3); c=a.*a; disp(c.x)','9'],
 ['function r=%pt_t(a), r=tlist(["pt","x"],-a.x), endfunction; a=tlist(["pt","x"],3); c=a\'; disp(c.x)','-3'],
 ['function r=%pt_s(a), r=tlist(["pt","x"],-a.x), endfunction; a=tlist(["pt","x"],3); c=-a; disp(c.x)','-3'],
 ['function %pt_p(a), mprintf("PT<%d>\\n",a.x), endfunction; a=tlist(["pt","x"],3); disp(a)','PT<3>'],
 ['function %pt_p(a), mprintf("PT<%d>\\n",a.x), endfunction; a=tlist(["pt","x"],3); a','PT<3>'],
 ['function r=%pt_e(i,a), r=a.x*i, endfunction; a=tlist(["pt","x"],3); disp(a(4))','12'],
 ['function r=%s_i_pt(i,v,a), r=tlist(["pt","x"],v*10), endfunction; a=tlist(["pt","x"],3); a(1)=5; disp(a.x)','50'],
 ['a=tlist(["pt","x"],3); b=tlist(["pt","x"],3); disp(a==b)','T'],
 ['a=tlist(["pt","x"],3); b=tlist(["pt","x"],4); disp(a<>b)','T'],
 ['a=tlist(["qq","x"],3); try, c=a+a; catch, disp("caught"); end','caught'],
 ['function r=%pt_c_pt(a,b), r=tlist(["pt","x"],a.x+b.x), endfunction; a=tlist(["pt","x"],3); c=[a a]; disp(c.x)','6'],
 ['function r=%pt_length(a), r=42, endfunction; a=tlist(["pt","x"],3); disp(length(a))','42'],
 ['a=tlist(["pt","x"],3); disp(definedfields(a))','2'],
 ['a=tlist(["pt","x","y"],3,4); disp(fieldnames(a))','y'],
 ['a=tlist(["qq","x"],3); a','a(1)'] ].forEach(r=>nlTest('tlist94',r[0],r[1]));
addNews('Step 94 – tlist, mlist & overloading','tlist / mlist records with typeof, t.field, t(i), definedfields and full Scilab operator overloading: %type_a_type (+), _s_ (-), _m_ (*), _x_ (.*), _r_ (/), _d_ (./), _l_ (\\), _p_ (^), _j_ (.^), _o_ (==), _n_ (<>), _t (transpose), _s (unary minus), _c_/_f_ (concatenation), _e (extraction), _i_ (insertion), _p (display), _size, _length. Function names may now start with %. See demo_step94_overloading.sce.');

