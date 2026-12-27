/* ===== Step 117 (plan step 7/20): Settings dialog extended – run time limit, auto-save to the File Browser, console font wrap ===== */
(function(){
SET.autosave=SET.autosave||false;
SET.wrap=!!SET.wrap;
function applyWrap(){const c=$('#out');if(c)c.style.whiteSpace=SET.wrap?'pre-wrap':'';}
applyWrap();
/* the install button of the menu bar is hidden unless it is switched on here; the ? menu always has the entry */
function applyInstall(){if(document.documentElement.classList)document.documentElement.classList.toggle('show-install',!!SET.install);}
applyInstall();
const canInstall=!window.nlShell&&!(window.matchMedia&&window.matchMedia('(display-mode: standalone)').matches)&&!(window.navigator&&navigator.standalone===true);
if(window.nlNative)MENUS['?'].push('-',['Connect AI agents…','',()=>nlNative.agents()]);
if(canInstall)MENUS['?'].push('-',['Install on this device…','',()=>$('#installBtn').click()]);
const os0=openSettings;
openSettings=function(){
  os0();
  const tb=document.querySelector('#mbody table.keys');if(!tb)return;
  tb.insertAdjacentHTML('beforeend',
   '<tr><td>Run time limit</td><td><input id="sLim" type="number" min="1" max="3600" style="width:64px"> seconds</td></tr>'+
   '<tr><td>Auto-save files</td><td><label><input id="sAuto" type="checkbox"> save changes to the File Browser every 5 s</label></td></tr>'+
   '<tr><td>Console</td><td><label><input id="sWrap" type="checkbox"> wrap long lines</label></td></tr>'+
   (canInstall?'<tr><td>Install button</td><td><label><input id="sInst" type="checkbox"> show in the menu bar</label></td></tr>':''));
  const rst=[...document.querySelectorAll('#mfoot button')].find(b=>b.textContent==='Reset');
  if(rst)rst.addEventListener('click',()=>{Object.assign(SET,{autosave:false,wrap:false,install:false,theme:'light'});store.set('numlab_theme','light');try{F.setlimit([S(10)]);}catch(e){}applyWrap();applyInstall();applySet();$('#stState').textContent='Settings reset';});
  $('#sLim').value=TIME_LIMIT/1000;$('#sAuto').checked=!!SET.autosave;$('#sWrap').checked=SET.wrap;
  $('#sLim').onchange=e=>{try{F.setlimit([S(parseFloat(e.target.value))]);}catch(err){$('#stState').textContent=err.message;e.target.value=TIME_LIMIT/1000;}};
  $('#sAuto').onchange=e=>{SET.autosave=e.target.checked;applySet();};
  if($('#sInst')){$('#sInst').checked=!!SET.install;$('#sInst').onchange=e=>{SET.install=e.target.checked;applyInstall();applySet();};}
  $('#sWrap').onchange=e=>{SET.wrap=e.target.checked;applyWrap();applySet();};
};
MENUS.Preferences.forEach(it=>{if(it!=='-'&&it[0]==='Settings…')it[2]=openSettings;});
function autosaveTick(){
  if(!SET.autosave||act<0)return;
  let n=0;
  docs.forEach((d,i)=>{if(!d.dirty||!(d.name in files))return;const t=i===act?ta.value:d.text;d.text=t;files[d.name]=t;d.dirty=false;n++;});
  if(n){saveFS();renderTabs();renderFiles();$('#stState').textContent='Auto-saved '+n+' file'+(n>1?'s':'');}
}
setInterval(autosaveTick,5000);
window.__autosaveTick=autosaveTick;
addNews('Step 117 – More settings','Preferences ▸ Settings now also controls the run time limit, auto-save of edited files to the File Browser, and console line wrapping.');
nlTest('step117','disp(getlimit())','10');
})();


