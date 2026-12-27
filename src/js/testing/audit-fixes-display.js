/* ===== Step 142 (plan step 1/20): audit fixes – test_run no longer trips the 10 s run-time limit, string-matrix transpose (fieldnames(s)'), hash functions, setlimit-safe long tasks ===== */
try{(function(){
const isSMx=v=>!!v&&v.ct==='cell'&&v.sm===true;
/* 1. transpose of string matrices (fieldnames(s)', strsplit(..)') */
const tr0=transpose;
transpose=function(a){
  if(isSMx(a)){
    const o=new Array(a.items.length);
    for(let i=0;i<a.r;i++)for(let j=0;j<a.c;j++)o[j*a.r+i]=a.items[i*a.c+j];
    /* items are row-major: new matrix is c x r */
    const items=[];for(let j=0;j<a.c;j++)for(let i=0;i<a.r;i++)items.push(a.items[i*a.c+j]);
    return {ct:'cell',sm:true,r:a.c,c:a.r,items:items,names:null,d:[NaN]};
  }
  return tr0(a);
};
/* fieldnames: always a string column (Scilab) so size()/transpose()/disp() behave */
F.fieldnames=(o=>a=>{const r=o(a);if(r&&r.ct==='list'&&r.items&&r.items.every(isStr)){return r.items.length?{ct:'cell',sm:true,r:r.items.length,c:1,items:r.items.slice(),names:null,d:[NaN]}:M(0,0,[]);}return r;})(F.fieldnames);
/* 2. test_run: every test gets a fresh run-time budget */
const runAll2=function(){
  const T=window.NLTests||[],saved=new Map(scope),w=window.wr,res={pass:0,fail:0,list:[]};
  for(const x of T){
    let out='';window.wr=(s)=>{out+=s;};scope.clear();
    RUN_T0=Date.now();opCount=0;callDepth=0;
    try{execText(x.c);}catch(e){out+='EXC '+(e&&e.message||e);}
    window.wr=w;
    const ok=nlMatch(x,out);
    if(ok)res.pass++;else{res.fail++;res.list.push({g:x.g,c:x.c,e:x.e,o:out.slice(0,120)});}
  }
  window.wr=w;scope.clear();saved.forEach((v,k)=>scope.set(k,v));
  return res;
};
window.nlTestRun=runAll2;
F.test_run=()=>{
  const r=runAll2();
  Hooks.emit(' test_run: '+r.pass+' passed, '+r.fail+' failed (of '+(r.pass+r.fail)+')');
  r.list.slice(0,20).forEach(f=>Hooks.emit('  FAIL ['+f.g+'] '+f.c+'\n      expected "'+f.e+'" got "'+f.o.replace(/\n/g,'⏎')+'"'));
  return {r:1,c:1,d:[r.fail===0?1:0],b:true};
};
addNews('Step 142 – Audit fixes','test_run() gives every test its own time budget (no more false time-limit failures), fieldnames(s)\' and other string-matrix transposes now work. Plan of 20 steps started: number display, math, polynomials, geometry, optimisation, sparse, images, plots, GUI, editor tools, Xcos, data formats, speed, help, demos, release.');
nlTest('step142','s=struct("a",1,"b",2); f=fieldnames(s)\'; disp(size(f))','1.   2.');
nlTest('step142','x=["a","b";"c","d"]; y=x\'; disp(y(1,2))','c');
})();}catch(e){console.error('step 142 failed',e);}

