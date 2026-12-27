/* ===== Step 73 (plan step 4/20): real string matrices, Scilab regexp, sscanf, grep, sci2exp, vectorised string functions ===== */
(function(){
const isSM=v=>!!v&&v.ct==='cell'&&v.sm===true;
const mkSM=(r,c,items)=>({ct:'cell',sm:true,r:r,c:c,items:items,names:null,d:[NaN]});
const like=v=>isStr(v)||isSM(v);
const col=a=>mkSM(a.length,1,a.map(STR));
const E0=()=>M(0,0,[]);
const strs=v=>isSM(v)?v.items.map(x=>x.str):[v.str];
const emptyNum=x=>!x.cz&&!isStr(x)&&!isSM(x)&&x.items===undefined&&x.d&&x.r*x.c===0;

/* ---- construction: ["a","b";"c","d"], s=[s "x"] ---- */
const grid=x=>isStr(x)?{r:1,c:1,it:[x]}:{r:x.r,c:x.c,it:x.items};
const smCat=(l,h)=>{
  const g=l.filter(x=>!emptyNum(x)).map(grid);
  if(!g.length)return E0();
  if(h){const r=g[0].r;g.forEach(q=>{if(q.r!==r)throw Error('Inconsistent row/column dimensions.');});
    const c=g.reduce((s,q)=>s+q.c,0),it=[];for(let i=0;i<r;i++)g.forEach(q=>{for(let j=0;j<q.c;j++)it.push(q.it[i*q.c+j]);});return mkSM(r,c,it);}
  const c=g[0].c;g.forEach(q=>{if(q.c!==c)throw Error('Inconsistent row/column dimensions.');});
  return mkSM(g.reduce((s,q)=>s+q.r,0),c,g.flatMap(q=>q.it));
};
const hc=hcat,vc=vcat;
hcat=function(l){if(l.length>1&&l.some(like)&&l.every(x=>like(x)||emptyNum(x)))return smCat(l,true);return hc(l);};
vcat=function(l){if(l.length>1&&l.some(like)&&l.every(x=>like(x)||emptyNum(x)))return smCat(l,false);return vc(l);};
const tp=transpose;
transpose=function(a){if(!isSM(a))return tp(a);const it=[];for(let j=0;j<a.c;j++)for(let i=0;i<a.r;i++)it.push(a.items[i*a.c+j]);return mkSM(a.c,a.r,it);};

/* ---- indexing / assignment ---- */
const ix=indexM;
indexM=function(m,args){if(!isSM(m))return ix(m,args);const r=ix(m,args);return r.items.length===1?r.items[0]:mkSM(r.r,r.c,r.items);};
const splitTop2=s=>{const P=[];let d=0,q=null,cur='';for(let j=0;j<s.length;j++){const ch=s[j];
  if(q){cur+=ch;if(ch===q)q=null;continue;}
  if(ch==='"'||(ch==="'"&&!(j>0&&/[\w)\]}'.]/.test(s[j-1])))){q=ch;cur+=ch;continue;}
  if('([{'.includes(ch))d++;else if(')]}'.includes(ch))d--;
  if(d===0&&ch===','){P.push(cur);cur='';continue;}cur+=ch;}P.push(cur);return P;};
/* name(index) = value, where the index may itself contain == or quotes */
const ixAssign=t=>{
  const h=/^([A-Za-z_]\w*)\(/.exec(t);if(!h||t.indexOf('=')<0)return null;let d=0,q=null,i=h[0].length-1;
  for(;i<t.length;i++){const ch=t[i];if(q){if(ch===q)q=null;continue;}
    if(ch==='"'||(ch==="'"&&!/[\w)\]}'.]/.test(t[i-1]))){q=ch;continue;}
    if(ch==='('||ch==='['||ch==='{')d++;else if(ch===')'||ch===']'||ch==='}'){d--;if(!d)break;}}
  const e=/^\s*=(?!=)\s*([\s\S]+)$/.exec(t.slice(i+1));return e?[t,h[1],t.slice(h[0].length,i),e[1]]:null;};
const rs3=runStatement;
runStatement=function(s,sup){
  const t=s.trim(),m=ixAssign(t);
  if(!m)return rs3(s,sup);
  const base=scope.get(m[1]),fresh=base===undefined||(base&&emptyNum(base));
  if(!isSM(base)&&!isStr(base)&&!fresh)return rs3(s,sup);
  const lit=/^\s*["']/.test(m[3]);if(fresh&&!lit&&/^\s*[-\d.(%]/.test(m[3]))return rs3(s,sup);
  const rhs=evaluate(m[3]);if(rhs===null)throw Error('Expression has no value');
  const del=emptyNum(rhs)&&!fresh;
  if(!like(rhs)&&!del){if(!fresh)throw Error('Invalid index.');const T='__nl_srhs';scope.set(T,rhs);try{return rs3(m[1]+'('+m[2]+') = '+T,sup);}finally{scope.delete(T);}}
  const b=isSM(base)?base:isStr(base)?mkSM(1,1,[base]):mkSM(0,0,[]);
  const parts=splitTop2(m[2]),val=isSM(rhs)?rhs:mkSM(1,1,[rhs]),nv0=val.items.length;let r=b.r,c=b.c,it=b.items.slice();
  if(parts.length>2)throw Error('Invalid index.');
  const colOrd=v=>{const o=[];for(let j=0;j<v.c;j++)for(let i=0;i<v.r;i++)o.push(v.items[i*v.c+j]);return o;};
  const idx=parts.map((p,k)=>{
    if(p.trim()===':')return Array.from({length:parts.length===1?r*c:(k?c:r)||(k?val.c:val.r)},(_,i)=>i+1);
    const v=evaluate(p,{m:{d:b.items,r:b.r,c:b.c},k:k,n:parts.length});if(!v||isStr(v)||!v.d||v.ct)throw Error('Invalid index.');
    const l=v.b?maskIdx(v):v.d;l.forEach(x=>{if(!(x>=1)||!Number.isInteger(x))throw Error('Invalid index.');});return l;});
  if(del){
    if(idx.length===1){const kill=new Set(idx[0]),l=colOrd(b).filter((_,i)=>!kill.has(i+1));if(c===1&&r>1){r=l.length;}else{r=l.length?1:0;c=l.length;}it=l;}
    else{const ki=new Set(idx[0]),kj=new Set(idx[1]),allI=ki.size===r,allJ=kj.size===c;if(!allI&&!allJ)throw Error('A(I,J) = []: one of the indices must be :');
      const I=allJ?Array.from({length:r},(_,i)=>i).filter(i=>!ki.has(i+1)):Array.from({length:r},(_,i)=>i),J=allJ?Array.from({length:c},(_,j)=>j):Array.from({length:c},(_,j)=>j).filter(j=>!kj.has(j+1));
      const l=[];I.forEach(i=>J.forEach(j=>l.push(it[i*c+j])));r=I.length;c=J.length;it=l;}
  }else if(idx.length===1){const n=r*c,mx=idx[0].length?NLMXMAX(idx[0]):0,src=colOrd(val);
    if(nv0!==1&&nv0!==idx[0].length)throw Error('A(I) = X: X must have the same size as I');
    if(mx>n){if(n<=1&&r<=1&&!(val.r===1&&val.c>1)){r=mx;c=1;}else if(n===0||r===1){r=1;c=mx;}else if(c===1)r=mx;else throw Error('Index out of bounds: '+mx);while(it.length<mx)it.push(STR(''));}
    idx[0].forEach((k,q)=>{it[r>1&&c>1?((k-1)%r)*c+Math.floor((k-1)/r):k-1]=nv0===1?src[0]:src[q];});
  }else{
    const [I,J]=idx,nr=Math.max(r,I.length?NLMXMAX(I):0),nc=Math.max(c,J.length?NLMXMAX(J):0),ni=[];
    if(nv0!==1&&nv0!==I.length*J.length)throw Error('A(I,J) = X: X must have the same size as (I,J)');
    for(let i=0;i<nr;i++)for(let j=0;j<nc;j++)ni.push(i<r&&j<c?it[i*c+j]:STR(''));
    I.forEach((i,p)=>J.forEach((j,q)=>{ni[(i-1)*nc+(j-1)]=val.items[nv0===1?0:p*J.length+q];}));r=nr;c=nc;it=ni;
  }
  const nv=!r||!c?M(0,0,[]):r*c===1?it[0]:mkSM(r,c,it);setVar(m[1],nv);if(!sup)Hooks.emit(fmtVal(m[1],nv));
};

/* ---- display, types, persistence ---- */
const smBody=v=>{if(!v.items.length)return '  []';const q=v.items.map(x=>'"'+x.str+'"'),w=[];
  for(let j=0;j<v.c;j++){let mx=0;for(let i=0;i<v.r;i++)mx=Math.max(mx,q[i*v.c+j].length);w.push(mx);}
  const rows=[];for(let i=0;i<v.r;i++)rows.push('  '+q.slice(i*v.c,(i+1)*v.c).map((s,j)=>s.padEnd(w[j])).join('  ').replace(/\s+$/,''));return rows.join('\n');};
const dp2=dispStr;dispStr=function(v){return isSM(v)?smBody(v):dp2(v);};
const fv2=fmtVal;fmtVal=function(n,v){return isSM(v)?' '+n+'  =\n\n'+smBody(v)+'\n':fv2(n,v);};
const vv3=varVal;varVal=function(v){return isSM(v)?'"'+v.items.slice(0,3).map(x=>x.str).join('","')+(v.items.length>3?'",...':'"'):vv3(v);};
const vt3=varType;varType=function(v){return isSM(v)?'string':vt3(v);};
const sv3=serVal,ds3=desVal;
serVal=function(v){return isSM(v)?{t:'sm',r:v.r,c:v.c,items:v.items.map(x=>x.str)}:sv3(v);};
desVal=function(o){return o&&o.t==='sm'?mkSM(o.r,o.c,o.items.map(STR)):ds3(o);};
['typeof','type','class'].forEach(n=>{const o=F[n];if(!o)return;F[n]=a=>isSM(a[0])?(n==='type'?S(10):STR('string')):o(a);});
['iscell'].forEach(n=>{const o=F[n];if(o)F[n]=a=>isSM(a[0])?BOOL(0):o(a);});
['ischar','isstring'].forEach(n=>{const o=F[n];if(o)F[n]=a=>isSM(a[0])?BOOL(1):o(a);});

/* ---- string + string matrix, ==, ~= ---- */
strAdd=function(l,r){
  if(isStr(l)&&isStr(r))return STR(l.str+r.str);
  const a=isSM(l)?l:null,b=isSM(r)?r:null,sh=a||b;
  const g=(x,k)=>isStr(x)?x.str:(x.items.length===1?x.items[0].str:x.items[k].str);
  if(a&&b&&(a.r!==b.r||a.c!==b.c)&&a.items.length>1&&b.items.length>1)throw Error('Inconsistent addition.');
  return mkSM(sh.r,sh.c,sh.items.map((_,k)=>STR(g(l,k)+g(r,k))));
};
const cmp=compare;
compare=function(op,l,r){
  if(!isSM(l)&&!isSM(r))return cmp(op,l,r);
  if(op!=='=='&&op!=='~='&&op!=='<>')throw Error('Undefined operation for the given operands.');
  if(!like(l)||!like(r))return M(1,1,[op==='=='?0:1],true);
  const sh=isSM(l)?l:r,A=strs(l),B=strs(r);
  if(A.length>1&&B.length>1&&(l.r!==r.r||l.c!==r.c))return BOOL(op!=='==');
  return M(sh.r,sh.c,sh.items.map((_,k)=>((A[A.length>1?k:0]===B[B.length>1?k:0])===(op==='=='))?1:0),true);
};

/* ---- vectorised string functions ---- */
const vm=name=>{const o=F[name];if(!o)return;F[name]=a=>{
  const p=a.findIndex((x,i)=>i<2&&isSM(x));if(p<0)return o(a);
  const x=a[p],out=x.items.map(it=>{const b=a.slice();b[p]=it;return o(b);});
  if(out.every(isStr))return mkSM(x.r,x.c,out);
  if(out.every(v=>v&&v.d&&v.d.length===1&&!isStr(v)))return M(x.r,x.c,out.map(v=>v.d[0]),out.every(v=>v.b));
  throw Error(name+': Wrong type for input argument #1: string expected.');};};
const REP=[];
const strcat0=F.strcat,strjoin0=F.strjoin,string0=F.string,sprintf0=F.sprintf,msprintf0=F.msprintf;
Object.assign(F,{
  strcat:a=>isSM(a[0])?STR(a[0].items.map(x=>x.str).join(a.length>1&&isStr(a[1])?a[1].str:'')):strcat0(a),
  strjoin:a=>isSM(a[0])?STR(a[0].items.map(x=>x.str).join(a.length>1&&isStr(a[1])?a[1].str:' ')):strjoin0(a),
  string:a=>{const x=a[0];
    if(isSM(x))return x;
    if(x&&!isStr(x)&&!x.fn&&x.d&&x.d.length>1&&Object.keys(x).every(k=>k==='r'||k==='c'||k==='d'||k==='b'))return mkSM(x.r,x.c,x.d.map(v=>STR(x.b?(v?'T':'F'):fmtPlain(v))));
    return string0(a);}
});
['upper','lower','convstr','strtrim','stripblanks','strrev','part','strsubst','strrep','regexprep','length','strcmp','strcmpi','strncmp','strncmpi','startsWith','endsWith','contains','str2double','justify'].forEach(vm);
const vsp=(o)=>a=>{
  const fi=a.findIndex((x,i)=>i>0&&(isSM(x)||(x&&!isStr(x)&&!x.fn&&x.d&&x.d.length>1&&x.ct===undefined)));
  if(fi<0&&!a.slice(1).some(isSM))return o(a);
  const vecs=a.slice(1).map(x=>isSM(x)?x.items.map(q=>q):(isStr(x)?[x]:(x.d&&x.ct===undefined?x.d.map(v=>x.b?BOOL(v):S(v)):[x])));
  const n=NLMXMAX(vecs.map(v=>v.length));
  if(vecs.some(v=>v.length!==1&&v.length!==n))throw Error('Inconsistent row/column dimensions.');
  const out=[];for(let k=0;k<n;k++)out.push(o([a[0]].concat(vecs.map(v=>v[v.length===1?0:k]))));
  return col(out.map(x=>x.str));
};
F.sprintf=vsp(sprintf0);if(msprintf0)F.msprintf=vsp(msprintf0);

/* ---- split functions now return string matrices (Scilab) ---- */
const ss=FM.strsplit;FM.strsplit=a=>{const r=ss(a);return[col(r[0].items.map(x=>x.str)),r[1]];};
const tk0=F.tokens;F.tokens=a=>col(tk0(a).items.map(x=>x.str));
const sp=(a,k)=>{if(!a[k]||!isStr(a[k]))throw Error('Wrong type for input argument #'+(k+1)+': string expected.');return a[k].str;};

/* ---- regexp: [start,end,match,tokens] = regexp(str, pat [,'o']) ---- */
const POS={alpha:'a-zA-Z',digit:'0-9',alnum:'a-zA-Z0-9',upper:'A-Z',lower:'a-z',space:'\\s',punct:'!-\\/:-@\\[-`{-~',xdigit:'0-9A-Fa-f',blank:' \\t'};
const unslash=p=>{const m=p.match(/^\/([\s\S]*)\/([a-z]*)$/);return m?{s:m[1],i:m[2].includes('i')}:{s:p,i:false};};
const cre=(p,extra)=>{const u=unslash(p);let s=u.s.replace(/\[:(\w+):\]/g,(x,n)=>POS[n]||x);
  try{return new RegExp(s,'g'+(u.i||extra?'i':''));}catch(e){throw Error('regexp: invalid regular expression');}};
const rg0=F.regexp;
F.regexp=a=>{const u=a[1]&&isStr(a[1])?unslash(a[1].str):null;return rg0(u?[a[0],STR(u.s)].concat(a.slice(2),u.i?[STR('ignorecase')]:[]):a);};
FM.regexp=a=>{
  const s=sp(a,0),re=cre(sp(a,1)),once=a.length>2&&isStr(a[2])&&/^o(nce)?$/.test(a[2].str);
  let ms=[...s.matchAll(re)].filter(m=>m[0].length||true);if(once)ms=ms.slice(0,1);
  if(!ms.length)return[E0(),E0(),E0(),E0(),E0()];
  const st=ms.map(m=>m.index+1),en=ms.map(m=>m.index+m[0].length),tok=[];
  ms.forEach(m=>{for(let g=1;g<m.length;g++)tok.push(m[g]===undefined?'':m[g]);});
  if(once)return[S(st[0]),S(en[0]),STR(ms[0][0]),tok.length?(tok.length===1?STR(tok[0]):col(tok)):E0(),E0()];
  return[M(1,st.length,st),M(1,en.length,en),col(ms.map(m=>m[0])),tok.length?col(tok):E0(),E0()];
};

/* ---- new functions ---- */
const NUMRE=/^\s*[+-]?(?:\d+\.?\d*|\.\d+)(?:[eEdD][+-]?\d+)?\s*$/;
const LEAD=/^\s*[+-]?(?:(?:\d+\.?\d*|\.\d+)(?:[eEdD][+-]?\d+)?|[Ii]nf|[Nn]a[Nn])/;
const scan=(s,fmt)=>{
  const toks=fmt.match(/%\*?\d*l?[dfgeisxco]|%%|\s+|[^%\s]+/g)||[],out=[];let p=0,prog=true;
  while(p<s.length&&prog){prog=false;const p0=p;
    for(const t of toks){
      if(/^\s+$/.test(t)){while(p<s.length&&/\s/.test(s[p]))p++;continue;}
      if(t[0]!=='%'||t==='%%'){const L=t==='%%'?'%':t;if(s.startsWith(L,p)){p+=L.length;continue;}return out;}
      const cv=t[t.length-1],skip=t[1]==='*';let m;
      if(cv!=='c')while(p<s.length&&/\s/.test(s[p]))p++;
      const rest=s.slice(p);
      if('di'.includes(cv))m=rest.match(/^[+-]?\d+/);
      else if(cv==='x')m=rest.match(/^[+-]?(?:0[xX])?[0-9a-fA-F]+/);
      else if(cv==='o')m=rest.match(/^[+-]?[0-7]+/);
      else if('fge'.includes(cv))m=rest.match(LEAD);
      else if(cv==='s')m=rest.match(/^\S+/);
      else m=rest.length?[rest[0]]:null;
      if(!m)return out;
      p+=m[0].length;
      if(!skip)out.push('sc'.includes(cv)?STR(m[0]):S(cv==='x'?parseInt(m[0],16):cv==='o'?parseInt(m[0],8):parseFloat(m[0].replace(/[dD]/,'e'))));
    }
    prog=p>p0;}
  return out;};
FM.sscanf=a=>{const o=scan(sp(a,0),sp(a,1));if(!o.length)return[E0()];return o;};
F.sscanf=a=>{const o=scan(sp(a,0),sp(a,1));if(!o.length)return E0();if(o.every(x=>!isStr(x)))return M(o.length,1,o.map(x=>x.d[0]));return o[0];};
FM.strtod=a=>{const s=sp(a,0),m=s.match(LEAD);return m?[S(parseFloat(m[0].replace(/[dD]/,'e'))),STR(s.slice(m[0].length))]:[S(0),STR(s)];};
F.strtod=a=>FM.strtod(a)[0];
F.isnum=a=>BOOL(NUMRE.test(sp(a,0))||/^\s*[+-]?(inf|nan)\s*$/i.test(a[0].str));vm('isnum');
F.emptystr=a=>{if(!a.length)return STR('');const r=a[0].d[0],c=a.length>1?a[1].d[0]:(a[0].c>1?a[0].d[1]:a[0].d[0]);return r*c===1?STR(''):mkSM(r,c,Array.from({length:r*c},()=>STR('')));};
F.ostrsplit=a=>{const s=sp(a,0),sep=sp(a,1),out=[];let cur='';for(const ch of s){if(sep.includes(ch)){out.push(cur);cur='';}else cur+=ch;}out.push(cur);return col(out);};
FM.grep=(a)=>{
  const T=strs(a[0]),P=strs(a[1]),rx=a.length>2&&isStr(a[2])&&a[2].str==='r',r=[],w=[];
  T.forEach((t,i)=>P.forEach((p,j)=>{const hit=rx?cre(p).test(t)&&!(cre(p).lastIndex=0):t.includes(p);if(hit&&!r.includes(i+1)){r.push(i+1);w.push(j+1);}}));
  return r.length?[M(1,r.length,r),M(1,w.length,w)]:[E0(),E0()];
};
F.grep=a=>FM.grep(a)[0];
const sx=v=>{
  if(isStr(v))return '"'+v.str.replace(/"/g,'""')+'"';
  if(isSM(v)){const rows=[];for(let i=0;i<v.r;i++)rows.push(v.items.slice(i*v.c,(i+1)*v.c).map(sx).join(','));return v.items.length===1?rows[0]:'['+rows.join(';')+']';}
  if(v.fn)return 'function';
  if(!v.d.length)return '[]';
  const f=x=>v.b?(x?'%t':'%f'):fmtPlain(x);
  if(v.d.length===1)return f(v.d[0]);
  const rows=[];for(let i=0;i<v.r;i++)rows.push(v.d.slice(i*v.c,(i+1)*v.c).map(f).join(','));return '['+rows.join(';')+']';
};
F.sci2exp=a=>{const e=sx(a[0]);return STR(a.length>1&&isStr(a[1])?a[1].str+'='+e:e);};

const t=(c,e)=>nlTest('strings',c,e);
t('s=["ab","cd";"ef","gh"]; disp(size(s)); disp(s(2,1))','ef');
t('s=["a","b","c"]; disp(size(s,"c"))','3');
t('s=["a","b"]; s(3)="c"; disp(s(3))','c');
t('s=["a";"b"]; disp(size(s))','2');
t('disp(upper(["a","b"]))','"B"');
t('disp(length(["ab","cde"]))','3');
t('s=strsplit("a,b,c",","); disp(size(s))','3');
t('disp(strcat(["a","b","c"],"-"))','a-b-c');
t('disp(strjoin(strsplit("a b c"," "),"+"))','a+b+c');
t('[st,en,ma,tk]=regexp("foo123bar45","/(\\d+)/"); disp(st)','4');
t('[st,en,ma,tk]=regexp("foo123bar45","/(\\d+)/"); disp(ma)','"45"');
t('[st,en,ma,tk]=regexp("foo123bar45","/(\\d+)/"); disp(tk)','"123"');
t('disp(regexp("abc","/b/"))','2');
t('[a,b]=regexp("x10y","/\\d+/","o"); disp(b)','3');
t('disp(["a","b"]=="b")','T');
t('s=string([1 2 3]); disp(size(s))','3');
t('disp("x"+["a";"b"])','"xb"');
t('s=sprintf("%d",[1 2 3]); disp(size(s,"r"))','3');
t('[v,r]=strtod("3.5abc"); disp(r)','abc');
t('disp(sscanf("10 20","%d"))','20');
t('disp(sci2exp([1 2;3 4]))','[1,2;3,4]');
t('disp(isnum("3.5"))','T');
t('disp(grep(["ab","cd","ae"],"a"))','3');
t('disp(typeof(["a","b"]))','string');
t('disp(ostrsplit("a;b",";"))','"b"');
t('s=emptystr(2,2); disp(size(s))','2');
t('s=["a","b"]; s=[s "c"]; disp(size(s))','3');
t('s=["a","b";"c","d"]; disp(s\')','"b"');
t('x="q"; x(2)="r"; disp(x)','"r"');
addHelp(`cat:Strings
regexp|[start,end,match,tokens] = regexp(str, pat [,"o"])|Regular-expression search (PCRE-style, pattern may be written /pat/). Returns start/end positions, matched strings and captured tokens as string matrices.|[s,e,m,t] = regexp("foo123bar45", "/(\\d+)/"); disp(m)
sscanf|v = sscanf(str, fmt) / [a,b,...] = sscanf(str, fmt)|Read formatted data (%d %f %g %s %c %x) from a string.|disp(sscanf("10 20 30", "%d"))
strtod|[v, rest] = strtod(str)|Convert the leading number of a string, returning the rest.|[v,r] = strtod("3.5abc")
isnum|isnum(str)|%t when the string is a valid number.|isnum("3.5")
grep|[r, w] = grep(strings, pattern [,"r"])|Indices of the strings that contain pattern (or match regex with "r").|grep(["ab","cd","ae"], "a")
emptystr|emptystr(n, m)|n-by-m string matrix of empty strings.|size(emptystr(2,3))
ostrsplit|ostrsplit(str, seps)|Split a string at any of the separator characters; returns a column of strings.|ostrsplit("a;b,c", ";,")
sci2exp|sci2exp(x [, name])|Text of the Scilab expression that builds x.|sci2exp([1 2;3 4])`);
addNews('Step 73 – String matrices & regexp','["a","b";"c","d"] is now a real string matrix: indexing, s(i)="x", [s "x"], s\', ==, "p"+S, size/length, upper/lower/strtrim/part/strsubst/strcmp on whole matrices. strsplit/tokens return string columns. New: 4-output regexp, sscanf, strtod, isnum, grep, emptystr, ostrsplit, sci2exp; sprintf with vector arguments returns one string per row.');
})();

