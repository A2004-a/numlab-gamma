/* ---- Step 57: language utilities, output and calendar ---- */
['zeros','ones','rand','randn','eye'].forEach(nm=>{const old=F[nm];F[nm]=a=>(a.length===1&&a[0]&&!isStr(a[0])&&!a[0].fn&&(a[0].r>1||a[0].c>1))?old([S(a[0].r),S(a[0].c)]):old(a);});
const size57=F.size;
const clsName=v=>v.fn?'function_handle':isStr(v)?'char':v.b?'logical':'double';
const isLeapY=y=>(y%4===0&&y%100!==0)||y%400===0;
const monthDays=(y,m)=>[31,isLeapY(y)?29:28,31,30,31,30,31,31,30,31,30,31][m-1];
const MONTHS=['January','February','March','April','May','June','July','August','September','October','November','December'];
const dow=(y,m,d)=>new Date(Date.UTC(y,m-1,d)).getUTCDay();
Object.assign(F,{
  size:a=>{if(a[1]&&isStr(a[1])&&a[1].str==='*')return S(isStr(a[0])?a[0].str.length:a[0].d.length);return size57(a);},
  evalc:a=>{
    const src=sarg(a,0,'evalc');let buf='';const oe=Hooks.emit,ow=Hooks.write;
    Hooks.emit=t=>{buf+=t.endsWith('\n')?t:t+'\n';};Hooks.write=t=>{buf+=t;};
    try{execText(src);}finally{Hooks.emit=oe;Hooks.write=ow;}
    return STR(buf.replace(/\n$/,''));
  },
  fprintf:a=>{
    if(!a.length)throw Error('fprintf: format string expected');
    let k=0;if(!isStr(a[0])&&isS(a[0])&&a.length>1&&isStr(a[1]))k=1;
    if(!isStr(a[k]))throw Error('fprintf: format string expected');
    Hooks.write(sprintfJS(a[k].str,a.slice(k+1)));return null;
  },
  fdisp:a=>{F.disp([a[a.length-1]]);return null;},
  class:a=>STR(clsName(a[0])),
  isa:a=>{const c=clsName(a[0]),q=sarg(a,1,'isa');return BOOL(q===c||((q==='numeric'||q==='float')&&c==='double'));},
  type:a=>S(a[0].fn?13:isStr(a[0])?10:a[0].b?4:1),
  ifthenel:a=>truthy(a[0])?a[1]:a[2],
  iff:a=>truthy(a[0])?a[1]:a[2],
  isvarname:a=>BOOL(isStr(a[0])&&/^[A-Za-z_]\w*$/.test(a[0].str)&&!KW.has(a[0].str)),
  clearvars:a=>F.clear(a),exist:a=>F.exists(a),
  print_usage:()=>{throw Error('Invalid call: check the number and type of the arguments (see help <function>)');},
  pause:()=>null,quit:()=>{Hooks.emit(' NumLab Gamma runs in the browser: close the tab to quit.');return null;},exit:()=>F.quit([]),
  timeit:a=>{
    const f=a[0];if(!f||!f.fn)throw Error('timeit: timeit(f) needs a function handle with no arguments');
    let n=0;const t0=performance.now();do{callFn(f,[]);n++;}while(performance.now()-t0<50&&n<5000);
    return S((performance.now()-t0)/n/1000);
  },
  isleap:a=>mapB(a[0],y=>isLeapY(y)?1:0),
  eomday:a=>elem(a[0],a[1],(y,m)=>{if(m<1||m>12)throw Error('eomday: month must be 1..12');return monthDays(y,m);}),
  weekday:a=>FM.weekday(a)[0],
  datenum:a=>{const y=num(a[0],'datenum'),m=num(a[1],'datenum'),d=a[2]?num(a[2],'datenum'):1;const t=[3,4,5].map(k=>a[k]?num(a[k],'datenum'):0);return S(Date.UTC(y,m-1,d)/864e5+719529+(t[0]*3600+t[1]*60+t[2])/86400);},
  calendar:a=>{
    const now=new Date(),y=a[0]?intArg(a[0],'calendar'):now.getFullYear(),m=a[1]?intArg(a[1],'calendar'):now.getMonth()+1;
    if(m<1||m>12)throw Error('calendar: month must be 1..12');
    const title=MONTHS[m-1]+' '+y,pad=Math.max(0,Math.floor((20-title.length)/2));
    let t=' '.repeat(pad)+title+'\nSu Mo Tu We Th Fr Sa\n',col=dow(y,m,1);t+='   '.repeat(col);
    for(let d=1;d<=monthDays(y,m);d++){t+=String(d).padStart(2)+(col===6?'\n':' ');col=(col+1)%7;}
    Hooks.emit(t.replace(/ $/,''));return null;
  }
});
FM.weekday=a=>{const y=num(a[0],'weekday'),m=num(a[1],'weekday'),d=num(a[2],'weekday'),w=dow(y,m,d);return[S(w+1),STR(['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][w])];};
addHelp(String.raw`cat:Language and utilities (step 57)
zeros/ones/rand/randn/eye|zeros(A)|With a matrix argument they return an array of the same size (Scilab style): ones(A) has the shape of A.|ones([1 2; 3 4])
size|size(A, '*')|Total number of elements (also size(A,'r') rows and size(A,'c') columns).|size(ones(3, 4), '*')
evalc|evalc(s)|Run the statements in string s and return everything they print as a string.|evalc('disp(1:3)')
fprintf|fprintf(fmt, args)|Formatted output; fprintf(1, fmt, args) is accepted too.|fprintf('%d squared is %d\n', 7, 49)
fdisp|fdisp(fid, x)|Display x (the file id is ignored).|fdisp(1, [1 2 3])
class/isa/type|class(x)|Type name ('double', 'logical', 'char', 'function_handle'), a type test, or Scilab's numeric type code (1 numbers, 4 boolean, 10 string, 13 function).|class(1 == 1)
iff/ifthenel|iff(cond, a, b)|Choose between two values inside an expression.|iff(3 > 2, 'yes', 'no')
isvarname|isvarname(s)|True when s is a valid variable name.|isvarname('x1')
timeit|timeit(f)|Average run time in seconds of a function handle with no arguments.|timeit(@() sum(rand(1, 1000)))
isleap/eomday|isleap(year)|Leap-year test, and the number of days in a month: eomday(y, m).|eomday(2024, 2)
weekday|[n, name] = weekday(y, m, d)|Day of the week (1 = Sunday) and its name.|[n, s] = weekday(2026, 10, 27)
datenum|datenum(y, m, d)|Serial day number (compatible with now()).|datenum(2026, 1, 1)
calendar|calendar(y, m)|Print a month calendar.|calendar(2026, 10)
clearvars/exist/pause|clearvars x y|Aliases and no-ops that scripts from other systems expect.|exist('sin')
`);
addDemo('demo_utilities.sce',String.raw`// Step 57: language utilities
A = [1 2 3; 4 5 6];
Z = zeros(A)
printf('numel via size(A,"*") = %d\n', size(A, '*'));
s = evalc('disp(magic(3))');
printf('captured %d characters\n', length(s));
fprintf('%s has class %s\n', 'x', class(A));
disp(iff(isa(A, 'numeric'), 'numeric', 'other'));
calendar(2026, 10);
[n, name] = weekday(2026, 10, 27)
printf('days in Feb 2028: %d\n', eomday(2028, 2));
printf('one rand(1,1000) sum takes %.1f microseconds\n', 1e6 * timeit(@() sum(rand(1, 1000))));
`);
addNews('Step 57 – Language utilities','zeros(A)/ones(A) sized like A, size(A,"*"), evalc, fprintf/fdisp, class/isa/type, iff, timeit, calendar, weekday, eomday, datenum. See demo_utilities.sce.');

/*STEPS_END*/
buildHL();hl.textContent='';paintHighlight(ta.value);
(() => {
  const host = $('#menus');
  const build = name => {
    const mi = document.createElement('div'); mi.className = 'mi';
    const b = document.createElement('button'); b.textContent = name;
    const dd = document.createElement('div'); dd.className = 'dd';
    MENUS[name].forEach(it => {
      if (it === '-') { dd.appendChild(document.createElement('hr')); return; }
      const x = document.createElement('button');
      x.innerHTML = '<span>' + it[0] + '</span><small>' + it[1] + '</small>';
      x.onclick = () => { mi.classList.remove('open'); it[2](); };
      dd.appendChild(x);
    });
    b.onclick = e => { e.stopPropagation(); const was = mi.classList.contains('open'); $$('.mi').forEach(m => m.classList.remove('open')); if (!was) mi.classList.add('open'); };
    b.onmouseenter = () => { if ($$('.mi.open').length && !mi.classList.contains('open')) { $$('.mi').forEach(m => m.classList.remove('open')); mi.classList.add('open'); } };
    mi.append(b, dd); host.appendChild(mi); return mi;
  };
  Object.keys(MENUS).forEach(build); window.nlMenuAdd = build;
  document.addEventListener('click', () => $$('.mi').forEach(m => m.classList.remove('open')));
})();
const ACTS = { new: newDoc, open: openFromDisk, save: saveDoc, run: runDoc, sel: runSel, clc: () => Hooks.clc(), gfx: () => { openGfx(); drawFig(); }, theme: toggleTheme };
$$('#toolbar [data-act]').forEach(b => b.onclick = () => ACTS[b.dataset.act]());
document.addEventListener('keydown', e => {
  if (e.key === 'F5') { e.preventDefault(); runDoc(); }
  else if (e.key === 'F6') { e.preventDefault(); runSel(); }
  else if (e.key === 'F2') { e.preventDefault(); Hooks.clc(); }
  else if (e.key === 'F1') { e.preventDefault(); openHelp(wordAtCaret()); }
  else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); saveDoc(); }
  else if (e.key === 'Escape') $('#mask').classList.remove('on');
});


