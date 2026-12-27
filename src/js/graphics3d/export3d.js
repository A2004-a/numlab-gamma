/* ===== Step 194 (3D plan V, step 10/20): export of 3-D figures – saveas, print, exportgraphics (Resolution, BackgroundColor, ContentType), xs2png/jpg/svg/pdf now work for 3-D-only figures, exportinfo ===== */
(function(){
try{
const EX=window.NLexp;
const num=v=>!!v&&!isStr(v)&&!v.fn&&!v.ct&&!!v.d;
const hasPlot=()=>fig.axs.some(a=>a&&(a.series.length||a.image||(a.sc3&&a.sc3.length)));
const MAXSIDE=8192,MAXPIX=36e6;
const TYPES={png:'image/png',jpg:'image/jpeg',svg:'image/svg+xml',pdf:'application/pdf'};
const NAMED={white:'#ffffff',black:'#000000',red:'#ff0000',green:'#00aa00',blue:'#0000ff',yellow:'#ffff00',cyan:'#00ffff',magenta:'#ff00ff',gray:'#808080',grey:'#808080',current:'#ffffff',none:'none'};
let last=null;
const status=m=>{try{document.querySelector('#stState').textContent=m;}catch(e){}};
const kb=n=>n<1024?n+' B':n<1048576?(n/1024).toFixed(1)+' KB':(n/1048576).toFixed(2)+' MB';
const dl=(name,bytes,type)=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([bytes],{type:type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);};
const unpack=u=>{const b=atob(u.split(',')[1]),o=new Uint8Array(b.length);for(let i=0;i<b.length;i++)o[i]=b.charCodeAt(i);return o;};
const toFmt=e=>{e=String(e).toLowerCase().replace(/^\.|^-?d/,'');return e==='jpeg'?'jpg':e;};
/* colour of the page behind the figure: name, #rrggbb, [r g b] in 0..1, or none */
const parseBg=(v,who)=>{
  if(isStr(v)){const s=v.str.trim().toLowerCase();if(NAMED[s])return NAMED[s];if(/^#[0-9a-f]{6}$/.test(s))return s;
    throw Error(who+': unknown BackgroundColor \"'+v.str+'\" (use white, black, none, current, #rrggbb or [r g b]).');}
  if(num(v)&&v.d.length===3&&v.d.every(x=>x>=0&&x<=1))return '#'+v.d.map(x=>Math.round(x*255).toString(16).padStart(2,'0')).join('');
  throw Error(who+': BackgroundColor must be a colour name, #rrggbb or [r g b] with values between 0 and 1.');};
/* draw the whole figure (2-D or 3-D) on a canvas of the right pixel size */
const render=(dpi,bg)=>{
  const d=EX.dim();let s=dpi/96;
  s=Math.min(s,MAXSIDE/Math.max(d.W,d.H),Math.sqrt(MAXPIX/(d.W*d.H)));
  const c=document.createElement('canvas');c.width=Math.max(1,Math.round(d.W*s));c.height=Math.max(1,Math.round(d.H*s));
  const g=c.getContext('2d');g.setTransform(c.width/d.W,0,0,c.height/d.H,0,0);
  if(bg!=='none'){g.fillStyle=bg;g.fillRect(0,0,d.W,d.H);}
  NLfig(g,d.W,d.H,false);return{c:c,d:d};};
const pdfOf=(jb,pw,ph,W,H)=>{
  const enc=new TextEncoder(),parts=[],offs=[];let pos=0;const add=x=>{const b=typeof x==='string'?enc.encode(x):x;parts.push(b);pos+=b.length;};
  add('%PDF-1.4\n');offs[1]=pos;add('1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n');offs[2]=pos;add('2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n');
  offs[3]=pos;add('3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 '+pw.toFixed(1)+' '+ph.toFixed(1)+']/Resources<</XObject<</Im0 4 0 R>>>>/Contents 5 0 R>>endobj\n');
  offs[4]=pos;add('4 0 obj<</Type/XObject/Subtype/Image/Width '+W+'/Height '+H+'/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length '+jb.length+'>>stream\n');add(jb);add('\nendstream endobj\n');
  const cs='q '+pw.toFixed(1)+' 0 0 '+ph.toFixed(1)+' 0 0 cm /Im0 Do Q';offs[5]=pos;add('5 0 obj<</Length '+cs.length+'>>stream\n'+cs+'\nendstream endobj\n');
  const xr=pos;let x='xref\n0 6\n0000000000 65535 f \n';for(let i=1;i<=5;i++)x+=String(offs[i]).padStart(10,'0')+' 00000 n \n';
  add(x+'trailer<</Size 6/Root 1 0 R>>\nstartxref\n'+xr+'\n%%EOF');
  const out=new Uint8Array(pos);let p=0;parts.forEach(b=>{out.set(b,p);p+=b.length;});return out;};
/* build the file; nothing is downloaded here */
const build=(fmt,o,who)=>{
  if(!hasPlot())throw Error(who+': nothing to export – the figure is empty.');
  const dpi=o.dpi,bg=o.bg;
  if(fmt==='svg'){
    let s=window.NLsvg();
    if(bg==='none')s=s.replace('<rect width=\"100%\" height=\"100%\" fill=\"#fff\"/>','');
    else if(bg!=='#ffffff')s=s.replace('<rect width=\"100%\" height=\"100%\" fill=\"#fff\"/>','<rect width=\"100%\" height=\"100%\" fill=\"'+bg+'\"/>');
    const d=EX.dim();return{bytes:new TextEncoder().encode(s),type:TYPES.svg,w:d.W,h:d.H,dpi:96,bg:bg};}
  const white=(bg==='none'&&fmt!=='png')?'#ffffff':bg;
  const r=render(dpi,white);
  if(fmt==='png'){const b=unpack(r.c.toDataURL('image/png'));return{bytes:b,type:TYPES.png,w:r.c.width,h:r.c.height,dpi:dpi,bg:bg};}
  const jb=unpack(r.c.toDataURL('image/jpeg',0.95));
  if(fmt==='jpg')return{bytes:jb,type:TYPES.jpg,w:r.c.width,h:r.c.height,dpi:dpi,bg:white};
  return{bytes:pdfOf(jb,r.d.W*0.75,r.d.H*0.75,r.c.width,r.c.height),type:TYPES.pdf,w:r.c.width,h:r.c.height,dpi:dpi,bg:white};};
const finish=(name,fmt,res,download)=>{
  last={name:name,fmt:fmt,res:res};
  if(download)dl(name,res.bytes,res.type);
  status((download?'Exported ':'Built ')+name+' ('+res.w+'×'+res.h+' px, '+kb(res.bytes.length)+')');return null;};
const getFmt=(name,fmt,who)=>{
  const m=/\.([A-Za-z0-9]+)$/.exec(name),f=toFmt(fmt||(m?m[1]:'png'));
  if(!TYPES[f])throw Error(who+": unsupported format '"+(fmt||(m?m[1]:''))+"' (use png, jpg, svg or pdf).");return f;};
const withExt=(name,f)=>/\.[A-Za-z0-9]+$/.test(name)?name:name+'.'+f;
/* ------------------------------------------------------------------ xs2png / xs2jpg / xs2svg / xs2pdf (now work for 3-D figures too) */
[['xs2png','png'],['xs2jpg','jpg'],['xs2svg','svg'],['xs2pdf','pdf']].forEach(([n,f])=>{
  F[n]=a=>{const s=a.find(isStr);let name=s?s.str:'figure.'+f;if(!/\.[A-Za-z0-9]+$/.test(name))name+='.'+f;
    return finish(name,f,build(f,{dpi:192,bg:'#ffffff'},n),true);};});
/* ------------------------------------------------------------------ saveas / print */
F.saveas=a=>{const s=a.filter(isStr);if(!s.length)throw Error('saveas: usage saveas(fig, \"name.png\" [, \"format\"])');
  const f=getFmt(s[0].str,s[1]?s[1].str:null,'saveas');return finish(withExt(s[0].str,f),f,build(f,{dpi:192,bg:'#ffffff'},'saveas'),true);};
F.print=a=>{let name=null,f=null,dpi=192;
  a.filter(isStr).forEach(v=>{const x=v.str;
    if(/^-d/.test(x))f=getFmt('',x,'print');
    else if(/^-r\d+$/.test(x)){dpi=parseInt(x.slice(2),10);if(!(dpi>=30&&dpi<=1200))throw Error('print: the resolution (-rN) must be between 30 and 1200 dpi.');}
    else if(/^-(painters|opengl|zbuffer|noui|bestfit|fillpage|vector)$/.test(x)){}
    else if(/^-/.test(x))throw Error('print: unknown option '+x+' (use -dpng, -djpeg, -dsvg, -dpdf and -rN).');
    else name=x;});
  name=name||'figure';const g=getFmt(name,f,'print');
  return finish(withExt(name,g),g,build(g,{dpi:dpi,bg:'#ffffff'},'print'),true);};
/* ------------------------------------------------------------------ exportgraphics */
F.exportgraphics=a=>{
  const use='exportgraphics: usage exportgraphics(obj, \"file.png\" [, \"Resolution\", 300] [, \"BackgroundColor\", \"white\"|\"none\"|[r g b]] [, \"ContentType\", \"auto\"|\"image\"|\"vector\"])';
  if(a.length<2||isStr(a[0])||!isStr(a[1]))throw Error(use);
  const name=a[1].str,rest=a.slice(2);
  if(rest.length%2)throw Error('exportgraphics: options come in name, value pairs.');
  const m=/\.([A-Za-z0-9]+)$/.exec(name);
  if(!m)throw Error('exportgraphics: the file name needs an extension (.png, .jpg, .svg or .pdf).');
  const f=getFmt(name,null,'exportgraphics');
  let dpi=150,bg='#ffffff',ct='auto',download=true;
  for(let i=0;i<rest.length;i+=2){
    if(!isStr(rest[i]))throw Error(use);const k=rest[i].str.toLowerCase(),v=rest[i+1];
    if(k==='resolution'){if(!num(v)||v.d.length!==1||!(v.d[0]>=30&&v.d[0]<=1200))throw Error('exportgraphics: Resolution must be a number between 30 and 1200 (dots per inch).');dpi=v.d[0];}
    else if(k==='backgroundcolor')bg=parseBg(v,'exportgraphics');
    else if(k==='contenttype'){if(!isStr(v)||!/^(auto|image|vector)$/i.test(v.str))throw Error('exportgraphics: ContentType must be \"auto\", \"image\" or \"vector\".');ct=v.str.toLowerCase();}
    else if(k==='download'){if(!isStr(v)||!/^(on|off)$/i.test(v.str))throw Error('exportgraphics: Download must be \"on\" or \"off\".');download=v.str.toLowerCase()==='on';}
    else throw Error('exportgraphics: unknown option \"'+rest[i].str+'\" (use Resolution, BackgroundColor, ContentType, Download).');}
  if(ct==='vector'&&f!=='svg')throw Error('exportgraphics: vector content is only available for svg files; pdf, png and jpg hold an image.');
  if(ct==='image'&&f==='svg')throw Error('exportgraphics: svg files are always vector; use ContentType \"vector\" or \"auto\".');
  return finish(name,f,build(f,{dpi:dpi,bg:bg},'exportgraphics'),download);};
/* ------------------------------------------------------------------ exportinfo */
F.exportinfo=a=>{
  if(a.length)throw Error('exportinfo: usage i = exportinfo()');
  if(!last)throw Error('exportinfo: nothing has been exported yet.');
  const r=last.res;
  return{ct:'struct',names:['name','format','type','width','height','dpi','bytes','background'],
    items:[STR(last.name),STR(last.fmt),STR(r.type),M(1,1,[r.w]),M(1,1,[r.h]),M(1,1,[r.dpi]),M(1,1,[r.bytes.length]),STR(r.bg)],r:1,c:1,d:[NaN]};};
if(window.__cmdSyntax)['saveas','print','exportgraphics'].forEach(x=>window.__cmdSyntax.add(x));
/* ------------------------------------------------------------------ tests */
const t=(c,e)=>nlTest('3d-plan5-step10',c,e);
const P='clf(); [X,Y,Z]=peaks(25); surf(X,Y,Z); ';
if(window.nlTest){
 t(P+'exportgraphics(gcf(),\"a.png\",\"Download\",\"off\"); i=exportinfo(); disp(i.format)','png');
 t(P+'exportgraphics(gcf(),\"a.png\",\"Download\",\"off\"); i=exportinfo(); disp(i.type)','image/png');
 t(P+'exportgraphics(gcf(),\"a.png\",\"Download\",\"off\"); i=exportinfo(); disp(i.bytes>1000)','T');
 t(P+'exportgraphics(gcf(),\"a.jpg\",\"Download\",\"off\"); i=exportinfo(); disp(i.type)','image/jpeg');
 t(P+'exportgraphics(gcf(),\"a.jpeg\",\"Download\",\"off\"); i=exportinfo(); disp(i.format)','jpg');
 t(P+'exportgraphics(gcf(),\"a.svg\",\"Download\",\"off\"); i=exportinfo(); disp(i.type)','image/svg+xml');
 t(P+'exportgraphics(gcf(),\"a.svg\",\"Download\",\"off\"); i=exportinfo(); disp(i.bytes>1000)','T');
 t(P+'exportgraphics(gcf(),\"a.pdf\",\"Download\",\"off\"); i=exportinfo(); disp(i.type)','application/pdf');
 t(P+'exportgraphics(gcf(),\"a.pdf\",\"Download\",\"off\"); i=exportinfo(); disp(i.bytes>1000)','T');
 t(P+'exportgraphics(gcf(),\"a.png\",\"Resolution\",96,\"Download\",\"off\"); i=exportinfo(); w1=i.width; exportgraphics(gcf(),\"a.png\",\"Resolution\",192,\"Download\",\"off\"); i=exportinfo(); disp(i.width==2*w1)','T');
 t(P+'exportgraphics(gcf(),\"a.png\",\"Resolution\",300,\"Download\",\"off\"); i=exportinfo(); disp(i.dpi)','300');
 t(P+'exportgraphics(gcf(),\"a.png\",\"Download\",\"off\"); i=exportinfo(); disp(i.dpi)','150');
 t(P+'exportgraphics(gcf(),\"a.png\",\"Resolution\",96,\"Download\",\"off\"); i=exportinfo(); disp(i.width/i.height>0.5)','T');
 t(P+'exportgraphics(gcf(),\"a.png\",\"BackgroundColor\",\"none\",\"Download\",\"off\"); i=exportinfo(); disp(i.background)','none');
 t(P+'exportgraphics(gcf(),\"a.jpg\",\"BackgroundColor\",\"none\",\"Download\",\"off\"); i=exportinfo(); disp(i.background)','#ffffff');
 t(P+'exportgraphics(gcf(),\"a.png\",\"BackgroundColor\",[0 0 0],\"Download\",\"off\"); i=exportinfo(); disp(i.background)','#000000');
 t(P+'exportgraphics(gcf(),\"a.png\",\"BackgroundColor\",\"#ff8800\",\"Download\",\"off\"); i=exportinfo(); disp(i.background)','#ff8800');
 t(P+'exportgraphics(gcf(),\"a.svg\",\"BackgroundColor\",\"black\",\"Download\",\"off\"); i=exportinfo(); disp(i.background)','#000000');
 t(P+'exportgraphics(gcf(),\"a.svg\",\"ContentType\",\"vector\",\"Download\",\"off\"); i=exportinfo(); disp(i.format)','svg');
 t(P+'exportgraphics(gcf(),\"a.png\",\"ContentType\",\"image\",\"Download\",\"off\"); i=exportinfo(); disp(i.format)','png');
 t(P+'exportgraphics(1,\"a.png\",\"Download\",\"off\"); i=exportinfo(); disp(i.name)','a.png');
 t(P+'try, exportgraphics(gcf(),\"a.png\",\"ContentType\",\"vector\"); catch, disp(lasterror()); end','only available for svg');
 t(P+'try, exportgraphics(gcf(),\"a.svg\",\"ContentType\",\"image\"); catch, disp(lasterror()); end','always vector');
 t(P+'try, exportgraphics(gcf(),\"a\"); catch, disp(lasterror()); end','needs an extension');
 t(P+'try, exportgraphics(gcf(),\"a.gif\"); catch, disp(lasterror()); end','unsupported format');
 t(P+'try, exportgraphics(gcf(),\"a.png\",\"Resolution\",5); catch, disp(lasterror()); end','between 30 and 1200');
 t(P+'try, exportgraphics(gcf(),\"a.png\",\"Resolution\"); catch, disp(lasterror()); end','name, value pairs');
 t(P+'try, exportgraphics(gcf(),\"a.png\",\"Colour\",\"red\"); catch, disp(lasterror()); end','unknown option');
 t(P+'try, exportgraphics(gcf(),\"a.png\",\"BackgroundColor\",\"pinkish\"); catch, disp(lasterror()); end','unknown BackgroundColor');
 t(P+'try, exportgraphics(gcf(),\"a.png\",\"BackgroundColor\",[2 0 0]); catch, disp(lasterror()); end','between 0 and 1');
 t(P+'try, exportgraphics(gcf(),\"a.png\",\"Download\",\"maybe\"); catch, disp(lasterror()); end','\"on\" or \"off\"');
 t('try, exportgraphics(1); catch, disp(lasterror()); end','usage');
 t('try, exportgraphics(\"a.png\"); catch, disp(lasterror()); end','usage');
 t('clf(); try, exportgraphics(gcf(),\"a.png\",\"Download\",\"off\"); catch, disp(lasterror()); end','figure is empty');
 t('clf(); plot(1:5); exportgraphics(gcf(),\"p.png\",\"Download\",\"off\"); i=exportinfo(); disp(i.bytes>500)','T');
 t('clf(); plot3(cos(1:30),sin(1:30),1:30); exportgraphics(gcf(),\"p.svg\",\"Download\",\"off\"); i=exportinfo(); disp(i.bytes>500)','T');
 t('clf(); [X,Y,Z]=meshgrid(-1:0.5:1); slice(X,Y,Z,X.^2+Y.^2+Z.^2,0,0,0); exportgraphics(gcf(),\"v.png\",\"Download\",\"off\"); i=exportinfo(); disp(i.bytes>500)','T');
 t(P+'colorbar(); exportgraphics(gcf(),\"c.pdf\",\"Download\",\"off\"); i=exportinfo(); disp(i.format)','pdf');
 t(P+'view(30,20); xlabel(\"x\"); zlabel(\"z\"); title(\"T\"); exportgraphics(gcf(),\"c.png\",\"Resolution\",200,\"Download\",\"off\"); disp(1)','1');
 t('try, i=exportinfo(1); catch, disp(lasterror()); end','usage');
 t('try, saveas(); catch, disp(lasterror()); end','usage');
 t(P+'try, saveas(gcf(),\"a.png\",\"gif\"); catch, disp(lasterror()); end','unsupported format');
 t(P+'try, print(\"-dgif\",\"a\"); catch, disp(lasterror()); end','unsupported format');
 t(P+'try, print(\"-r9\",\"a\"); catch, disp(lasterror()); end','between 30 and 1200');
 t(P+'try, print(\"-zzz\",\"a\"); catch, disp(lasterror()); end','unknown option');
 t('clf(); try, saveas(gcf(),\"a.png\"); catch, disp(lasterror()); end','figure is empty');
 t('clf(); try, xs2png(0,\"a.png\"); catch, disp(lasterror()); end','figure is empty');
}
addHelp(`cat:3D graphics
exportgraphics|exportgraphics(obj, \"file.ext\" [, \"Resolution\", dpi] [, \"BackgroundColor\", c] [, \"ContentType\", t] [, \"Download\", on or off])|Saves the whole figure (2-D or 3-D) as png, jpg, svg or pdf. Resolution is in dots per inch (30 to 1200, default 150; very large figures are scaled down to at most 8192 pixels). BackgroundColor is white (default), black, none (transparent png and svg), current, #rrggbb or [r g b]. ContentType \"vector\" works for svg only. Download \"off\" builds the file without saving it; exportinfo then tells its size.|[X,Y,Z]=peaks(); surf(X,Y,Z); exportgraphics(gcf(),\"peaks.png\",\"Resolution\",300)
exportinfo|i = exportinfo()|Describes the last exported file: name, format, type, width, height (pixels), dpi, bytes and background.|clf(); plot(1:5); exportgraphics(gcf(),\"a.png\",\"Download\",\"off\"); i=exportinfo(); disp(i.width)
saveas|saveas(fig, \"name.ext\" [, \"format\"])|Saves the figure as png, jpg, svg or pdf, 3-D figures included. The format comes from the extension or from the third argument.|surf(peaks()); saveas(gcf(),\"s.svg\")
print|print([fig,] \"name\" [, \"-dpng\" (or -djpeg, -dsvg, -dpdf)] [, \"-r300\"])|Prints the figure to a file: -d chooses the format, -rN the resolution in dpi (30 to 1200).|surf(peaks()); print(\"-dpng\",\"-r300\",\"surface\")
xs2png|xs2png(win, \"name.png\") / xs2jpg / xs2svg / xs2pdf|Scilab-style export of the figure to png, jpg, svg or pdf (2-D and 3-D).|surf(peaks()); xs2png(0,\"s.png\")
`);
addDemo('demo_step194_export3d.sce',`// Step 194: exporting 3-D figures
clf();
[X,Y,Z] = peaks(40);
surf(X,Y,Z); view(35,30); colorbar();
xlabel(\"x\"); ylabel(\"y\"); zlabel(\"z\"); title(\"peaks\");
exportgraphics(gcf(), \"peaks_hi.png\", \"Resolution\", 300);                          // high resolution png
exportgraphics(gcf(), \"peaks_clear.png\", \"BackgroundColor\", \"none\");             // transparent background
exportgraphics(gcf(), \"peaks.svg\", \"ContentType\", \"vector\");                      // vector file
saveas(gcf(), \"peaks.pdf\");                                                          // pdf page
print(\"-dpng\", \"-r200\", \"peaks_print\");                                              // print syntax
i = exportinfo(); disp(i.name + \": \" + string(i.width) + \" x \" + string(i.height) + \" px\");
`);
addNews('Step 194 – 3D plan V 10/20: exporting 3-D figures','saveas, print, xs2png/xs2jpg/xs2svg/xs2pdf and the toolbar buttons now export 3-D figures (before, a figure with only a 3-D plot was refused as empty). New exportgraphics with Resolution, BackgroundColor (including transparent png and svg) and ContentType, and print accepts -dpng/-djpeg/-dsvg/-dpdf and -rN. exportinfo reports the last file. See demo_step194_export3d.sce.');
}catch(err){console.error('step194 patch',err);}
})();
