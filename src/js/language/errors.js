/* ===== Step 72 (plan step 3/20): Scilab-exact errors, error numbers, try/catch, warning, assert_* ===== */
(function(){
const ERRTXT={1:'Incorrect assignment.',2:'Invalid factor.',3:'Waiting for right parenthesis.',4:'Undefined variable: ',
 5:'Inconsistent row/column dimensions.',6:'Inconsistent column/row dimensions.',7:'Dimensions given by arguments are inconsistent.',
 8:'Inconsistent addition.',9:'Inconsistent subtraction.',10:'Inconsistent multiplication.',11:'Inconsistent division.',
 15:'Submatrix incorrectly defined.',19:'Problem is singular.',20:'Wrong type for argument: Square matrix expected.',21:'Invalid index.',
 26:'Too complex recursion! (recursion tables are full)',29:'Matrix is not positive definite.',44:'Wrong type for input argument(s).',
 58:'Wrong number of input arguments.',59:'Wrong number of output arguments.',77:'Wrong number of input arguments.',
 144:'Undefined operation for the given operands.',10000:'error'};
const sciE=(n,msg)=>{const e=Error(msg);e.sci=n;return e;};
errNorm=function(e){
  if(e&&e.sci!==undefined)return{n:e.sci,msg:e.message};
  const m=(e&&e.message)||String(e);let x;
  if(e instanceof RangeError&&/Invalid (array|string|typed|count)|toFixed|precision/i.test(m))return{n:999,msg:'Wrong value for input argument(s): invalid size.'};
  if(e instanceof RangeError||/too much recursion|Maximum call stack|^Recursion too deep/.test(m))return{n:26,msg:ERRTXT[26]};
  if(e instanceof TypeError||(/Cannot read prop|is not a function|is not iterable|of undefined/.test(m)))return{n:44,msg:ERRTXT[44]};
  if((x=m.match(/^Undefined variable: (\S+?)(?: \(output of .*\))?$/)))return{n:4,msg:'Undefined variable: '+x[1]};
  if((x=m.match(/^Undefined function: (.+)/)))return{n:4,msg:'Undefined variable: '+x[1]};
  for(const k of [5,8,9,10,11,15,19,21,26,29,44,58,59,77,144])if(ERRTXT[k]===m)return{n:+k,msg:m};
  if(/^Inconsistent multiplication/.test(m))return{n:10,msg:ERRTXT[10]};
  if(/^Inconsistent dimensions|inconsistent (row|column) dimensions|inconsistent dimensions$/.test(m))return{n:5,msg:ERRTXT[5]};
  if(/^A\(I(,J)?\) = X/.test(m))return{n:15,msg:ERRTXT[15]};
  if((x=m.match(/^Index out of bounds: (.*)/))){const v=+x[1];return{n:21,msg:(v>=1&&Number.isInteger(v))?'Index out of bounds.':ERRTXT[21]};}
  if(/^Invalid index/.test(m))return{n:21,msg:ERRTXT[21]};
  if(/singular/i.test(m))return{n:19,msg:ERRTXT[19]};
  if(/^chol: matrix must be positive/.test(m))return{n:29,msg:'chol: '+ERRTXT[29]};
  if(m==='operation not defined for strings or function handles')return{n:144,msg:ERRTXT[144]};
  if(m==='wrong type of argument (string)')return{n:44,msg:'Wrong type for input argument #1: Real matrix expected.'};
  if((x=m.match(/^(\w+): square matrix expected/)))return{n:20,msg:x[1]+': Wrong type for input argument #1: Square matrix expected.'};
  if((x=m.match(/^(\w+): (?:numeric argument expected|numeric vector expected|scalar argument expected|a vector is expected.*|wrong type for argument #(\d+).*)$/)))return{n:44,msg:x[1]+': Wrong type for input argument #'+(x[2]||1)+': Real matrix expected.'};
  if((x=m.match(/^(\w+): (?:string expected|argument #(\d+) must be a string.*)$/)))return{n:44,msg:x[1]+': Wrong type for input argument #'+(x[2]||1)+': string expected.'};
  if(/wrong number of input arguments/i.test(m))return{n:77,msg:ERRTXT[77]};
  if(/^syntax error|^unterminated string|unexpected end of/i.test(m))return{n:2,msg:m};
  return{n:999,msg:m};
};
/* strings: only string+string is defined, as in Scilab; dimension errors name their operator */
elemK=function(msg,a,b,f){
  if(!isStr(a)&&!isStr(b)&&!a.fn&&!b.fn&&!isS(a)&&!isS(b)&&(a.r!==b.r||a.c!==b.c))throw sciE(msg==='Inconsistent addition.'?8:9,msg);
  return elem(a,b,f);
};
const show=v=>{if(isStr(v))return '"'+v.str+'"';const rows=[];for(let i=0;i<v.r;i++)rows.push(v.d.slice(i*v.c,(i+1)*v.c).join(','));return '['+rows.join(';')+']';};
const fail=(fn,msg)=>sciE(10000,fn+': Assertion failed: '+msg);
const wrapN=(name,n)=>{const f=F[name];if(!f)return;F[name]=a=>{if(a.length!==n)throw sciE(77,name+': Wrong number of input arguments: '+n+' expected.');return f(a);};};
['sin','cos','tan','exp','log','sqrt','abs','floor','ceil','sinh','cosh','tanh','asin','acos','log10','sign'].forEach(n=>wrapN(n,1));
const cu=callUser;
callUser=function(name,args,nargout){
  const f=funcs.get(name);
  if(f&&nargout>Math.max(1,f.outs.length)&&!f.outs.includes('varargout'))throw sciE(59,'Wrong number of output arguments.');
  return cu(name,args,nargout);
};
const warnOff=new Set();
Object.assign(F,{
  error:a=>{
    if(!a.length)throw sciE(10000,'error');
    if(!isStr(a[0])){const n=Math.round(a[0].d[0]);if(a.length>1&&isStr(a[1])&&!ERRTXT[n])throw sciE(n,fmtMsg(a.slice(1)));throw sciE(n,(ERRTXT[n]||'error '+n)+(a.length>1&&isStr(a[1])?' '+a[1].str:''));}
    if(a.length===2&&!isStr(a[1])&&isS(a[1])&&!/%/.test(a[0].str))throw sciE(Math.round(a[1].d[0]),a[0].str);
    throw sciE(10000,fmtMsg(a));
  },
  lasterror:a=>FM.lasterror(a,1)[0],
  lasterr:()=>STR(lastErr),
  errclear:()=>{lastErr='';errNum=0;errLn=0;return null;},
  iserror:a=>BOOL(a.length?errNum===Math.round(a[0].d[0]):errNum!==0),
  warning:a=>{
    if(!a.length)return null;
    const s0=isStr(a[0])?a[0].str.toLowerCase():'';
    if(a.length<=2&&(s0==='on'||s0==='off'||s0==='query')){
      if(s0==='query')return STR(warnOn?'on':'off');
      if(a.length===2&&isStr(a[1])){if(s0==='off')warnOff.add(a[1].str);else warnOff.delete(a[1].str);}else warnOn=s0==='on';
      return null;
    }
    let args=a;if(a.length>1&&isStr(a[0])&&/^[A-Za-z]\w*(:\w+)+$/.test(a[0].str)&&isStr(a[1])){if(warnOff.has(a[0].str))return null;args=a.slice(1);}
    const m=fmtMsg(args);lastWarn=m;if(warnOn)Hooks.emit('WARNING: '+m+'\n','info');return null;
  },
  lastwarn:a=>{if(a.length&&isStr(a[0])){lastWarn=a[0].str;return null;}return STR(lastWarn);},
  execstr:a=>{
    if(!a.length||!isStr(a[0]))throw sciE(44,'execstr: Wrong type for input argument #1: string expected.');
    if(!(a.length>1&&isStr(a[1])&&a[1].str==='errcatch')){execText(a[0].str);return null;}
    const quiet=!(a.length>2&&isStr(a[2])&&a[2].str==='m');
    try{execText(a[0].str);return S(0);}
    catch(e){if(e===BRK||e===CONT||e===RET||!(e instanceof Error))throw e;const q=errNorm(e);lastErr=q.msg;errNum=q.n;errLn=e.ln||0;if(!quiet)Hooks.emit(q.msg+'\n','err');return S(q.n);}
  },
  assert_checktrue:a=>{const c=a[0];if(!c||isStr(c)||!c.d.length||c.d.some(x=>!x))throw fail('assert_checktrue','expected true');return null;},
  assert_checkfalse:a=>{const c=a[0];if(!c||isStr(c)||c.d.some(x=>x))throw fail('assert_checkfalse','expected false');return null;},
  assert_checkequal:a=>{const r=F.isequal([a[0],a[1]]);if(!r.d[0])throw fail('assert_checkequal','expected='+show(a[1])+' computed='+show(a[0]));return null;},
  assert_checkalmostequal:a=>{
    const x=a[0],y=a[1],rt=a.length>2&&a[2].d?a[2].d[0]:Math.sqrt(2.220446049250313e-16),at=a.length>3&&a[3].d?a[3].d[0]:0;
    let ok=!isStr(x)&&!isStr(y)&&(isS(y)||(x.r===y.r&&x.c===y.c));
    if(ok)for(let i=0;i<x.d.length&&ok;i++){const v=x.d[i],w=isS(y)?y.d[0]:y.d[i];ok=Math.abs(v-w)<=at+rt*Math.abs(w)||v===w;}
    if(!ok)throw fail('assert_checkalmostequal','expected='+show(y)+' computed='+show(x));return null;
  },
  assert_checkerror:a=>{
    let got=null;try{execText(a[0].str);}catch(e){if(e===BRK||e===CONT||e===RET||!(e instanceof Error))throw e;got=errNorm(e).msg;}
    if(got===null)throw fail('assert_checkerror','no error was raised by '+a[0].str);
    if(a.length>1&&isStr(a[1])&&!got.includes(a[1].str))throw fail('assert_checkerror','expected error "'+a[1].str+'" but got "'+got+'"');return null;
  }
});
FM.lasterror=a=>{const r=[STR(lastErr),S(errNum),S(errLn),STR('')];if(!(a.length&&a[0].d&&a[0].d[0]===0)){lastErr='';errNum=0;errLn=0;}return r;};
FM.lasterr=()=>[STR(lastErr),S(errNum)];
FM.lastwarn=()=>[STR(lastWarn),STR('')];
const t=(c,e)=>nlTest('errors',c,e);
t('try,[1 2 3]*[4 5 6];catch,disp(lasterror());end','Inconsistent multiplication.');
t('try,[1 2]+[1 2 3];catch,disp(lasterror());end','Inconsistent addition.');
t('try,[1 2]-[1 2 3];catch,disp(lasterror());end','Inconsistent subtraction.');
t('try,[1 2;3];catch,disp(lasterror());end','Inconsistent row/column dimensions.');
t('try,a=1:3;a(0);catch,disp(lasterror());end','Invalid index.');
t('try,a=1:3;a(5);catch,disp(lasterror());end','Index out of bounds.');
t('try,x=zz+1;catch,disp(lasterror());end','Undefined variable: zz');
t('try,error("boom",77);catch,[m,n]=lasterror();disp(n);end','77');
t('try,error("boom");catch,[m,n]=lasterror();disp(n);end','10000');
t('try,error("fmt %d",5);catch,disp(lasterror());end','fmt 5');
t('try,sin();catch,disp(lasterror());end','Wrong number of input arguments: 1 expected.');
t('try,x="a"+1;catch,disp(lasterror());end','Undefined operation for the given operands.');
t('disp("a"+"b")','ab');
t('warning("off");warning("hello");warning("on");m=lastwarn();disp(m)','hello');
t('warning("careful")','WARNING: careful');
t('r=execstr("1+*","errcatch","n");disp(r~=0)','T');
t('r=execstr("q=3","errcatch");disp(r)','0');
t('assert_checkequal([1 2],[1 2]);disp("ok")','ok');
t('try,assert_checkequal(1,2);catch,disp("bad");end','bad');
t('assert_checkalmostequal(0.1+0.2,0.3);disp("ok")','ok');
t('errclear();disp(iserror())','F');
t('function f(a),endfunction; try,f(1,2);catch,disp(lasterror());end','Wrong number of input arguments.');
t('function y=g(),y=1;endfunction; try,[a,b]=g();catch,disp(lasterror());end','Wrong number of output arguments.');
t('try, try, error("a"); catch, error("b"); end; catch, disp(lasterror()); end','b');
t('assert_checkerror("sqrt()","Wrong number of input");disp("ok")','ok');
addHelp(`cat:Errors & warnings
error|error(msg) / error(msg, n) / error(n)|Raise an error with a message and optional number (default 10000). Catch it with try/catch.|try, error("bad input", 5); catch, [m,n]=lasterror(); disp(m, n); end
lasterror|[str,n,line,func] = lasterror(clear)|Return the last error message, its number and line, and clear it (use lasterror(%f) to keep it).|try, error("x"); catch, disp(lasterror()); end
lasterr|[str,n] = lasterr()|Last error message and number, without clearing.|try, 1+[1 2;3 4]*[1 2 3]; catch, disp(lasterr()); end
errclear|errclear()|Clear the last-error record.|errclear()
iserror|iserror(n)|%t when error number n (or any error) is the last recorded one.|iserror(4)
warning|warning(msg) / warning("off") / warning("on") / warning("query")|Print WARNING: msg, or switch warnings on or off.|warning("careful")
lastwarn|[msg,id] = lastwarn()|Message of the last warning.|warning("x"); disp(lastwarn())
execstr|execstr(s) / ierr = execstr(s,"errcatch"[,"n"])|Execute a string; with "errcatch" return the error number instead of stopping.|ierr = execstr("1+*","errcatch","n")
assert_checktrue|assert_checktrue(c)|Raise an error unless every element is true.|assert_checktrue(1<2)
assert_checkfalse|assert_checkfalse(c)|Raise an error if any element is true.|assert_checkfalse(1>2)
assert_checkequal|assert_checkequal(computed, expected)|Raise an error unless the values are identical.|assert_checkequal([1 2],[1 2])
assert_checkalmostequal|assert_checkalmostequal(c, e, reltol, abstol)|Compare with a relative/absolute tolerance (default sqrt(eps)).|assert_checkalmostequal(0.1+0.2, 0.3)
assert_checkerror|assert_checkerror(cmd, msg)|Check that evaluating cmd raises an error containing msg.|assert_checkerror("sqrt()", "Wrong number")`);
addNews('Step 72 – Scilab-style errors','Console errors now show !--error N with Scilab messages (Inconsistent addition., Invalid index., Undefined variable: x ...). New: error(msg,n), lasterror/lasterr/errclear/iserror, warning on/off, lastwarn, execstr(...,"errcatch"), assert_check* and wrong-argument-count errors. "a"+1 is now an error, as in Scilab.');
})();

