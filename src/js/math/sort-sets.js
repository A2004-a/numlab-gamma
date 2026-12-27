/* ===== Step 81 (plan step 12/20): sort / unique / set toolbox – Scilab-exact sort (decreasing by default), unique r/c/first/last, members, flipdim, lex_sort, issorted, vectorfind, dsearch ===== */
(function(){
const isSMv=v=>!!v&&v.ct==='cell'&&v.sm===true;
const mkSM=(r,c,items)=>({ct:'cell',sm:true,r:r,c:c,items:items,names:null,d:[NaN]});
const flagsOf=a=>a.slice(1).filter(isStr).map(s=>s.str);
const toCM=(v,r,c)=>{if(r===1||c===1)return v.slice();const o=new Array(r*c);for(let i=0;i<r;i++)for(let j=0;j<c;j++)o[i+j*r]=v[i*c+j];return o;};
const fromCM=(v,r,c)=>{if(r===1||c===1)return v.slice();const o=new Array(r*c);for(let i=0;i<r;i++)for(let j=0;j<c;j++)o[i*c+j]=v[i+j*r];return o;};
const MM=(r,c,v)=>M(r,c,fromCM(v,r,c));
const vals=x=>toCM(isSMv(x)?x.items.map(s=>s.str):x.d,x.r,x.c);
const mk=(x,v,r,c)=>{v=fromCM(v,r,c);return isSMv(x)?mkSM(r,c,v.map(STR)):(x.b?M(r,c,v,true):M(r,c,v));};
const cmpV=(p,q)=>typeof p==='string'?(p<q?-1:p>q?1:0):(p!==p?(q!==q?0:1):q!==q?-1:p<q?-1:p>q?1:0);
const cmpK=(A,B)=>{for(let i=0;i<A.length;i++){const c=cmpV(A[i],B[i]);if(c)return c;}return 0;};
const ordOf=(keys,dir)=>[...keys.keys()].sort((p,q)=>(dir*cmpK(keys[p],keys[q]))||p-q);
const rowK=(v,r,c)=>Array.from({length:r},(_,i)=>Array.from({length:c},(_,j)=>v[i+j*r]));
const colK=(v,r,c)=>Array.from({length:c},(_,j)=>Array.from({length:r},(_,i)=>v[i+j*r]));
function sortImpl(a){
  const x=a[0];if(isStr(x))return[x,S(1)];if(!x||(!isSMv(x)&&!x.d)||x.r*x.c===0)return[x,M(0,0,[])];
  let mode='g',dir=-1;
  flagsOf(a).forEach(f=>{if(f==='i'||f==='ascend')dir=1;else if(f==='d'||f==='descend')dir=-1;else if(['g','r','c','lr','lc'].includes(f))mode=f;});
  const v=vals(x),r=x.r,c=x.c,n=r*c,out=new Array(n),k=new Array(n);
  if(mode==='g'){const o=ordOf(v.map(e=>[e]),dir);o.forEach((p,t)=>{out[t]=v[p];k[t]=p+1;});return[mk(x,out,r,c),MM(r,c,k)];}
  if(mode==='r'||mode==='c'){
    const cols=mode==='r';const L=cols?c:r,len=cols?r:c;
    for(let l=0;l<L;l++){const idx=Array.from({length:len},(_,t)=>cols?t+l*r:l+t*r);
      const o=ordOf(idx.map(p=>[v[p]]),dir);o.forEach((p,t)=>{out[idx[t]]=v[idx[p]];k[idx[t]]=p+1;});}
    return[mk(x,out,r,c),MM(r,c,k)];}
  const rows=mode==='lr',keys=rows?rowK(v,r,c):colK(v,r,c),o=ordOf(keys,dir);
  o.forEach((p,t)=>{if(rows)for(let j=0;j<c;j++)out[t+j*r]=v[p+j*r];else for(let i=0;i<r;i++)out[i+t*r]=v[i+p*r];});
  return[mk(x,out,r,c),rows?M(r,1,o.map(p=>p+1)):M(1,c,o.map(p=>p+1))];}
F.sort=a=>sortImpl(a)[0];FM.sort=a=>sortImpl(a);F.gsort=F.sort;FM.gsort=FM.sort;
FM.lex_sort=a=>{const x=a[0],fl=flagsOf(a);const m=fl.includes('c')?'lc':'lr';
  const [s,k]=sortImpl([x,STR(m),STR(fl.includes('d')?'d':'i')]);return[s,k];};
F.lex_sort=a=>FM.lex_sort(a)[0];
function uniq(a){
  const x=a[0];if(isStr(x))return[x,S(1),S(1)];const fl=flagsOf(a),last=fl.includes('last'),v=vals(x),r=x.r,c=x.c;
  if(r*c===0)return[x,M(0,0,[]),M(0,0,[])];
  const mode=fl.includes('r')?'r':fl.includes('c')?'c':'e';
  const keys=mode==='r'?rowK(v,r,c):mode==='c'?colK(v,r,c):v.map(e=>[e]);
  const o=ordOf(keys,1),reps=[],jj=new Array(keys.length);let g=-1;
  o.forEach((p,t)=>{if(t===0||cmpK(keys[o[t-1]],keys[p])!==0){g++;reps.push([p,p]);}else{reps[g][1]=p;}jj[p]=g+1;});
  const ii=reps.map(q=>(last?q[1]:q[0])+1),n=reps.length;
  if(mode==='r'){const out=new Array(n*c);reps.forEach((q,t)=>{for(let j=0;j<c;j++)out[t+j*n]=v[q[0]+j*r];});return[mk(x,out,n,c),M(n,1,ii),M(r,1,jj)];}
  if(mode==='c'){const out=new Array(r*n);reps.forEach((q,t)=>{for(let i=0;i<r;i++)out[i+t*r]=v[i+q[0]*r];});return[mk(x,out,r,n),M(1,n,ii),M(1,c,jj)];}
  const out=reps.map(q=>v[q[0]]),row=r===1;
  return[row?mk(x,out,1,n):mk(x,out,n,1),row?M(1,n,ii):M(n,1,ii),row?M(1,x.d?c:c,jj):M(r*c,1,jj)];}
F.unique=a=>uniq(a)[0];FM.unique=a=>uniq(a);
FM.members=a=>{if(a.length<2)throw Error('members: Wrong number of input arguments: 2 or 3 expected.');
  const A=a[0],Sx=a[1],va=vals(A),vs=vals(Sx),last=flagsOf(a.slice(1)).includes('last');
  const cnt=va.map(e=>vs.filter(s=>s===e).length),loc=va.map(e=>{const f=last?vs.lastIndexOf(e):vs.indexOf(e);return f+1;});
  return[MM(A.r,A.c,cnt),MM(A.r,A.c,loc)];};
F.members=a=>FM.members(a)[0];
F.flipdim=a=>{const x=a[0],d=a[1]?a[1].d[0]:1,v=vals(x),r=x.r,c=x.c,out=new Array(r*c);
  for(let i=0;i<r;i++)for(let j=0;j<c;j++)out[i+j*r]=d===1?v[(r-1-i)+j*r]:v[i+(c-1-j)*r];return mk(x,out,r,c);};
F.issorted=a=>{const v=vals(a[0]),fl=flagsOf(a),desc=fl.includes('descend')||fl.includes('d');
  for(let i=1;i<v.length;i++){const q=cmpV(v[i-1],v[i]);if(desc?q<0:q>0)return BOOL(false);}return BOOL(true);};
F.vectorfind=a=>{const m=a[0],v=a[1].d,md=a[2]&&isStr(a[2])?a[2].str:'r',res=[];
  if(md==='r'){if(m.c!==v.length)return M(0,0,[]);for(let i=0;i<m.r;i++){let ok=true;for(let j=0;j<m.c;j++)if(m.d[i*m.c+j]!==v[j]){ok=false;break;}if(ok)res.push(i+1);}}
  else{if(m.r!==v.length)return M(0,0,[]);for(let j=0;j<m.c;j++){let ok=true;for(let i=0;i<m.r;i++)if(m.d[i*m.c+j]!==v[i]){ok=false;break;}if(ok)res.push(j+1);}}
  return res.length?(md==='r'?M(res.length,1,res):M(1,res.length,res)):M(0,0,[]);};
FM.dsearch=a=>{const X=a[0],V=a[1].d,disc=a[2]&&isStr(a[2])&&a[2].str==='d',n=V.length,occ=new Array(disc?n:n-1).fill(0);let info=0;
  const ind=X.d.map(e=>{let j=0;if(disc){j=V.indexOf(e)+1;}else if(e>=V[0]&&e<=V[n-1]){j=e===V[n-1]?n-1:V.findIndex((_,t)=>t<n-1&&e>=V[t]&&e<V[t+1])+1;}
    if(j)occ[j-1]++;else info++;return j;});return[M(X.r,X.c,ind),M(1,occ.length,occ),S(info)];};
F.dsearch=a=>FM.dsearch(a)[0];
const t=(c,e)=>nlTest('sort',c,e);
t('[s,k]=sort([3 1 2]); disp(s)','3.   2.   1.');t('[s,k]=sort([3 1 2]); disp(k)','1.   3.   2.');
t('disp(sort([3 1 2],"g","i"))','1.   2.   3.');t('disp(gsort([3 1 2],"g","i"))','1.   2.   3.');t('disp(sort([3 1;2 5],"r","i"))','2.');
t('disp(unique([3 1 3 2 1]))','1.   2.   3.');t('disp(size(unique([1 2;1 2;3 4],"r")))','2.   2.');
t('[u,i,j]=unique([3 1 3],"last"); disp(i)','3.');t('disp(members([1 2],[2 3 2]))','0.   2.');
t('disp(flipdim([1 2 3],2))','3.   2.   1.');t('disp(issorted([1 2 3]))','T');t('disp(vectorfind([1 2;3 4],[3 4],"r"))','2.');
t('disp(dsearch([1 5 9],[0 4 8 12]))','1.   2.   3.');t('disp(lex_sort([2 1;1 2;1 1]))','1.   1.');
t('disp(gsort(["b" "a" "c"],"g","i"))','a');
addHelp(`cat:Sort & sets
sort|[s,k]=sort(x[,flag][,dir])|Scilab sort: DEcreasing by default. flag "g" (all) "r" (columns) "c" (rows) "lr" "lc"; dir "i" ascending, "d" descending.|[s,k]=sort([3 1 2])
gsort|gsort(x,"g","i")|Same as sort (also string matrices).|gsort(["b" "a"],"g","i")
unique|[u,i,j]=unique(x[,"r"|"c"][,"first"|"last"])|Sorted distinct elements/rows/columns with index vectors.|unique([1 2;1 2;3 4],"r")
members|[n,loc]=members(A,S)|Number of occurrences of each element of A in S.|members([1 2],[2 3 2])
flipdim|flipdim(x,dim)|Flip along dimension 1 (rows) or 2 (columns).|flipdim([1 2 3],2)
lex_sort|[s,k]=lex_sort(A[,"c"])|Lexicographic row (or column) sort.|lex_sort([2 1;1 2;1 1])
issorted|issorted(x[,"descend"])|%t when x is sorted.|issorted([1 2 3])
vectorfind|vectorfind(M,v,"r"|"c")|Indices of rows/columns of M equal to v.|vectorfind([1 2;3 4],[3 4],"r")
dsearch|[ind,occ,info]=dsearch(X,V[,"c"|"d"])|Locate X in the intervals (or discrete values) V.|dsearch([1 5 9],[0 4 8 12])`);
addNews('Step 81 – Sort & set toolbox','sort/gsort now follow Scilab: DEcreasing by default, flags g/r/c/lr/lc, i/d, string matrices. unique supports "r","c","first","last" and 3 outputs. New: members, flipdim, lex_sort, issorted, vectorfind, dsearch. (Use sort(x,"g","i") for ascending.)');
})();

