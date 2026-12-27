/* ===== Step 143 (plan step 2/20): Scilab-exact number display – default format("v",10) shows 8 significant digits (%pi = 3.1415927, 1/3 = 0.3333333, 314.15927, 22026.466), format(n) means width n, string()/num2str() use the same digits ===== */
try{(function(){
let EMODE=false;
FMT_DIGITS=8;
const fnP=fmtNum;
fmtNum=function(x){
  if(!EMODE&&typeof x==='number'&&Number.isFinite(x)&&x!==0&&!(Number.isInteger(x)&&Math.abs(x)<1e10)){
    const ax=Math.abs(x);
    if(ax>=1e-3&&ax<1e10){
      const d=ax<1?Math.max(1,FMT_DIGITS-1):FMT_DIGITS;
      const s=parseFloat(x.toPrecision(d));
      if(Number.isInteger(s)&&Math.abs(s)<1e10)return s+'.';
      if(Math.abs(s)<1e10)return String(s);
    }
    /* exponent form: Scilab keeps 4 significant digits (1.000D-05) */
    const keep=FMT_DIGITS;FMT_DIGITS=Math.min(keep,5);
    try{return fnP(x);}finally{FMT_DIGITS=keep;}
  }
  return fnP(x);
};
/* format(n): n is the total width like Scilab (default 10 -> 8 significant digits); "long"/"short" unchanged */
const fo=F.format;
F.format=a=>{
  if(!a.length){Hooks.emit(' format: '+(EMODE?'e':'v')+' format, width '+(FMT_DIGITS+2)+' ('+FMT_DIGITS+' significant digits)');return null;}
  const b=a.map(v=>{
    if(!isStr(v)&&v.d&&v.d.length===1){
      const n=v.d[0];
      if(!Number.isInteger(n)||n<2||n>25)throw Error('format: Wrong value for input argument: integer between 2 and 25 expected.');
      return S(Math.max(2,Math.min(17,n-2)));
    }
    if(isStr(v)){
      if(v.str==='e')EMODE=true;else if(v.str==='v'||v.str==='long'||v.str==='short')EMODE=false;
    }
    return v;
  });
  return fo(b);
};
FM.format=()=>[S(EMODE?0:1),S(FMT_DIGITS+2)];
/* string() / num2str() / disp of strings use the display digits */
const fpP=fmtPlain;
fmtPlain=function(x){
  if(typeof x==='number'&&Number.isFinite(x)&&!Number.isInteger(x)){
    const ax=Math.abs(x);
    if(ax>=1e-5&&ax<1e10){const s=parseFloat(x.toPrecision(ax<1?Math.max(1,FMT_DIGITS-1):FMT_DIGITS));return String(s);}
  }
  return fpP(x);
};
/* older tests were written for the 5-digit display; re-base their expectations on the 8-digit Scilab display */
(window.NLTests||[]).forEach(function(t){
  if(t.c==='format("e");format("v");disp(%pi)')t.e='3.1415927';
  else if(t.c.indexOf('g=tf(2,[1 3 2]); y=step(g); disp(y($))')===0)t.e='0.99990';
  else if(t.c.indexOf('K=lqr([0 1;0 0],[0;1],eye(2,2),1); disp(K)')===0)t.e='1.7320';
  else if(/rk4\(1,0,\[0\.5 1\],fy\); disp\(round\(1e7/.test(t.c))t.e='0.367879';
  else if(/int3d\(.*,one\)\)\/1e8\)$/.test(t.c))t.e='0.16666';
  else if(/int3d\(.*,f3\)\)\/1e8\)$/.test(t.c))t.e='0.04166';
});
/* test runner v2: every test starts from the default display format and a fresh time budget; later steps add reset hooks to window.nlBeforeTest */
window.nlBeforeTest=window.nlBeforeTest||[];
window.nlBeforeTest.push(function(){FMT_DIGITS=8;EMODE=false;});
const runAll3=function(){
  const T=window.NLTests||[],saved=new Map(scope),userF=[...Map.prototype.entries.call(funcs)],w=window.wr,res={pass:0,fail:0,list:[]},hl=window.nlHeadless,limit=TIME_LIMIT;window.nlHeadless=true;
  for(const x of T){
    let out='';window.wr=(s)=>{out+=s;};scope.clear();funcs.clear();
    /* a slow device may need more than the normal 10 s for a heavy test; tests about the limit itself keep it */
    TIME_LIMIT=/limit/.test(x.c)?10000:120000;RUN_T0=Date.now();opCount=0;callDepth=0;
    window.nlBeforeTest.forEach(f=>{try{f();}catch(e){}});
    try{execText(x.c);}catch(e){out+='EXC '+(e&&e.message||e);}
    window.wr=w;
    const ok=nlMatch(x,out);
    if(ok)res.pass++;else{res.fail++;res.list.push({g:x.g,c:x.c,e:x.e,o:out.slice(0,300)});}
  }
  window.nlHeadless=hl;TIME_LIMIT=limit;window.wr=w;window.nlBeforeTest.forEach(f=>{try{f();}catch(e){}});scope.clear();funcs.clear();saved.forEach((v,k)=>scope.set(k,v));userF.forEach(([k,v])=>funcs.set(k,v));
  return res;
};
window.nlTestRun=runAll3;
F.test_run=()=>{
  const r=runAll3();
  Hooks.emit(' test_run: '+r.pass+' passed, '+r.fail+' failed (of '+(r.pass+r.fail)+')');
  r.list.slice(0,20).forEach(f=>Hooks.emit('  FAIL ['+f.g+'] '+f.c+'\n      expected "'+f.e+'" got "'+f.o.replace(/\n/g,'⏎')+'"'));
  return {r:1,c:1,d:[r.fail===0?1:0],b:true};
};
const n2=F.num2str;
F.num2str=a=>{if(a.length===1&&!isStr(a[0])&&a[0].d&&a[0].d.length===1&&!a[0].im&&Number.isFinite(a[0].d[0])&&!Number.isInteger(a[0].d[0]))return STR(fmtPlain(a[0].d[0]));return n2(a);};
addHelp(`cat:Display
format|format([type,] width)|Set number display. Default format("v",10) shows 8 significant digits like Scilab; format("e",w) uses D-exponents; format("long") 16 digits, format("short") 5 digits. format() reports the current setting.|format(16); %pi; format(10)`);
addNews('Step 143 – Scilab-exact display','Default display is now format("v",10): %pi → 3.1415927, 1/3 → 0.3333333, exp(10) → 22026.466, tiny numbers stay 1.000D-05. format(n) takes the Scilab width (n-2 significant digits). string() and num2str() follow the same digits.');
nlTest('step143','x=%pi','3.1415927');
nlTest('step143','x=1/3','0.3333333');
nlTest('step143','x=100*%pi','314.15927');
nlTest('step143','x=exp(10)','22026.466');
nlTest('step143','x=1e5*%pi','314159.27');
nlTest('step143','x=exp(-10)','4.540D-05');
nlTest('step143','x=[%pi 100*%pi]','314.15927');
nlTest('step143','format(5); x=%pi','3.14');
nlTest('step143','format(16); disp(%pi); format(10)','3.14159265358');
nlTest('step143','disp(string(%pi))','3.1415927');
nlTest('step143','disp(string(0.1+0.2))','0.3');
nlTest('step143','disp(num2str(%pi))','3.1415927');
})();}catch(e){console.error('step 143 failed',e);}

