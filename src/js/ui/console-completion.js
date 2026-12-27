/* ===== Step 84 (plan step 15/20): console UX – smart Tab completion (common prefix, columns, file names, struct fields, usage hint), history functions + !! / !n / !text, Ctrl+U/K/W/C, format("e"/"v",n), help fixes ===== */
(function(){
const isSMv=v=>!!v&&v.ct==='cell'&&v.sm===true;
const mkSM=items=>items.length?{ct:'cell',sm:true,r:items.length,c:1,items:items.map(STR),names:null,d:[NaN]}:M(0,0,[]);
/* ---- format ---- */
let MODE='v',VD=5;
const oFN=fmtNum;
fmtNum=function(x){if(MODE==='e'&&Number.isFinite(x)&&!(Number.isInteger(x)&&Math.abs(x)<1e10))return x.toExponential(Math.max(0,FMT_DIGITS-1)).replace(/e([+-])(\d)$/,'e$10$2');return oFN(x);};
F.format=a=>{
  if(!a.length){Hooks.emit(' format: '+(MODE==='e'?'e':(FMT_DIGITS>5?'long':'short')+' (v)')+' ('+FMT_DIGITS+' significant digits)');return null;}
  let w=null;a.forEach(v=>{if(isStr(v)){const s=v.str;
    if(s==='long'){MODE='v';w=15;}else if(s==='short'){MODE='v';w=5;}else if(s==='v'){if(MODE==='e'&&w===null)w=VD;MODE='v';}else if(s==='e'){if(MODE==='v')VD=FMT_DIGITS;MODE='e';if(w===null)w=Math.max(FMT_DIGITS,8);}
    else throw Error('format: Wrong value for input argument #1: "long", "short", "v" or "e" expected.');}
    else if(v.d&&v.d.length===1){w=v.d[0];if(!Number.isInteger(w)||w<2||w>25)throw Error('format: Wrong value for input argument: integer between 2 and 25 expected.');}});
  if(w!==null)FMT_DIGITS=Math.max(2,Math.min(17,w));return null;};
FM.format=()=>[S(MODE==='e'?0:1),S(FMT_DIGITS)];
/* ---- history functions ---- */
const saveH=()=>{store.set('numlab_hist',cmdHist);if(typeof renderHist==='function')renderHist();};
F.historysize=()=>S(cmdHist.length);
F.gethistory=a=>{if(!a.length)return mkSM(cmdHist.slice());const k=a[0].d[0],i=k<0?cmdHist.length+k:k-1;
  if(!Number.isInteger(k)||i<0||i>=cmdHist.length)throw Error('gethistory: Wrong value for input argument #1: index out of range.');return STR(cmdHist[i]);};
F.resethistory=()=>{cmdHist.length=0;hpos=0;saveH();return null;};
F.addhistory=a=>{const L=isSMv(a[0])?a[0].items.map(s=>s.str):[a[0].str];L.forEach(l=>cmdHist.push(l));hpos=cmdHist.length;saveH();return null;};
F.removelinehistory=a=>{const k=a[0].d[0];if(!Number.isInteger(k)||k<1||k>cmdHist.length)throw Error('removelinehistory: Wrong value for input argument #1: index out of range.');cmdHist.splice(k-1,1);hpos=cmdHist.length;saveH();return null;};
F.history=a=>{const n=a.length?a[0].d[0]:20,from=Math.max(0,cmdHist.length-n);
  Hooks.emit(cmdHist.slice(from).map((l,i)=>String(from+i+1).padStart(5)+'  '+l).join('\n')+'\n');return null;};
F.savehistory=a=>{Hooks.fsPut(a.length?a[0].str:'history.sce',cmdHist.join('\n')+'\n');return null;};
F.loadhistory=a=>{const t=Hooks.fsGet(a.length?a[0].str:'history.sce');if(t===null||t===undefined)throw Error('loadhistory: Cannot open file.');
  String(t).split(/\r?\n/).filter(Boolean).forEach(l=>cmdHist.push(l));hpos=cmdHist.length;saveH();return null;};
/* ---- Tab completion ---- */
const cols=(items)=>{const w=Math.min(40,NLMXMAX(items.map(s=>s.length))+2),n=Math.max(1,Math.floor(78/w));let o='';
  items.forEach((s,i)=>{o+=s.padEnd(w);if((i+1)%n===0)o+='\n';});return o.replace(/\s+$/,'')+'\n';};
const common=l=>{let p=l[0];l.forEach(s=>{while(!s.startsWith(p))p=p.slice(0,-1);});return p;};
const fileCands=part=>{const all=Object.keys(files),dirs=new Set(),out=new Set();
  all.forEach(n=>{if(n.startsWith(part)){const rest=n.slice(part.lastIndexOf('/')+1),sl=rest.indexOf('/');
    out.add(sl>=0?part.slice(0,part.lastIndexOf('/')+1)+rest.slice(0,sl+1):n);}});
  return[...out].filter(n=>!/(^|\/)\.keep$/.test(n)).sort();};
let lastTab='';
cmd.addEventListener('keydown',e=>{
  if(e.key!=='Tab'||e.ctrlKey||e.altKey||e.metaKey||e.shiftKey)return;
  e.preventDefault();e.stopImmediatePropagation();
  const v=cmd.value,pos=cmd.selectionStart,pre=v.slice(0,pos),post=v.slice(pos);
  const show=t=>Hooks.emit(prm.textContent+v+'\n'+t,'info');
  let cands,frag,fixed=false;
  let m=pre.match(/(^|[(,=\[;\s])(["'])([^"']*)$/);
  if(m){frag=m[3];cands=fileCands(frag);}
  else if((m=pre.match(/([A-Za-z_]\w*)\.(\w*)$/))&&scope.has(m[1])&&scope.get(m[1]).names){frag=m[2];cands=scope.get(m[1]).names.filter(n=>n.startsWith(frag));}
  else if((m=pre.match(/([A-Za-z_]\w*)\($/))){const d=DOC[m[1]];if(d){show('  '+d.sig+'\n  '+d.desc+(d.ex?'\n  e.g.  '+d.ex:'')+'\n');}return;}
  else if((m=pre.match(/[A-Za-z_%][\w]*$/))){frag=m[0];cands=COMPLETE().filter(n=>n.startsWith(frag));}
  else return;
  if(!cands||!cands.length){lastTab='';return;}
  const cp=common(cands),put=s=>{cmd.value=pre.slice(0,pre.length-frag.length)+s+post;const p=pre.length-frag.length+s.length;cmd.setSelectionRange(p,p);};
  if(cands.length===1){put(cands[0]);lastTab='';const d=DOC[cands[0]];if(d&&$('#stState'))$('#stState').textContent=d.sig;return;}
  if(cp.length>frag.length){put(cp);lastTab=cp;return;}
  show(cols(cands));lastTab=cp;
},true);
/* ---- readline-style keys, !! history expansion ---- */
cmd.addEventListener('keydown',e=>{
  if(e.key==='Enter'&&!e.shiftKey){const v=cmd.value,m=v.match(/^\s*!(!|\d+|[^\s!].*)$/);
    if(m){e.preventDefault();e.stopImmediatePropagation();let r=null;
      if(m[1]==='!')r=cmdHist[cmdHist.length-1];else if(/^\d+$/.test(m[1]))r=cmdHist[+m[1]-1];else for(let i=cmdHist.length-1;i>=0;i--)if(cmdHist[i].startsWith(m[1])){r=cmdHist[i];break;}
      if(r===null||r===undefined){wr(prm.textContent+v+'\n !-- event not found: '+v.trim()+'\n','err');cmd.value='';return;}
      cmd.value=r;wr(' '+r+'\n','info');cmd.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true}));}
    return;}
  const c=(e.ctrlKey||e.metaKey)&&!e.altKey?e.key.toLowerCase():'';const v=cmd.value,s=cmd.selectionStart,en=cmd.selectionEnd;
  const set=(val,p)=>{e.preventDefault();e.stopImmediatePropagation();cmd.value=val;cmd.setSelectionRange(p,p);hpre=val;};
  if(c==='u')set(v.slice(en),0);
  else if(c==='k')set(v.slice(0,s),s);
  else if(c==='w'){const b=v.slice(0,s).replace(/\s*[\w%$.]*\s*$/,'');set(b+v.slice(en),b.length);}
  else if(c==='c'&&s===en&&(v||pending.length)){e.preventDefault();e.stopImmediatePropagation();wr(prm.textContent+v+'^C\n','info');pending=[];cmd.value='';hpre='';setPrompt('--> ');}
  else if(e.key==='Escape'&&v){set('',0);}
},true);
/* ---- help-database fixes (signatures containing | were split) ---- */
Object.assign(DOC,{
 unique:{name:'unique',cat:'Sort & sets',sig:'[u,i,j]=unique(x[,"r" or "c"][,"first" or "last"])',desc:'Sorted distinct elements/rows/columns with index vectors.',ex:'unique([1 2;1 2;3 4],"r")'},
 vectorfind:{name:'vectorfind',cat:'Sort & sets',sig:'vectorfind(M,v,"r" or "c")',desc:'Indices of rows/columns of M equal to v.',ex:'vectorfind([1 2;3 4],[3 4],"r")'},
 dsearch:{name:'dsearch',cat:'Sort & sets',sig:'[ind,occ,info]=dsearch(X,V[,"c" or "d"])',desc:'Locate X in the intervals (or discrete values) V.',ex:'dsearch([1 5 9],[0 4 8 12])'},
 profile:{name:'profile',cat:'Debugging & timing',sig:"profile('on' / 'off' / 'clear' / 'report')",desc:'Function profiler: calls, total and self time. Also: profile on.',ex:"profile('on')"}});
/* ---- tests, help, news ---- */
const t=(c,e)=>nlTest('console',c,e);
t('format("e",8);disp(%pi);format("v",5)','D+');t('format("long");disp(%pi);format("short")','3.14159265358979');t('format("e");format("v");disp(%pi)','3.1416');
t('[t,w]=format();disp(t)','1.');t('addhistory("zz_hist_probe");disp(gethistory(-1));removelinehistory(historysize())','zz_hist_probe');
t('n=historysize();addhistory("a1");removelinehistory(historysize());disp(historysize()==n)','T');
addHelp(`cat:Console & history
format|format("long"|"short"|"v"|"e"[,n])|Display format: v = variable width, e = exponent; n = digits.|format("e",10)
gethistory|gethistory([k])|The command history (or entry k; negative counts from the end).|addhistory("x=1"); gethistory(-1)
addhistory|addhistory(str)|Append a command to the history.|addhistory("x=1")
removelinehistory|removelinehistory(k)|Remove history entry k.|addhistory("x=1"); removelinehistory(1)
resethistory|resethistory()|Clear the history.|resethistory()
historysize|historysize()|Number of history entries.|historysize()
history|history([n])|Print the last n history entries (numbered; run one with !n).|history(10)
savehistory|savehistory([file])|Save the history to a file in the File Browser.|savehistory("h.sce")
loadhistory|loadhistory([file])|Append commands from a file to the history.|addhistory("x=1"); savehistory("h.sce"); loadhistory("h.sce")`);
addNews('Step 84 – Console UX','Tab: completes the common prefix, lists in columns, completes file names inside quotes and struct fields (s.<Tab>), shows the usage after name(<Tab>. History: !!, !n, !text, history(), gethistory/addhistory/removelinehistory/resethistory/savehistory/loadhistory. Keys: Ctrl+U/K/W, Ctrl+C cancels a pending block, Esc clears. format("e",n) / format("v",n) / format long|short|e|v.');
})();

