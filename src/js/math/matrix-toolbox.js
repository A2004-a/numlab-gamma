/* ---- Step 50: helpers + matrix toolbox ---- */
function addHelp(txt){let cat='';txt.split('\n').forEach(l=>{l=l.trim();if(!l)return;if(l.startsWith('cat:')){cat=l.slice(4);if(!DOC_CATS.includes(cat))DOC_CATS.push(cat);return;}const p=splitHelp(l);if(p.length<3)return;p[0].split('/').forEach(n=>{DOC[n.trim()]={name:n.trim(),cat:cat,sig:p[1].trim(),desc:p[2].trim(),ex:(p[3]||'').trim()};});});}
function addDemo(name,text){(window.NLDEMOS=window.NLDEMOS||{})[name]=text;const seen=store.get('numlab_demos_seen',[]);if(!seen.includes(name)){if(!(name in files))files[name]=text;seen.push(name);store.set('numlab_demos_seen',seen);saveFS();renderFiles();}}
function addNews(t,d){const el=$('#newsList');if(el&&el.insertAdjacentHTML)el.insertAdjacentHTML('afterbegin','<div class="news"><b>'+esc(t)+'</b>'+esc(d)+'<br><small>Today</small></div>');}
function cumDim(m,dimArg,f,nm){
  if(!m||isStr(m)||m.fn)throw Error(nm+': numeric argument expected');
  let dim=dimOf(dimArg);if(dim===0)dim=m.r===1?2:1;
  const out=new Array(m.d.length);
  if(dim===1){for(let j=0;j<m.c;j++){let acc;for(let i=0;i<m.r;i++){const k=i*m.c+j;acc=i===0?m.d[k]:f(acc,m.d[k]);out[k]=acc;}}}
  else{for(let i=0;i<m.r;i++){let acc;for(let j=0;j<m.c;j++){const k=i*m.c+j;acc=j===0?m.d[k]:f(acc,m.d[k]);out[k]=acc;}}}
  return M(m.r,m.c,out);
}
Object.assign(F,{
  cumsum:a=>cumDim(a[0],a[1],(x,y)=>x+y,'cumsum'),
  cumprod:a=>cumDim(a[0],a[1],(x,y)=>x*y,'cumprod'),
  cummax:a=>cumDim(a[0],a[1],Math.max,'cummax'),
  cummin:a=>cumDim(a[0],a[1],Math.min,'cummin'),
  sortrows:a=>FM.sortrows(a)[0],
  flip:a=>{const m=a[0];if(isStr(m)||m.fn)throw Error('flip: numeric argument expected');let d=dimOf(a[1]);if(d===0)d=m.r===1?2:1;return d===2?F.fliplr([m]):F.flipud([m]);},
  diag:a=>{
    const k=a[1]?num(a[1],'diag'):0,v=a[0];if(!v||isStr(v)||v.fn)throw Error('diag: numeric argument expected');
    if(v.r===1||v.c===1){const n=v.d.length,N=n+Math.abs(k),d=new Array(N*N).fill(0);v.d.forEach((x,i)=>{const r=k>=0?i:i-k,c=k>=0?i+k:i;d[r*N+c]=x;});return M(N,N,d);}
    const o=[];for(let i=0;i<v.r;i++){const j=i+k;if(j>=0&&j<v.c)o.push(v.d[i*v.c+j]);}return M(o.length,1,o);
  },
  vec:a=>{if(isStr(a[0])||a[0].fn)throw Error('vec: numeric argument expected');return M(a[0].d.length,1,transpose(a[0]).d);},
  matrix:a=>{
    const m=a[0];if(isStr(m)||m.fn)throw Error('matrix: numeric argument expected');
    let r,c;if(a[1].d.length>=2){r=a[1].d[0];c=a[1].d[1];}else{r=num(a[1],'matrix');c=a[2]?num(a[2],'matrix'):-1;}
    const n=m.d.length;if(r===-1&&c===-1)throw Error('matrix: only one dimension can be -1');
    if(r===-1)r=n/c;if(c===-1)c=n/r;
    if(!Number.isInteger(r)||!Number.isInteger(c)||r*c!==n)throw Error('matrix: size mismatch ('+n+' elements cannot form '+r+'x'+c+')');
    return F.reshape([m,S(r),S(c)]);
  },
  idivide:a=>elem(a[0],a[1],(x,y)=>Math.trunc(x/y)),
  lookup:a=>{const t=a[0].d;return map(a[1],x=>{let lo=0,hi=t.length;while(lo<hi){const mid=(lo+hi)>>1;if(t[mid]<=x)lo=mid+1;else hi=mid;}return lo;});},
  permute:a=>{const p=a[1].d;return(p.length>=2&&p[0]===2&&p[1]===1)?transpose(a[0]):a[0];},
  squeeze:a=>a[0],
  tabul:a=>{const asc=a[1]&&isStr(a[1])&&a[1].str==='i',mp=new Map();a[0].d.forEach(v=>mp.set(v,(mp.get(v)||0)+1));const ks=[...mp.keys()].sort((p,q)=>asc?p-q:q-p);return M(ks.length,2,ks.flatMap(k=>[k,mp.get(k)]));}
});
FM.sortrows=a=>{
  const m=a[0];if(isStr(m)||m.fn)throw Error('sortrows: numeric matrix expected');
  const cols=a[1]?a[1].d:Array.from({length:m.c},(_,j)=>j+1),rows=rowsOf(m);
  cols.forEach(c=>{if(!(Math.abs(c)>=1&&Math.abs(c)<=m.c))throw Error('sortrows: column index out of range');});
  const idx=rows.map((_,i)=>i).sort((p,q)=>{for(const c of cols){const j=Math.abs(c)-1,d=rows[p][j]-rows[q][j];if(d!==0&&!Number.isNaN(d))return c<0?-d:d;}return p-q;});
  return[fromRows(idx.map(i=>rows[i])),M(idx.length,1,idx.map(i=>i+1))];
};
FM.unique=a=>{const x=a[0],u=[...new Set(x.d)].sort((p,q)=>p-q),pos=new Map(u.map((v,i)=>[v,i+1])),first=u.map(v=>x.d.indexOf(v)+1),ic=x.d.map(v=>pos.get(v)),col=x.c===1&&x.r>1,mk=d=>col?M(d.length,1,d):M(1,d.length,d);return[mk(u),mk(first),mk(ic)];};
FM.gsort=FM.gsort||gs26;
addHelp(String.raw`cat:Matrix toolbox (step 50)
cumsum/cumprod/cummax/cummin|cumsum(A, dim)|Running sum, product, maximum or minimum. For a matrix the default works down each column; dim 2 or 'c' works along rows.|cumsum([1 2; 3 4], 2)
sortrows|[S, k] = sortrows(A, cols)|Sort the rows of A by the given columns. A negative column number sorts that column in descending order. k holds the original row numbers.|sortrows([3 1; 1 2; 3 0], [1 -2])
flip|flip(A, dim)|Reverse the order of elements along a dimension (vectors flip along their length).|flip(1:4)
diag|diag(v, k)|Vector to matrix with v on the k-th diagonal, or the k-th diagonal of a matrix as a column.|diag([1 2], 1)
vec|vec(A)|All elements as one column, in column order (same as A(:)).|vec([1 2; 3 4])
matrix|matrix(A, r, c)|Reshape A to r-by-c (Scilab name). Use -1 for one size to infer it, or pass [r c].|matrix(1:6, 2, -1)
idivide|idivide(a, b)|Integer division, rounded toward zero.|idivide(-7, 2)
lookup|lookup(table, x)|For an ascending table, the index k with table(k) <= x < table(k+1); 0 when x is below the table.|lookup([0 10 20], [5 10 25 -1])
tabul|tabul(x, 'i')|Frequency table: two columns with the distinct values (decreasing by default, 'i' for increasing) and how often each occurs.|tabul([3 1 3 2 3 1])
unique|[u, i, j] = unique(x)|Sorted distinct values u, the first position i of each in x, and j with x = u(j).|[u, i, j] = unique([3 1 3 2])
permute/squeeze|permute(A, [2 1])|For 2-D data, permute with [2 1] transposes; squeeze returns its argument.|permute([1 2 3], [2 1])
`);
addDemo('demo_matrix_tools.sce',String.raw`// Step 50: matrix toolbox
A = [3 1; 1 2; 3 0];
[S, k] = sortrows(A, [1 -2])
cumsum([1 2 3; 4 5 6])
cumsum([1 2 3; 4 5 6], 2)
diag([1 2 3], 1)
diag(magic(3), -1)'
vec([1 2; 3 4])'
B = matrix(1:12, 3, -1)
disp(flip(1:5));
printf('%d\n', idivide(-7, 2));
disp(lookup([0 10 20], [5 10 25 -1]));
t = tabul([3 1 3 2 3 1])
[u, i, j] = unique([30 10 30 20])
`);
addNews('Step 50 – Matrix toolbox','Column-wise cumsum/cumprod with dim, sortrows, flip, diag(v,k), vec, matrix(A,r,-1), lookup, tabul, [u,i,j]=unique. See demo_matrix_tools.sce.');

