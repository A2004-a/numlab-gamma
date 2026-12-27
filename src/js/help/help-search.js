/* ===== Step 141 (plan step 5/20): searchable help browser – ranked multi-word search with typo tolerance, category filter, back/forward history, recent topics, "Try it" output inline, Copy; better apropos() and "did you mean" ===== */
try{(function(){
const RK='numlab_help_recent';let hcat='',hist=[],hpos=-1;
const ed=(a,b)=>{if(Math.abs(a.length-b.length)>1)return 9;const m=a.length,n=b.length,d=[];for(let i=0;i<=m;i++){d[i]=[i];}for(let j=1;j<=n;j++)d[0][j]=j;for(let i=1;i<=m;i++)for(let j=1;j<=n;j++)d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1]===b[j-1]?0:1));return d[m][n];};
function search(q,cat){
  const toks=q.toLowerCase().split(/[\s,]+/).filter(Boolean),out=[];
  for(const d of Object.values(DOC)){if(cat&&d.cat!==cat)continue;let tot=0,fuzzy=false,ok=true;const nm=d.name.toLowerCase(),sg=d.sig.toLowerCase(),ds=d.desc.toLowerCase(),ct=(d.cat||'').toLowerCase();
    for(const t of toks){let s=0;
      if(nm===t)s=100;else if(nm.startsWith(t))s=60;else if(nm.includes(t))s=40;else if(sg.includes(t))s=20;else if(ct.includes(t))s=15;else if(ds.includes(t))s=10;
      else if(t.length>=4&&(ed(nm,t)<=1||ed(nm.slice(0,t.length),t)<=1)){s=12;fuzzy=true;}
      if(!s){ok=false;break;}tot+=s;}
    if(ok)out.push({d,s:tot-(fuzzy?0:0)-nm.length*0.01,fuzzy});}
  return out.sort((a,b)=>b.s-a.s||a.d.name.localeCompare(b.d.name));}
const rec=()=>store.get(RK,[]).filter(n=>DOC[n]);
const pushRec=n=>{const r=store.get(RK,[]).filter(x=>x!==n);r.unshift(n);store.set(RK,r.slice(0,12));};
function nav(n){if(hist[hpos]!==n){hist=hist.slice(0,hpos+1);hist.push(n);hpos=hist.length-1;}helpView=n;pushRec(n);}
const cn=c=>String(c||'').replace(/\s*\((?:plan )?step[^)]*\)\s*$/i,'');
const bar=()=>{const sel='<select data-hcat style="width:100%;margin:4px 0 8px"><option value="">All categories</option>'+DOC_CATS.filter(c=>Object.values(DOC).some(d=>d.cat===c)).map(c=>'<option'+(c===hcat?' selected':'')+' value="'+esc(c)+'">'+esc(cn(c))+'</option>').join('')+'</select>';return sel;};
renderHelp=function(){
  const q=($('#hq').value||'').trim(),box=$('#helpBody'),all=Object.values(DOC);
  if(helpView&&DOC[helpView]){
    const d=DOC[helpView],rel=all.filter(x=>x.cat===d.cat&&x.name!==d.name).slice(0,10);
    box.innerHTML='<div class="hv"><a class="hb" data-hb="1">← All</a> '+(hpos>0?'<a class="hb" data-hback="1">◀ Back</a> ':'')+(hpos<hist.length-1?'<a class="hb" data-hfwd="1">Forward ▶</a>':'')+
      '<h4>'+esc(d.name)+'</h4><div class="hsig">'+esc(d.sig)+'</div><p>'+esc(d.desc)+'</p><div style="font-size:11px;color:var(--muted)">'+esc(cn(d.cat))+'</div>'+
      (d.ex?'<div class="hex"><pre>'+esc(d.ex)+'</pre><button data-try="'+esc(d.name)+'">Try it</button><button data-run="'+esc(d.name)+'">Run in console</button><button data-insert="'+esc(d.name)+'">Insert in editor</button><button data-copy="'+esc(d.name)+'">Copy</button><pre class="hout" id="hOut" style="display:none;margin-top:6px;max-height:180px;overflow:auto;background:var(--con-bg);color:var(--con-ink);padding:6px;border:1px solid var(--line)"></pre></div>':'')+
      '<div class="hrel">More in '+esc(cn(d.cat))+': '+rel.map(x=>'<a data-hn="'+esc(x.name)+'">'+esc(x.name)+'</a>').join(' ')+'</div></div>';return;}
  if(q||hcat){
    const m=q?search(q,hcat):all.filter(d=>d.cat===hcat).map(d=>({d})).sort((a,b)=>a.d.name.localeCompare(b.d.name)),shown=m.slice(0,80);
    let h=bar()+'<div style="font-size:11px;color:var(--muted);margin-bottom:4px">'+m.length+' result'+(m.length===1?'':'s')+(q?' for “'+esc(q)+'”':'')+'</div>';
    h+=shown.length?shown.map(x=>'<div class="hr" data-hn="'+esc(x.d.name)+'"><b>'+esc(x.d.sig)+'</b>'+(x.fuzzy?' <small>(similar)</small>':'')+'<br><small>'+esc(x.d.desc)+'</small></div>').join(''):'<div class="empty-msg">No functions match “'+esc(q)+'”. Try fewer words.</div>';
    if(m.length>shown.length)h+='<div class="empty-msg">… '+(m.length-shown.length)+' more – refine the search.</div>';box.innerHTML=h;return;}
  const r=rec();
  box.innerHTML=bar()+(r.length?'<div style="font-size:11px;color:var(--muted);margin:4px 0">Recent</div><div class="hchips">'+r.map(n=>'<a data-hn="'+esc(n)+'">'+esc(n)+'</a>').join('')+'</div>':'')+
    DOC_CATS.map((c,k)=>{const l=all.filter(d=>d.cat===c);return l.length?'<details'+(k===0&&!r.length?' open':'')+'><summary>'+esc(cn(c))+' <small>('+l.length+')</small></summary><div class="hchips">'+l.map(d=>'<a data-hn="'+esc(d.name)+'">'+esc(d.name)+'</a>').join('')+'</div></details>':'';}).join('');
};
openHelp=function(name){togglePanel('pHelp',true);togglePanel('pNews',false);hcat='';
  if(name&&DOC[name])nav(name);else helpView=null;$('#hq').value='';renderHelp();if(!helpView)$('#hq').focus();};
$('#helpBody').addEventListener('click',e=>{
  const hn=e.target.closest('[data-hn]');if(hn){e.stopImmediatePropagation();nav(hn.dataset.hn);renderHelp();$('#helpBody').scrollTop=0;return;}
  if(e.target.closest('[data-hback]')){e.stopImmediatePropagation();hpos--;helpView=hist[hpos];renderHelp();return;}
  if(e.target.closest('[data-hfwd]')){e.stopImmediatePropagation();hpos++;helpView=hist[hpos];renderHelp();return;}
  const cp=e.target.closest('[data-copy]');if(cp){e.stopImmediatePropagation();try{navigator.clipboard.writeText(DOC[cp.dataset.copy].ex);}catch(er){}cp.textContent='Copied';return;}
  const ty=e.target.closest('[data-try]');if(ty){e.stopImmediatePropagation();const ex=DOC[ty.dataset.try].ex,saved=new Map(scope),ow=window.wr;let out='';window.wr=s=>{out+=s;};
    try{execText(ex);}catch(er){out+='\n'+(er&&er.message||er);}finally{window.wr=ow;scope.clear();saved.forEach((v,k)=>scope.set(k,v));}
    const o=$('#hOut');o.style.display='block';o.textContent=out.replace(/^\n+/,'').trim()||'(no output)';return;}
},true);
$('#helpBody').addEventListener('change',e=>{if(e.target.matches('[data-hcat]')){hcat=e.target.value;helpView=null;renderHelp();}});
$('#hq').addEventListener('keydown',e=>{if(e.key==='Enter'){const q=$('#hq').value.trim();const m=q?search(q,hcat):[];if(m.length){nav(m[0].d.name);renderHelp();}}else if(e.key==='Escape'){$('#hq').value='';helpView=null;hcat='';renderHelp();}});
Hooks.apropos=q=>{const m=search(q,'').slice(0,60);Hooks.emit(m.length?m.map(x=>'  '+x.d.name.padEnd(14)+x.d.desc.slice(0,90)).join('\n')+(m.length===60?'\n  … refine the search for more':'')+'\n':" Nothing found for '"+q+"'.\n");};
const ht=Hooks.helpTopic;Hooks.helpTopic=n=>{if(!DOC[n]){const m=search(n,'').slice(0,5).map(x=>x.d.name);Hooks.emit(" No help for '"+n+"'."+(m.length?' Did you mean: '+m.join(', ')+'?':" Try: apropos('"+n+"')")+'\n','info');return;}ht(n);};
[['apropos("solve linear")','linsolve'],['help("ploot")','plot'],['apropos("zzzqqq")','Nothing found']].forEach(r=>nlTest('help',r[0],r[1]));
addNews('Step 5 – Help browser','Ranked multi-word search with typo tolerance, category filter, Back/Forward, recent topics, Try it (output shown inline), Copy; help("ploot") suggests plot.');
})();}catch(e){console.error('step 141 failed',e);}

