/* ---- Step 13 ---- */
function saveSession(){if(window.nlRestoring)return;try{if(act>=0&&docs[act])docs[act].text=ta.value;store.set('numlab_session',{d:docs.map(x=>({n:x.name,t:x.text,y:x.dirty})),a:act,f:fsize});}catch(e){}}
function restoreSession(){const s=store.get('numlab_session',null);if(!s||!s.d||!s.d.length)return false;docs.length=0;s.d.forEach(x=>docs.push({name:x.n,text:x.t,dirty:!!x.y}));act=-1;if(s.f&&s.f!==fsize)fontSize(s.f-fsize);togglePanel('pEditor',true);switchDoc(Math.max(0,Math.min(s.a,docs.length-1)));return true;}
setInterval(saveSession,2500);addEventListener('beforeunload',saveSession);
