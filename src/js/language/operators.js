/* ===== Step 205 (round VIII, step 21): operator audit – != , a++ / a-- , true / false ===== */
(function(){
try{
const rs=runStatement;
runStatement=function(s,sup){
  const m=/^\s*([A-Za-z_]\w*)\s*(\+\+|--)\s*;?\s*$/.exec(s);
  if(m&&scope.has(m[1]))return rs(m[1]+' = '+m[1]+(m[2]==='++'?' + 1':' - 1'),sup);
  return rs(s,sup);};
const mkB=(a,v,nm)=>{const n=a.filter(x=>x&&x.d&&!isStr(x)).map(x=>x.d[0]);if(n.length>2)throw Error(nm+': usage '+nm+'() / '+nm+'(n) / '+nm+'(m, n)');
  const r=n.length?n[0]:1,c=n.length>1?n[1]:r;if(!(r>=0&&c>=0)||Math.floor(r)!==r||Math.floor(c)!==c)throw Error(nm+': the size must be a whole number of zero or more.');
  const o=M(r,c,new Array(r*c).fill(v));o.b=true;return o;};
F['true']=a=>mkB(a,1,'true');F['false']=a=>mkB(a,0,'false');
const t=(c,e)=>nlTest('3d-final-step21',c,e);
if(window.nlTest){
 t('disp(3!=4)','T');t('disp(3!=3)','F');t('a=[1 2 3]; disp(a!=2)','T');t('disp("a"!="b")','T');
 t('a=5; a++; disp(a)','6');t('a=5; a--; disp(a)','4');t('a=1; for i=1:3, a++; end; disp(a)','4');
 t('disp(true&&false)','F');t('disp(true||false)','T');t('disp(size(true(2,3)))','3');t('disp(all(false(1,3)==0))','T');
 t('try, true(1,2,3); catch, disp(lasterror()); end','usage');
 t('a=5; a+=2; a-=1; a*=3; disp(a)','18');
}
addHelp(`cat:Operators
notequal|a != b|Not equal, the same as a ~= b and a <> b.|disp(3 != 4)
incr|a++ / a--|Add or subtract one from an existing variable.|n=1; n++; disp(n)
true|true() / true(n) / true(m,n)|Boolean matrix of ones (true); false() gives zeros (false).|disp(true && false)
`);
addNews('Step 205 – round VIII 21/20: operator audit','New: != for not equal, a++ and a-- on variables, true() / false() (scalar or matrix). Audit of the 3-D value-returning calls found no further gaps.');
}catch(err){console.error('step205 operators',err);}
})();


