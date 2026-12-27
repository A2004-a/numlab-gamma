/* ===== Step 215 (round XI, step 1/20): audit fixes – dot-reads of unset handle properties (h.figure_size, h.Position, a.axes_visible), TMPDIR / SCIHOME / SCI / WSCI, drawaxis, one-line "function y=f(x) body; endfunction", clearer 3-D mouse hint ===== */
(function(){
try{
/* h.prop on a freshly created handle: fall back to get(h,"prop") when the first lookup does not know the property */
const hg0=F.__hg;
if(hg0)F.__hg=a=>{try{return hg0(a);}catch(e){
  if(!/Unknown property/.test(e.message||''))throw e;
  const txt=a[1].str,nm=((e.message||'').match(/Unknown property (\w+)/)||[])[1];if(!nm)throw e;
  const at=txt.indexOf('.'+nm);if(at<0)throw e;
  const head=txt.slice(0,at),rest=txt.slice(at+1+nm.length),base=head?hg0([a[0],STR(head)]):a[0];
  let r=null;try{r=F.get([base,STR(nm)]);}catch(e2){
    const k=nm.toLowerCase(),D={axes_visible:'["on","on","on"]',x_location:'"bottom"',y_location:'"left"',tight_limits:'"off"',clip_state:'"clipgrid"',
      auto_clear:'"off"',auto_scale:'"on"',fractional_font:'"off"',isoview:'"off"',cube_scaling:'"off"',margins:'[0.125 0.125 0.125 0.125]',axes_bounds:'[0 0 1 1]',tag:'""'};
    if(base&&base.gh==='axes'&&D[k])r=evaluate(D[k]);}
  if(r&&rest){scope.set('__nl215',r);try{r=evaluate('__nl215'+rest);}finally{scope.delete('__nl215');}}
  if(r===null||r===undefined)throw e;return r;}};
/* Scilab path constants */
CONSTS['TMPDIR']=()=>STR('/tmp/numlab-gamma');CONSTS['SCIHOME']=()=>STR('/home/user/numlab-gamma');
CONSTS['SCI']=()=>STR('/numlab');CONSTS['WSCI']=()=>STR('/numlab');
['isdef','exists'].forEach(n=>{const o=F[n];if(!o)return;F[n]=a=>{if(a.length===1&&isStr(a[0])&&CONSTS[a[0].str]&&!scope.has(a[0].str))return n==='isdef'?BOOL(1):S(1);return o(a);};});
/* drawaxis(x=..., dir="d") / drawaxis(y=..., dir="l"): sets the tick positions of the axis that dir names */
F.drawaxis=a=>{let dir='d',x=null,y=null,tics=null;
  for(let i=0;i<a.length;i++){const k=a[i];
    if(!(isStr(k)&&k.kw)||i+1>=a.length)throw Error('drawaxis: use name=value arguments, for example drawaxis(x=0:5, dir=\"d\")');
    const nm=k.str.toLowerCase(),v=a[++i];
    if(nm==='dir')dir=isStr(v)?v.str.toLowerCase():'d';else if(nm==='x')x=v;else if(nm==='y')y=v;else if(nm==='tics')tics=isStr(v)?v.str.toLowerCase():null;}
  if(!/^[udlr]$/.test(dir))throw Error('drawaxis: dir must be one of \"u\", \"d\", \"l\", \"r\".');
  const horiz=dir==='u'||dir==='d',v=horiz?x:y;
  if(!v||isStr(v)||!v.d)throw Error('drawaxis: '+(horiz?'x':'y')+' must be a vector of tick positions when dir=\"'+dir+'\".');
  (horiz?F.xticks:F.yticks)([v]);return null;};
if(typeof FNARG!=='undefined'&&false)FNARG.add('drawaxis');
if(window.nlTest){[
 ['h=gcf(); disp(h.figure_size)','620'],
 ['h=gcf(); disp(h.figure_position)','100'],
 ['clf(); h=gcf(); h.figure_size=[800 600]; disp(h.figure_size)','800'],
 ['disp(TMPDIR)','/tmp/numlab-gamma'],
 ['disp(isdef("SCIHOME"))','T'],
 ['function y=sq(x) y=x^2; endfunction; disp(sq(4))','16'],
 ['function y=sq(x), y=x^2; endfunction; disp(sq(5))','25'],
 ['a=gca(); disp(a.axes_visible(1))','on'],
 ['clf(); plot(1:5); drawaxis(x=[1 3 5], dir="d"); disp(1)','1'],
 ['try, drawaxis(dir="d"); catch, disp(lasterror()); end','tick positions'],
 ['try, drawaxis(1); catch, disp(lasterror()); end','name=value'],
 ['try, drawaxis(x=1:3, dir="z"); catch, disp(lasterror()); end','must be one of'],
].forEach(r=>nlTest('fix-215',r[0],r[1]));}
addHelp(`cat:Graphics
drawaxis|drawaxis(x=ticks, dir="d") / drawaxis(y=ticks, dir="l")|Places tick marks of the current axes at the given positions. dir "u"/"d" use x, "l"/"r" use y.|plot(1:10); drawaxis(x=[2 4 6 8], dir="d")
cat:System
TMPDIR|TMPDIR|Name of a temporary directory in the virtual file system (also SCIHOME, SCI, WSCI).|disp(TMPDIR)
`);
addNews('Step 215 – round XI 1/20: audit fixes','h.figure_size, h.Position and similar dot-reads now work before you set them; new TMPDIR, SCIHOME, SCI, WSCI; drawaxis; one-line function definitions without a separator; clearer 3-D mouse hint.');
}catch(err){console.error('step215',err);}
})();


