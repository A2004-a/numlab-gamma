/* ===== Step 204 (3D plan VII, step 20/20): final regression suite – test3d(), plus the defects the audit found ===== */
(function(){
try{
const R=window.NLRaster;
/* 1. transparency was lost when the step-202 rasteriser replaced R.render: put the alpha / ealpha handling back in front of it */
if(R&&!R.__a204){
  const cur=R.render;
  const rgba=(c,a)=>'rgba('+Math.round(c[0])+','+Math.round(c[1])+','+Math.round(c[2])+','+a+')';
  R.render=function(items,w,h,sc){
    let has=false;
    for(let q=0;q<items.length;q++){const it=items[q];if(it.k==='poly'&&((it.alpha!=null&&it.alpha<1)||(it.ealpha!=null&&it.ealpha<1))){has=true;break;}}
    if(!has)return cur(items,w,h,sc);
    const opaque=[],trans=[],rest=[];
    for(const it of items){
      if(it.k!=='poly'){rest.push(it);continue;}
      const clear=it.alpha!=null&&it.alpha<1;
      if(it.ealpha!=null&&it.ealpha<1&&it.stroke&&!it.__ea){const c=R.col(it.stroke);it.stroke=rgba(c,(c[3]==null?1:c[3])*it.ealpha);it.__ea=1;}
      if(clear){
        const same=it.stroke===it.fill,c=R.col(it.fill),al=it.alpha;
        it.fill=rgba(c,al);
        if(it.cols)it.cols=it.cols.map(q=>rgba(R.col(q),al));
        if(same)it.lw=0;
        trans.push(it);
      }else opaque.push(it);}
    trans.sort((x,y)=>y.d-x.d);
    return cur(opaque.concat(trans,rest),w,h,sc);};
  R.__a204=1;
}
/* 2. s = icosphere(1) and s = sphere(10) return their data (the parser sets __vw when the call is the whole right-hand side) */
window.__VALUE_CALLS=window.__VALUE_CALLS||new Set();
const takeVW=()=>{const w=window.__vw;window.__vw=false;return w;};
['sphere','cylinder','ellipsoid','torus','icosphere'].forEach(nm=>{
  const o=F[nm];if(typeof o!=='function'||typeof FM[nm]!=='function')return;
  F[nm]=a=>{if(takeVW()){const r=FM[nm](a,1);return Array.isArray(r)?r[0]:r;}return o(a);};
  window.__VALUE_CALLS.add(nm);});

/* 3. test3d: the final regression suite for everything drawn in 3-D */
const PLAN=[
 [7,'axis ticks and labels','xticks yticks zticks xticklabels yticklabels zticklabels xtickangle ytickangle ztickangle xtickformat ytickformat ztickformat xlabel ylabel zlabel grid box fontsize'],
 [8,'hidden, subtitle, annotation, rotate','hidden subtitle annotation rotate'],
 [9,'contourslice and animation','contourslice drawnow getframe movie frame2im im2frame comet3'],
 [10,'exporting 3-D figures','saveas print exportgraphics xs2png xs2svg xs2jpg xs2pdf'],
 [11,'legends and colorbars','legend colorbar colormap caxis'],
 [12,'text in 3-D','text'],
 [13,'mesh generators and patch tools','surf2patch patchnormals shrinkfaces convhull convhulln tetramesh icosphere trisurf trimesh patch fill3'],
 [14,'volume slices','slice orthoslice extractslice isosurface isocaps smooth3'],
 [15,'surface analysis','surfarea patcharea surfcurvature surfslope'],
 [16,'figure handles','figure gcf gca set get clf close'],
 [17,'property editor','propedit properties'],
 [18,'speed on large grids','plotquality plotperf perfcheck'],
 [19,'demo gallery','gallery3d'],
 [20,'final regression suite','test3d']];
const has=n=>typeof F[n]==='function'||(typeof FM!=='undefined'&&typeof FM[n]==='function');
/* pixel checks of the rasteriser: [name, function returning true] */
const px=(B,x,y)=>{const o=(y*B.pw+x)*4;return[B.col[o],B.col[o+1],B.col[o+2],B.col[o+3]];};
const sq=(fill,z,x0,y0,x1,y1)=>({k:'poly',pts:[[x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z]],fill:fill,stroke:null,lw:0,d:z});
const RENDER=[
 ['transparent sheet blends with what is behind it',()=>BOOLV(F.nl3dalphacheck([]))],
 ['near face hides far face (far drawn first)',()=>{const B=R.render([sq('#ff0000',2,10,10,90,90),sq('#0000ff',1,10,10,90,90)],100,100,1),p=px(B,50,50);return p[2]===255&&p[0]===0;}],
 ['near face hides far face (far drawn last)',()=>{const B=R.render([sq('#0000ff',1,10,10,90,90),sq('#ff0000',2,10,10,90,90)],100,100,1),p=px(B,50,50);return p[2]===255&&p[0]===0;}],
 ['faces cross: both colours show on one square',()=>{const A={k:'poly',pts:[[10,10,1],[90,10,1],[90,90,3],[10,90,3]],fill:'#ff0000',stroke:null,lw:0,d:2},C={k:'poly',pts:[[10,10,3],[90,10,3],[90,90,1],[10,90,1]],fill:'#0000ff',stroke:null,lw:0,d:2};
   const B=R.render([A,C],100,100,1);return px(B,50,20)[0]>200&&px(B,50,80)[2]>200||px(B,50,20)[2]>200&&px(B,50,80)[0]>200;}],
 ['an 80 x 80 square covers about 6400 pixels',()=>{const B=R.render([sq('#00a000',1,10,10,90,90)],100,100,1);let n=0;for(let i=3;i<B.col.length;i+=4)if(B.col[i]>0&&B.col[i-3]<80)n++;return n>6200&&n<6600;}],
 ['empty scene renders without error',()=>{const B=R.render([],50,50,1);return B.pw===50&&B.ph===50;}],
 ['faces outside the picture are skipped',()=>{const B=R.render([sq('#ff0000',1,500,500,600,600)],50,50,1);let n=0;for(let i=3;i<B.col.length;i+=4)if(B.col[i]>0)n++;return n===0;}],
 ['fast and classic renderer agree (perfcheck < 3 %)',()=>{const r=F.perfcheck([]);return r&&r.d[0]<0.03;}]
];
function BOOLV(v){return !!(v&&v.d&&v.d[0]);}
function runUnit(emit){
  const T=window.NLTests||[],saved=new Map(scope),w=window.wr,res={pass:0,fail:0,list:[],groups:new Map()};
  for(const x of T){
    if(!/^3d/.test(x.g))continue;
    let out='';window.wr=s=>{out+=s;};scope.clear();
    RUN_T0=Date.now();opCount=0;callDepth=0;
    (window.nlBeforeTest||[]).forEach(f=>{try{f();}catch(e){}});
    try{execText(x.c);}catch(e){out+='EXC '+(e&&e.message||e);}
    window.wr=w;
    const ok=nlMatch(x,out),g=res.groups.get(x.g)||{p:0,f:0};
    if(ok){res.pass++;g.p++;}else{res.fail++;g.f++;res.list.push({g:x.g,c:x.c,e:x.e,o:out.slice(0,100)});}
    res.groups.set(x.g,g);}
  window.wr=w;(window.nlBeforeTest||[]).forEach(f=>{try{f();}catch(e){}});scope.clear();saved.forEach((v,k)=>scope.set(k,v));
  return res;}
function runDemos(){
  const L=window.NLGallery?NLGallery.list():[],saved=new Map(scope),w=window.wr,res={pass:0,fail:0,list:[],ms:0};
  for(let k=0;k<L.length;k++){
    let err=null;const t0=Date.now();window.wr=()=>{};scope.clear();RUN_T0=Date.now();opCount=0;callDepth=0;
    try{execText(NLGallery.text(k));}catch(e){err=e&&e.message||String(e);}
    window.wr=w;res.ms+=Date.now()-t0;
    if(err){res.fail++;res.list.push({n:k+1,file:L[k].file,err:err});}else res.pass++;}
  window.wr=w;try{F.clf([]);}catch(e){}scope.clear();saved.forEach((v,k)=>scope.set(k,v));
  return res;}
F.test3d=a=>{
  if(a.length>1||(a.length&&!isStr(a[0])))throw Error('test3d: usage test3d() / test3d(\"quick\") / test3d(\"demos\") / test3d(\"list\").');
  const mode=a.length?a[0].str.toLowerCase():'all';
  if(!/^(all|quick|demos|list)$/.test(mode))throw Error('test3d: unknown option \"'+a[0].str+'\" - use \"quick\", \"demos\" or \"list\".');
  const E=s=>Hooks.emit(s),t0=Date.now();let bad=0,total=0;
  if(mode==='list'){
    E(' test3d: the 3-D plan, steps 7 to 20');
    PLAN.forEach(p=>E('  '+String(p[0]).padStart(2)+'  '+p[1]+'  ['+p[2].split(' ').length+' functions]'));
    E('  '+(window.NLTests||[]).filter(x=>/^3d/.test(x.g)).length+' unit tests in '+new Set((window.NLTests||[]).filter(x=>/^3d/.test(x.g)).map(x=>x.g)).size+' groups, '+RENDER.length+' renderer checks, '+(window.NLGallery?NLGallery.list().length:0)+' demos.');
    return null;}
  E(' test3d: 3-D regression suite');
  if(mode!=='demos'){
    let miss=0,n=0;const lines=[];
    PLAN.forEach(p=>{const names=p[2].split(' '),m=names.filter(x=>!has(x));n+=names.length;miss+=m.length;if(m.length)lines.push('   missing for step '+p[0]+' ('+p[1]+'): '+m.join(', '));});
    E('  functions   '+(n-miss)+'/'+n+(miss?'  FAIL':'  ok'));lines.forEach(E);total+=n;bad+=miss;
    let rp=0;const rl=[];
    RENDER.forEach(c=>{let ok=false,msg='';try{ok=!!c[1]();}catch(e){msg=' ('+(e&&e.message||e)+')';}if(ok)rp++;else rl.push('   FAIL renderer: '+c[0]+msg);});
    E('  renderer    '+rp+'/'+RENDER.length+(rp===RENDER.length?'  ok':'  FAIL'));rl.forEach(E);total+=RENDER.length;bad+=RENDER.length-rp;
    const u=runUnit();
    E('  unit tests  '+u.pass+'/'+(u.pass+u.fail)+' in '+u.groups.size+' groups'+(u.fail?'  FAIL':'  ok'));
    u.list.slice(0,15).forEach(f=>E('   FAIL ['+f.g+'] '+f.c+'\n        expected \"'+f.e+'\" got \"'+f.o.replace(/\n/g,'⏎')+'\"'));
    if(u.list.length>15)E('   ... and '+(u.list.length-15)+' more');
    total+=u.pass+u.fail;bad+=u.fail;}
  if(mode!=='quick'){
    const d=runDemos();
    E('  demos       '+d.pass+'/'+(d.pass+d.fail)+' run without error ('+d.ms+' ms)'+(d.fail?'  FAIL':'  ok'));
    d.list.forEach(f=>E('   FAIL demo '+f.n+' '+f.file+': '+f.err));
    total+=d.pass+d.fail;bad+=d.fail;}
  RUN_T0=Date.now();
  E(' test3d: '+(bad?bad+' of '+total+' checks FAILED':'all '+total+' checks passed')+'  ('+((Date.now()-t0)/1000).toFixed(1)+' s)');
  const r=M(1,1,[bad===0?1:0]);r.b=true;return r;};
window.NL3DTest={plan:PLAN,render:RENDER.map(x=>x[0])};
if(window.__cmdSyntax)window.__cmdSyntax.add('test3d');
if(typeof MENUS!=='undefined'&&MENUS['?'])MENUS['?'].push(['3-D regression suite','',()=>{execUI('test3d()',false,'');}]);

/* 4. tests for the defects this step fixed, and an end-to-end script for every area */
const t=(c,e)=>nlTest('3d-final-step20',c,e);
if(window.nlTest){
 /* short-circuit && and || */
 t('disp(1&&1)','T');t('disp(1&&0)','F');t('disp(0||0)','F');t('disp(0||1)','T');
 t('disp(1||0&&0)','T');t('disp(0||1&&1)','T');t('disp((0||1)&&0)','F');
 t('a=[1 2 3]; disp(length(a)>5 && a(5)>1)','F');
 t('a=[1 2 3]; disp(length(a)<5 || a(9)>1)','T');
 t('disp(1||error(\"never\"))','T');
 t('if 1 && 1, disp(5), end','5');
 t('x=0; while x<3 && x>=0, x=x+1; end; disp(x)','3');
 t('a=2; if a>1 && a<3 then disp(7), end','7');
 t('disp([1 1 1]&&[1 1 1])','T');t('disp([1 0 1]&&1)','F');
 t('try, disp(\"a\"&&1); catch, disp(lasterror()); end','invalid operand');
 t('disp(1&0)','F');t('disp(1|0)','T');
 /* values of calls that draw when they stand alone */
 t('s=icosphere(1); disp(size(s.faces,1))','80');
 t('s=icosphere(0); disp(size(s.vertices,1))','12');
 t('[f,v]=icosphere(0); disp(size(f,1))','20');
 t('s=sphere(8); disp(size(s,1))','9');
 t('c=cylinder(1,10); disp(size(c,1))','2');
 t('clf(); icosphere(1); exportgraphics(gcf(),\"ic.png\",\"Download\",\"off\"); i=exportinfo(); disp(i.bytes>500)','T');
 t('clf(); sphere(8); exportgraphics(gcf(),\"sp.png\",\"Download\",\"off\"); i=exportinfo(); disp(i.bytes>500)','T');
 /* transparency survives the fast rasteriser */
 t('disp(nl3dalphacheck())','T');
 /* one script per area, from drawing to export */
 const OUT=w=>'exportgraphics(gcf(),\"'+w+'\",\"Download\",\"off\"); i=exportinfo(); disp(i.bytes>500)';
 t('clf(); [X,Y,Z]=peaks(20); surf(X,Y,Z); xticks([-3 0 3]); zticks(-5:5:5); xlabel(\"x\"); ylabel(\"y\"); zlabel(\"z\"); title(\"t\"); subtitle(\"s\"); grid on; '+OUT('f1.png'),'T');
 t('clf(); [X,Y,Z]=peaks(20); h=surf(X,Y,Z); h.facealpha=0.5; colorbar(); legend(\"peaks\"); text(0,0,5,\"top\"); view(40,30); '+OUT('f2.png'),'T');
 t('clf(); [X,Y,Z]=peaks(20); mesh(X,Y,Z); hidden off; hidden on; camlight(); '+OUT('f3.png'),'T');
 t('clf(); [x,y,z]=meshgrid(-1:.5:1); v=x.^2+y.^2+z.^2; contourslice(x,y,z,v,[0],[0],[0]); '+OUT('f4.png'),'T');
 t('clf(); [x,y,z]=meshgrid(-1:.5:1); v=x.^2+y.^2+z.^2; slice(x,y,z,v,[0],[0],[0]); orthoslice(v); '+OUT('f5.png'),'T');
 t('clf(); s=icosphere(1); r=shrinkfaces(s,0.8); patch(r); disp(patcharea(r)>0)','T');
 t('[X,Y]=meshgrid(-2:.5:2); Z=X.^2+Y.^2; disp(surfarea(X,Y,Z)>30)','T');
 t('clf(); surf(peaks(20)); f=getframe(gcf()); disp(size(f.cdata,3))','3');
 t('f1=figure(); f2=figure(); disp(f2.figure_id>f1.figure_id); close(f2); close(f1)','T');
 t('clf(); h=surf(peaks(10)); set(h,\"EdgeColor\",\"none\"); disp(get(h,\"EdgeColor\"))','none');
}
addHelp(`cat:3-D regression suite
test3d|test3d() / test3d(\"quick\") / test3d(\"demos\") / test3d(\"list\")|Runs the 3-D regression suite and prints a report: every function of the 3-D plan exists, pixel checks of the rasteriser (hidden faces, crossing faces, transparency, speed path), every 3-D unit test, and every demo of the gallery run from start to end. \"quick\" skips the demos, \"demos\" runs only the demos, \"list\" prints what is covered. Returns true when everything passed. Also in the ? menu.|test3d(\"quick\")
shortcircuit|a && b / a || b|Short-circuit logical operators: the right operand is not evaluated when the left one already decides (0 && x, 1 || x). Both sides are reduced to one true or false value (all elements non-zero). && binds tighter than ||, and both are weaker than single & and or. Use them in if and while conditions, for example if n > 0 && x(n) > 1.|a=[5 1]; if length(a) > 0 && a(1) > 3, disp(1), end
`);
addNews('Step 204 – 3D plan VII 20/20: final regression suite','New test3d(): one report that checks the 3-D plan end to end – all functions of steps 7–19 exist, pixel checks of the rasteriser, every 3-D unit test, and all '+(window.NLGallery?NLGallery.list().length:'')+' gallery demos run from start to end (also in the ? menu; test3d(\"quick\") skips the demos). The audit behind it found and fixed: transparency (alpha, FaceAlpha) was ignored since the step-202 rasteriser; s = icosphere(1) and s = sphere(10) returned no value; the triangles demo used an invalid matrix; new && and || with short-circuit evaluation.');
}catch(err){console.error('step204 final suite',err);}
})();

