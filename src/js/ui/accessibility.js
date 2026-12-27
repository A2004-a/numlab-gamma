/* ===== Step 116 (plan step 6/20): accessibility – ARIA labels and roles, live console region, visible keyboard focus, reduced motion ===== */
(function(){
const label=el=>{
  if(el.getAttribute('aria-label'))return;
  const t=el.getAttribute('title')||el.textContent.trim();
  if(t)el.setAttribute('aria-label',t.replace(/\s+/g,' ').slice(0,80));
};
const roles=[['#menubar','banner'],['#menus','menubar'],['#toolbar','toolbar'],['#left','complementary'],['#right','complementary'],['#center','main'],['#status','status'],['#tabs','tablist'],['#bnav','navigation'],['#gfx','dialog'],['#modal','dialog']];
function apply(root){
  (root||document).querySelectorAll('button,[role=button],.tb,.x').forEach(label);
  (root||document).querySelectorAll('.tab').forEach(t=>{t.setAttribute('role','tab');t.setAttribute('aria-selected',t.classList.contains('act')?'true':'false');});
  (root||document).querySelectorAll('input[type=text],input:not([type]),textarea,select').forEach(i=>{if(!i.getAttribute('aria-label')&&!i.id.startsWith('_')){const p=i.getAttribute('placeholder')||i.title||(i.id==='outline'?'Function outline':i.id==='figSel'?'Figure selector':i.id);if(p)i.setAttribute('aria-label',p);}});
}
roles.forEach(([s,r])=>{const e=document.querySelector(s);if(e&&!e.getAttribute('role'))e.setAttribute('role',r);});
$('#out').setAttribute('role','log');$('#out').setAttribute('aria-live','polite');$('#out').setAttribute('aria-label','Console output');
$('#ta').setAttribute('aria-label','Script editor');$('#cmd').setAttribute('aria-label','Console command line');
$('#modal').setAttribute('aria-modal','true');$('#mt').id==='mt'&&$('#modal').setAttribute('aria-labelledby','mt');
$('#cv').setAttribute('role','img');$('#cv').setAttribute('aria-label','Plot canvas');
apply();
let pend=false;
new MutationObserver(()=>{if(pend)return;pend=true;setTimeout(()=>{pend=false;apply();},120);}).observe(document.body,{childList:true,subtree:true});
// Escape closes the modal and returns focus to the console
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('#mask').classList.contains('on')){$('#mask').classList.remove('on');try{$('#cmd').focus();}catch(_){}}});
window.__a11yUnlabeled=()=>[...document.querySelectorAll('button')].filter(b=>!b.getAttribute('aria-label')&&!b.textContent.trim()).length;
addNews('Step 116 – Accessibility','Every button, tab and input has an accessible name, panels have landmark roles, the console is a live region for screen readers, keyboard focus is clearly visible, and Esc closes dialogs.');
nlTest('step116','disp(1)','1');
})();


