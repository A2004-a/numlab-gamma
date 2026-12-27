/* ===== Step 156: bsxfun, structfun, mat2cell, rgb2hsv, hsv2rgb, histcounts ===== */
try{(function(){
const nm=(v,n)=>{if(!v||isStr(v)||v.fn||!Array.isArray(v.d)||v.ct)throw Error(n+': numeric matrix expected');return v;};
F.bsxfun=a=>{
  const f=a[0],A=nm(a[1],'bsxfun'),B=nm(a[2],'bsxfun');
  const R=Math.max(A.r,B.r),C=Math.max(A.c,B.c);
  if((A.r!==R&&A.r!==1)||(B.r!==R&&B.r!==1)||(A.c!==C&&A.c!==1)||(B.c!==C&&B.c!==1))throw Error('bsxfun: nonconformant arguments ('+A.r+'x'+A.c+' and '+B.r+'x'+B.c+')');
  const ex=(X)=>{const d=[];for(let i=0;i<R;i++)for(let j=0;j<C;j++)d.push(X.d[(X.r===1?0:i)*X.c+(X.c===1?0:j)]);return M(R,C,d);};
  return callFn(f,[ex(A),ex(B)]);
};
F.structfun=a=>{
  let b=a.slice(),uni=true;
  for(let k=1;k<b.length-1;k++)if(isStr(b[k])&&/^uniformoutput$/i.test(b[k].str)){uni=!!(b[k+1].d&&b[k+1].d[0]);b.splice(k,2);break;}
  const st=b[1];if(!st||st.ct!=='struct')throw Error('structfun: struct expected');
  const out=st.items.map(v=>callFn(b[0],[v]));
  if(!uni){const o=Object.assign({},st);o.items=out;return o;}
  out.forEach(v=>{if(!v||isStr(v)||v.fn||!v.d||v.d.length!==1)throw Error('structfun: results must be numeric scalars; use "UniformOutput", %f');});
  return M(out.length,1,out.map(v=>v.d[0]));
};
F.mat2cell=a=>{
  const A=a[0];if(!A||isStr(A)||!Array.isArray(A.d))throw Error('mat2cell: numeric matrix or string expected');
  const rv=(a[1]&&a[1].d)?a[1].d:[A.r],cv=a[2]&&a[2].d?a[2].d:[A.c];
  if(rv.reduce((x,y)=>x+y,0)!==A.r||cv.reduce((x,y)=>x+y,0)!==A.c)throw Error('mat2cell: dimension vectors must sum to the matrix size ('+A.r+'x'+A.c+')');
  const items=[];let r0=0;
  for(const h of rv){let c0=0;for(const w of cv){const d=[];for(let i=0;i<h;i++)for(let j=0;j<w;j++)d.push(A.d[(r0+i)*A.c+c0+j]);const e=M(h,w,d);if(A.b)e.b=true;if(A.it)e.it=A.it;items.push(e);c0+=w;}r0+=h;}
  return F.__cell2([S(rv.length),S(cv.length)].concat(items));
};
const rgb3=(x,n)=>{nm(x,n);if(x.c!==3)throw Error(n+': input must be an N-by-3 matrix');return x;};
F.rgb2hsv=a=>{const x=rgb3(a[0],'rgb2hsv'),d=[];
  for(let i=0;i<x.r;i++){const r=x.d[i*3],g=x.d[i*3+1],b=x.d[i*3+2],mx=Math.max(r,g,b),mn=Math.min(r,g,b),df=mx-mn;
    let h=0;if(df>0){h=mx===r?((g-b)/df)%6:mx===g?(b-r)/df+2:(r-g)/df+4;h/=6;if(h<0)h+=1;}
    d.push(h,mx===0?0:df/mx,mx);}
  return M(x.r,3,d);};
F.hsv2rgb=a=>{const x=rgb3(a[0],'hsv2rgb'),d=[];
  for(let i=0;i<x.r;i++){const h=x.d[i*3],s=x.d[i*3+1],v=x.d[i*3+2],f=(n)=>{const k=(n+h*6)%6;return v-v*s*Math.max(0,Math.min(k,4-k,1));};d.push(f(5),f(3),f(1));}
  return M(x.r,3,d);};
F.histcounts=a=>{const x=nm(a[0],'histcounts');let e;
  if(a[1]&&a[1].d&&a[1].d.length>1)e=a[1].d.slice();
  else{const nb=a[1]&&a[1].d&&a[1].d.length?a[1].d[0]:10,mn=NLMXMIN(x.d),mx=NLMXMAX(x.d);e=[];for(let k=0;k<=nb;k++)e.push(mn+(mx-mn)*k/nb);}
  const c=new Array(e.length-1).fill(0);
  x.d.forEach(v=>{for(let k=0;k<c.length;k++)if(v>=e[k]&&(v<e[k+1]||(k===c.length-1&&v===e[k+1]))){c[k]++;break;}});
  return M(1,c.length,c);};
addHelp(`cat:Functional helpers (step 156)\nbsxfun|C = bsxfun(f, A, B)|Apply f to A and B with singleton expansion (row/column broadcasting).|bsxfun(@plus,[1 2;3 4],[10 20])\nstructfun|v = structfun(f, s)|Apply f to every field of a struct.|structfun(@(x) x*2, struct("a",1,"b",2))\nmat2cell|c = mat2cell(A, rows, cols)|Split a matrix into a cell array of blocks.|mat2cell(magic(4),[2 2],[3 1])\nrgb2hsv|H = rgb2hsv(RGB)|Convert N-by-3 RGB rows to HSV.|rgb2hsv([1 0 0])\nhsv2rgb|RGB = hsv2rgb(HSV)|Convert N-by-3 HSV rows to RGB.|hsv2rgb([0 1 1])\nhistcounts|n = histcounts(x, nbins|edges)|Count values per bin.|histcounts([1 2 2 3 9],3)`);
addNews('Step 156 – Functional helpers','New: bsxfun, structfun, mat2cell, rgb2hsv, hsv2rgb, histcounts.');
})();}catch(e){console.error('step 156 failed',e);}

