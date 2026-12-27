/* ---- Step 37 ---- */
const sArg=(v,n)=>{if(!v||!isStr(v))throw Error(n+': string expected');return v.str;};
Object.assign(F,{
 ascii:a=>{if(isStr(a[0]))return M(1,a[0].str.length,[...a[0].str].map(c=>c.charCodeAt(0)));let s='';const d=a[0].d;for(let i=0;i<d.length;i+=8192)s+=String.fromCharCode(...d.slice(i,i+8192));return STR(s);},
 part:a=>{const s=sArg(a[0],'part');return STR(a[1].d.map(i=>s[i-1]||' ').join(''));},
 strindex:a=>{const s=sArg(a[0],'strindex'),t=sArg(a[1],'strindex'),r=[];if(t)for(let i=s.indexOf(t);i>=0;i=s.indexOf(t,i+1))r.push(i+1);return r.length?M(1,r.length,r):M(0,0,[]);},
 justify:a=>{const s=sArg(a[0],'justify'),w=num(a[1],'justify'),m=a[2]?sArg(a[2],'justify'):'l';return STR(m==='r'?s.padStart(w):m==='c'?s.padStart(Math.floor((w+s.length)/2)).padEnd(w):s.padEnd(w));},
 isalphanum:a=>BOOL(/^[A-Za-z0-9]+$/.test(sArg(a[0],'isalphanum'))),
 strcount:a=>{const s=sArg(a[0],'strcount'),t=sArg(a[1],'strcount');return S(t?s.split(t).length-1:0);},
 capitalize:a=>{const s=sArg(a[0],'capitalize');return STR(s.charAt(0).toUpperCase()+s.slice(1));},
 strrepeat:a=>STR(sArg(a[0],'strrepeat').repeat(Math.max(0,num(a[1],'strrepeat'))))
});
