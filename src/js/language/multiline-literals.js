/* ===== Step 149 (plan step 1/20): audit fixes – multi-line [ ] and { } literals, '..' continuation, boolean arrays keep type on b(i)=%t, arg, subspace, besselh, setxor, issubset, isfinite ===== */
try{(function(){
/* boolean arrays stay boolean when a boolean is stored into them (or into a new variable) */
const oAI149=assignIndex;
assignIndex=function(name,argStr,rhsStr,sup){
  const base=ownHas(scope,name)?scope.get(name):undefined;
  if(base&&!base.b&&!(base.d&&base.r===0&&base.c===0&&base.ct===undefined&&!base.it&&!base.sp)){return oAI149(name,argStr,rhsStr,sup);}
  if(base&&(isStr(base)||!base.d||base.fn))return oAI149(name,argStr,rhsStr,sup);
  let rhs;try{rhs=evaluate(rhsStr);}catch(e){throw e;}
  scope.set('__rhs149__',rhs);
  try{oAI149(name,argStr,'__rhs149__',true);}finally{scope.delete('__rhs149__');}
  const res=scope.get(name);
  if(rhs&&rhs.b&&res&&res!==rhs&&res.d&&!isStr(res)&&!res.fn&&!res.dims)res.b=true;
  else if(res&&res.b&&rhs&&!rhs.b&&res!==base)delete res.b;
  if(!sup)Hooks.emit(fmtVal(name,scope.get(name)));
};
/* atan(y,x) is the four-quadrant arctangent (the second argument was ignored) */
{const oAt=F.atan,a2=F.atan2;if(typeof oAt==='function'&&typeof a2==='function')F.atan=a=>a.length>=2?a2(a):oAt(a);}
const src=`
function y=arg(z), y=atan(imag(z),real(z)); endfunction
function y=isfinite(x), y=~(isinf(x)|isnan(x)); endfunction
function y=issubset(a,b), y=isempty(setdiff(a,b)); endfunction
function y=setxor(a,b), y=union(setdiff(a,b),setdiff(b,a)); endfunction
function th=subspace(A,B)
  A=orth(A); B=orth(B);
  if size(A,2)<size(B,2) then T=A; A=B; B=T; end
  B=B-A*(A'*B); th=asin(min(1,norm(B)));
endfunction
function h=besselh(nu,k,z)
  if argn(2)==2 then z=k; k=1; end
  if k==1 then h=besselj(nu,z)+%i*bessely(nu,z); else h=besselj(nu,z)-%i*bessely(nu,z); end
endfunction
`;
const saved=scope;try{execText(src);}finally{scope=saved;}
nlTest('step149','y=[1,2\n3,4]; disp(size(y))','2.   2.');
nlTest('step149','y=[1 2;\n 3 4]; disp(y(2,1))','3.');
nlTest('step149','y=[1 2 ..\n 3 4]; disp(size(y))','1.   4.');
nlTest('step149','c={1,"a"\n2,"b"}; disp(size(c))','2.   2.');
nlTest('step149','a=[1 2 3\n 4 5 6\n 7 8 9]; disp(a(3,3))','9.');
nlTest('step149','x=[1 2 ...\n 3]; disp(x)','1.   2.   3.');
nlTest('step149','b=%t; b(3)=%t; disp(typeof(b))','boolean');
nlTest('step149','b=[%t %f]; b($+1)=%t; disp(typeof(b))','boolean');
nlTest('step149','b=[%t %f]; b(2)=5; disp(typeof(b))','constant');
nlTest('step149','disp(atan(1,0))','1.5707963');
nlTest('step149','disp(atan(0,-1))','3.1415927');
nlTest('step149','disp(arg(%i))','1.5707963');
nlTest('step149','disp(isfinite([1 %inf %nan]))','T  F  F');
nlTest('step149','disp(setxor([1 2 3],[2 3 4]))','1.   4.');
nlTest('step149','disp(subspace([1;0],[0;1]))','1.5707963');
addHelp(`cat:Audit additions (step 149)
arg|arg(z)|Argument (phase angle) of a complex number, element-wise.|arg(1+%i)
isfinite|isfinite(x)|%t where x is neither Inf nor NaN.|isfinite([1 %inf %nan])
issubset|issubset(a,b)|%t when every element of a is in b.|issubset([1 2],[1 2 3])
setxor|setxor(a,b)|Elements in exactly one of a and b, sorted.|setxor([1 2 3],[2 3 4])
subspace|th=subspace(A,B)|Angle between the subspaces spanned by the columns of A and B.|subspace([1;0],[0;1])
besselh|besselh(nu,[k,]z)|Bessel function of the third kind (Hankel), k=1 or 2.|besselh(0,1)`);
addNews('Step 149 – Audit fixes','Matrices and cells can now span several lines inside [ ] and { } (a newline is a row break), ".." continues a line, b(i)=%t keeps boolean arrays boolean, and atan(y,x) is now the true four-quadrant arctangent.');
})();}catch(e){console.error('step 149 failed',e);}
