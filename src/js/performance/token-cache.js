/* ===== Step 113 (plan step 3/20): faster loops – token cache for every expression + direct path for plain "name = expr" statements ===== */
(function(){
const reFast=/^\s*([A-Za-z_]\w*)\s*=(?!=)\s*([\s\S]+?)\s*$/;
const rsSlow=runStatement;
let fast=0;
runStatement=function(s,sup){
  const m=reFast.exec(s);
  if(m&&m[1]!=='varargout'&&m[1]!=='varargin'){
    let pv=false;const vc=window.__VALUE_CALLS;
    if(vc&&vc.size){const rh=m[2].trim(),cm=rh.match(/^([A-Za-z_]\w*)\s*\(/);if(cm&&vc.has(cm[1])&&!scope.has(cm[1])&&!funcs.has(cm[1]))pv=wholeCall(rh);}
    let v;window.__vw=pv;try{v=evaluate(m[2]);}finally{window.__vw=false;}
    if(v===null)v=nlNoVal(m[2]);
    setVar(m[1],v);fast++;
    if(!sup)Hooks.emit(fmtVal(m[1],v));
    return;
  }
  return rsSlow(s,sup);
};
window.__tokCacheSize=()=>TOKC.size;
window.__fastStmts=()=>fast;
nlTest('step113','s=0; for i=1:200, s=s+i; end; disp(s)','20100');
nlTest('step113','k=0; while k<50, k=k+1; end; disp(k)','50');
nlTest('step113','x=3; y=evstr("x*2"); x=5; z=evstr("x*2"); disp(z)','10');
nlTest('step113','a=1; f=@(t) t+a; a=2; disp(f(0))','1.');
nlTest('step113','x=5','x  =');
nlTest('step113','s.a=1; s.b=2; disp(s.b)','2');
nlTest('step113','x=1; x+=4; disp(x)','5');
nlTest('step113','c={1,2}; c{2}=7; disp(c{2})','7');
nlTest('step113','t=tlist(["p","a"],4); t.a=9; disp(t.a)','9');
nlTest('step113','x="hi"; y=x+" there"; disp(y)','hi there');
addNews('Step 113 – Faster loops','Expressions are tokenized once and cached, and plain assignments skip the statement-wrapper chain: loops run noticeably faster.');
})();


