/* ---- Step 16 ---- */
(()=>{const st=document.createElement('style');st.textContent='#pal{position:fixed;inset:0;z-index:150;background:rgba(0,0,0,.25);display:none;justify-content:center;align-items:flex-start;padding-top:12vh}#pal.on{display:flex}#palbox{width:min(520px,92vw);background:var(--chrome2);border:1px solid var(--line);border-radius:8px;box-shadow:0 12px 32px rgba(0,0,0,.35);overflow:hidden}#palq{width:100%;padding:10px 12px;border:0;border-bottom:1px solid var(--line);background:var(--con-bg);color:var(--con-ink);font:14px var(--mono);outline:0}#pall{max-height:320px;overflow:auto}#pall div{display:flex;justify-content:space-between;gap:16px;padding:5px 12px;cursor:pointer}#pall div.on{background:var(--accent);color:#fff}#pall small{opacity:.7}';document.head.appendChild(st);})();
const palEl=document.createElement('div');palEl.id='pal';palEl.innerHTML='<div id="palbox"><input id="palq" placeholder="Type a command or file name…" spellcheck="false"><div id="pall"></div></div>';document.body.appendChild(palEl);
let palItems=[],palSel=0;
function palAll(){const r=[];Object.keys(MENUS).forEach(m=>MENUS[m].forEach(it=>{if(it!=='-'&&m!=='Snippets')r.push([m+': '+it[0],it[1],it[2]]);}));MENUS.Snippets.forEach(it=>r.push(['Snippet: '+it[0],'',it[2]]));Object.keys(files).sort().forEach(n=>r.push(['Open file: '+n,'',()=>openDoc(n)]));return r;}
function palRender(){const q=$('#palq').value.toLowerCase().split(/\s+/).filter(Boolean);palItems=palAll().filter(x=>q.every(t=>x[0].toLowerCase().includes(t))).slice(0,60);palSel=Math.min(palSel,Math.max(0,palItems.length-1));$('#pall').innerHTML=palItems.map((x,i)=>'<div data-i="'+i+'" class="'+(i===palSel?'on':'')+'"><span>'+esc(x[0])+'</span><small>'+esc(x[1])+'</small></div>').join('')||'<div>No matches</div>';const o=$('#pall .on');if(o)o.scrollIntoView({block:'nearest'});}
function palOpen(){palEl.classList.add('on');$('#palq').value='';palSel=0;palRender();$('#palq').focus();}
function palClose(){palEl.classList.remove('on');}
function palRun(i){const x=palItems[i];palClose();if(x)setTimeout(x[2],0);}
$('#palq').addEventListener('input',()=>{palSel=0;palRender();});
$('#palq').addEventListener('keydown',e=>{if(e.key==='ArrowDown'){e.preventDefault();palSel=Math.min(palSel+1,palItems.length-1);palRender();}else if(e.key==='ArrowUp'){e.preventDefault();palSel=Math.max(palSel-1,0);palRender();}else if(e.key==='Enter'){e.preventDefault();palRun(palSel);}else if(e.key==='Escape'){palClose();if(act>=0)ta.focus();}});
$('#pall').addEventListener('click',e=>{const d=e.target.closest('[data-i]');if(d)palRun(+d.dataset.i);});
palEl.addEventListener('mousedown',e=>{if(e.target===palEl)palClose();});
document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.shiftKey&&e.key.toLowerCase()==='p'){e.preventDefault();palOpen();}},true);
MENUS.Applications.unshift(['Command palette…','Ctrl+Shift+P',palOpen]);
(()=>{const b=document.createElement('button');b.className='tb';b.title='Command palette (Ctrl+Shift+P)';b.textContent='⌘';b.onclick=palOpen;$$('#toolbar .sep').pop().before(b);})();
