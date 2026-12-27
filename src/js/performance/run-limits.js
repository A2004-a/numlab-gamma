/* ===== Step 114 (plan step 4/20): run control – time-based infinite-loop guard, setlimit(seconds), Control menu entry, saved setting ===== */
(function(){
const KEY='numlab_timelimit';
const saved=store.get(KEY,10);
if(typeof saved==='number'&&saved>=1&&saved<=3600)TIME_LIMIT=saved*1000;
const setLim=sec=>{if(!(sec>=1&&sec<=3600))throw Error('setlimit: seconds must be between 1 and 3600');TIME_LIMIT=Math.round(sec*1000);store.set(KEY,sec);};
F.setlimit=a=>{if(!a.length)return S(TIME_LIMIT/1000);const v=a[0];if(!v||isStr(v)||!v.d||v.d.length!==1)throw Error('setlimit: a number of seconds is expected');setLim(v.d[0]);return S(TIME_LIMIT/1000);};
F.getlimit=a=>S(TIME_LIMIT/1000);
MENUS.Control.push('-',['Execution time limit…','',()=>{askName('Time limit for one run (seconds)',String(TIME_LIMIT/1000),v=>{const n=parseFloat(v);try{setLim(n);$('#stState').textContent='Time limit: '+n+' s';}catch(e){$('#stState').textContent=e.message;}});}]);
addHelp(`cat:Run control
setlimit|setlimit(seconds)|Set how long one run may take before NumLab Gamma stops a runaway loop (1-3600 s, default 10). Without argument it returns the current limit. getlimit() returns it too.|setlimit(30)`);
nlTest('step114','disp(getlimit())','10');
nlTest('step114','old=getlimit(); setlimit(2); k=0; try, while %t, k=k+1; end, catch, disp("stopped"), end; setlimit(old)','stopped');
nlTest('step114','try, setlimit(0), catch, disp("bad"), end','bad');
addNews('Step 114 – Run control','Runaway loops are now stopped by a time limit (default 10 s) instead of an operation count. Change it with setlimit(seconds) or Control ▸ Execution time limit… The setting is remembered.');
})();


