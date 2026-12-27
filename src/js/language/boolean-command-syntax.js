/* ===== Step 122 (plan step 1/20): audit fixes – boolean matrices keep type in [ ], command syntax (hold on, grid on, box off, close all, format long) ===== */
(function(){
const h1=hcat,v1=vcat;
hcat=function(l){const r=h1(l);if(r&&l.length>1&&!isStr(r)&&l.every(x=>x&&x.b))r.b=true;return r;};
vcat=function(l){const r=v1(l);if(r&&l.length>1&&!isStr(r)&&l.every(x=>x&&x.b))r.b=true;return r;};
const NOC=/^(if|then|else|elseif|end|for|while|do|select|case|otherwise|switch|try|catch|function|endfunction|return|break|continue|global|clear|clc|who|whos|help|exec|load|save|apropos|disp|arguments|abort|quit|exit|resume)$/;
const CW=new Set(['hold','grid','box','axis','close','format','clf','clearvars','warning','mode','lines','xdel','profile','pause']);
const p1=preprocess;
preprocess=function(text){
  const st=p1(text);
  st.forEach(q=>{const m=/^([a-z]+)\s+([A-Za-z][\w.]*(?:\s+[A-Za-z][\w.]*)?)$/.exec(q.text);
    const w=/^\s*([A-Za-z_]\w*)\s+([A-Za-z_.\/][\w.\/:-]*(?:\s+[A-Za-z_.\/][\w.\/:-]*)*)\s*$/.exec(q.text); /* any function: name word word */
    if(w&&!CW.has(w[1])&&!NOC.test(w[1])&&(F[w[1]]||FM[w[1]]||funcs.has(w[1]))&&!scope.has(w[1])&&!/^(then|do|else)$/.test(w[2])){q.text=w[1]+'('+w[2].split(/\s+/).map(x=>'"'+x+'"').join(',')+')';return;}
    if(m&&CW.has(m[1])&&!/^(if|for|while|end|else|do|then)$/.test(m[2])&&!/\s*=/.test(q.text))q.text=m[1]+'('+m[2].split(/\s+/).map(w=>'"'+w+'"').join(',')+')';});
  return st;
};
if(!F.hold){let HOLD=false;F.hold=a=>{const v=a.length&&isStr(a[0])?a[0].str:'';if(v==='on')HOLD=true;else if(v==='off')HOLD=false;else HOLD=!HOLD;return null;};}
addNews('Step 122 – audit fixes','Matrix columns are now aligned on the decimal point like Scilab (3.  4.); [%t %f] stays boolean (T F); command syntax works: hold on, grid on, close all, format long.');
nlTest('step122','x=[1.5 2.5;3 4]; disp(x)','3.    4.');
nlTest('step122','disp([%t %f])','T');
nlTest('step122','hold on; disp(1)','1');
nlTest('step122','disp(-[1.5 2])','-1.5  -2.');
})();

