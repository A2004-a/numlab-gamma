/* ===== Step 203 (3D plan VII, step 19/20): demo gallery – a 3-D demo window with categories, search, thumbnails, Open and Run for all 3-D demos; gallery3d() command; entry in the ? menu ===== */
(function(){
try{
const isS=v=>typeof isStr==='function'&&isStr(v);
const DEMOS=window.NLDEMOS=window.NLDEMOS||{};
const CATS=['Surfaces','Meshes & patches','Contours & slices','Volume data','Vector fields','Bars & histograms','Look & camera','Axes & annotation','Handles & export','Analysis & speed'];
/* [file, title, category, what it shows] */
const CAT=[
 ['demo_step78_3d.sce','surf, mesh, plot3, contour','Surfaces','The basic 3-D plots in one window; drag to rotate, wheel to zoom.'],
 ['demo_step168_plot3d.sce','plot3d, param3d, fplot3d','Surfaces','Scilab-style plot3d with theta, alpha and flag, plus parametric curves.'],
 ['demo_step170_shapes3d.sce','Spheres, cylinders, torus','Surfaces','Parametric solids built with sphere, cylinder, ellipsoid, torus and eval3d.'],
 ['demo_step171_facets.sce','Facet surfaces','Surfaces','genfac3d, nf3d and plot3d with polygon lists for shapes made of facets.'],
 ['demo_step177_colorrange.sce','Colour range and axis modes','Surfaces','caxis, axis equal / tight and automatic z limits.'],
 ['demo_step179_colormaps.sce','Colormaps','Surfaces','jet, hot, hsv and friends as real n-by-3 matrices, meshgrid in N dimensions.'],
 ['demo_step185_function_plots.sce','Function plots (ez / f)','Surfaces','ezsurf, ezmesh, fsurf, fmesh, fplot3 from text or function handles.'],
 ['demo_step188_scattered.sce','Scattered data surfaces','Surfaces','griddata, cubic splines and bicubic interpolation of scattered samples.'],
 ['demo_step176_triangles3d.sce','Triangulated surfaces','Meshes & patches','trisurf, trimesh, patch and fill3 for irregular meshes.'],
 ['demo_step197_mesh_tools.sce','Mesh generators and patch tools','Meshes & patches','surf2patch, convhull, tetramesh, revolve, icosphere, shrinkfaces.'],
 ['demo_step172_contour3d.sce','Contours in 3-D','Contours & slices','contour3d, fcontour and contour levels drawn at their height.'],
 ['demo_step193_contourslice_animation.sce','Contour slices and animation','Contours & slices','contourslice through a volume, drawnow, getframe and movie.'],
 ['demo_step198_volume_slices.sce','Volume slices','Contours & slices','slice, orthoslice and extractslice with several interpolation methods.'],
 ['demo_step180_volume.sce','Isosurfaces','Volume data','isosurface by marching tetrahedra, isonormals and slice.'],
 ['demo_step186_volume_tools.sce','Volume tools','Volume data','isocaps, isocolors, smooth3 and reducepatch.'],
 ['demo_step174_vectors3d.sce','Arrows, comets, ribbons','Vector fields','quiver3, comet3, ribbon and waterfall.'],
 ['demo_step181_vectorfield.sce','Streamlines and cones','Vector fields','stream3, streamtube and coneplot through a 3-D flow.'],
 ['demo_step189_vector3d.sce','Gradient, divergence, curl','Vector fields','Vector calculus in 3-D on a grid.'],
 ['demo_step173_bars3d.sce','3-D bars and pies','Bars & histograms','bar3, hist3d, stem3 and pie3.'],
 ['demo_step187_histogram2.sce','2-D histograms','Bars & histograms','histcounts2, histogram2, hist3 and tiledlayout.'],
 ['demo_step175_lighting.sce','Lighting and shading','Look & camera','surfl, light, camlight, material and shading flat / interp / faceted.'],
 ['demo_step183_transparency.sce','Transparency','Look & camera','alpha, FaceAlpha, EdgeAlpha and Name,Value pairs in plot calls.'],
 ['demo_step184_camera.sce','Camera and perspective','Look & camera','campos, camtarget, camup, camva, camproj, camroll, camdolly.'],
 ['demo_step191_axes.sce','Ticks, labels, grids','Axes & annotation','xticks, zticks, tick labels and angles, XDir, XGrid, FontSize.'],
 ['demo_step192_hidden_annotation.sce','Hidden lines, subtitle, annotation','Axes & annotation','hidden on/off, subtitle, annotation shapes and rotate().'],
 ['demo_step195_legend_colorbar3d.sce','Legends and colorbars','Axes & annotation','legend and colorbar for 3-D axes with locations, labels and ticks.'],
 ['demo_step196_text3d.sce','Text in 3-D','Axes & annotation','text(x,y,z,...) anchored in data space with fonts, colours and rotation.'],
 ['demo_step182_handles.sce','Graphics handles','Handles & export','h = surf(...), then facecolor, edgecolor, linewidth, set / get.'],
 ['demo_step194_export3d.sce','Export 3-D figures','Handles & export','saveas, print and exportgraphics to png, jpg, svg and pdf.'],
 ['demo_step200_figure_handles.sce','Figure handles','Handles & export','Figure properties, figure(\"Name\",...), Tag and UserData.'],
 ['demo_step201_property_editor.sce','Property editor','Handles & export','propedit, inspect and properties for figures, axes and plot objects.'],
 ['demo_step199_surface_analysis.sce','Surface analysis','Analysis & speed','surfarea, patcharea, curvature and slope of a surface.'],
 ['demo_step202_large_grids.sce','Large grids','Analysis & speed','A 300 x 300 surface with plotperf, plotquality and perfcheck.']];
const GALLERY=CAT.map((r,i)=>({i:i,file:r[0],title:r[1],cat:r[2],desc:r[3]}));
const textOf=f=>{if(DEMOS[f]!==undefined)return DEMOS[f];try{if(typeof files!=='undefined'&&files[f]!==undefined)return files[f];}catch(e){}return null;};
const missing=()=>GALLERY.filter(g=>textOf(g.file)===null);
/* ---------------------------------------------------------------- thumbnails (drawn with the 3-D pixel renderer) */
const TW=132,TH=88;
const pal=t=>{t=Math.max(0,Math.min(1,t));const s=[[40,70,200],[40,170,220],[60,190,90],[240,210,50],[230,70,40]],p=t*4,k=Math.min(3,Math.floor(p)),f=p-k,a=s[k],b=s[k+1];
  return[Math.round(a[0]+(b[0]-a[0])*f),Math.round(a[1]+(b[1]-a[1])*f),Math.round(a[2]+(b[2]-a[2])*f)];};
const rgb=(c,k)=>'rgb('+Math.min(255,Math.round(c[0]*(k||1)))+','+Math.min(255,Math.round(c[1]*(k||1)))+','+Math.min(255,Math.round(c[2]*(k||1)))+')';
const AZ=-0.7,EL=0.55,CA=Math.cos(AZ),SA=Math.sin(AZ),CE=Math.cos(EL),SE=Math.sin(EL);
const pr=(x,y,z)=>{const xr=x*CA-y*SA,yr=x*SA+y*CA;return[TW/2+xr*34,TH*0.58-(yr*SE+z*CE)*30,yr*CE-z*SE];};
const gridItems=(n,f,style)=>{const it=[],V=(i,j)=>{const x=-1+2*i/n,y=-1+2*j/n;return[x,y,f(x,y)];};
  for(let i=0;i<n;i++)for(let j=0;j<n;j++){const q=[V(i,j),V(i+1,j),V(i+1,j+1),V(i,j+1)],pts=q.map(v=>pr(v[0],v[1],v[2])),zm=(q[0][2]+q[1][2]+q[2][2]+q[3][2])/4,c=pal((zm+0.4)/1.4);
    if(style==='mesh')it.push({k:'poly',pts:pts,fill:'#ffffff',stroke:rgb(c,0.9),lw:1});
    else if(style==='smooth')it.push({k:'poly',pts:pts,fill:rgb(c),cols:q.map(v=>rgb(pal((v[2]+0.4)/1.4))),stroke:null,lw:0});
    else if(style==='bands'){const b=Math.floor((zm+0.4)*5)/5;it.push({k:'poly',pts:pts,fill:rgb(pal(b/1.4+0.1)),stroke:null,lw:0});}
    else it.push({k:'poly',pts:pts,fill:rgb(c),stroke:'rgba(0,0,0,.28)',lw:0.5});}
  return it;};
const wave=(x,y)=>{const r=Math.hypot(x,y)*3.2;return r<1e-6?0.9:0.9*Math.sin(r)/r;};
const sphere=(cx,cy,cz,R,n,col,alpha)=>{const it=[],P=(a,b)=>[cx+R*Math.cos(b)*Math.cos(a),cy+R*Math.cos(b)*Math.sin(a),cz+R*Math.sin(b)];
  for(let i=0;i<n*2;i++)for(let j=0;j<n;j++){const a0=Math.PI*i/n,a1=Math.PI*(i+1)/n,b0=-Math.PI/2+Math.PI*j/n,b1=-Math.PI/2+Math.PI*(j+1)/n,q=[P(a0,b0),P(a1,b0),P(a1,b1),P(a0,b1)],
    nx=(Math.cos((a0+a1)/2)*Math.cos((b0+b1)/2)),ny=Math.sin((a0+a1)/2)*Math.cos((b0+b1)/2),nz=Math.sin((b0+b1)/2),l=Math.max(0.25,0.55*nx-0.35*ny+0.75*nz);
    it.push({k:'poly',pts:q.map(v=>pr(v[0],v[1],v[2])),fill:alpha?'rgba('+Math.round(col[0]*l)+','+Math.round(col[1]*l)+','+Math.round(col[2]*l)+','+alpha+')':rgb(col,l),stroke:null,lw:0});}
  return it;};
const seg=(a,b,c,w)=>({k:'line',pts:[pr(a[0],a[1],a[2]),pr(b[0],b[1],b[2])],stroke:c,lw:w||1});
const boxEdges=c=>{const e=[],P=[[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]];
  [[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]].forEach(q=>e.push(seg(P[q[0]],P[q[1]],c,0.8)));return e;};
const SCENE={
 surf:()=>gridItems(14,wave,'flat'),
 mesh:()=>gridItems(12,wave,'mesh'),
 contour:()=>{const it=gridItems(20,wave,'bands');for(let r=0.12;r<1;r+=0.2){let p=null;for(let a=0;a<=24;a++){const x=r*Math.cos(a*Math.PI/12),y=r*Math.sin(a*Math.PI/12),q=[x,y,wave(x,y)+0.03];if(p)it.push(seg(p,q,'#223',1));p=q;}}return it;},
 volume:()=>{const it=sphere(0,0,0,0.75,10,[70,150,230]);
   const pl=[[-1,-1,0.1],[1,-1,0.1],[1,1,0.1],[-1,1,0.1]].map(v=>pr(v[0],v[1],v[2]));it.push({k:'poly',pts:pl,fill:'rgba(240,140,40,0.42)',stroke:'#c60',lw:0.8});return it;},
 vector:()=>{const it=[{k:'poly',pts:[[-1,-1,-0.6],[1,-1,-0.6],[1,1,-0.6],[-1,1,-0.6]].map(v=>pr(v[0],v[1],v[2])),fill:'#eef1f5',stroke:'#99a',lw:0.8}];
   for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){const x=i*0.38,y=j*0.38,u=-y*0.45,v=x*0.45,w=0.25+0.15*Math.sin(i+j),a=[x,y,-0.3],b=[x+u,y+v,-0.3+w],c=pal((i+j+4)/8);
     it.push(seg(a,b,rgb(c,0.85),1.3));it.push({k:'dot',pts:[pr(b[0],b[1],b[2])],fill:rgb(c,0.85),r:1.8});}return it;},
 bars:()=>{const it=[],H=[[0.5,0.9,0.4],[0.7,0.3,0.8],[0.35,0.6,0.55]];
   for(let j=2;j>=0;j--)for(let i=0;i<3;i++){const x0=-0.9+i*0.65,y0=-0.9+j*0.65,w=0.45,h=H[j][i]*1.4-0.5,c=pal(H[j][i]);
     const P=(x,y,z)=>pr(x,y,z),b=-0.5;
     it.push({k:'poly',pts:[P(x0,y0,h),P(x0+w,y0,h),P(x0+w,y0+w,h),P(x0,y0+w,h)],fill:rgb(c),stroke:'rgba(0,0,0,.4)',lw:0.6});
     it.push({k:'poly',pts:[P(x0,y0,b),P(x0+w,y0,b),P(x0+w,y0,h),P(x0,y0,h)],fill:rgb(c,0.8),stroke:'rgba(0,0,0,.4)',lw:0.6});
     it.push({k:'poly',pts:[P(x0+w,y0,b),P(x0+w,y0+w,b),P(x0+w,y0+w,h),P(x0+w,y0,h)],fill:rgb(c,0.62),stroke:'rgba(0,0,0,.4)',lw:0.6});}return it;},
 look:()=>{const it=[];
   it.push({k:'poly',pts:[[-0.9,-0.3,-0.7],[0.9,-0.3,-0.7],[0.9,-0.3,0.8],[-0.9,-0.3,0.8]].map(v=>pr(v[0],v[1],v[2])),fill:'rgb(60,110,210)',stroke:null,lw:0});
   it.push(...sphere(0.1,0.1,0.05,0.5,9,[230,90,60]));
   it.push({k:'poly',pts:[[-0.9,0.5,-0.7],[0.9,0.5,-0.7],[0.9,0.5,0.8],[-0.9,0.5,0.8]].map(v=>pr(v[0],v[1],v[2])),fill:'rgba(250,200,60,0.5)',stroke:'#a80',lw:0.8});return it;},
 axes:()=>{const it=boxEdges('#6b7280');let p=null;for(let a=0;a<=60;a++){const t=a/60,q=[0.7*Math.cos(t*6*Math.PI),0.7*Math.sin(t*6*Math.PI),-0.9+1.8*t];if(p)it.push(seg(p,q,rgb(pal(t)),1.6));p=q;}
   for(let k=-1;k<=1;k+=0.5){it.push(seg([k,-1,-1],[k,-1.08,-1],'#444',0.8));it.push(seg([1,k,-1],[1.08,k,-1],'#444',0.8));}return it;},
 handles:()=>{const it=gridItems(9,(x,y)=>0.6*Math.cos(2*x)*Math.sin(2*y),'smooth');for(let k=0;k<14;k++){const x=-0.9+k*0.14,y=0.8*Math.sin(k),z=0.6*Math.cos(2*x)*Math.sin(2*y)+0.08;it.push({k:'dot',pts:[pr(x,y,z)],fill:'#c22',r:2});}return it;},
 analysis:()=>gridItems(30,(x,y)=>0.55*Math.sin(5*x)*Math.cos(4*y)+0.3*Math.exp(-4*(x*x+y*y)),'smooth')};
const KIND={'Surfaces':'surf','Meshes & patches':'mesh','Contours & slices':'contour','Volume data':'volume','Vector fields':'vector','Bars & histograms':'bars','Look & camera':'look','Axes & annotation':'axes','Handles & export':'handles','Analysis & speed':'analysis'};
const thumbCache={};
const thumb=cat=>{
  if(thumbCache[cat])return thumbCache[cat];
  let url='';
  try{const R=window.NLRaster,sc=2,B=R.render(SCENE[KIND[cat]||'surf'](),TW,TH,sc),cv=document.createElement('canvas');cv.width=B.pw;cv.height=B.ph;
    const c=cv.getContext('2d'),id=c.createImageData(B.pw,B.ph);id.data.set(B.col);c.putImageData(id,0,0);url=cv.toDataURL('image/png');}catch(e){url='';}
  return thumbCache[cat]=url;};
/* ---------------------------------------------------------------- the window */
let query='',cat='';
const cardsHtml=()=>{
  const q=query.trim().toLowerCase(),list=GALLERY.filter(g=>(!cat||g.cat===cat)&&(!q||(g.title+' '+g.desc+' '+g.cat+' '+g.file).toLowerCase().indexOf(q)>=0));
  if(!list.length)return'<p class=\"empty-msg\">No demo matches. Clear the search or choose All.</p>';
  return list.map(g=>{const u=thumb(g.cat);
    return'<div class=\"g3c\" data-i=\"'+g.i+'\"><div class=\"g3t\">'+(u?'<img alt=\"\" src=\"'+u+'\">':'')+'</div><b>'+esc(g.title)+'</b><small>'+esc(g.desc)+'</small><div class=\"g3b\"><button data-a=\"open\">Open</button><button class=\"pri\" data-a=\"run\">Run</button></div></div>';}).join('');};
const chipsHtml=()=>['All'].concat(CATS).map(c=>'<button class=\"g3k'+((c==='All'&&!cat)||c===cat?' on':'')+'\" data-c=\"'+esc(c)+'\">'+esc(c)+'</button>').join('');
const ensureStyle=()=>{if(document.getElementById('nlG3S'))return;const st=document.createElement('style');st.id='nlG3S';
  st.textContent='#nlG3{white-space:normal;width:640px;max-width:100%}#nlG3 .g3s{width:100%;box-sizing:border-box;padding:5px 8px;margin-bottom:6px;border:1px solid var(--line);border-radius:5px;background:var(--chrome);color:var(--ink);font:inherit}'
  +'#nlG3 .g3q{display:flex;flex-wrap:wrap;gap:4px;margin-bottom:8px}#nlG3 .g3k{padding:2px 8px;border:1px solid var(--line);border-radius:12px;background:var(--chrome);color:var(--ink);font:11.5px system-ui,sans-serif;cursor:pointer}'
  +'#nlG3 .g3k.on{background:var(--accent);border-color:var(--accent);color:var(--on-accent)}#nlG3 .g3g{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px}'
  +'#nlG3 .g3c{display:flex;flex-direction:column;gap:3px;padding:6px;border:1px solid var(--line);border-radius:6px;background:var(--chrome)}#nlG3 .g3c b{font:600 12px system-ui,sans-serif}#nlG3 .g3c small{color:var(--muted);font:11px system-ui,sans-serif;flex:1}'
  +'#nlG3 .g3t{height:70px;border-radius:4px;background:#f4f6fa;display:flex;align-items:center;justify-content:center;overflow:hidden}#nlG3 .g3t img{max-width:100%;max-height:100%}'
  +'#nlG3 .g3b{display:flex;gap:4px}#nlG3 .g3b button{flex:1;padding:3px 0;border:1px solid var(--line);border-radius:4px;background:var(--chrome2);color:var(--ink);cursor:pointer}#nlG3 .g3b button.pri{background:var(--accent);border-color:var(--accent);color:var(--on-accent)}';
  document.head.appendChild(st);};
const openDemo=(g,run)=>{
  const t=textOf(g.file);if(t===null)throw Error('gallery3d: the demo '+g.file+' is not available.');
  openDoc(uniqueName(g.file),t);try{docs[act].dirty=false;renderTabs();}catch(e){}
  $('#stState').textContent='Opened demo: '+g.title+(run?'':' — press F5 to run');
  if(run)setTimeout(()=>{try{runDoc();}catch(e){}},30);};
const openGallery=c0=>{
  ensureStyle();query='';cat=c0||'';
  modal('3-D demo gallery','<div id=\"nlG3\"><input class=\"g3s\" type=\"search\" placeholder=\"Search the '+GALLERY.length+' demos…\" aria-label=\"Search demos\"><div class=\"g3q\">'+chipsHtml()+'</div><div class=\"g3g\">'+cardsHtml()+'</div></div>',[['Close']]);
  const root=$('#nlG3'),grid=root.querySelector('.g3g'),chips=root.querySelector('.g3q'),inp=root.querySelector('.g3s');
  const refresh=()=>{grid.innerHTML=cardsHtml();chips.innerHTML=chipsHtml();};
  inp.oninput=()=>{query=inp.value;grid.innerHTML=cardsHtml();};
  chips.onclick=ev=>{const b=ev.target.closest('[data-c]');if(!b)return;cat=b.dataset.c==='All'?'':b.dataset.c;refresh();};
  grid.onclick=ev=>{const b=ev.target.closest('[data-a]'),c=ev.target.closest('[data-i]');if(!c)return;const g=GALLERY[+c.dataset.i],run=!!b&&b.dataset.a==='run';
    $('#mask').classList.remove('on');try{openDemo(g,run);}catch(e){$('#stState').textContent=e.message;}};};
if(typeof MENUS!=='undefined'&&MENUS['?'])MENUS['?'].splice(2,0,['3D demo gallery…','',()=>openGallery()]);
/* ---------------------------------------------------------------- command */
const find=v=>{
  if(v&&!isS(v)&&v.d&&v.d.length===1){const k=Math.round(v.d[0]);if(k>=1&&k<=GALLERY.length)return GALLERY[k-1];throw Error('gallery3d: the demo number must be between 1 and '+GALLERY.length+'.');}
  if(isS(v)){const s=v.str.toLowerCase(),r=GALLERY.filter(g=>g.file.toLowerCase()===s||g.file.toLowerCase().indexOf(s)>=0||g.title.toLowerCase().indexOf(s)>=0);
    if(r.length===1)return r[0];if(r.length>1)throw Error('gallery3d: \"'+v.str+'\" matches '+r.length+' demos - give more of the name or a number from gallery3d(\"list\").');
    throw Error('gallery3d: no demo called \"'+v.str+'\".');}
  throw Error('gallery3d: give a demo number or a name.');};
F.gallery3d=a=>{
  if(!a.length){openGallery();return null;}
  if(!isS(a[0]))throw Error('gallery3d: usage gallery3d() | gallery3d(\"category\") | gallery3d(\"list\") | n = gallery3d(\"count\") | gallery3d(\"open\", k) | gallery3d(\"run\", k)');
  const s=a[0].str.toLowerCase();
  if(s==='count')return M(1,1,[GALLERY.length]);
  if(s==='missing')return M(1,1,[missing().length]);
  if(s==='list'){let o='';GALLERY.forEach(g=>{o+=String(g.i+1).padStart(2)+'. '+g.title+'  ['+g.cat+']  '+g.file+'\n';});(window.wr||(()=>{}))(o);return null;}
  if(s==='open'||s==='run'){if(a.length!==2)throw Error('gallery3d: usage gallery3d(\"'+s+'\", k) with a demo number or name.');
    const g=find(a[1]);openDemo(g,s==='run');return null;}
  const c=CATS.find(x=>x.toLowerCase()===s)||CATS.find(x=>x.toLowerCase().indexOf(s)>=0);
  if(!c)throw Error('gallery3d: no demo category \"'+a[0].str+'\" - the categories are: '+CATS.join(', ')+'.');
  openGallery(c);return null;};
window.NLGallery={list:()=>GALLERY.slice(),text:g=>textOf(typeof g==='number'?GALLERY[g].file:g),scene:SCENE,thumb:thumb,open:openGallery};
if(window.__cmdSyntax)window.__cmdSyntax.add('gallery3d');
/* ---------------------------------------------------------------- tests */
const t=(c,e)=>nlTest('3d-plan7-step19',c,e);
if(window.nlTest){
 t('disp(gallery3d(\"count\")>=30)','T');
 t('disp(gallery3d(\"missing\"))','0');
 t('gallery3d(\"list\")','Surfaces');
 t('gallery3d(\"list\")','Large grids');
 t('try, gallery3d(\"bogus\"); catch, disp(lasterror()); end','no demo category');
 t('try, gallery3d(\"open\", 999); catch, disp(lasterror()); end','between 1 and');
 t('try, gallery3d(\"open\", \"zzzz\"); catch, disp(lasterror()); end','no demo called');
 t('try, gallery3d(3,4); catch, disp(lasterror()); end','usage');
 t('try, gallery3d(\"open\"); catch, disp(lasterror()); end','usage');
}
addHelp(`cat:Demo gallery
gallery3d|gallery3d() / gallery3d(\"Surfaces\") / gallery3d(\"list\") / gallery3d(\"open\", k) / gallery3d(\"run\", k)|Opens the 3-D demo gallery (also in the ? menu): categories, search, thumbnails, Open and Run for every 3-D demo. With a category name it opens filtered; \"list\" prints all demos; \"open\" and \"run\" take a number or part of the name; \"count\" returns how many demos there are.|gallery3d(\"run\", \"torus\")`);
addNews('Step 203 – 3D plan VII 19/20: demo gallery','New 3-D demo gallery (? menu or gallery3d()): '+GALLERY.length+' demos in ten categories with search, thumbnails and Open / Run buttons. gallery3d(\"list\") prints them, gallery3d(\"run\", k) runs one.');
}catch(err){console.error('step203 gallery',err);}
})();


