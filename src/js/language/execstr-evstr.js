/* ---- Step 29 ---- */
Object.assign(F,{
 execstr:a=>{if(!a[0]||!isStr(a[0]))throw Error('execstr: string expected');execText(a[0].str);return null;},
 evstr:a=>{if(a[0]&&a[0].sm){const v=a[0].items.map(x=>F.evstr([x]));return vcat(Array.from({length:a[0].r},(_,i)=>hcat(v.slice(i*a[0].c,(i+1)*a[0].c))));}
  if(!a[0]||!isStr(a[0]))throw Error('evstr: string expected');const k='__evstr__';execText(k+' = '+a[0].str+';');const v=scope.get(k);scope.delete(k);return v;},
 deff:a=>{if(a.length<2||!isStr(a[0])||!isStr(a[1]))throw Error('deff: deff("y=f(x)", "y=x^2")');const sig=a[0].str.trim(),out=sig.match(/^\s*\[?\s*([\w\s,]+?)\s*\]?\s*=/);execText('function '+sig+'\n'+a[1].str+'\nendfunction');return null;}
});
F.eval=F.evstr;
