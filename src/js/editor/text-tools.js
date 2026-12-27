/* ---- Step 39 ---- */
function txtTool(kind){if(act<0)return;const v=ta.value,s0=ta.selectionStart,e0=ta.selectionEnd,has=e0>s0;
 if(kind==='up'||kind==='low'){if(!has)return;const t=v.slice(s0,e0);ins(kind==='up'?t.toUpperCase():t.toLowerCase(),s0,e0);ta.setSelectionRange(s0,e0);return;}
 if((kind==='sort'||kind==='join')&&(!has||!v.slice(s0,e0).includes('\n'))){$('#stState').textContent='Select the lines to '+kind+' first';return;}
 const a=has?v.lastIndexOf('\n',s0-1)+1:0;let b=has?v.indexOf('\n',e0>s0&&v[e0-1]==='\n'?e0-1:e0):v.length;if(b<0)b=v.length;const L=v.slice(a,b).split('\n');let R;
 if(kind==='trim')R=L.map(x=>x.replace(/[ \t]+$/,''));
 else if(kind==='sort')R=L.slice().sort((p,q)=>p.localeCompare(q));
 else if(kind==='uniq')R=L.filter((x,i)=>!i||x!==L[i-1]);
 else if(kind==='join')R=[L.map((x,i)=>i?x.trim():x.replace(/\s+$/,'')).join(' ')];
 else if(kind==='tabs')R=L.map(x=>x.replace(/\t/g,' '.repeat(window.TABW||4)));
 const n=R.join('\n');if(n!==L.join('\n'))ins(n,a,b);$('#stState').textContent='Done: '+kind+' ('+L.length+' line'+(L.length>1?'s':'')+')';}
[['Trim trailing whitespace','trim'],['Sort selected lines','sort'],['Remove duplicate adjacent lines','uniq'],['Join lines','join'],['Convert tabs to spaces','tabs'],['UPPERCASE selection','up'],['lowercase selection','low']].forEach(x=>MENUS.Edit.push(x[0]==='Trim trailing whitespace'?'-':null,[x[0],'',()=>txtTool(x[1])]));
MENUS.Edit=MENUS.Edit.filter(Boolean);
