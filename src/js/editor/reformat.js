/* ---- Step 38 ---- */
function reformat(txt,w){const ind=n=>' '.repeat(Math.max(0,n)*w);let d=0;
 return txt.split('\n').map(raw=>{const t=raw.trim();if(!t)return '';const code=t.replace(/'[^']*'|"[^"]*"/g,'""').replace(/\/\/.*$/,'').trim(),m=code.match(/^[A-Za-z_]\w*/),kw=m?m[0]:'';
  const closeFirst=/^(end|endfunction|else|elseif|case|catch)$/.test(kw);if(closeFirst)d=Math.max(0,d-1);const line=ind(d)+t;
  const oneLine=/\bend(function)?\s*;?$/.test(code)&&/^(if|for|while|function|select|switch|try)$/.test(kw);
  if(/^(if|for|while|function|select|switch|try|else|elseif|case|catch)$/.test(kw)&&!oneLine)d++;return line;}).join('\n');}
function reformatDoc(){if(act<0)return;const s0=ta.selectionStart,e0=ta.selectionEnd,v=ta.value,sel=e0>s0&&v.slice(s0,e0).includes('\n');
 if(sel){const a=v.lastIndexOf('\n',s0-1)+1;let b=v.indexOf('\n',e0);if(b<0)b=v.length;ins(reformat(v.slice(a,b),window.TABW||4),a,b);}
 else{const nv=reformat(v,window.TABW||4);if(nv!==v){ins(nv,0,v.length);}}$('#stState').textContent='Code reformatted';}
ta.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&!e.shiftKey&&e.key.toLowerCase()==='i'){e.preventDefault();reformatDoc();}},true);
MENUS.Edit.splice(6,0,['Reformat code (indent)','Ctrl+I',reformatDoc]);
