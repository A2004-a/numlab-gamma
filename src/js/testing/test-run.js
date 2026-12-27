/* ===== Step 71 (plan step 2/20): built-in regression test suite  test_run() ===== */
(function(){
const T=window.NLTests=[];
window.nlTest=function(group,code,expect){T.push({g:group,c:code,e:expect});};
/* macro tests compare the text without looking at the column spacing */
window.nlMatch=function(t,out){const n=s=>s.replace(/[ \t]+/g,' ').replace(/ ?\n ?/g,'\n').trim();return t.e===''||out.includes(t.e)||(/^(macros:|~)/.test(t.g)&&n(out).includes(n(t.e)));};
const t=(g,rows)=>rows.forEach(r=>nlTest(g,r[0],r[1]));
t('arith',[
 ['disp(2+3*4)','14'],['disp(2^10)','1024'],['disp(7/2)','3.5'],['disp(modulo(17,5))','2'],['disp(int(3.7))','3'],
 ['disp(floor(-2.5))','-3'],['disp(abs(-4))','4'],['disp(max([3 9 2]))','9'],['disp(min([3 9 2]))','2'],['disp(sum(1:100))','5050'],
 ['disp(prod(1:5))','120'],['disp(factorial(6))','720'],['disp(gcd(12,18))','6'],['disp(lcm(4,6))','12'],['disp(sqrt(144))','12']]);
t('matrix',[
 ['a=[1 2;3 4]; disp(a*a)','22'],['a=[1 2;3 4]; disp(a\')','3'],['disp(det([1 2;3 4]))','-2'],['disp(size(zeros(3,4)))','4'],
 ['disp(eye(2,2))','1'],['a=[4 -2;1 1]; disp(inv(a))','0.1666'],['disp(trace([1 2;3 4]))','5'],['disp(rank([1 2;2 4]))','1'],
 ['x=[1 2;3 4]\\[5;6]; disp(x)','-4'],['disp(numel(1:7))','7'],['disp(length([1 2 3 4]))','4'],['a=1:5; a(2)=10; disp(a)','10'],
 ['a=[1 2 3;4 5 6]; disp(a(2,:))','6'],['a=[1 2 3;4 5 6]; disp(a($,$))','6'],['disp(linspace(0,1,5))','0.25'],['disp(cumsum(1:4))','10'],
 ['disp(sort([3 1 2]))','3'],['disp(find([0 1 0 1]))','4'],['disp(repmat([1 2],2,2))','2'],['disp(kron([1 2],[1;1]))','2']]);
t('logic',[
 ['disp(3>2)','T'],['disp(and([1 1 0]))','F'],['disp(or([0 0 1]))','T'],['x=5; if x>3 then disp(1); else disp(0); end','1'],
 ['for i=1:3, s=i; end; disp(s)','3'],['k=0; while k<4, k=k+1; end; disp(k)','4'],['select 2, case 1, disp(10), case 2, disp(20), end','20'],
 ['disp(isequal([1 2],[1 2]))','T'],['disp(bitand(12,10))','8'],['disp(~%t)','F']]);
t('string',[
 ['disp(strcat(["a","b"]))','ab'],['disp(length("hello"))','5'],['disp(upper("abc"))','ABC'],['disp(strrep("aXb","X","-"))','a-b'],
 ['disp(part("hello",1:2))','he'],['disp(string(42))','42'],['disp(sprintf("%5.2f",%pi))','3.14'],['disp(strindex("abcb","b"))','2'],
 ['disp(evstr("1+2"))','3'],['disp(ascii("A"))','65'],['disp(strsplit("a,b",","))','b'],['disp(stripblanks("  x "))','x']]);
t('functions',[
 ['function y=sq(x), y=x^2, endfunction; disp(sq(7))','49'],['function [a,b]=two(), a=1; b=2; endfunction; [p,q]=two(); disp(q)','2'],
 ['f=list(1,"a"); disp(size(f))','2'],['s=struct("a",5); s.b=6; disp(s.a+s.b)','11'],['c={1,"x"}; disp(c{2})','x'],
 ['deff("y=g(x)","y=x+1"); disp(g(1))','2'],['disp(feval(2,"sqrt"))',''],['disp(exists("nosuchvar"))','0'],
 ['try, error("boom"); catch, disp("caught"); end','caught']]);
t('numeric',[
 ['disp(sin(%pi/2))','1'],['disp(exp(0))','1'],['disp(log(%e))','1'],['disp(real(3+4*%i))','3'],['disp(abs(3+4*%i))','5'],
 ['disp(roots(poly([2 3],"x","roots")))','2'],['p=poly([1 0 -1],"x","coeff"); disp(horner(p,3))','8'],['disp(round(2.5))','3'],
 ['disp(int8(120)+int8(20))','-116'],['disp(uint8(5)-uint8(10))','251'],['disp(mean([1 2 3 4]))','2.5'],['disp(median([5 1 3]))','3'],
 ['disp(stdev([1 2 3 4]))','1.29'],['disp(norm([3 4]))','5'],['disp(primes(20))','19'],['disp(isprime(13))','T']]);
t('output',[
 ['x=5','x  ='],['printf("%d-%s\\n",3,"ab")','3-ab'],['mprintf("%g\\n",1.5)','1.5'],['disp("hi")','hi']]);

function runAll(){
  const saved=new Map(scope),w=window.wr,res={pass:0,fail:0,list:[]};
  const ud=typeof userFuncs!=='undefined'?userFuncs:null;
  for(const x of T){
    let out='';window.wr=(s)=>{out+=s;};scope.clear();
    try{execText(x.c);}catch(e){out+='EXC '+(e&&e.message||e);}
    window.wr=w;
    const ok=nlMatch(x,out);
    if(ok)res.pass++;else{res.fail++;res.list.push({g:x.g,c:x.c,e:x.e,o:out.slice(0,120)});}
  }
  window.wr=w;scope.clear();saved.forEach((v,k)=>scope.set(k,v));
  return res;
}
window.nlTestRun=runAll;
F.test_run=()=>{
  const r=runAll();
  Hooks.emit(' test_run: '+r.pass+' passed, '+r.fail+' failed (of '+(r.pass+r.fail)+')');
  r.list.slice(0,20).forEach(f=>Hooks.emit('  FAIL ['+f.g+'] '+f.c+'\n      expected "'+f.e+'" got "'+f.o.replace(/\n/g,'⏎')+'"'));
  return {r:1,c:1,d:[r.fail===0?1:0],b:true};
};
MENUS['?'].push('-',['Run self-test','',()=>{execUI('test_run()',false,'');}]);
addHelp(`cat:Offline & backup
test_run|test_run()|Run NumLab Gamma's built-in regression tests and report failures. Returns %t when all pass.|test_run()`);
})();

