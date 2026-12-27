/* ---- Step 35 ---- */
const STARTUP='startup.sce';
if(!(STARTUP in files)){files[STARTUP]='// NumLab Gamma startup file: runs automatically every time NumLab Gamma opens.\n// Example: define your own helper functions or constants here.\n// format(\'long\')\n';saveFS();}
function runStartup(){const t=files[STARTUP];if(!t||!t.split('\n').some(l=>l.trim()&&!/^\s*\/\//.test(l)))return;wr('Running '+STARTUP+'…\n','info');try{runScript(t);}catch(e){reportError(e,true,STARTUP);}refreshVars();}
MENUS.Preferences.push(['Edit startup file',' ',()=>openDoc(STARTUP)]);
