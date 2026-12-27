/* ===== Step 106 (plan step 2/20): dialogs & GUI – msgbox, messagebox buttons, x_choose, x_mdialog, x_matrix, getvalue, uigetfile/uiputfile/uigetdir, waitbar/progressionbar ===== */
(function(){
const ask=(p,d)=>window.prompt(p,d===undefined?'':d);
const sOf=(v,dflt)=>v&&isStr(v)?v.str:dflt;
const strList=v=>v?(v.ct==='cell'?v.items.map(x=>x.str):(v.sm&&v.items?v.items.map(x=>x.str):(isStr(v)?[v.str]:[]))):[];
const evalExpr=(t)=>{const k='__gv__';execText(k+' = ['+t+']');const v=scope.get(k);scope.delete(k);if(!v)throw Error('invalid value: '+t);return v;};
F.messagebox=a=>{
  const t=a.filter(isStr).map(v=>v.str),msg=(a[0]&&isStr(a[0])?a[0].str:(strList(a[0]).join('\n')))||'',title=sOf(a[1],'Message');
  const btn=a[3]?strList(a[3]):[];
  if(btn.length>=3){const r=ask(msg+'\n\n'+btn.map((b,i)=>(i+1)+' = '+b).join('\n'),'1');if(r===null)return S(0);const n=parseInt(r,10);return S(n>=1&&n<=btn.length?n:0);}
  if(btn.length===2){return S(window.confirm(title+'\n\n'+msg+'\n\nOK = '+btn[0]+'   Cancel = '+btn[1])?1:2);}
  modal(title,'<div style="white-space:pre-wrap">'+esc(msg)+'</div>',[['OK','pri']]);return S(1);};
F.x_message=a=>F.messagebox(a);F.x_message_modeless=a=>F.messagebox(a);
F.msgbox=a=>F.messagebox(a);
F.x_choose=a=>{if(a.length<2)throw Error('x_choose: x_choose(items,title)');const it=strList(a[0]);if(!it.length)throw Error('x_choose: items must be a string vector');
  const r=ask(strList(a[1]).join('\n')+'\n\n'+it.map((s,i)=>(i+1)+' = '+s).join('\n'),'1');if(r===null)return S(0);const n=parseInt(r,10);return S(n>=1&&n<=it.length?n:0);};
F.x_choices=a=>{const it=strList(a[1]);const r=ask(sOf(a[0],'')+'\n\n'+it.map((s,i)=>(i+1)+' = '+s).join('\n'),'1');if(r===null)return S(0);const n=parseInt(r,10);return S(n>=1&&n<=it.length?n:0);};
F.x_matrix=a=>{const lab=sOf(a[0],'Matrix'),A=a[1];const init=A&&!isStr(A)&&A.d?'['+Array.from({length:A.r},(_,i)=>Array.from({length:A.c},(_,j)=>A.d[i*A.c+j]).join(' ')).join('; ')+']':'[]';
  const r=ask(lab,init);if(r===null)return M(0,0,[]);return evalExpr(r.replace(/^\s*\[|\]\s*$/g,''));};
F.x_mdialog=a=>{if(a.length<2)throw Error('x_mdialog: x_mdialog(title,labels,defaults)');const title=sOf(a[0],'Input'),labs=strList(a[1]),defs=strList(a[a.length-1]&&a.length>=3?a[a.length-1]:null);
  const out=[];for(let i=0;i<labs.length;i++){const r=ask(title+'\n'+labs[i],defs[i]||'');if(r===null)return M(0,0,[]);out.push(STR(r));}
  return {ct:'cell',sm:true,r:out.length,c:1,items:out,names:null,d:[NaN]};};
// getvalue(desc, labels, list(type,size,...), init) -> [ok, v1, v2, ...]
FM.getvalue=a=>{if(a.length<3)throw Error('getvalue: getvalue(desc,labels,typ,ini)');
  const desc=strList(a[0]).join('\n'),labs=strList(a[1]),ty=a[2];if(!ty||ty.ct!=='list')throw Error('getvalue: typ must be a list(type,size,...)');
  const types=ty.items.filter((x,i)=>i%2===0).map(x=>x.str),defs=a[3]?strList(a[3]):[];
  if(types.length!==labs.length)throw Error('getvalue: labels and types must have the same length');
  const vals=[];for(let i=0;i<labs.length;i++){const r=ask(desc+'\n'+labs[i],defs[i]||'');if(r===null)return[BOOL(0)].concat(labs.map(()=>M(0,0,[])));
    const t=types[i];if(t==='str')vals.push(STR(r));else if(t==='vec'||t==='mat'||t==='col'||t==='row'){let v;try{v=evalExpr(r);}catch(e){return[BOOL(0)].concat(labs.map(()=>M(0,0,[])));}
      if(t==='col')v=M(v.d.length,1,v.d);else if(t==='row')v=M(1,v.d.length,v.d);vals.push(v);}else throw Error('getvalue: unknown type '+t);}
  return[BOOL(1)].concat(vals);};
F.getvalue=a=>FM.getvalue(a)[0];
// file pickers work on the virtual file system
F.uigetfile=a=>{const mask=sOf(a[0],'*').replace(/\*/g,'.*').replace(/\./g,'\\.').replace(/\\\.\.\*/g,'.*'),re=new RegExp('^'+sOf(a[0],'*').replace(/[.+^${}()|[\]\\]/g,'\\$&').replace(/\*/g,'.*')+'$','i');
  const list=Hooks.fsList().filter(n=>re.test(n));if(!list.length){Hooks.write('uigetfile: no files match\n');return STR('');}
  const r=ask('Select a file:\n'+list.map((n,i)=>(i+1)+' = '+n).join('\n'),'1');if(r===null)return STR('');const n=parseInt(r,10);return STR(n>=1&&n<=list.length?list[n-1]:'');};
F.uiputfile=a=>{const r=ask(sOf(a[2],'Save as:'),'untitled.sce');return STR(r===null?'':r);};
F.uigetdir=a=>STR('/home/user/numlab-gamma');
// non-blocking progress bar
let wb=null;
const wbEl=()=>{if(wb&&document.body.contains(wb))return wb;wb=document.createElement('div');wb.id='nlWait';
  wb.style.cssText='position:fixed;right:12px;bottom:46px;z-index:50;background:var(--bg,#fff);color:var(--fg,#222);border:1px solid var(--line,#999);border-radius:8px;padding:8px 12px;min-width:220px;box-shadow:0 4px 14px rgba(0,0,0,.25);font:12px sans-serif';
  wb.innerHTML='<div class="t" style="margin-bottom:6px;white-space:pre-wrap"></div><div style="height:10px;background:rgba(128,128,128,.3);border-radius:5px;overflow:hidden"><div class="b" style="height:100%;width:0;background:#0f766e"></div></div>';document.body.appendChild(wb);return wb;};
const wbSet=(f,m)=>{const e=wbEl();f=Math.max(0,Math.min(1,f));e.querySelector('.b').style.width=(f*100)+'%';if(m!==undefined)e.querySelector('.t').textContent=m+' ('+Math.round(f*100)+'%)';else{const t=e.querySelector('.t');t.textContent=t.textContent.replace(/ \(\d+%\)$/,'')+' ('+Math.round(f*100)+'%)';}
  if(f>=1)setTimeout(()=>{if(wb&&parseFloat(wb.querySelector('.b').style.width)>=100){wb.remove();wb=null;}},600);};
F.waitbar=a=>{if(!a.length)throw Error('waitbar: waitbar(frac,msg)');const f=a[0]&&!isStr(a[0])?a[0].d[0]:0;
  if(a[1]&&isStr(a[1]))wbSet(f,a[1].str);else wbSet(f);return S(9001);};
F.progressionbar=a=>{if(a.length&&isStr(a[0])){wbSet(0,a[0].str);}else wbSet(1);return S(9001);};
F.winclose=a=>{if(wb){wb.remove();wb=null;}return null;};
const oc=F.close;F.close=a=>{if(a.length&&a[0]&&!isStr(a[0])&&a[0].d&&a[0].d[0]===9001){F.winclose([]);return null;}return oc(a);};
['messagebox','x_message','x_message_modeless','msgbox','x_choose','x_choices','x_matrix','x_mdialog','getvalue','uigetfile','uiputfile','uigetdir','waitbar','progressionbar','winclose'].forEach(n=>CPASS.add(n));
})();
addHelp(String.raw`cat:Dialogs and GUI (step 106)
msgbox/messagebox|msgbox(msg,title,icon,buttons)|Message window. With 2 buttons it asks OK/Cancel, with 3 or more it asks for a number; returns the button index.|msgbox("Hello","Title")
x_choose|n=x_choose(items,title)|Asks the user to pick one item; returns its index, 0 if cancelled.|n=x_choose(["a","b"],"Pick")
x_mdialog|x_mdialog(title,labels,defaults)|Asks several text fields; returns a string column, [] if cancelled.|x_mdialog("Data",["x","y"],["1","2"])
x_matrix|x_matrix(label,A)|Asks for a matrix (typed as Scilab text).|A=x_matrix("A",eye(2,2))
getvalue|[ok,a,b]=getvalue(desc,labels,list(type,size,...),ini)|Input form for typed values ("vec", "mat", "col", "row", "str").|[ok,a]=getvalue("Data",["a"],list("vec",1),["5"])
uigetfile/uiputfile/uigetdir|f=uigetfile("*.sce")|Pick a file from the NumLab Gamma file browser, or name a file to save.|f=uigetfile("*.sce")
waitbar/progressionbar|h=waitbar(frac,msg)|Non-blocking progress bar; close(h) or waitbar(1,h) removes it.|h=waitbar(0.3,"Working"); waitbar(1,h)
`);
(function(){let sp=null,sc=null;
F.nlmock=a=>{if(!a.length){if(sp){window.prompt=sp;window.confirm=sc;sp=sc=null;}return null;}
  if(!sp){sp=window.prompt;sc=window.confirm;}const c=a[0].d[0],arr=a.slice(1).map(v=>v.str==='<cancel>'?null:v.str);let i=0;
  window.prompt=()=>i<arr.length?arr[i++]:null;window.confirm=()=>!!c;return null;};
const run=(c,pm,code,exp)=>nlTest('gui106','nlmock('+c+(pm.length?','+pm.map(x=>JSON.stringify(x)).join(','):'')+');'+code+'; nlmock()',exp);
run(1,['3'],'n=x_choose(["a","b","c"],"Pick"); disp(n)','3');
run(1,[],'n=x_choose(["a","b"],"Pick"); disp(n)','0');
run(1,['4 5'],'[ok,a]=getvalue("d",["v"],list("vec",1),["1"]); disp(sum(a))','9');
run(1,['1 2','abc'],'[ok,a,b]=getvalue("d",["v","s"],list("vec",2,"str",1),["",""]); disp(b)','abc');
run(1,['<cancel>'],'[ok,a]=getvalue("d",["v"],list("vec",1),["1"]); disp(ok)','F');
run(1,['p','q'],'r=x_mdialog("T",["a","b"],["",""]); disp(size(r,1))','2');
run(1,['[1 2;3 4]'],'A=x_matrix("A",eye(2,2)); disp(A(2,1))','3');
run(1,['2'],'disp(msgbox("m","t","info",["a","b","c"]))','2');
run(0,[],'disp(msgbox("m","t","info",["a","b"]))','2');
run(1,[],'h=waitbar(0.5,"w"); waitbar(1,h); close(h); disp(1)','1');
run(1,[],'disp(length(uigetfile("*.nomatch")))','0');
run(1,['q.sce'],'disp(uiputfile())','q.sce');
run(1,[],'try, x_choose(1); catch, disp("err"); end','err');
})();
addNews('Step 106 – Dialogs','msgbox, x_choose, x_mdialog, x_matrix, getvalue, uigetfile/uiputfile, waitbar and progressionbar.');

