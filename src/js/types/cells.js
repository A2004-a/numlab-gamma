/* ===== Step 66 (plan step 3/20): cell arrays  { }  c{i}  cell  cellfun  cell2mat  num2cell  iscell ===== */
(function(){
const isCell=v=>!!v&&v.ct==='cell';
const mkCell=(r,c,items)=>({ct:'cell',r:r,c:c,items:items,names:null,d:[NaN]});
const E=()=>M(0,0,[]);
const posOf=(m,k)=>((k-1)%m.r)*m.c+Math.floor((k-1)/m.r);
const QUOTE=(s,j)=>s[j]==='"'||(s[j]==="'"&&!(j>0&&/[\w)\]}'.]/.test(s[j-1])));
const splitD=(s,seps)=>{const P=[];let d=0,q=null,cur='';for(let j=0;j<s.length;j++){const ch=s[j];
  if(q){cur+=ch;if(ch===q){if(s[j+1]===q){cur+=q;j++;}else q=null;}continue;}
  if(QUOTE(s,j)){q=ch;cur+=ch;continue;}
  if('([{'.includes(ch))d++;else if(')]}'.includes(ch))d--;
  if(d===0&&seps.includes(ch)){P.push(cur);cur='';continue;}cur+=ch;}P.push(cur);return P;};
const matchB=(s,i)=>{let d=0,q=null;for(let j=i;j<s.length;j++){const ch=s[j];
  if(q){if(ch===q){if(s[j+1]===q){j++;continue;}q=null;}continue;}
  if(QUOTE(s,j)){q=ch;continue;}
  if('([{'.includes(ch))d++;else if(')]}'.includes(ch)){d--;if(!d)return j;}}return -1;};
const baseStart=o=>{let k=o.length-1;
  if(k>=0&&(o[k]===')'||o[k]===']')){let d=0;for(;k>=0;k--){if(')]'.includes(o[k]))d++;else if('(['.includes(o[k])){d--;if(!d){k--;break;}}}}
  while(k>=0&&/[\w$%]/.test(o[k]))k--;return k+1;};
/* step 155: cell literals accept blanks as separators like matrices: {1 2;3 4}, {[1 2] "a"}, {a -b}, but not {a - b} */
const cellSplit=function(r){
  const p=splitD(r,',');if(p.length>1)return p.map(e=>e.trim()).filter(e=>e!=='');
  const s=r.trim(),out=[];let cur='',d=0,q=null;
  for(let i=0;i<s.length;i++){const ch=s[i];
    if(q){cur+=ch;if(ch===q){if(s[i+1]===q){cur+=q;i++;}else q=null;}continue;}
    if(QUOTE(s,i)){q=ch;cur+=ch;continue;}
    if('([{'.includes(ch))d++;else if(')]}'.includes(ch))d--;
    if(d===0&&/\s/.test(ch)){
      let j=i;while(j<s.length&&/\s/.test(s[j]))j++;
      const pv=cur.trimEnd().slice(-1),nx=s[j],n2=s[j+1];
      const prevOp=!!pv&&/[\w)\]}'"%$]/.test(pv)||/\d\.$/.test(cur.trimEnd());
      const nextSt=nx!==undefined&&(/[\w(\[{'"@%$]/.test(nx)||(nx==='~'&&n2!=='=')||(nx==='.'&&/\d/.test(n2||''))||((nx==='-'||nx==='+')&&n2!==undefined&&!/\s/.test(n2)));
      if(prevOp&&nextSt){out.push(cur);cur='';}else cur+=' ';
      i=j-1;continue;}
    cur+=ch;}
  out.push(cur);return out.map(e=>e.trim()).filter(e=>e!=='');
};
/* c{i} -> __cx(c,i)   {a,b;c,d} -> __cell2(2,2,a,b,c,d) */
const rw=function(src){
  if(src.indexOf('{')<0)return src;
  let o='',i=0,q=null;
  while(i<src.length){const ch=src[i];
    if(q){o+=ch;if(ch===q){if(src[i+1]===q){o+=q;i+=2;continue;}q=null;}i++;continue;}
    if(QUOTE(src,i)){q=ch;o+=ch;i++;continue;}
    if(ch==='{'){
      const j=matchB(src,i);if(j<0)throw Error('Unbalanced braces { } in expression');
      const inner=src.slice(i+1,j),prev=o.length?o[o.length-1]:'';
      if(/[\w)\]]/.test(prev)){
        const bs=baseStart(o),base=o.slice(bs);
        let idx=rw(inner);
        if(splitD(idx,',').length===1)idx=idx.replace(/\bend\b|\$/g,'__nc('+base+')');else idx=splitD(idx,',').map((q,k)=>q.replace(/\bend\b|\$/g,'size('+base+','+(k+1)+')')).join(',');
        idx=splitD(idx,',').map(q=>q.trim()===':'?'":"':q).join(',');
        o=o.slice(0,bs)+'__cx('+base+','+idx+')';
      }else{
        let rows=splitD(inner,';').map(r=>cellSplit(r));
        rows=rows.filter(r=>r.length);
        if(!rows.length)o+='__cell2(0,0)';
        else{const C=rows[0].length;rows.forEach(r=>{if(r.length!==C)throw Error('inconsistent column dimensions in { }');});
          o+='__cell2('+rows.length+','+C+','+rows.map(r=>r.map(rw).join(',')).join(',')+')';}
      }
      i=j+1;continue;}
    o+=ch;i++;}
  return o;};
const ev2=evaluate;evaluate=function(s,c){return ev2(rw(s),c);};

/* display */
const sumC=v=>v&&(v.cz||v.pl||v.pm)?varVal(v):isCell(v)?'{'+v.r+'x'+v.c+' cell}':isStr(v)?'"'+v.str+'"':v.fn?'function':v.ct!==undefined?(v.ct==='struct'?'<struct>':'<list>'):!v.d.length?'[]':(v.r===1&&v.c===1)?(v.b?(v.d[0]?'T':'F'):fmtNum(v.d[0])):'['+v.r+'x'+v.c+' '+(v.it||(v.b?'boolean':'double'))+']';
const cdisp=c=>{if(!c.items.length)return '  {}(0x0 cell)';
  const rows=[];for(let i=0;i<c.r;i++)rows.push(c.items.slice(i*c.c,i*c.c+c.c).map(sumC));
  const w=[];for(let j=0;j<c.c;j++)w.push(NLMXMAX(rows.map(r=>r[j].length)));
  return '  {'+c.r+'x'+c.c+' cell}\n\n'+rows.map(r=>'    '+r.map((s,j)=>s.padEnd(w[j])).join('   ')).join('\n');};
const dp1=dispStr;dispStr=function(v){return isCell(v)?cdisp(v):dp1(v);};
const fv1=fmtVal;fmtVal=function(n,v){return isCell(v)?' '+n+'  =\n\n'+cdisp(v)+'\n':fv1(n,v);};
const vv2=varVal;varVal=function(v){return isCell(v)?sumC(v):vv2(v);};
const vt2=varType;varType=function(v){return isCell(v)?'cell':vt2(v);};
const sv2=serVal,ds2=desVal;
serVal=function(v){return isCell(v)?{t:'ce',r:v.r,c:v.c,items:v.items.map(serVal)}:sv2(v);};
desVal=function(o){return o&&o.t==='ce'?mkCell(o.r,o.c,o.items.map(desVal)):ds2(o);};

/* indexing c(i), c(i,j) returns a sub-cell */
const ix2=indexM;
indexM=function(m,args){
  if(!isCell(m))return ix2(m,args);
  const lst=(a,n)=>{if(a==='all')return Array.from({length:n},(_,k)=>k+1);if(!a||isStr(a)||!a.d)throw Error('Invalid cell index');return a.b?a.d.map((x,k)=>x?k+1:0).filter(Boolean):a.d.slice();};
  if(args.length===1){const n=m.r*m.c,a0=args[0],L=lst(a0,n);
    const items=L.map(k=>{if(!Number.isInteger(k)||k<1||k>n)throw Error('Index out of bounds: '+k+' (cell has '+n+' elements)');return m.items[posOf(m,k)];});
    let r,c;if(a0!=='all'&&!a0.b&&a0.r>1&&a0.c>1){r=a0.r;c=a0.c;}else if(a0==='all'||(m.c===1&&m.r>1)){r=items.length;c=1;}else{r=1;c=items.length;}
    return mkCell(r,c,items);}
  if(args.length===2){const R=lst(args[0],m.r),C=lst(args[1],m.c),items=[];
    R.forEach(i=>C.forEach(j=>{if(!(i>=1&&j>=1&&i<=m.r&&j<=m.c))throw Error('Index out of bounds: ('+i+','+j+') in a '+m.r+'x'+m.c+' cell');items.push(m.items[(i-1)*m.c+(j-1)]);}));
    return mkCell(R.length,C.length,items);}
  throw Error('cells support one or two indices');};

/* assignment c{i}=x  c{i,j}=x  c(i)={x} */
const assignCell=(b,idx,val)=>{let r=b.r,c=b.c,items=b.items.slice();
  idx.forEach(k=>{if(!Number.isInteger(k)||k<1)throw Error('Invalid index: cell indices must be positive integers');});
  if(idx.length===1){const k=idx[0],n=r*c;
    if(k>n){if(n===0||r===1){for(let j=n;j<k;j++)items.push(E());r=1;c=k;}else if(c===1){for(let j=n;j<k;j++)items.push(E());r=k;}else throw Error('Index out of bounds: a 2-D cell cannot grow with a single index');}
    items[posOf({r:r,c:c},k)]=val;return mkCell(r,c,items);}
  if(idx.length!==2)throw Error('cells support one or two indices');
  const nr=Math.max(r,idx[0]),nc=Math.max(c,idx[1]),ni=[];
  for(let i=0;i<nr;i++)for(let j=0;j<nc;j++)ni.push(i<r&&j<c?items[i*c+j]:E());
  ni[(idx[0]-1)*nc+(idx[1]-1)]=val;return mkCell(nr,nc,ni);};
const rs2=runStatement;
runStatement=function(s,sup){
  const t=s.trim();let m,br=false;
  if(t.indexOf('{')>=0&&(m=t.match(/^([A-Za-z_]\w*)\s*\{([^{}]*)\}\s*=(?!=)\s*([\s\S]+)$/)))br=true;
  else if(!((m=t.match(/^([A-Za-z_]\w*)\(([^=]*?)\)\s*=(?!=)\s*([\s\S]+)$/))&&scope.has(m[1])&&isCell(scope.get(m[1]))))return rs2(s,sup);
  const name=m[1];let base=scope.get(name);
  if(base===undefined)base=mkCell(0,0,[]);else if(!isCell(base))throw Error(name+' is not a cell: cannot use { } assignment');
  const rhs=evaluate(m[3]);if(rhs===null)throw Error('Expression has no value');
  const parts=splitD(m[2],',');
  const idx=parts.map((p,k)=>{const v=evaluate(p,{m:{d:base.items,r:base.r,c:base.c},k:k,n:parts.length});if(!v||isStr(v)||!v.d||v.d.length!==1)throw Error('cell index must be a scalar');return v.d[0];});
  let val=rhs;
  if(!br){if(!isCell(rhs)||rhs.items.length!==1)throw Error('conversion to cell is not permitted: use c{i} = value or c(i) = {value}');val=rhs.items[0];}
  const nv=assignCell(base,idx,val);setVar(name,nv);if(!sup)Hooks.emit(fmtVal(name,nv));};

/* shape/type queries */
['size','length','numel','isempty','typeof','type','class'].forEach(n=>{const o=F[n];if(typeof o!=='function')return;
  F[n]=function(a){const c=a[0];if(!isCell(c))return o(a);
    if(n==='size'){if(a[1]){if(isStr(a[1]))return S(a[1].str==='*'?c.items.length:a[1].str==='r'?c.r:c.c);const d=a[1].d[0];return S(d===1?c.r:d===2?c.c:1);}return M(1,2,[c.r,c.c]);}
    if(n==='length')return S(c.items.length?Math.max(c.r,c.c):0);
    if(n==='numel')return S(c.items.length);
    if(n==='isempty')return BOOL(!c.items.length);
    if(n==='typeof')return STR('ce');
    if(n==='type')return S(17);
    return STR('cell');};});
const strj=F.strjoin;if(strj)F.strjoin=a=>isCell(a[0])?strj([Object.assign({},a[0],{ct:'list'})].concat(a.slice(1))):strj(a);

Object.assign(F,{
 cell:a=>{const n=a.map(x=>{if(!x||isStr(x)||!x.d||!x.d.length)throw Error('cell: dimensions must be numeric');return Math.max(0,Math.floor(x.d[0]));});
   const r=n.length?n[0]:0,c=n.length>1?n[1]:(n.length?n[0]:0);return mkCell(r,c,Array.from({length:r*c},E));},
 iscell:a=>BOOL(isCell(a[0])),
 iscellstr:a=>BOOL(isCell(a[0])&&a[0].items.every(isStr)),
 cellstr:a=>{const x=a[0];if(isCell(x))return x;if(isStr(x))return mkCell(1,1,[x]);if(x&&x.ct==='list'&&x.items.every(isStr))return mkCell(1,x.items.length,x.items.slice());throw Error('cellstr: string, list of strings or cell expected');},
 cell2list:a=>{if(!isCell(a[0]))throw Error('cell2list: cell expected');return Object.assign({},a[0],{ct:'list'});},
 __cell2:a=>mkCell(a[0].d[0],a[1].d[0],a.slice(2)),
 __nc:a=>S(isCell(a[0])?a[0].items.length:isStr(a[0])?1:a[0].d.length),
 __cx:a=>{const c=a[0];if(!isCell(c))throw Error('{ } indexing needs a cell, got '+(isStr(c)?'a string':'a matrix')+'; use ( ) for matrices');
   const r=indexM(c,a.slice(1));if(r.items.length!==1)throw Error('c{...} must select exactly one element (got '+r.items.length+')');return r.items[0];},
 cellfun:a=>{a=a.slice();let uni=true;
   for(let k=1;k<a.length-1;k++)if(isStr(a[k])&&/^uniformoutput$/i.test(a[k].str)){uni=!!(a[k+1].d&&a[k+1].d[0]);a.splice(k,2);break;}
   const f=a[0],cs=a.slice(1);if(!cs.length||!cs.every(isCell))throw Error('cellfun: cellfun(f, c1, ..., \"UniformOutput\", %f) expects cells after the function');
   cs.forEach(x=>{if(x.r!==cs[0].r||x.c!==cs[0].c)throw Error('cellfun: all cells must have the same size');});
   const out=cs[0].items.map((_,k)=>callFn(f,cs.map(x=>x.items[k])));
   if(!uni)return mkCell(cs[0].r,cs[0].c,out.map(v=>v===null?E():v));
   out.forEach(v=>{if(!v||isStr(v)||v.fn||!v.d||v.d.length!==1)throw Error('cellfun: results must be numeric scalars; use \"UniformOutput\", %f for other results');});
   return M(cs[0].r,cs[0].c,out.map(v=>v.d[0]),out.length>0&&out.every(v=>v.b));},
 cell2mat:a=>{const c=a[0];if(!isCell(c))throw Error('cell2mat: cell expected');if(!c.items.length)return E();
   const rows=[];for(let i=0;i<c.r;i++){const row=c.items.slice(i*c.c,i*c.c+c.c);if(row.some(x=>isCell(x)||x.fn||x.ct!==undefined))throw Error('cell2mat: all contents must be numeric or strings');rows.push(hcat(row));}
   return rows.length===1?rows[0]:vcat(rows);},
 num2cell:a=>{const m=a[0];if(!m||isStr(m)||!m.d)throw Error('num2cell: numeric matrix expected');
   return mkCell(m.r,m.c,m.d.map(x=>{const e=M(1,1,[x],m.b);if(m.it)e.it=m.it;return e;}));}
});

addHelp(`cat:Cell arrays
cell|c = cell(m, n)|Create an m-by-n cell array of empty matrices. cell(n) makes n-by-n.|c = cell(2,3)
{ }|c = {1, \"a\"; [1 2 3], 4}|Cell literal: commas separate columns, semicolons separate rows. c{i} reads one element, c{i}=x writes (c{$+1}=x appends), c(i) returns a sub-cell.|c = {1, \"two\", [3 4 5]}; c{3}(2)
iscell|b = iscell(x)|True when x is a cell array.|iscell({1})
iscellstr|b = iscellstr(c)|True when every element of the cell is a string.|iscellstr({\"a\",\"b\"})
cellstr|c = cellstr(x)|Convert a string, or a list of strings (from strsplit), to a cell.|cellstr(strsplit(\"a b c\", \" \"))
cellfun|y = cellfun(f, c1, ...)|Apply f to every element. Numeric scalar results give a matrix; add \"UniformOutput\", %f to get a cell back.|cellfun(\"length\", {1,[1 2],[1 2 3]})
cell2mat|m = cell2mat(c)|Concatenate the numeric (or string) contents of a cell into one matrix.|cell2mat({[1 2],[3];[4 5],[6]})
num2cell|c = num2cell(m)|Split a matrix into a cell with one element per entry.|num2cell([1 2 3])
cell2list|L = cell2list(c)|Convert a cell to a list (for strjoin and list tools).|cell2list({1,2})
`);
})();
addDemo('demo_step66_cells.sce',String.raw`// Step 66: cell arrays
c = {1, "two", [3 4 5]};
disp(size(c))
disp(c{3}(2))
c{$+1} = %pi;            // append
disp(length(c))
n = cellfun("length", c)  // size of each element
sq = cellfun(@(x) x^2, {1,2,3})
u = cellfun(@(x) x*2, {1,[2 3]}, "UniformOutput", %f)
m = cell2mat({[1 2], 3; [4 5], 6})
k = num2cell([10 20 30])
e = cell(2,2);
e{2,1} = "hello";
disp(iscell(e))
sub = c(1:2)
`);
addNews('Step 66 – Cell arrays','New: {..} literals, c{i} read/write (c{$+1}=x appends), c(i) sub-cells, cell, cellfun (UniformOutput), cell2mat, num2cell, iscell, iscellstr, cellstr, cell2list. See demo_step66_cells.sce.');

