/* ===== Step 107 (plan step 3/20): data exchange – jsonEncode/jsonDecode, base64, readcsv/writecsv aliases, savematfile/loadmatfile/matfile_listvar ===== */
(function(){
const isSMx=v=>!!v&&v.ct==='cell'&&v.sm===true;
const nz=v=>v===null?NaN:v;
const rows2=(m,get)=>{const o=[];for(let i=0;i<m.r;i++){const q=[];for(let j=0;j<m.c;j++)q.push(get(i*m.c+j));o.push(q);}return o;};
const enc=(v,depth)=>{
  if(depth>50)throw Error('jsonEncode: data too deeply nested');
  if(v===null||v===undefined)return null;
  if(v.fn)throw Error('jsonEncode: function handles cannot be converted to JSON');
  if(isStr(v))return v.str;
  if(isSMx(v)){const g=i=>v.items[i].str;if(v.r*v.c===1)return g(0);return v.r===1?v.items.map(x=>x.str):rows2(v,g);}
  if(v.ct==='struct'){const o={};v.names.forEach((n,k)=>{o[n]=enc(v.items[k],depth+1);});return o;}
  if(v.ct==='cell'||v.ct==='list')return v.items.map(x=>enc(x,depth+1));
  if(!v.d)throw Error('jsonEncode: unsupported data type');
  const g=i=>{const x=v.d[i];return v.b?!!x:(isFinite(x)?x:null);};
  if(v.r*v.c===0)return [];if(v.r*v.c===1)return g(0);
  return v.r===1?v.d.map((_,i)=>g(i)):rows2(v,g);};
const mkList=items=>({ct:'list',r:1,c:1,items:items,names:null,d:[NaN]});
const dec=j=>{
  if(j===null)return M(0,0,[]);
  if(typeof j==='number')return S(j);
  if(typeof j==='boolean')return BOOL(j);
  if(typeof j==='string')return STR(j);
  if(Array.isArray(j)){
    if(!j.length)return M(0,0,[]);
    if(j.every(x=>typeof x==='number'||x===null)&&j.some(x=>x!==null))return M(1,j.length,j.map(nz));
    if(j.every(x=>typeof x==='boolean'))return M(1,j.length,j.map(x=>x?1:0),true);
    if(j.every(x=>typeof x==='string'))return {ct:'cell',sm:true,r:1,c:j.length,items:j.map(STR),names:null,d:[NaN]};
    if(j.every(x=>Array.isArray(x)&&x.length===j[0].length&&x.length>0&&x.every(y=>typeof y==='number'||y===null))){const r=j.length,c=j[0].length,d=[];j.forEach(row=>row.forEach(y=>d.push(nz(y))));return M(r,c,d);}
    return mkList(j.map(dec));}
  const names=Object.keys(j);return {ct:'struct',r:1,c:1,items:names.map(n=>dec(j[n])),names:names,d:[NaN]};};
F.jsonEncode=a=>{if(!a.length)throw Error('jsonEncode: jsonEncode(value)');let indent=0,file=null;
  a.slice(1).forEach(x=>{if(isStr(x)){if(x.str!=='indent')file=x.str;}else if(x&&x.d&&x.d.length)indent=Math.max(0,Math.min(10,x.d[0]));});
  const t=JSON.stringify(enc(a[0],0),null,indent||undefined);
  if(file){Hooks.fsPut(file,t+'\n');return M(0,0,[]);}return STR(t);};
F.jsonDecode=a=>{if(!a.length||!isStr(a[0]))throw Error('jsonDecode: a JSON string or file name is expected');let t=a[0].str;
  if(!/^\s*[\[{"]/.test(t)){const f=Hooks.fsGet(t);if(f!==null&&f!==undefined)t=String(f);else if(!/^\s*(-?[0-9]|true|false|null)/.test(t))throw Error('jsonDecode: cannot read file '+t);}
  let j;try{j=JSON.parse(t);}catch(e){throw Error('jsonDecode: invalid JSON: '+e.message);}return dec(j);};
F.toJSON=F.jsonEncode;F.fromJSON=F.jsonDecode;
// base64 on UTF-8 text
const b64e=s=>{const u=new TextEncoder().encode(s);let b='';u.forEach(c=>b+=String.fromCharCode(c));return btoa(b);};
const b64d=s=>{let b;try{b=atob(s.replace(/\s+/g,''));}catch(e){throw Error('base64decode: invalid base64 input');}const u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new TextDecoder().decode(u);};
F.base64encode=a=>{if(!a.length||!isStr(a[0]))throw Error('base64encode: a string is expected');return STR(b64e(a[0].str));};
F.base64decode=a=>{if(!a.length||!isStr(a[0]))throw Error('base64decode: a string is expected');return STR(b64d(a[0].str));};
// Matlab-style names for CSV
F.readcsv=a=>F.csvRead(a);F.writecsv=a=>F.csvWrite(a);F.readmatrix=a=>F.csvRead(a);F.writematrix=a=>F.csvWrite(a);
// MAT-style workspace files (NumLab Gamma text format, one file per workspace)
F.savematfile=a=>{if(!a.length||!isStr(a[0]))throw Error('savematfile: savematfile(file, "x", "y")');const names=a.slice(1).filter(isStr).map(x=>x.str).filter(s=>s[0]!=='-');
  Hooks.fsPut(a[0].str,wsSave(names));return null;};
F.loadmatfile=a=>{if(!a.length||!isStr(a[0]))throw Error('loadmatfile: loadmatfile(file)');const t=Hooks.fsGet(a[0].str);if(t===null||t===undefined)throw Error('loadmatfile: cannot open '+a[0].str);
  const want=a.slice(1).filter(isStr).map(x=>x.str).filter(s=>s[0]!=='-');let o;try{o=JSON.parse(t);}catch(e){throw Error('loadmatfile: not a NumLab Gamma workspace file');}
  if(!o||!o.vars)throw Error('loadmatfile: not a NumLab Gamma workspace file');
  want.forEach(n=>{if(!(n in o.vars))throw Error('loadmatfile: variable '+n+' not found in file');});
  Object.keys(o.vars).filter(n=>!want.length||want.includes(n)).forEach(n=>globalScope.set(n,desVal(o.vars[n])));return null;};
F.matfile_listvar=a=>{const t=Hooks.fsGet(a[0].str);if(t===null||t===undefined)throw Error('matfile_listvar: cannot open '+a[0].str);let o;try{o=JSON.parse(t);}catch(e){throw Error('matfile_listvar: not a NumLab Gamma workspace file');}
  const n=Object.keys(o.vars||{});return n.length?{ct:'cell',sm:true,r:n.length,c:1,items:n.map(STR),names:null,d:[NaN]}:M(0,0,[]);};
F.mat_load=F.loadmatfile;F.mat_save=F.savematfile;
['jsonEncode','jsonDecode','toJSON','fromJSON','base64encode','base64decode','readcsv','writecsv','readmatrix','writematrix','savematfile','loadmatfile','matfile_listvar','mat_load','mat_save'].forEach(n=>CPASS.add(n));
})();
addHelp(String.raw`cat:Data exchange (step 107)
jsonEncode/toJSON|jsonEncode(v,indent)|Converts numbers, strings, booleans, matrices, structs, lists and cells to JSON text. A file name as 2nd argument writes the file.|jsonEncode(struct("a",1,"b",[1 2 3]))
jsonDecode/fromJSON|jsonDecode(text)|Parses JSON text or a .json file: objects become structs, numeric arrays vectors/matrices, mixed arrays lists.|s=jsonDecode('{"a":[1,2,3]}'); disp(s.a)
base64encode|base64encode(s)|Base64 text of a string (UTF-8).|base64encode("hello")
base64decode|base64decode(t)|Original string from base64 text.|base64decode("aGVsbG8=")
readcsv/writecsv/readmatrix/writematrix|readcsv(file)|Matlab-style names for csvRead / csvWrite.|writecsv([1 2;3 4],"a.csv"); readcsv("a.csv")
savematfile/loadmatfile|savematfile(file,"x","y")|Saves or loads workspace variables (all, or the named ones). matfile_listvar lists the saved names.|x=1:3; savematfile("w.mat","x"); clear x; loadmatfile("w.mat")
`);
[['disp(jsonEncode([1 2 3]))','[1,2,3]'],['disp(jsonEncode([1 2;3 4]))','[[1,2],[3,4]]'],['disp(jsonEncode("hi"))','hi'],['disp(jsonEncode(%t))','true'],
 ['disp(jsonEncode(struct("a",1,"b","x")))','{"a":1,"b":"x"}'],['disp(jsonEncode(list(1,"a")))','[1,"a"]'],['disp(jsonEncode([1 %nan]))','[1,null]'],
 ['s=jsonDecode("{""a"":[1,2,3],""b"":""x""}"); disp(sum(s.a), s.b)','6'],['m=jsonDecode("[[1,2],[3,4]]"); disp(m(2,1))','3'],['disp(size(jsonDecode("[true,false]"),2))','2'],
 ['l=jsonDecode("[1,""a"",[1,2]]"); disp(typeof(l))','list'],['x=jsonDecode(jsonEncode(struct("k",[5 6]))); disp(x.k(2))','6'],
 ['jsonEncode([1 2],"t107.json"); disp(sum(jsonDecode("t107.json")))','3'],
 ['disp(base64encode("hello"))','aGVsbG8='],['disp(base64decode("aGVsbG8="))','hello'],['disp(base64decode(base64encode("héllo")))','héllo'],
 ['x=1:3; y="s"; savematfile("t107.mat","x","y"); clear x y; loadmatfile("t107.mat"); disp(sum(x), y)','6'],['disp(size(matfile_listvar("t107.mat"),1))','2'],
 ['clear x; loadmatfile("t107.mat","y"); disp(isdef("x"))','F'],['writecsv([1 2;3 4],"t107.csv"); disp(sum(readcsv("t107.csv")))','10'],
 ['try, jsonDecode("{bad"); catch, disp("err"); end','err'],['try, jsonEncode(sin); catch, disp("err"); end','err'],['try, base64decode("***"); catch, disp("err"); end','err'],
 ['try, loadmatfile("nofile.mat"); catch, disp("err"); end','err']].forEach(r=>nlTest('data107',r[0],r[1]));
addNews('Step 107 – Data exchange','jsonEncode/jsonDecode, base64encode/base64decode, readcsv/writecsv, savematfile/loadmatfile/matfile_listvar.');

