/* ===== Step 79 (plan step 10/20): file I/O – mopen/mclose/mgetl/mputl/mfprintf/mfscanf/mget/mput, csv, file-system functions ===== */
(function(){
const isSMv=v=>!!v&&v.ct==='cell'&&v.sm===true;
const mkSMv=(r,c,items)=>({ct:'cell',sm:true,r:r,c:c,items:items,names:null,d:[NaN]});
const E0=()=>M(0,0,[]),colS=arr=>arr.length?mkSMv(arr.length,1,arr.map(STR)):E0();
const strsOf=v=>isSMv(v)?v.items.map(x=>x.str):[toS(v)];
const empty=v=>v===undefined||(!isStr(v)&&!isSMv(v)&&v.d&&v.r*v.c===0);
const norm=p=>String(p).replace(/\\/g,'/').replace(/^\.\//,'').replace(/\/{2,}/g,'/');
const isD=p=>{p=norm(p).replace(/\/$/,'');return p===''||Object.keys(files).some(n=>n.startsWith(p+'/'));};
const isKeep=n=>/(^|\/)\.keep$/.test(n);
/* ---- file descriptors (write-through to the virtual file system) ---- */
const FD=new Map(),dirty=new Set();let sched=false;
const flush=()=>{dirty.forEach(id=>{const o=FD.get(id);if(o&&o.dirty){o.dirty=false;Hooks.fsPut(o.name,o.buf);}});dirty.clear();};
const origGet=Hooks.fsGet;Hooks.fsGet=n=>{if(dirty.size)flush();return origGet(n);};
Hooks.fsDel=n=>{if(dirty.size)flush();const k=(n in files)?n:norm(n);if(!(k in files))return false;FD.forEach(o=>{if(o.name===k)o.dirty=false;});delete files[k];saveFS();renderFiles();return true;};
window.nlFd=id=>{if(dirty.size)flush();const o=FD.get(id);return o?o.name:null;};window.nlFds=()=>{if(dirty.size)flush();return[...FD.values()];};
const mark=o=>{o.dirty=true;dirty.add(o.id);if(!sched){sched=true;queueMicrotask(()=>{sched=false;flush();});}};
const openF=(name,mode)=>{
  name=norm(name);mode=(mode||'r').replace(/[bt]/g,'');
  if(!/^[rwa]\+?$/.test(mode))throw Error('mopen: Invalid mode "'+mode+'".');
  if(dirty.size)flush();
  const has=name in files;if(mode[0]==='r'&&!has)return null;
  let id=3;while(FD.has(id))id++;
  const o={id:id,name:name,buf:mode[0]==='w'?'':(has?String(files[name]):''),pos:0,w:mode[0]!=='r'||mode.includes('+'),r:mode[0]==='r'||mode.includes('+'),ap:mode[0]==='a',eof:false,dirty:false};
  FD.set(id,o);if(mode[0]==='w')mark(o);return id;
};
const fdOf=(v,nm)=>{if(!v||isStr(v)||v.d===undefined)throw Error(nm+': Wrong type for input argument: file descriptor expected.');const o=FD.get(v.d[0]);if(!o)throw Error(nm+': Invalid file descriptor: '+v.d[0]+'.');return o;};
const putS=(o,s,nm)=>{if(!o.w)throw Error(nm+': file not opened for writing.');if(o.ap)o.pos=o.buf.length;o.buf=o.buf.slice(0,o.pos)+s+o.buf.slice(o.pos+s.length);o.pos+=s.length;mark(o);};
const getLine=o=>{if(o.pos>=o.buf.length){o.eof=true;return null;}let i=o.buf.indexOf('\n',o.pos);if(i<0)i=o.buf.length;const l=o.buf.slice(o.pos,i).replace(/\r$/,'');o.pos=Math.min(o.buf.length,i+1);if(o.pos>=o.buf.length)o.eof=o.buf.slice(-1)!=='\n'||true;return l;};
F.mopen=a=>{const id=openF(toS(a[0]),a[1]?toS(a[1]):'r');if(id===null)throw Error('mopen: Cannot open file '+toS(a[0])+'.');return S(id);};
FM.mopen=a=>{const id=openF(toS(a[0]),a[1]?toS(a[1]):'r');return id===null?[S(-1),S(2)]:[S(id),S(0)];};
F.mclose=a=>{
  if(!a.length||(isStr(a[0])&&a[0].str==='all')){flush();const n=FD.size;FD.clear();return S(n?0:0);}
  const o=fdOf(a[0],'mclose');flush();FD.delete(o.id);return S(0);};
F.mclearerr=()=>null;F.mfflush=()=>{flush();return null;};
const linesOf=(txt)=>{const l=txt.split(/\r?\n/);if(l.length&&l[l.length-1]==='')l.pop();return l;};
F.mgetl=a=>{
  const n=a[1]&&!isStr(a[1])?a[1].d[0]:-1;
  if(isStr(a[0])){const nm=norm(a[0].str);const t=Hooks.fsGet(nm);if(t===null||t===undefined||!(nm in files))throw Error('mgetl: Cannot open file '+a[0].str+'.');const l=linesOf(String(t));return colS(n<0?l:l.slice(0,n));}
  const o=fdOf(a[0],'mgetl'),out=[];while(n<0||out.length<n){const l=getLine(o);if(l===null)break;out.push(l);}return colS(out);};
F.mputl=a=>{
  if(a.length<2)throw Error('mputl: Wrong number of input arguments: 2 expected.');
  if(a[0].d&&!isStr(a[0])&&!isSMv(a[0])&&a[0].r*a[0].c>0)throw Error('mputl: Wrong type for input argument #1: string expected.');
  const txt=strsOf(a[0]).join('\n')+'\n';
  if(isStr(a[1])){Hooks.fsPut(norm(a[1].str),txt);return null;}
  putS(fdOf(a[1],'mputl'),txt,'mputl');return null;};
const out6=(fd)=>fd===6||fd===0||fd===1||fd===2;
F.mfprintf=a=>{
  if(a.length<2||!isStr(a[1]))throw Error('mfprintf: Wrong type for input argument #2: string expected.');
  const s=window.nlRows&&a.length>2?window.nlRows(a.slice(2)).map(r=>sprintfJS(a[1].str,r)).join(''):sprintfJS(a[1].str,a.slice(2));if(!isStr(a[0])&&a[0].d.length===1&&out6(a[0].d[0])){Hooks.write(s);return null;}
  putS(fdOf(a[0],'mfprintf'),s,'mfprintf');return null;};
const oldFp=F.fprintf;
F.fprintf=a=>{if(a.length>1&&!isStr(a[0])&&a[0].d&&a[0].d.length===1&&isStr(a[1])&&(FD.has(a[0].d[0])||out6(a[0].d[0])))return F.mfprintf(a);return oldFp(a);};
F.mputstr=a=>{putS(fdOf(a[1],'mputstr'),toS(a[0]),'mputstr');return null;};
F.mgetstr=a=>{const o=fdOf(a[1],'mgetstr'),n=a[0].d[0];const s=o.buf.slice(o.pos,o.pos+n);o.pos+=s.length;if(o.pos>=o.buf.length)o.eof=true;return STR(s);};
F.meof=a=>S(fdOf(a[0],'meof').eof?1:0);
F.mtell=a=>S(fdOf(a[0],'mtell').pos);
F.mseek=a=>{const o=fdOf(a[1],'mseek'),fl=a[2]?toS(a[2]):'set',off=a[0].d[0];
  o.pos=Math.max(0,fl==='cur'?o.pos+off:fl==='end'?o.buf.length+off:off);o.eof=false;return S(0);};
const TY={c:1,uc:1,s:2,us:2,i:4,ui:4,l:8,ul:8,d:8,f:4};
const tyOf=(t,nm)=>{let e='l',b=t;if(!TY[b]&&b.length>1&&'lb'.includes(b.slice(-1))&&TY[b.slice(0,-1)]){e=b.slice(-1);b=b.slice(0,-1);}if(!TY[b])throw Error(nm+': unknown type "'+t+'".');return{t:b,n:TY[b],le:e==='l'};};
const rd=(dv,t,le)=>{switch(t){case'c':return dv.getInt8(0);case'uc':return dv.getUint8(0);case's':return dv.getInt16(0,le);case'us':return dv.getUint16(0,le);case'i':return dv.getInt32(0,le);case'ui':return dv.getUint32(0,le);case'l':return Number(dv.getBigInt64(0,le));case'ul':return Number(dv.getBigUint64(0,le));case'd':return dv.getFloat64(0,le);default:return dv.getFloat32(0,le);}};
const wr=(dv,t,le,v)=>{switch(t){case'c':dv.setInt8(0,v);break;case'uc':dv.setUint8(0,v);break;case's':dv.setInt16(0,v,le);break;case'us':dv.setUint16(0,v,le);break;case'i':dv.setInt32(0,v,le);break;case'ui':dv.setUint32(0,v,le);break;case'l':dv.setBigInt64(0,BigInt(Math.round(v)),le);break;case'ul':dv.setBigUint64(0,BigInt(Math.round(v)),le);break;case'd':dv.setFloat64(0,v,le);break;default:dv.setFloat32(0,v,le);}};
F.mget=F.mgeti=a=>{
  const n=a[0].d[0],ty=tyOf(a[1]?toS(a[1]):'l','mget'),o=fdOf(a[2]||a[a.length-1],'mget'),v=[],dv=new DataView(new ArrayBuffer(8));
  for(let k=0;k<n;k++){if(o.pos+ty.n>o.buf.length){o.eof=true;break;}for(let b=0;b<ty.n;b++)dv.setUint8(b,o.buf.charCodeAt(o.pos+b)&255);o.pos+=ty.n;v.push(rd(dv,ty.t,ty.le));}
  return M(v.length?1:0,v.length,v);};
F.mput=a=>{
  const ty=tyOf(a[1]?toS(a[1]):'l','mput'),o=fdOf(a[2],'mput'),dv=new DataView(new ArrayBuffer(8));let s='';
  a[0].d.forEach(x=>{wr(dv,ty.t,ty.le,x);for(let b=0;b<ty.n;b++)s+=String.fromCharCode(dv.getUint8(b));});
  putS(o,s,'mput');return null;};
window.nlLine=(f,who)=>getLine(fdOf(f,who));
/* formatted read: mfscanf([n,] fd, fmt) -> [count, a, b, ...] */
const scanLines=a=>{
  let n=1,fdv,fmt;if(a.length>=3){n=a[0].d[0];fdv=a[1];fmt=a[2];}else{fdv=a[0];fmt=a[1];}
  const o=fdOf(fdv,'mfscanf'),rows=[];
  while(n<0||rows.length<n){const l=getLine(o);if(l===null)break;const v=F.sscanf([STR(l),fmt]);if(v.d&&v.d.length)rows.push(v.d);else if(n>=0)break;}
  return rows;};
FM.mfscanf=a=>{const rows=scanLines(a);if(!rows.length)return[S(0),E0()];const nc=NLMXMAX(rows.map(r=>r.length));
  const cnt=rows.reduce((s,r)=>s+r.length,0),outs=[S(cnt)];
  for(let j=0;j<nc;j++){outs.push(rows.length===1?S(rows[0][j]):M(rows.length,1,rows.map(r=>r[j]===undefined?NaN:r[j])));}return outs;};
F.mfscanf=F.fscanf=a=>FM.mfscanf(a)[0];FM.fscanf=FM.mfscanf;
/* ---- file system ---- */
const glob=p=>new RegExp('^'+p.replace(/[.+^${}()|[\]\\]/g,'\\$&').replace(/\*/g,'[^/]*').replace(/\?/g,'[^/]')+'$');
const listOf=pat=>{
  if(dirty.size)flush();pat=norm(pat||'*');if(isD(pat)&&!/[*?]/.test(pat))pat=pat.replace(/\/$/,'')+'/*';
  const di=pat.lastIndexOf('/'),dir=di>=0?pat.slice(0,di+1):'',re=glob(pat.slice(di+1)||'*'),set=new Set();
  Object.keys(files).forEach(n=>{if(!n.startsWith(dir))return;const rest=n.slice(dir.length),first=rest.split('/')[0];if(isKeep(n)&&rest.indexOf('/')<0)return;if(first&&re.test(first))set.add(first);});
  return[...set].sort();};
F.listfiles=a=>colS(listOf(a[0]?toS(a[0]):'*'));
F.ls=a=>{const l=listOf(a[0]?toS(a[0]):'*');Hooks.emit(l.join('  '));return null;};
F.isdir=a=>BOOL(isD(toS(a[0])));
F.mkdir=a=>{let p=norm(toS(a[a.length-1]));if(a.length>1)p=norm(toS(a[0])+'/'+toS(a[1]));p=p.replace(/\/$/,'');if(isD(p))return S(2);Hooks.fsPut(p+'/.keep','');return S(1);};
F.rmdir=a=>{const p=norm(toS(a[0])).replace(/\/$/,''),all=a[1]&&isStr(a[1])&&a[1].str==='s';
  const ks=Object.keys(files).filter(n=>n.startsWith(p+'/'));if(!ks.length)return S(0);
  if(!all&&ks.some(n=>!isKeep(n)))return S(0);ks.forEach(n=>Hooks.fsDel(n));return S(1);};
const cpy=(a,mv)=>{
  const s=norm(toS(a[0])),nm=mv?'movefile':'copyfile';let d=norm(toS(a[1]));if(dirty.size)flush();
  if(s in files){if(isD(d))d=d.replace(/\/$/,'')+'/'+s.split('/').pop();Hooks.fsPut(d,files[s]);if(mv&&d!==s)Hooks.fsDel(s);return S(1);}
  if(isD(s)){const sp=s.replace(/\/$/,'')+'/';Object.keys(files).filter(n=>n.startsWith(sp)).forEach(n=>{Hooks.fsPut(d.replace(/\/$/,'')+'/'+n.slice(sp.length),files[n]);if(mv)Hooks.fsDel(n);});return S(1);}
  throw Error(nm+': Cannot find '+toS(a[0])+'.');};
F.copyfile=a=>cpy(a,false);F.movefile=a=>cpy(a,true);F.mdelete=a=>F.deletefile([STR(norm(toS(a[0])))]);
F.fileinfo=a=>{const n=norm(toS(a[0]));if(dirty.size)flush();if(!(n in files))return E0();const v=new Array(13).fill(0);v[0]=String(files[n]).length;v[1]=33188;return M(1,13,v);};
const fparts=p=>{p=norm(toS(p));const i=p.lastIndexOf('/'),dir=p.slice(0,i+1),f=p.slice(i+1),j=f.lastIndexOf('.');return j>0?[dir,f.slice(0,j),f.slice(j)]:[dir,f,''];};
FM.fileparts=a=>fparts(a[0]).map(STR);F.fileparts=a=>STR(fparts(a[0])[0]);
F.fileext=a=>STR(fparts(a[0])[2]);
F.fullfile=a=>STR(norm(a.map(toS).filter(s=>s!=='').join('/')));
F.pathconvert=a=>STR(norm(toS(a[0])));
/* ---- CSV / delimited text ---- */
const CSVD={separator:',',decimal:'.',conversion:'double',precision:'%.15g',set:false};
F.csvDefault=a=>{
  const k=toS(a[0]);if(!(k in CSVD)||k==='set')throw Error('csvDefault: Unknown option "'+k+'".');
  if(a.length<2)return STR(CSVD[k]);CSVD[k]=toS(a[1]);CSVD.set=true;return null;};
const arg=(a,k,d)=>empty(a[k])?d:toS(a[k]);
const splitLine=(line,sep)=>{
  if(!line.includes('"'))return line.split(sep);
  const out=[];let cur='',q=false;for(let i=0;i<line.length;i++){const ch=line[i];
    if(q){if(ch==='"'){if(line[i+1]==='"'){cur+='"';i++;}else q=false;}else cur+=ch;}
    else if(ch==='"')q=true;else if(line.startsWith(sep,i)){out.push(cur);cur='';i+=sep.length-1;}else cur+=ch;}
  out.push(cur);return out;};
const parseText=(txt,sep,dec,conv,range,header,legacy,cmt,fn)=>{
  let lines=txt.split(/\r?\n/).filter(l=>l.trim()!=='');
  if(cmt){const re=new RegExp(cmt);lines=lines.filter(l=>!re.test(l));}
  lines=lines.slice(header);
  let rows=lines.map(l=>(legacy?l.trim().split(/[,;\t ]+/):splitLine(l,sep)).map(t=>t.trim()));
  if(legacy&&rows.length&&rows[0].some(t=>t!==''&&Number.isNaN(Number(t))))rows.shift();
  if(range&&range.length>=4){rows=rows.slice(range[0]-1,range[2]).map(r=>r.slice(range[1]-1,range[3]));}
  if(!rows.length)return E0();
  const c=rows[0].length;rows.forEach((r,i)=>{if(r.length!==c)throw Error(fn+': Inconsistent column count at row '+(i+1)+'.');});
  if(conv==='string')return mkSMv(rows.length,c,rows.flat().map(STR)).r?mkSMv(rows.length,c,rows.flat().map(STR)):E0();
  const num=t=>{if(t==='')return NaN;if(dec!=='.')t=t.split(dec).join('.');return Number(t);};
  return M(rows.length,c,rows.flat().map(num));};
F.csvRead=a=>{
  const nm=norm(toS(a[0]));if(dirty.size)flush();if(!(nm in files)&&!Hooks.fsGet(nm))throw Error('csvRead: Cannot open file '+toS(a[0])+'.');
  const legacy=empty(a[1])&&!CSVD.set,sep=arg(a,1,CSVD.separator),dec=arg(a,2,CSVD.decimal),conv=arg(a,3,CSVD.conversion);
  const rg=a[6]&&!isStr(a[6])&&a[6].d.length>=4?a[6].d:null,hd=a[7]&&!isStr(a[7])?a[7].d[0]:0;
  return parseText(String(Hooks.fsGet(nm)),sep,dec,conv,rg,hd,legacy,a[5]&&isStr(a[5])?a[5].str:null,'csvRead');};
F.csvTextScan=a=>{const t=strsOf(a[0]).join('\n');return parseText(t,arg(a,1,CSVD.separator),arg(a,2,CSVD.decimal),arg(a,3,CSVD.conversion),null,0,false,null,'csvTextScan');};
F.csvStringToDouble=a=>{const dec=arg(a,1,'.'),f=s=>{s=s.trim();if(s==='')return NaN;if(dec!=='.')s=s.split(dec).join('.');return Number(s);};
  const v=a[0];if(isSMv(v))return M(v.r,v.c,v.items.map(x=>f(x.str)));return S(f(toS(v)));};
const fmtNum=(x,dec,prec)=>{let s=Number.isNaN(x)?'Nan':!isFinite(x)?(x<0?'-Inf':'Inf'):String(+x.toPrecision(prec));return dec!=='.'?s.replace('.',dec):s;};
const rowsOfM=m=>{const r=[];for(let i=0;i<m.r;i++){const q=[];for(let j=0;j<m.c;j++)q.push(isSMv(m)?m.items[i*m.c+j].str:m.d[i*m.c+j]);r.push(q);}return r;};
const wrCsv=(m,name,sep,dec,prec)=>{
  if(isStr(m))m=mkSMv(1,1,[m]);if(m.fn||(!isSMv(m)&&m.d===undefined))throw Error('csvWrite: matrix expected.');
  const lines=rowsOfM(m).map(r=>r.map(x=>typeof x==='string'?(x.includes(sep)||x.includes('"')?'"'+x.replace(/"/g,'""')+'"':x):fmtNum(x,dec,prec)).join(sep));
  Hooks.fsPut(norm(name),lines.join('\n')+(lines.length?'\n':''));};
F.csvWrite=a=>{wrCsv(a[0],toS(a[1]),arg(a,2,CSVD.set?CSVD.separator:','),arg(a,3,CSVD.decimal),a[4]&&!isStr(a[4])?a[4].d[0]:15);return null;};
F.dlmread=a=>F.csvRead([a[0],a[1]||STR(' ')].concat(a.slice(2)).map((v,i)=>i===1&&a[1]===undefined?E0():v));
F.dlmwrite=a=>{wrCsv(a[1],toS(a[0]),arg(a,2,','),'.',15);return null;};
F.fscanfMat=a=>F.csvRead([a[0]]);
F.fprintfMat=a=>{const fmt=a[2]?toS(a[2]):'%f',m=a[1],lines=rowsOfM(m).map(r=>r.map(x=>sprintfJS(fmt,[S(x)])).join(' '));Hooks.fsPut(norm(toS(a[0])),lines.join('\n')+'\n');return null;};
F.read=a=>{
  const nm=norm(toS(a[0]));if(!(nm in files))throw Error('read: Cannot open file '+toS(a[0])+'.');
  const v=String(files[nm]).split(/[\s,]+/).filter(t=>t!=='').map(Number),n=a[2]?a[2].d[0]:1;let m=a[1]?a[1].d[0]:-1;
  if(m<0)m=Math.ceil(v.length/n);if(v.length<m*n)throw Error('read: End of file while reading data.');
  return M(m,n,v.slice(0,m*n));};
const fortran=(fmt)=>{const m=/\((\d*)([fegiaFEGIA])(\d+)?(?:\.(\d+))?\)/.exec(fmt||'');return m?{k:m[2].toLowerCase(),w:+(m[3]||0),d:m[4]===undefined?6:+m[4]}:null;};
F.write=a=>{
  const tgt=a[0],M0=a[1],fm=a[2]?toS(a[2]):'',fo=fortran(fm);let text;
  if(isSMv(M0)||isStr(M0))text=strsOf(M0).join('\n')+'\n';
  else{const cell=x=>{if(!fo)return fm&&fm.includes('%')?sprintfJS(fm,[S(x)]):String(+x.toPrecision(10));
    let s=fo.k==='f'?x.toFixed(fo.d):fo.k==='e'?x.toExponential(fo.d).replace(/e([+-])(\d)$/,'e$10$2'):fo.k==='i'?String(Math.round(x)):String(+x.toPrecision(fo.d||6));return fo.w?s.padStart(fo.w):s;};
    text=rowsOfM(M0).map(r=>r.map(cell).join(fo&&fo.w?'':' ')).join('\n')+'\n';}
  if(!isStr(tgt)&&tgt.d.length===1&&out6(tgt.d[0])){Hooks.write(text);return null;}
  if(isStr(tgt)){Hooks.fsPut(norm(tgt.str),text);return null;}
  putS(fdOf(tgt,'write'),text,'write');return null;};
F.listvarinfile=a=>{const nm=norm(toS(a[0]));const t=Hooks.fsGet(nm);if(t===null||t===undefined)throw Error('listvarinfile: Cannot open file '+toS(a[0])+'.');
  let o;try{o=JSON.parse(t);}catch(e){throw Error('listvarinfile: not a NumLab Gamma workspace file.');}if(!o||!o.vars)throw Error('listvarinfile: not a NumLab Gamma workspace file.');return colS(Object.keys(o.vars));};
addHelp(`cat:File input/output
mopen|fd = mopen(file, mode)|Open a file. mode: r, w, a, r+, w+, a+ (b/t ignored). Files live in the offline File Browser storage. [fd,err]=mopen(...) returns err instead of raising an error.|fd=mopen("a.txt","w")
mclose|mclose(fd) / mclose("all")|Close a file (data is saved to the File Browser).|fd=mopen("a.txt","wt"); mfprintf(fd,"hi"); mclose(fd)
mgetl|t = mgetl(file|fd [,n])|Read all (or n) lines as a column of strings.|mputl(["one";"two"],"a.txt"); t=mgetl("a.txt")
mputl|mputl(text, file|fd)|Write a string or string matrix, one line per row.|mputl(["a";"b"],"a.txt")
mfprintf|mfprintf(fd, fmt, ...)|Formatted write to a file (fd 6 prints to the console). fprintf(fd,...) also works.|fd=mopen("a.txt","wt"); mfprintf(fd,"%d %d",5,6); mclose(fd); mgetl("a.txt")
mfscanf|[n,a,b,..] = mfscanf([nlines,] fd, fmt)|Formatted read of one line (or nlines, -1 = all).|mputl("3 4.5","a.txt"); fd=mopen("a.txt","r"); [n,a,b]=mfscanf(fd,"%d %f"), mclose(fd)
mgetstr/mputstr|s = mgetstr(n, fd) / mputstr(s, fd)|Read n characters / write a string.|fd=mopen("a.txt","wt"); mputstr("hello",fd); mclose(fd); fd=mopen("a.txt","r"); mgetstr(2,fd), mclose(fd)
meof/mtell/mseek|meof(fd) mtell(fd) mseek(off,fd,"set"|"cur"|"end")|End-of-file flag, position, and seek.|mputl("abc","a.txt"); fd=mopen("a.txt","r"); mseek(0,fd,"end"); mtell(fd), mclose(fd)
mget/mput|x = mget(n,type,fd) / mput(x,type,fd)|Binary read/write. type: c uc s us i ui l ul d f, optional l/b suffix for little/big endian.|fd=mopen("a.bin","wb"); mput([1 2 3],"s",fd); mclose(fd); fd=mopen("a.bin","rb"); mget(3,"s",fd), mclose(fd)
csvRead|M = csvRead(file [,sep,dec,conv,subst,regexpcomments,range,header])|Read delimited text. conv="string" returns a string matrix; range=[r1 c1 r2 c2]; header = lines to skip.|mputl(["1;2,5";"3;4,5"],"d.csv"); csvRead("d.csv",";",",")
csvWrite|csvWrite(M, file [,sep,dec,precision])|Write numbers or strings as delimited text.|csvWrite([1 2;3 4],"d.csv",";")
csvDefault|csvDefault(name [,value])|Get/set csv defaults: separator, decimal, conversion.|csvDefault("separator",";")
csvTextScan|M = csvTextScan(text [,sep,dec,conv])|Parse delimited text held in a string.|csvTextScan(["1,2";"3,4"])
csvStringToDouble|x = csvStringToDouble(s [,dec])|Convert strings to numbers (NaN when not numeric).|csvStringToDouble(["1.5","x"])
dlmread/dlmwrite|dlmread(file [,sep]) dlmwrite(file, M [,sep])|Delimited matrix I/O.|dlmwrite("m.txt",[1 2;3 4])
fscanfMat/fprintfMat|M = fscanfMat(file) / fprintfMat(file, M, fmt)|Read/write a numeric table as text.|fprintfMat("m.txt",[1 2;3 4],"%5.1f")
read/write|M = read(file,m,n) / write(file, M, fmt)|Fortran-style read/write (fmt like "(3f10.3)"); write(6,...) prints to the console.|write(6,[1 2;3 4],"(2f8.2)")
listfiles/ls|listfiles(pattern)|Names matching a pattern with * and ?; returns a column of strings.|listfiles("*.sce")
isdir/mkdir/rmdir|isdir(p) mkdir(p) rmdir(p,"s")|Folder functions on the File Browser storage.|mkdir("data")
copyfile/movefile/mdelete|copyfile(src,dst) movefile(src,dst) mdelete(f)|Copy, move or delete files and folders.|mputl("x","a.txt"); copyfile("a.txt","b.txt"); mgetl("b.txt")
fileinfo/fileparts/fileext/fullfile|fileinfo(f) [p,n,e]=fileparts(f) fullfile(a,b,..)|File size (first element), path split and join helpers.|[p,n,e]=fileparts("d/a.txt")
listvarinfile|names = listvarinfile(file)|Variable names stored in a file written by save().|x=1; y="a"; save("w.dat","x","y"); listvarinfile("w.dat")`);
if(window.nlTest){[
 ['fd=mopen("zt1.txt","w"); mfprintf(fd,"%d,%d\\n",1,2); mfprintf(fd,"x\\n"); mclose(fd); t=mgetl("zt1.txt"); disp(size(t,1)); disp(t(1)); deletefile("zt1.txt")','1,2'],
 ['fd=mopen("zt2.bin","wb"); mput([1 2 300],"s",fd); mclose(fd); v=fileinfo("zt2.bin"); disp(v(1)); fd=mopen("zt2.bin","rb"); x=mget(3,"s",fd); mclose(fd); disp(x); deletefile("zt2.bin")','300'],
 ['csvWrite([1 2;3 4],"zc.csv",";"); m=csvRead("zc.csv",";"); disp(m); csvWrite([1.5 2],"zd.csv",";",","); disp(mgetl("zd.csv")); deletefile("zc.csv"); deletefile("zd.csv")','1,5;2'],
 ['mkdir("zdd"); mputl("a","zdd/q.txt"); copyfile("zdd/q.txt","zdd/q2.txt"); disp(isdir("zdd")); [p,n,e]=fileparts("zdd/q2.txt"); disp(n+e); l=listfiles("zdd/q*.txt"); disp(size(l,1)); rmdir("zdd","s"); disp(isdir("zdd"))','q2.txt'],
 ['mputl(["a";"b"],"zlf1.txt"); l=listfiles("zlf*.txt"); disp(l(1)); deletefile("zlf1.txt")','zlf1.txt'],
 ['fd=mopen("zs.txt","w"); mfprintf(fd,"3 4.5\\n"); mclose(fd); fd=mopen("zs.txt","r"); [n,a,b]=mfscanf(fd,"%d %f"); mclose(fd); disp(a+b); deletefile("zs.txt")','7.5'],
 ['s=csvTextScan(["1,2";"3,4"]); disp(sum(s)); disp(csvStringToDouble("2,5","."))','10']
].forEach(r=>nlTest('fileio',r[0],r[1]));}
addDemo('demo_step79_fileio.sce',String.raw`// Step 79: file input/output (works offline – files live in the File Browser)
fd = mopen("scores.csv","w");
mfprintf(fd,"name;score\n");
for k=1:3, mfprintf(fd,"item%d;%.1f\n",k,k*2.5); end
mclose(fd);
disp(mgetl("scores.csv"));
M = csvRead("scores.csv",";",".","string");
disp(M);
x = csvRead("scores.csv",";",".","double",[],[],[],1);   // skip the header line
disp(x);
mkdir("out"); csvWrite([1.5 2;3 4],"out/m.csv",";",",");
disp(listfiles("out/*")); disp(mgetl("out/m.csv"));
fd=mopen("bin.dat","wb"); mput([1 2 3 1000],"s",fd); mclose(fd);
fd=mopen("bin.dat","rb"); disp(mget(4,"s",fd)); mclose(fd);
`);
addNews('Step 79 – File I/O','Fixed: deletefile() now really deletes. New: mopen/mclose/mgetl/mputl/mfprintf/mfscanf/mget/mput/mseek/meof, csvRead with separator/decimal/range/header/string mode, csvWrite options, csvDefault, csvTextScan, dlmread/dlmwrite, read/write, listfiles with wildcards, mkdir/rmdir/isdir/copyfile/movefile/fileinfo/fileparts/fullfile. See demo_step79_fileio.sce.');
})();

