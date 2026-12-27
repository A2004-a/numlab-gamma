/* ===== Step 134 (plan step 4/20): Variable Editor v2 ===== */
try{(function(){
/* Step 4: Variable Editor v2 – numeric/boolean/complex/string, expressions in cells, add/delete rows & columns, transpose, copy/paste, keyboard navigation, editvar() */
const VE_MAX=6000;
function veText(v,k){
  if(v.b)return v.d[k]?'T':'F';
  if(v.im){const re=v.d[k],im=v.im[k];return fmtPlain(re)+(im<0?'-':'+')+fmtPlain(Math.abs(im))+'*%i';}
  const x=v.d[k];return Number.isNaN(x)?'Nan':!isFinite(x)?(x<0?'-Inf':'Inf'):String(x);
}
function veParse(t,isB){
  t=t.trim();
  if(isB){if(/^(t|true|%t|1)$/i.test(t))return{re:1};if(/^(f|false|%f|0)$/i.test(t))return{re:0};return null;}
  if(/^nan$/i.test(t))return{re:NaN};if(/^[+]?inf$/i.test(t))return{re:Infinity};if(/^-inf$/i.test(t))return{re:-Infinity};
  if(/^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i.test(t))return{re:parseFloat(t)};
  try{const r=F.evstr([STR(t)]);if(r&&!isStr(r)&&r.d&&r.d.length===1)return{re:r.d[0],im:r.im?r.im[0]:0};}catch(e){}
  return null;
}
openVarEditor=function(name){
  const v=globalScope.get(name);
  if(!v||v.fn)return false;
  if(isStr(v)){
    modal('Variable Editor: '+name+'  (string)','<textarea id="veStr" style="width:100%;height:160px;font:13px var(--mono);box-sizing:border-box"></textarea>',[['Cancel'],['Save','pri']],b=>{if(b!=='Save')return;globalScope.set(name,STR($('#veStr').value));refreshVars();$('#stState').textContent='Updated '+name;});
    $('#veStr').value=v.str;return true;
  }
  if(v.r*v.c>VE_MAX||v.str!==undefined||v.items!==undefined||v.sp||!Array.isArray(v.d)||Object.keys(v).some(k=>!['r','c','d','b','it','im'].includes(k)&&v[k]))return false; // polynomials, dates, hypermatrices... would lose their type
  const isB=!!v.b;let R=v.r,C=v.c,T=[],cur=[0,0],cplx=!!v.im;
  for(let i=0;i<R;i++){T.push([]);for(let j=0;j<C;j++)T[i].push(veText(v,i*C+j));}
  const mask=$('#mask');
  function grab(){$$('#mbody input[data-r]').forEach(inp=>{if(T[+inp.dataset.r])T[+inp.dataset.r][+inp.dataset.c]=inp.value;});}
  function render(){
    let h='<div class="vetb" style="display:flex;flex-wrap:wrap;gap:4px;margin-bottom:6px">'+
      [['+Row','addr'],['+Col','addc'],['−Row','delr'],['−Col','delc'],['Transpose','tr'],['Copy','cp'],['Paste','ps']].map(b=>'<button data-ve="'+b[1]+'" style="padding:3px 8px">'+b[0]+'</button>').join('')+
      '<span style="flex:1"></span><span id="veInfo" style="font:12px var(--mono);align-self:center;color:var(--muted)">'+R+'×'+C+(isB?' boolean':v.it?' '+v.it:cplx?' complex':'')+'</span></div>'+
      '<div style="overflow:auto;max-height:50vh"><table class="grid"><tr><th></th>'+Array.from({length:C},(_,j)=>'<th>'+(j+1)+'</th>').join('')+'</tr>';
    for(let i=0;i<R;i++){h+='<tr><th>'+(i+1)+'</th>';for(let j=0;j<C;j++)h+='<td style="padding:0"><input data-r="'+i+'" data-c="'+j+'" value="'+esc(T[i][j])+'" style="width:84px;border:0;background:transparent;color:inherit;font:12px var(--mono);padding:2px 3px;box-sizing:border-box"></td>';h+='</tr>';}
    $('#mbody').innerHTML=h+'</table></div><p class="empty-msg" style="margin:6px 0 0">Cells accept numbers or expressions (1/3, sqrt(2), %pi). Enter/↑/↓ move between cells.</p>';
    const f=$('#mbody input[data-r="'+Math.min(cur[0],R-1)+'"][data-c="'+Math.min(cur[1],C-1)+'"]');if(f&&R*C)f.focus();
  }
  function setZero(){return isB?'F':'0';}
  const body=()=>$('#mbody');
  modal('Variable Editor: '+name+'  ('+R+'×'+C+')','',[['Cancel'],['Save','pri']],b=>{
    if(b!=='Save')return;
    grab();const d=[],im=[],wrong=[];let anyIm=false;
    for(let i=0;i<R;i++)for(let j=0;j<C;j++){const p=veParse(T[i][j],isB);if(!p){wrong.push([i,j]);continue;}d.push(p.re);im.push(p.im||0);if(p.im)anyIm=true;}
    if(wrong.length){ // keep the dialog open and show the cells
      $$('#mbody input[data-r]').forEach(x=>{const w=wrong.some(q=>q[0]===+x.dataset.r&&q[1]===+x.dataset.c);x.style.background=w?'rgba(220,38,38,.25)':'transparent';if(w)x.setAttribute('aria-invalid','true');else x.removeAttribute('aria-invalid');});
      const f=$('#mbody input[aria-invalid]');if(f){f.focus();f.select();}$('#veInfo').textContent=wrong.length+(wrong.length===1?' cell is':' cells are')+' not a '+(isB?'boolean (T or F)':'number');$('#veInfo').style.color='var(--err)';return false;}
    let nv=M(R,C,d,isB);if(anyIm&&!isB)nv.im=im;if(v.it&&F[v.it])nv=F[v.it]([nv]);
    globalScope.set(name,nv);refreshVars();$('#stState').textContent='Updated '+name+' ('+R+'×'+C+')';
  });
  render();
  body().onclick=e=>{
    const bt=e.target.closest('button[data-ve]');if(!bt)return;grab();
    const k=bt.dataset.ve,r=Math.min(cur[0],R-1),c=Math.min(cur[1],C-1);
    if(k==='addr'){T.splice(r+1,0,Array.from({length:C},setZero));R++;cur[0]=r+1;}
    else if(k==='addc'){T.forEach(row=>row.splice(c+1,0,setZero()));C++;cur[1]=c+1;}
    else if(k==='delr'&&R>1){T.splice(r,1);R--;}
    else if(k==='delc'&&C>1){T.forEach(row=>row.splice(c,1));C--;}
    else if(k==='tr'){const N=Array.from({length:C},(_,j)=>Array.from({length:R},(_,i)=>T[i][j]));T=N;[R,C]=[C,R];}
    else if(k==='cp'){const s=T.map(r=>r.join('\t')).join('\n');try{navigator.clipboard.writeText(s);}catch(_){}$('#stState').textContent='Copied '+R+'×'+C+' cells';return;}
    else if(k==='ps'){const go=s=>{const rows=s.replace(/\r/g,'').split('\n').filter(x=>x.length).map(x=>x.split(/\t|,|;/));if(!rows.length)return;grab();const r0=Math.min(cur[0],R-1),c0=Math.min(cur[1],C-1);
        rows.forEach((row,i)=>row.forEach((t,j)=>{while(r0+i>=R){T.push(Array.from({length:C},setZero));R++;}while(c0+j>=C){T.forEach(rr=>rr.push(setZero()));C++;}T[r0+i][c0+j]=t.trim();}));render();};
      if(navigator.clipboard&&navigator.clipboard.readText)navigator.clipboard.readText().then(go).catch(()=>{const s=prompt('Paste cells (tab/comma separated):');if(s)go(s);});else{const s=prompt('Paste cells (tab/comma separated):');if(s)go(s);}return;}
    render();$('#mt').textContent='Variable Editor: '+name+'  ('+R+'×'+C+')';
  };
  body().onfocusin=e=>{const i=e.target;if(i.dataset&&i.dataset.r!==undefined)cur=[+i.dataset.r,+i.dataset.c];};
  body().onkeydown=e=>{const i=e.target;if(!i.dataset||i.dataset.r===undefined)return;let r=+i.dataset.r,c=+i.dataset.c,m=null;
    if(e.key==='Enter'||e.key==='ArrowDown')m=[Math.min(r+1,R-1),c];else if(e.key==='ArrowUp')m=[Math.max(r-1,0),c];
    if(m){e.preventDefault();const t=body().querySelector('input[data-r="'+m[0]+'"][data-c="'+m[1]+'"]');if(t){t.focus();t.select();}}};
  return true;
};
F.editvar=a=>{if(!a.length||!isStr(a[0]))throw Error('editvar: editvar("name")');const n=a[0].str;if(!globalScope.has(n))throw Error('editvar: variable '+n+' does not exist');setTimeout(()=>{if(!openVarEditor(n))Hooks.emit('editvar: '+n+' cannot be edited here.','err');},0);return M(0,0,[]);};
addNews('Step 4 – Variable Editor','Double-click any variable: edit numbers, booleans, complex values and strings; expressions in cells; add/delete rows and columns; transpose; copy/paste; editvar("x").');

})();}catch(e){console.error('patch failed',e);}
