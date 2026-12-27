/* ===== Step 62: list and struct data types (list, struct, a.b access, L(i), getfield/setfield...) ===== */
(function(){
const isC=v=>!!v&&v.ct!==undefined;
const mkC=(ct,items,names)=>({ct:ct,items:items,names:names||null,r:1,c:1,d:[NaN]});
const nmOf=v=>{if(!isStr(v))throw Error('field name must be a string');return v.str;};
const setF=(c,n,val)=>{const o=mkC('struct',c.items.slice(),c.names.slice()),k=o.names.indexOf(n);if(k<0){o.names.push(n);o.items.push(val);}else o.items[k]=val;return o;};
const setPath=(c,p,val)=>{if(p.length===1)return setF(c,p[0],val);const k=c.names.indexOf(p[0]),ch=k>=0&&isC(c.items[k])&&c.items[k].ct==='struct'?c.items[k]:mkC('struct',[],[]);return setF(c,p[0],setPath(ch,p.slice(1),val));};
const getF=(c,n)=>{if(!isC(c)||c.ct!=='struct')throw Error('Invalid index: "'+n+'" is not a field (not a struct)');const k=c.names.indexOf(n);if(k<0)throw Error('Unknown field: '+n);return c.items[k];};
const inl=v=>{if(isC(v))return v.ct==='struct'?'<struct, '+v.items.length+' fields>':'<list, '+v.items.length+' items>';if(v.fn)return hdesc(v);if(isStr(v))return '"'+v.str+'"';if(!v.d.length)return '[]';if(isS(v))return v.b?(v.d[0]?'T':'F'):fmtNum(v.d[0]);return '['+v.d.slice(0,8).map(fmtNum).join(' ')+(v.d.length>8?' …':'')+'] ('+v.r+'x'+v.c+')';};
const cdisp=v=>v.ct==='struct'?(v.items.length?v.items.map((x,k)=>'  '+v.names[k]+': '+inl(x)).join('\n'):'  (struct with no fields)'):(v.items.length?v.items.map((x,k)=>'  ('+(k+1)+')\n'+(isC(x)?cdisp(x).replace(/^/gm,'  '):'    '+dispStr(x).replace(/\n/g,'\n    '))).join('\n'):'  list()');
const disp0=dispStr;dispStr=function(v){return isC(v)?cdisp(v):disp0(v);};
const fmt0=fmtVal;fmtVal=function(n,v){return isC(v)?' '+n+'  =\n\n'+cdisp(v)+'\n':fmt0(n,v);};
const vv0=varVal;varVal=function(v){return isC(v)?inl(v):vv0(v);};
const vt0=varType;varType=function(v){return isC(v)?(v.ct==='struct'?'struct':'list'):vt0(v);};
const ix0=indexM;indexM=function(m,args){
  if(!isC(m))return ix0(m,args);
  if(args.length!==1||args[0]==='all'||isStr(args[0]))throw Error('list/struct indexing: use a single numeric index');
  const i=args[0].d[0];if(!Number.isInteger(i)||i<1||i>m.items.length)throw Error('List element number '+i+' does not exist');
  return m.ct==='struct'?m:m.items[i-1];};
const sub=(x,old)=>{const w=a=>{if(a.length&&isC(a[0]))return null;return old(a);};return w;};
['size','length','typeof','isempty'].forEach(n=>{const o=F[n];F[n]=function(a){
  if(a.length&&isC(a[0])){const c=a[0];
    if(n==='size')return a[1]?S(1):S(c.items.length);
    if(n==='length')return S(c.ct==='struct'?1:c.items.length);
    if(n==='typeof')return STR(c.ct==='struct'?'st':'list');
    return BOOL(c.ct==='list'&&!c.items.length);}
  return o(a);};});
Object.assign(F,{
 list:a=>mkC('list',a.slice()),
 struct:a=>{if(a.length%2)throw Error('struct: arguments must be name, value pairs');let c=mkC('struct',[],[]);for(let k=0;k<a.length;k+=2)c=setF(c,nmOf(a[k]),a[k+1]);return c;},
 fieldnames:a=>{if(!isC(a[0])||a[0].ct!=='struct')throw Error('fieldnames: struct expected');return mkC('list',a[0].names.map(STR));},
 isfield:a=>BOOL(isC(a[0])&&a[0].ct==='struct'&&a[0].names.indexOf(nmOf(a[1]))>=0),
 isstruct:a=>BOOL(isC(a[0])&&a[0].ct==='struct'),
 islist:a=>BOOL(isC(a[0])&&a[0].ct==='list'),
 numfields:a=>S(isC(a[0])&&a[0].ct==='struct'?a[0].names.length:0),
 rmfield:a=>{const c=a[0],n=nmOf(a[1]),k=c.names.indexOf(n);if(k<0)throw Error('rmfield: no field '+n);const o=mkC('struct',c.items.slice(),c.names.slice());o.items.splice(k,1);o.names.splice(k,1);return o;},
 getfield:a=>{const f=a[0],c=a[1];if(isStr(f))return getF(c,f.str);const i=f.d[0];if(!isC(c)||i<1||i>c.items.length)throw Error('getfield: index out of range');return c.items[i-1];},
 setfield:a=>{const f=a[0],c=a[2];if(isStr(f))return setF(c,f.str,a[1]);const o=mkC(c.ct,c.items.slice(),c.names&&c.names.slice()),i=f.d[0];if(i<1||i>o.items.length+1)throw Error('setfield: index out of range');o.items[i-1]=a[1];return o;},
 lstcat:a=>mkC('list',[].concat(...a.map(x=>isC(x)?x.items:[x]))),
 __gf:a=>getF(a[0],nmOf(a[1])),
 __ix:a=>a[0].fn?callFn(a[0],a.slice(1)):indexM(a[0],a.slice(1)),
 deff:a=>{if(a.length<2||!isStr(a[0])||!isStr(a[1]))throw Error('deff: deff("y=f(x)", "y=x^2")');const body=a[1].str.split('\n').map(l=>/^\s*(if|for|while|select|switch|case|try|catch|else|elseif|end)\b/.test(l)||/[;,]\s*$/.test(l)||!l.trim()?l:l+';').join('\n');execText('function '+a[0].str.trim()+'\n'+body+'\nendfunction');return null;}
});
/* a.b.c on the right-hand side: rewrite to __gf(...) when a is a struct */
const xf=src=>{
  if(src.indexOf('.')<0)return src;
  let o='',i=0,q=null;
  while(i<src.length){const ch=src[i];
    if(q){o+=ch;if(ch===q){if(src[i+1]===q){o+=q;i+=2;continue;}q=null;}i++;continue;}
    if(ch==='"'||(ch==="'"&&!(i>0&&/[\w)\]'.]/.test(src[i-1])))){q=ch;o+=ch;i++;continue;}
    if(/[A-Za-z_]/.test(ch)&&!(i>0&&/[\w.%]/.test(src[i-1]))){
      const m=src.slice(i).match(/^[A-Za-z_]\w*(?:\.[A-Za-z_]\w*)+/);
      if(m){const parts=m[0].split('.'),v=scope.get(parts[0]);
        if(isC(v)&&!(src[i+m[0].length]==='('&&false)){
          let e=parts[0];for(let k=1;k<parts.length;k++)e='__gf('+e+',"'+parts[k]+'")';
          i+=m[0].length;
          if(src[i]==='('){let d=0,j=i;for(;j<src.length;j++){if(src[j]==='(')d++;else if(src[j]===')'){d--;if(!d)break;}}
            e='__ix('+e+','+src.slice(i+1,j)+')';i=j+1;}
          o+=e;continue;}}
      const w=src.slice(i).match(/^[A-Za-z_]\w*/)[0];o+=w;i+=w.length;continue;}
    o+=ch;i++;}
  return o;};
const ev0=evaluate;evaluate=function(s,c){return ev0(xf(s),c);};
const rs0=runStatement;
runStatement=function(s,sup){
  const t=s.trim();let m;
  if((m=t.match(/^([A-Za-z_]\w*)((?:\.[A-Za-z_]\w*)+)\s*=(?!=)\s*([\s\S]+)$/))){
    let rhs=evaluate(m[3]);if(rhs===null)rhs=nlNoVal(m[3]);
    const root=scope.get(m[1]);if(root&&!(isC(root)&&root.ct==='struct'))throw Error(m[1]+' is not a struct: cannot assign a field');
    const nv=setPath(root||mkC('struct',[],[]),m[2].slice(1).split('.'),rhs);setVar(m[1],nv);if(!sup)Hooks.emit(fmtVal(m[1],nv));return;}
  if((m=t.match(/^([A-Za-z_]\w*)\(([^=]*?)\)\s*=(?!=)\s*([\s\S]+)$/))&&scope.has(m[1])&&isC(scope.get(m[1]))&&scope.get(m[1]).ct==='list'){
    const L=scope.get(m[1]);let rhs=evaluate(m[3]);if(rhs===null)rhs=nlNoVal(m[3]);
    const iv=ev0(m[2],{m:{d:L.items,r:1,c:L.items.length},k:0,n:1});
    if(!iv||isStr(iv)||!isS(iv)||!Number.isInteger(iv.d[0])||iv.d[0]<1||iv.d[0]>L.items.length+1)throw Error('List index must be 1 to '+(L.items.length+1)+' (append at the end)');
    const nv=mkC('list',L.items.slice());nv.items[iv.d[0]-1]=rhs;setVar(m[1],nv);if(!sup)Hooks.emit(fmtVal(m[1],nv));return;}
  return rs0(s,sup);};
})();
addDemo('demo_step62_structs.sce',String.raw`// Step 62: struct and list data types
s = struct("name", "Ada", "age", 36);
s.city = "London";
s.scores = [90 85 77];
disp(s.name + " lives in " + s.city);
printf("mean score = %g\n", mean(s.scores));
disp(isfield(s, "age"));
s = rmfield(s, "age");
L = list(1, "two", [3 4 5]);
L($+1) = %pi;
disp(length(L));
disp(L(3));
disp(typeof(L));
p.pos.x = 1; p.pos.y = 2;
disp(p.pos.y);
`);
addNews('Step 62 – Struct & list types','list(), struct(), s.field read/write (nested too), L(i), L($+1)=x, getfield/setfield/rmfield/isfield/fieldnames/numfields/lstcat, typeof, Variable Browser support. deff bodies no longer echo. See demo_step62_structs.sce.');

