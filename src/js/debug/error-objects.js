/* ===== Step 158 (plan step 2/20, debugging round): error objects – identifiers error("a:b","fmt",..), real call stack in err.stack, err.line relative to the function, NumLab:* ids for engine errors, rethrow / MException / throw / getReport / lasterrid ===== */
try{(function(){
const IDRE=/^[A-Za-z]\w*(:\w+)+$/;
const IDS={4:'NumLab:undefined',21:'NumLab:index',8:'NumLab:dimension',9:'NumLab:dimension',10:'NumLab:dimension',5:'NumLab:dimension',15:'NumLab:dimension',19:'NumLab:singular',20:'NumLab:squareMatrix',26:'NumLab:recursion',29:'NumLab:notPositiveDefinite',44:'NumLab:argType',58:'NumLab:nargs',77:'NumLab:nargs',59:'NumLab:nargout',2:'NumLab:syntax',144:'NumLab:operand'};
const relLn=(name,ln)=>{const f=funcs.get(name);return f&&f.ln&&ln?ln-f.ln+1:ln||0;};
const stkLines=stk=>(stk||[]).slice().reverse().map(f=>'at line '+(f.line?relLn(f.name,f.line):'?')+' of function '+f.name);
window.__errEo=function(e,q){
  const stk=e&&e.stk||[],top=stk[stk.length-1];
  const id=(e&&e.id)!==undefined?e.id:(IDS[q.n]||'');
  return{message:q.msg,identifier:id,number:q.n,line:top&&top.line?relLn(top.name,top.line):((e&&e.ln)||0),func:top?top.name:'',stack:stkLines(stk),_stk:stk,_ln:(e&&e.ln)||0};
};
/* error("pkg:id","fmt",args...) : first argument is an identifier only when a format string follows it */
const oErr=F.error;
const asErr=(o)=>{const e=Error(o.message);e.id=o.identifier;e.sci=o.number;if(o._stk)e.stk=o._stk;if(o._ln)e.ln=o._ln;return e;};
F.error=a=>{
  if(a.length&&a[0]&&a[0].eo)throw asErr(a[0].eo);
  if(a.length>=2&&isStr(a[0])&&isStr(a[1])&&IDRE.test(a[0].str)){
    let err;try{oErr(a.slice(1));}catch(x){err=x;}
    if(err){err.id=a[0].str;throw err;}
  }
  return oErr(a);
};
F.rethrow=F.throw=a=>{
  const v=a[0];if(v&&v.eo)throw asErr(v.eo);
  if(v&&!isStr(v))throw Error('rethrow: Wrong type for input argument #1: error object expected.');
  throw Error(v&&v.str||'rethrow');
};
F.MException=a=>{
  if(a.length<2||!isStr(a[0])||!isStr(a[1]))throw Error('MException: Wrong type for input arguments: MException(id, format, ...) expected.');
  const m=F.sprintf?F.sprintf(a.slice(1)):a[1];const msg=m&&m.str!==undefined?m.str:a[1].str;
  const v=STR(msg);v.eo={message:msg,identifier:a[0].str,number:10000,line:0,func:'',stack:[],_stk:[],_ln:0};return v;};
F.getReport=a=>{const o=a[0]&&a[0].eo;if(!o)throw Error('getReport: Wrong type for input argument #1: error object expected.');
  return STR('error: '+o.message+(o.identifier?'  ['+o.identifier+']':'')+(o.stack.length?'\n  '+o.stack.join('\n  ')+'\n  at top level':''));};
F.lasterrid=()=>STR(window.__lastEo?window.__lastEo.identifier:'');
F.lasterrstack=()=>STR(window.__lastEo?window.__lastEo.stack.join('\n'):'');
const oCl=F.errclear;F.errclear=a=>{window.__lastEo=null;return oCl?oCl(a):null;};
/* the object also answers to err.cause-less helpers: iserror-style tests by identifier */
F.iserrid=a=>BOOL(!!window.__lastEo&&window.__lastEo.identifier===(a[0]&&a[0].str));
const t=(c,e)=>nlTest('err158',c,e);
t('try, error("m:id","hello %s","w"); catch e, disp(e.identifier); disp(e.message); end','hello w');
t('try, error("m:id","hello %s","w"); catch e, disp(e.identifier); end','m:id');
t('try, error("just text: not an id"); catch e, disp(e.message); end','just text: not an id');
t('try, error("pkg:sub:id","v=%d",7); catch e, disp(e.message); end','v=7');
t('function r=h(n), error("deep:fail","fail %d",n); endfunction; function r=g(n), r=h(n); endfunction; try, g(3); catch e, disp(e.stack); end','of function h');
t('function r=h(n), error("deep:fail","fail %d",n); endfunction; function r=g(n), r=h(n); endfunction; try, g(3); catch e, disp(e.stack); end','of function g');
t('function r=h(n)\n  x=1;\n  error("late");\nendfunction\ntry, h(1); catch e, disp(e.line); disp(e.func); end','3.');
t('try, x=[1 2 3]; y=x(9); catch e, disp(e.identifier); end','NumLab:index');
t('try, undefined_thing+1; catch e, disp(e.identifier); end','NumLab:undefined');
t('try, [1 2 3]*[4 5 6]; catch e, disp(e.identifier); end','NumLab:dimension');
t('try, try, error("in:ner","inner"); catch e, rethrow(e); end; catch err9, disp(err9.identifier); disp(err9.message); end','inner');
t('try, try, error("in:ner","inner"); catch e, rethrow(e); end; catch err9, disp(err9.identifier); end','in:ner');
t('try, error("o:k","ok"); catch e, end; disp(lasterrid())','o:k');
t('ME=MException("a:b","val %d",5); try, throw(ME); catch err8, disp(err8.identifier); disp(err8.message); end','val 5');
t('try, error("r:p","report me"); catch e, s=getReport(e); disp(s); end','report me');
t('try, error("z"); catch e, disp(size(e.stack)); end','1.');
addHelp(`cat:Error handling (step 158)\nerror id|error(\"pkg:id\",\"fmt\",...)|Raise an error with an identifier; catch it as e.identifier / e.message.|try, error(\"my:id\",\"x=%d\",3); catch e, disp(e.identifier), end\nrethrow|rethrow(e)|Raise a caught error again, keeping identifier, message and call stack.|try, error(\"a:b\",\"x\"); catch e, rethrow(e); end\nMException|ME = MException(id, fmt, ...)|Build an error object; raise it with throw(ME) or error(ME).|ME=MException(\"a:b\",\"oops\")\nthrow|throw(ME)|Raise an error object.|throw(MException(\"a:b\",\"oops\"))\ngetReport|s = getReport(e)|Readable text with message, identifier and call stack.|try, error("a:b","x"); catch e, disp(getReport(e)); end\nlasterrid|id = lasterrid()|Identifier of the last caught error.|lasterrid()\ne.stack|e.stack|Call stack at the point of the error, innermost first (at line N of function f).|try, error("a:b","x"); catch e, disp(e.stack); end`);
addNews('Step 158 – Error objects','error("pkg:id","fmt",..) now keeps the identifier (before, the message was lost); e.stack holds the real call stack, e.line is relative to the function, engine errors carry NumLab:* ids; new rethrow, throw, MException, getReport, lasterrid.');
})();}catch(e){console.error('step 158 failed',e);}


