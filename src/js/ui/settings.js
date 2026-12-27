/* ---- Step 20 ---- */
window.TABW=4;
const SET=Object.assign({tab:4,theme:null,pairs:true},store.get('numlab_settings',{}));
function applySet(){window.TABW=SET.tab;['#ta','#hl','#fl'].forEach(s=>$(s).style.tabSize=SET.tab);if(SET.theme)document.documentElement.dataset.theme=SET.theme;store.set('numlab_settings',SET);}
function openSettings(){const th=document.documentElement.dataset.theme;
 modal('Settings','<table class="keys"><tr><td>Theme</td><td><select id="sTh"><option value="light">Light</option><option value="dark">Dark</option></select></td></tr><tr><td>Font size</td><td><button id="sF-">−</button> <b id="sFv">'+fsize+'</b> px <button id="sF+">+</button></td></tr><tr><td>Tab width</td><td><select id="sTab"><option>2</option><option>4</option><option>8</option></select> spaces</td></tr></table>',[['Reset'],['Close','pri']],b=>{if(b==='Reset'){SET.tab=4;SET.theme=null;fontSize(13-fsize);applySet();return;}});
 $('#sTh').value=th;$('#sTab').value=SET.tab;
 $('#sTh').onchange=e=>{SET.theme=e.target.value;document.documentElement.dataset.theme=SET.theme;store.set('numlab_theme',SET.theme);applySet();};
 $('#sTab').onchange=e=>{SET.tab=+e.target.value;applySet();};
 $('#sF-').onclick=()=>{fontSize(-1);$('#sFv').textContent=fsize;};document.getElementById('sF+').onclick=()=>{fontSize(1);$('#sFv').textContent=fsize;};}
applySet();
MENUS.Preferences.push('-',['Settings…','',openSettings]);
