(function(){
  var btn=document.getElementById('installBtn'),help=document.getElementById('installHelp'),
      txt=document.getElementById('installHelpTxt'),ok=document.getElementById('installHelpOk'),dp=null;
  var standalone=window.matchMedia('(display-mode: standalone)').matches||window.navigator.standalone===true;
  var ua=navigator.userAgent,isIOS=/iphone|ipad|ipod/i.test(ua)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  function show(m){txt.innerHTML=m;help.classList.add('show');}
  ok.onclick=function(){help.classList.remove('show');};
  help.addEventListener('click',function(e){if(e.target===help)help.classList.remove('show');});
  if(!standalone&&btn){
    btn.classList.add('show');
    window.addEventListener('beforeinstallprompt',function(e){e.preventDefault();dp=e;window.__nlDP=e;btn.classList.add('show');window.__nlRefresh&&window.__nlRefresh();});
    btn.addEventListener('click',async function(){
      if(dp){dp.prompt();try{await dp.userChoice;}catch(_){}dp=null;btn.classList.remove('show');return;}
      if(isIOS)show('Tap the <b>Share</b> button in Safari, then <b>Add to Home Screen</b>.');
      else show('Open your browser menu (⋮) and choose <b>Install app</b> or <b>Add to Home Screen</b>. If you opened this as a saved file, keep it on your device and open it in Chrome — it works fully offline.');
    });
    window.addEventListener('appinstalled',function(){btn.classList.remove('show');dp=null;window.__nlDP=null;window.__nlInstalled=true;window.__nlRefresh&&window.__nlRefresh();});
  }
})();
/* ===== Step 150 (plan step 2/20): display & formatting – C-exact %g/%G, %*d and %.*f, %ld/%lf length modifiers, tostring, %io ===== */
try{(function(){
CONSTS['%io']=()=>({r:1,c:2,d:[5,6]});
F.tostring=a=>{
  if(!a.length)throw Error('tostring: Wrong number of input arguments: 1 expected.');
  const v=a[0];
  if(isStr(v))return v;
  return F.string([v]);
};
addHelp(`cat:Display
tostring|tostring(x)|Convert a value to a string (matrices give a string matrix), using the display digits.|tostring(%pi)
%io|%io(1) %io(2)|Two-element vector [stdin stdout] of file descriptors, as used by print(%io(2),x) and mprintf.|%io(2)`);
addHelp(`cat:Strings & formatting
sprintf|sprintf(fmt, a1, ...)|C-style formatting. Supports %d %i %u %f %e %E %g %G %x %X %o %c %s, flags - + 0 space #, width and precision (also * for either), and length modifiers l h ll. %g follows C rules (e.g. 1e-05, 1e+06, 0.0001).|sprintf('%g',1e-5)`);
nlTest('step150',"mprintf('%g|%g|%g|%g\\n',100000,1e6,0.0001,1e-5)",'100000|1e+06|0.0001|1e-05');
nlTest('step150',"mprintf('%g|%g\\n',123456789,2.5e10)",'1.23457e+08|2.5e+10');
nlTest('step150',"mprintf('%G\\n',2.5e10)",'2.5E+10');
nlTest('step150',"mprintf('%.3g|%.10g\\n',%pi,%pi)",'3.14|3.141592654');
nlTest('step150',"mprintf('%#g\\n',1)",'1.00000');
nlTest('step150',"mprintf('%g %g\\n',0,0.5)",'0 0.5');
nlTest('step150',"mprintf('%*d|%-*d|\\n',5,42,4,7)",'   42|7   |');
nlTest('step150',"mprintf('%.*f\\n',2,%pi)",'3.14');
nlTest('step150',"mprintf('%ld %lf\\n',5,2.5)",'5 2.500000');
nlTest('step150',"disp(sprintf('%g',1e-4))",'0.0001');
nlTest('step150',"disp(tostring(%pi))",'3.1415927');
nlTest('step150',"disp(tostring('abc'))",'abc');
nlTest('step150',"disp(typeof(tostring(1)))",'string');
nlTest('step150',"x=%io; disp(x(2))",'6.');
addNews('Step 150 – Display & formatting','sprintf/mprintf %g and %G now follow C exactly (1e-05, 1e+06, 2.5E+10), plus * width/precision (%*d, %.*f), l/h length modifiers, tostring() and %io.');
})();}catch(e){console.error('step 150 failed',e);}

