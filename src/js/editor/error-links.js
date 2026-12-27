/* ---- Step 15 ---- */
function jumpTo(ln){const L=ta.value.split('\n');let p=0;for(let i=0;i<ln-1&&i<L.length;i++)p+=L[i].length+1;ta.focus();ta.setSelectionRange(p,p+(L[ln-1]||'').length);scrollToPos(p);}
function errLink(name,ln){const a=document.createElement('a');a.textContent='  ↳ go to line '+ln+'\n';a.className='err';a.style.cssText='cursor:pointer;text-decoration:underline';a.onclick=()=>{const i=docs.findIndex(d=>d.name===name);if(i>=0){if(i!==act)switchDoc(i);jumpTo(ln);}};out.appendChild(a);scrollEnd();}
