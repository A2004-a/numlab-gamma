/* ---- Step 43 ---- */
/* separators: tab, else semicolon, else comma, else blanks. After a tab or semicolon 1,5 is a decimal comma. "quoted" cells may hold separators. */
function parseCSV(t){
 const lines=t.replace(/^\ufeff/,'').split(/\r?\n/).filter(l=>l.trim()&&!/^\s*#/.test(l));if(!lines.length)throw Error('no data found');
 const bare=lines.slice(0,50).map(l=>l.replace(/"(?:[^"]|"")*"/g,'')).join('\n'),sep=bare.includes('\t')?'\t':bare.includes(';')?';':bare.includes(',')?',':' ';
 const cut=l=>{if(sep===' ')return l.trim().split(/\s+/);const o=[];let c='',q=false;for(let i=0;i<l.length;i++){const h=l[i];if(h==='"'){if(q&&l[i+1]==='"'){c+='"';i++;}else q=!q;}else if(h===sep&&!q){o.push(c.trim());c='';}else c+=h;}o.push(c.trim());return o;};
 const num=x=>x===undefined||x===''?NaN:Number(sep!==','&&/^[+-]?\d*,\d+(e[+-]?\d+)?$/i.test(x)?x.replace(',','.'):x);
 const rows=lines.map(cut),first=rows[0].every(x=>x===''||isNaN(num(x))),head=first?rows.shift():null;if(!rows.length)throw Error('no numeric rows found');const c=NLMXMAX(rows.map(r=>r.length));
 const d=[];let text=0;rows.forEach(r=>{for(let j=0;j<c;j++){const v=num(r[j]);if(Number.isNaN(v)&&r[j]&&!/^nan$/i.test(r[j]))text++;d.push(v);}});return{r:rows.length,c:c,d:d,head:head,text:text};}
function importCSV(){const inp=document.createElement('input');inp.type='file';inp.accept='.csv,.txt,.tsv,.dat';inp.onchange=()=>{const f=inp.files[0];if(!f)return;const rd=new FileReader();rd.onload=()=>{let p;try{p=parseCSV(String(rd.result));}catch(e){Hooks.emit('Import failed: '+e.message,'err');return;}
  const def=f.name.replace(/\.[^.]*$/,'').replace(/\W/g,'_').replace(/^(\d)/,'v$1')||'data';
  askName('Import '+f.name+' ('+p.r+'×'+p.c+') as variable',def,nm=>{if(!/^[A-Za-z_]\w*$/.test(nm)){Hooks.emit('Import: invalid variable name','err');return;}globalScope.set(nm,M(p.r,p.c,p.d));refreshVars();wr('--> '+nm+' = <imported '+p.r+'x'+p.c+' matrix from '+f.name+'>\n','in');if(p.text)Hooks.emit(p.text+' cell'+(p.text===1?' is':'s are')+' not a number and became Nan','info');if(p.head)Hooks.emit('Header row skipped: '+p.head.join(', '),'info');});};rd.readAsText(f);};inp.click();}
MENUS.File.splice(2,0,['Import CSV as variable…','',importCSV]);
