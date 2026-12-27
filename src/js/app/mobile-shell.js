(function(){
  var mq=matchMedia('(max-width:900px)'),body=document.body;
  var ios=/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  function mob(){return mq.matches;}
  // viewport: safe areas, no accidental pinch-zoom, keyboard resizes layout
  var vp=document.querySelector('meta[name=viewport]');
  if(vp&&matchMedia('(pointer:coarse)').matches)vp.setAttribute('content','width=device-width, initial-scale=1, maximum-scale=1, viewport-fit=cover, interactive-widget=resizes-content');
  else if(vp)vp.setAttribute('content','width=device-width, initial-scale=1, viewport-fit=cover');
  // view switcher
  var views=['code','console','files','vars'],cur='code';
  try{var sv=JSON.parse(localStorage.getItem('numlab_mv'));if(views.indexOf(sv)>=0)cur=sv;}catch(e){}
  function setView(v){
    cur=v;body.dataset.mv=v;
    [].forEach.call(document.querySelectorAll('#bnav button'),function(b){b.classList.toggle('on',b.dataset.v===v);});
    try{localStorage.setItem('numlab_mv',JSON.stringify(v));}catch(e){}
    if(v==='console'){var c=document.getElementById('conScroll');if(c)c.scrollTop=c.scrollHeight;}
    kbShow();
  }
  window.nlSetView=setView;
  document.getElementById('bnav').addEventListener('click',function(e){var b=e.target.closest('button');if(b)setView(b.dataset.v);});
  // tapping a file opens it (double-click is awkward on touch)
  var fl=document.getElementById('fileList');
  fl.addEventListener('click',function(e){
    if(!mob())return;
    var f=e.target.closest('.fi');
    if(!f||!f.dataset.n||e.target.closest('.a,.x,[data-ren],[data-dup],[data-del],[data-fold],[data-at]'))return;
    if(typeof openDoc==='function'){openDoc(f.dataset.n);setView('code');}
  });
  // Run from other tabs jumps to the console
  document.querySelectorAll('#toolbar [data-act=run],#toolbar [data-act=sel]').forEach(function(b){
    b.addEventListener('click',function(){if(mob()&&cur!=='code'&&cur!=='console')setView('console');},true);
  });
  // iOS has no long-press context menu: emulate it on the variable list (plot, etc.)
  if(ios){
    var vl=document.getElementById('varList'),t=null,sx=0,sy=0;
    vl.addEventListener('touchstart',function(e){
      var p=e.touches[0];sx=p.clientX;sy=p.clientY;var tg=e.target;
      t=setTimeout(function(){tg.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true,clientX:sx,clientY:sy}));},550);
    },{passive:true});
    vl.addEventListener('touchmove',function(e){var p=e.touches[0];if(Math.abs(p.clientX-sx)+Math.abs(p.clientY-sy)>10){clearTimeout(t);}},{passive:true});
    ['touchend','touchcancel'].forEach(function(n){vl.addEventListener(n,function(){clearTimeout(t);},{passive:true});});
  }
  // symbol keys above the keyboard
  var ta=document.getElementById('ta'),kb=document.getElementById('kbar');
  var K=[['⇥','\t'],['◀','left'],['▶','right'],['( )','()',1],['[ ]','[]',1],['{ }','{}',1],['"','"'],["'","'"],['=','='],['<','<'],['>','>'],[';',';'],[',',','],['.','.'],['*','*'],['/','/'],['^','^'],['+','+'],['-','-'],[':',':'],['~','~'],['%','%'],['$','$'],['&','&'],['|','|'],['!','!'],['@','@'],['▶ Run','run']];
  kb.innerHTML=K.map(function(k,i){return '<button data-i="'+i+'"'+(k[1]==='run'?' class="run"':'')+'>'+k[0]+'</button>';}).join('');
  function ins(txt,back){
    ta.focus();
    var ok=false;try{ok=document.execCommand('insertText',false,txt);}catch(e){}
    if(!ok){var s=ta.selectionStart;ta.setRangeText(txt,s,ta.selectionEnd,'end');ta.dispatchEvent(new Event('input',{bubbles:true}));}
    if(back){var p=ta.selectionStart-back;ta.setSelectionRange(p,p);}
  }
  kb.addEventListener('pointerdown',function(e){if(e.target.closest('button'))e.preventDefault();});
  kb.addEventListener('click',function(e){
    var b=e.target.closest('button');if(!b)return;var k=K[+b.dataset.i];
    if(k[1]==='run'){if(typeof runDoc==='function')runDoc();return;}
    if(k[1]==='left'||k[1]==='right'){ta.focus();var p=Math.max(0,Math.min(ta.value.length,ta.selectionStart+(k[1]==='left'?-1:1)));ta.setSelectionRange(p,p);return;}
    if(k[1]==='\t'){ins('    ');return;}
    ins(k[1],k[2]?1:0);
  });
  function kbShow(){kb.classList.toggle('show',mob()&&document.activeElement===ta);}
  ta.addEventListener('focus',kbShow);ta.addEventListener('blur',function(){setTimeout(kbShow,150);});
  mq.addEventListener&&mq.addEventListener('change',function(){setView(cur);});
  setView(cur);
})();

