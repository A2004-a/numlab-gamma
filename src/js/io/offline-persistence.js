/* ===== Step 70 (plan step 1/20): offline & persistence hardening ===== */
(function(){
const IDBN='numlab_db',KV='kv';
function idb(){return new Promise((res,rej)=>{try{const r=indexedDB.open(IDBN,1);r.onupgradeneeded=()=>r.result.createObjectStore(KV);r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);}catch(e){rej(e);}});}
function idbGet(k){return idb().then(d=>new Promise((res,rej)=>{const q=d.transaction(KV).objectStore(KV).get(k);q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error);}));}
function idbSet(k,v){return idb().then(d=>new Promise((res,rej)=>{const t=d.transaction(KV,'readwrite');t.objectStore(KV).put(v,k);t.oncomplete=()=>res(true);t.onerror=()=>rej(t.error);}));}
const KEYS=['numlab_fs_v2','numlab_folders','numlab_session','numlab_settings','numlab_hist','numlab_theme','numlab_cmap','numlab_demos_seen','numlab_hide_demos','numlab_columns','numlab_mv','numlab_timelimit','numlab_xcos','numlab_lang','numlab_help_recent'];
function snapshot(){const o={};KEYS.forEach(k=>{try{const v=localStorage.getItem(k);if(v!==null)o[k]=v;}catch(e){}});return o;}
let lastSig='',okState='',ready=false;
function mirror(){
  if(window.nlRestoring)return;
  const snap=snapshot(),sig=JSON.stringify(snap);
  if(!ready||!snap.numlab_fs_v2||sig===lastSig)return;lastSig=sig;
  idbSet('workspace',{ts:Date.now(),data:snap}).then(()=>{okState='ok';try{localStorage.setItem('numlab_ts',String(Date.now()));}catch(e){}}).catch(()=>{okState='fail';});
}
// restore if the browser wiped localStorage but IndexedDB survived
let hadLocal=false;try{hadLocal=localStorage.getItem('numlab_ts')!==null;}catch(e){}
idbGet('workspace').then(w=>{
  if(w&&w.data&&!hadLocal&&w.data.numlab_fs_v2){
    try{
      const fs=JSON.parse(w.data.numlab_fs_v2);
      Object.keys(fs).forEach(k=>{files[k]=fs[k];});
      if(w.data.numlab_folders)try{localStorage.setItem('numlab_folders',w.data.numlab_folders);}catch(e){}
      saveFS();renderFiles();
      Hooks.emit('Workspace restored from the offline backup ('+Object.keys(fs).length+' files).','info');
    }catch(e){}
  }
  ready=true;lastSig='';mirror();
}).catch(()=>{ready=true;});
setInterval(mirror,3000);addEventListener('beforeunload',mirror);

// full backup / restore of the whole workspace (files, settings, history)
window.backupAll=function(){dl('numlab-gamma-backup-'+new Date().toISOString().slice(0,10)+'.json',JSON.stringify({numlabBackup:2,version:VERSION,when:new Date().toISOString(),data:snapshot()}),'application/json');};
window.restoreAll=function(text){
  const o=JSON.parse(text);if(!o||!o.numlabBackup||!o.data)throw new Error('not a NumLab Gamma backup');
  Object.keys(o.data).forEach(k=>{if(KEYS.includes(k))try{localStorage.setItem(k,o.data[k]);}catch(e){}});
  return Object.keys(o.data).length;
};
function pickBackup(){const i=document.createElement('input');i.type='file';i.accept='.json';i.onchange=()=>{const f=i.files[0];if(!f)return;f.text().then(t=>{let o;
  try{o=JSON.parse(t);if(!o||!o.numlabBackup||!o.data)throw 0;}catch(e){modal('Restore backup','<b>'+esc(f.name)+'</b> is not a NumLab Gamma backup.',[['Close']]);return;}
  let n=0;try{n=Object.keys(JSON.parse(o.data.numlab_fs_v2)).length;}catch(e){}
  modal('Restore backup','This replaces all files, open tabs and settings with the backup'+(o.when?' of <b>'+esc(new Date(o.when).toLocaleString())+'</b>':'')+' ('+n+' files). The page reloads.',[['Cancel'],['Restore','pri']],b=>{if(b!=='Restore')return;
    try{restoreAll(t);window.nlRestoring=true;}catch(e){setTimeout(()=>modal('Restore backup','Could not restore: '+esc(e.message),[['Close']]),0);return;}setTimeout(()=>location.reload(),0);});});};i.click();}
// save a copy of the IDE itself so it can be opened offline anywhere
window.saveOfflineCopy=function(){
  fetch(location.protocol==='file:'?location.href.split('#')[0]:'numlab-gamma.html').then(r=>{if(!r.ok)throw 0;return r.text();}).then(t=>{
    if(!/NumLab Gamma/.test(t))throw 0;dl('numlab-gamma.html',t,'text/html');
  }).catch(()=>{
    modal('Save offline copy','The offline copy could not be read from here. The file <b>dist/numlab-gamma.html</b> in the NumLab Gamma folder is the complete app in one file: copy it anywhere and open it, with or without internet. Use <b>Back up workspace</b> to save your scripts.',[['Close']]);
  });
};
function offlineReport(){
  const ext=[...document.querySelectorAll('script[src],link[href],img[src],iframe[src]')].filter(e=>/^https?:/i.test(e.src||e.href||'')).length;
  return {external:ext,idb:!!window.indexedDB,ls:(()=>{try{localStorage.setItem('__t','1');localStorage.removeItem('__t');return true;}catch(e){return false;}})(),mirror:okState||'pending'};
}
window.offlineStatus=function(){
  const r=offlineReport();
  modal('Offline status','<table style="font-size:13px;border-collapse:collapse">'+
   [['External resources',r.external?r.external+' (will not load offline)':'none – fully self-contained'],['Local storage',r.ls?'available':'blocked'],['IndexedDB backup',r.idb?(r.mirror==='ok'?'active':r.mirror==='fail'?'failed':'starting'):'not supported'],['Connection',navigator.onLine?'online':'offline (all features work)']]
   .map(x=>'<tr><td style="padding:3px 12px 3px 0;color:var(--muted)">'+x[0]+'</td><td>'+x[1]+'</td></tr>').join('')+'</table>',
   [['Back up workspace'],['Save offline copy'],['Close','pri']],b=>{if(b==='Back up workspace')backupAll();else if(b==='Save offline copy')saveOfflineCopy();});
};
MENUS.File=MENUS.File||[];
MENUS.File.push('-',['Back up workspace…','',backupAll],['Restore workspace backup…','',pickBackup],['Save offline copy of NumLab Gamma','',saveOfflineCopy],['Offline status…','',offlineStatus]);
F.backup=()=>{backupAll();return null;};
F.offlinestatus=()=>{const r=offlineReport();Hooks.emit(' External resources: '+(r.external||'none')+'\n Local storage: '+(r.ls?'ok':'blocked')+'\n IndexedDB backup: '+r.mirror);return null;};
addHelp(`cat:Offline & backup
backup|backup()|Download a JSON backup of all files, settings and history.|backup()
offlinestatus|offlinestatus()|Report whether NumLab Gamma is fully self-contained and where data is stored.|offlinestatus()`);
addNews('Step 70 – Offline hardening','Workspace is mirrored to IndexedDB and auto-restored if the browser clears local storage. File menu: Back up / Restore workspace, Save offline copy, Offline status.');
})();

