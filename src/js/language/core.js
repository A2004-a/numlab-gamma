/* ===== Step 63: language core (varargin/varargout, +=  -=  *=  /=, f(x)(i), argn, lasterror, feval, error context, Scilab startup stubs) ===== */
(function(){
const mkL=items=>({ct:'list',items:items,names:null,r:1,c:1,d:[NaN]});
const isL=v=>!!v&&v.ct==='list';

/* 1. varargin / varargout ------------------------------------------------ */
callUser=function(name,args,nargout){
  const f=funcs.get(name),saved=scope;
  const hasVa=f.params.length>0&&f.params[f.params.length-1]==='varargin';
  const nfix=f.params.length-(hasVa?1:0);
  try{
    if(++callDepth>(window.nlDepth?window.nlDepth.max:150))throw Error('Recursion too deep in function '+name);
    if(!hasVa&&args.length>f.params.length)throw Error('Wrong number of input arguments in '+name+': at most '+f.params.length+' expected, '+args.length+' given');
    scope=new FScope(saved);
    scope.set('nargin',S(args.length));scope.set('nargout',S(nargout));
    for(let k=0;k<nfix;k++)if(args[k]!==undefined)scope.set(f.params[k],args[k]);
    if(hasVa)scope.set('varargin',mkL(args.slice(nfix)));
    try{execNodes(f.body);}catch(e){if(e!==RET)throw e;}
    const want=Math.max(nargout,1),res=[];
    for(const o of f.outs){
      if(res.length>=want)break;
      if(o==='varargout'){
        if(scope.has('varargout')){const v=scope.get('varargout');
          for(const it of (isL(v)?v.items:[v])){if(res.length>=want)break;res.push(it);}}
      }else{
        if(!ownHas(scope,o))throw Error('Undefined variable: '+o+' (output of '+name+')');
        res.push(scope.get(o));
      }
    }
    return res;
  }catch(e){
    if(e&&typeof e==='object'&&e!==RET&&e!==BRK&&e!==CONT&&!e.infn)e.infn=name;
    throw e;
  }finally{scope=saved;callDepth--;}
};

/* 2. compound assignment, varargout(i)=x --------------------------------- */
const rs1=runStatement;
runStatement=function(s,sup){
  const t=s.trim();let m;
  if((m=t.match(/^([A-Za-z_]\w*)\s*(\+|-|\*|\/|\^)=(?!=)\s*([\s\S]+)$/))){
    return rs1(m[1]+' = '+m[1]+' '+m[2]+' ('+m[3]+')',sup);
  }
  if((m=t.match(/^([A-Za-z_]\w*\([^=]*\))\s*(\+|-|\*|\/|\^)=(?!=)\s*([\s\S]+)$/))){
    return rs1(m[1]+' = '+m[1]+' '+m[2]+' ('+m[3]+')',sup);
  }
  if((m=t.match(/^varargout\(\s*([^=]+?)\s*\)\s*=(?!=)\s*([\s\S]+)$/))){
    let rhs=evaluate(m[2]);if(rhs===null)rhs=nlNoVal(m[2]);
    const cur=scope.get('varargout'),items=isL(cur)?cur.items.slice():[];
    const iv=evaluate(m[1]);
    if(!iv||isStr(iv)||!Number.isInteger(iv.d[0])||iv.d[0]<1||iv.d[0]>items.length+1)throw Error('varargout index must be 1 to '+(items.length+1));
    items[iv.d[0]-1]=rhs;scope.set('varargout',mkL(items));return;
  }
  return rs1(s,sup);
};

/* 3. chained call/index: f(x)(2), size(A)(1), getdate()(1) ---------------- */
function chainRw(src){
  if(src.indexOf(')(')<0)return src;
  for(let guard=0;guard<60;guard++){
    let q=null,j=-1;
    for(let i=0;i<src.length-1;i++){
      const ch=src[i];
      if(q){if(ch===q){if(src[i+1]===q)i++;else q=null;}continue;}
      if(ch==='"'||(ch==="'"&&!(i>0&&/[\w)\]'.]/.test(src[i-1])))){q=ch;continue;}
      if(ch===')'&&src[i+1]==='('){j=i;break;}
    }
    if(j<0)break;
    let d=0,a=-1;
    for(let i=j;i>=0;i--){const ch=src[i];if(ch===')')d++;else if(ch==='('){d--;if(d===0){a=i;break;}}}
    if(a<0)break;
    let b=a;while(b>0&&/[\w%.]/.test(src[b-1]))b--;
    let d2=0,e=-1;
    for(let i=j+1;i<src.length;i++){const ch=src[i];if(ch==='(')d2++;else if(ch===')'){d2--;if(d2===0){e=i;break;}}}
    if(e<0)break;
    src=src.slice(0,b)+'__ix('+src.slice(b,j+1)+','+src.slice(j+2,e)+')'+src.slice(e+1);
  }
  return src;
}
const ev1=evaluate;evaluate=function(s,c){return ev1(chainRw(s),c);};

/* 4. argn, lasterror, feval, error context ------------------------------- */
const nz=n=>scope.has(n)?scope.get(n):S(0);
Object.assign(F,{
  argn:a=>{if(!a.length)return nz('nargin');const k=a[0].d[0];return k===2?nz('nargin'):nz('nargout');},
  lasterror:()=>STR(lastErr),
  feval:a=>{
    let x=a[0],fn=a[1];
    if(a.length===1){fn=a[0];x=null;}
    else if((x.fn||isStr(x))&&!(fn.fn||isStr(fn))){const t=x;x=fn;fn=t;}
    const h=fn.fn?fn:{r:1,c:1,d:[NaN],fn:true,name:fn.str};
    return callFn(h,x===null?[]:[x].concat(a.slice(2)));
  },
  getenv:a=>STR(a.length>1&&isStr(a[1])?a[1].str:''),
  funcprot:()=>null, mode:a=>a.length?null:S(0), lines:a=>a.length?null:M(1,2,[0,80]),
  ieee:a=>a.length?null:S(0), stacksize:()=>null, beep:()=>null, pause:()=>null,
  getos:()=>STR('Browser'), isglobal:a=>BOOL(0), clearglobal:()=>null
});
FM.argn=(a,n)=>[nz('nargout'),nz('nargin')].slice(0,Math.max(n,1));
const re0=reportError;
reportError=function(e,isScript,name){
  if(e&&e.infn&&typeof e.message==='string'&&e.message.indexOf('(in function ')<0)e.message+=' (in function '+e.infn+')';
  return re0(e,isScript,name);
};
})();
addDemo('demo_step63_language.sce',String.raw`// Step 63: language core
// varargin / varargout
function varargout = stats(varargin)
  n = length(varargin);
  varargout(1) = n;
  if nargout > 1 then varargout(2) = sum(varargin(1)); end
endfunction
[count, total] = stats([1 2 3], "x");
printf("args=%d  sum of first=%g\n", count, total);

// compound assignment
x = 10; x += 5; x *= 2; x -= 6; x /= 4;
disp(x);
v = [1 2 3]; v(2) += 40; disp(v);

// chained indexing on call results
disp(size(ones(3,4))(2));
disp(linspace(0,1,5)(3));

// feval, argn, lasterror
disp(feval(%pi, "sin"));
function r = demo(a, b), r = argn(1); endfunction
disp(demo(1, 2));
try, error("custom failure"), catch, disp(lasterror()), end
`);
addNews('Step 63 – Language core','varargin/varargout, += -= *= /= operators, chained f(x)(i) indexing, argn, lasterror, feval(x,"name"), errors now name the function they came from, and common Scilab startup commands (funcprot, mode, lines, ieee…) are accepted. See demo_step63_language.sce.');

