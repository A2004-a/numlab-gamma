/* ---- Step 48 ---- */
const msgText=a=>a.filter(isStr).map(v=>v.str);
Object.assign(F,{
 messagebox:a=>{const t=msgText(a);modal(t[1]||'Message','<div style="white-space:pre-wrap">'+esc(t[0]||'')+'</div>',[['OK','pri']]);return S(1);},
 x_message:a=>F.messagebox(a),
 input:a=>{const p=isStr(a[0])?a[0].str:'Enter a value:',asStr=a[1]&&isStr(a[1])&&a[1].str==='s',r=window.prompt(p,'');if(r===null)throw Error('input: cancelled');if(asStr)return STR(r);const k='__inp__';execText(k+' = '+r.replace(/[;,\s]+$/,'')+';');const v=scope.get(k);scope.delete(k);return v;},
 x_dialog:a=>{const r=window.prompt(isStr(a[0])?a[0].str:'Enter text:',isStr(a[1])?a[1].str:'');return r===null?M(0,0,[]):STR(r);},
 isdesktop:()=>BOOL(true),
 gettext:a=>a[0]
});
