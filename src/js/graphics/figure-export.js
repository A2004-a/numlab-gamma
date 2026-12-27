/* ===== Step 211 (round X, step 2/20): more figure export – xs2bmp, xs2ppm, xs2gif, xs2eps and xload (BMP / PPM / GIF / EPS encoders written from scratch) ===== */
(function(){
try{
/* -------- encoders: take RGBA bytes (canvas ImageData) and return a Uint8Array -------- */
const u32=(a,v)=>a.push(v&255,(v>>8)&255,(v>>16)&255,(v>>>24)&255),u16=(a,v)=>a.push(v&255,(v>>8)&255);
const bmp=(px,w,h)=>{
  const row=(w*3+3)&~3,size=54+row*h,o=new Uint8Array(size),dv=new DataView(o.buffer);
  o[0]=66;o[1]=77;dv.setUint32(2,size,true);dv.setUint32(10,54,true);dv.setUint32(14,40,true);dv.setInt32(18,w,true);dv.setInt32(22,h,true);
  dv.setUint16(26,1,true);dv.setUint16(28,24,true);dv.setUint32(34,row*h,true);dv.setInt32(38,2835,true);dv.setInt32(42,2835,true);
  for(let y=0;y<h;y++){let q=54+(h-1-y)*row;for(let x=0;x<w;x++){const p=(y*w+x)*4,al=px[p+3]/255;
    o[q++]=Math.round(px[p+2]*al+255*(1-al));o[q++]=Math.round(px[p+1]*al+255*(1-al));o[q++]=Math.round(px[p]*al+255*(1-al));}}
  return o;};
const ppm=(px,w,h)=>{
  const head=new TextEncoder().encode('P6\n'+w+' '+h+'\n255\n'),o=new Uint8Array(head.length+w*h*3);o.set(head);let q=head.length;
  for(let i=0;i<w*h;i++){const p=i*4,al=px[p+3]/255;o[q++]=Math.round(px[p]*al+255*(1-al));o[q++]=Math.round(px[p+1]*al+255*(1-al));o[q++]=Math.round(px[p+2]*al+255*(1-al));}
  return o;};
/* median-cut palette of at most 256 colours */
const palette=(px,n)=>{
  const step=Math.max(1,Math.floor(n/20000)),S=[];
  for(let i=0;i<n;i+=step){const p=i*4;S.push([px[p],px[p+1],px[p+2]]);}
  let boxes=[S];
  while(boxes.length<256){
    let bi=-1,br=-1,bc=0;
    boxes.forEach((b,i)=>{if(b.length<2)return;for(let c=0;c<3;c++){let lo=255,hi=0;for(const p of b){if(p[c]<lo)lo=p[c];if(p[c]>hi)hi=p[c];}if(hi-lo>br){br=hi-lo;bi=i;bc=c;}}});
    if(bi<0||br<=0)break;
    const b=boxes[bi].sort((p,q)=>p[bc]-q[bc]),m=b.length>>1;boxes.splice(bi,1,b.slice(0,m),b.slice(m));}
  return boxes.map(b=>{let r=0,g=0,bl=0;b.forEach(p=>{r+=p[0];g+=p[1];bl+=p[2];});const k=b.length||1;return[Math.round(r/k),Math.round(g/k),Math.round(bl/k)];});};
const lzw=(idx,minCode)=>{
  const out=[],clear=1<<minCode,eoi=clear+1;let size=minCode+1,next=eoi+1,dict=new Map(),buf=0,nb=0,block=[];
  const put=c=>{buf|=c<<nb;nb+=size;while(nb>=8){block.push(buf&255);buf>>=8;nb-=8;if(block.length===255){out.push(255,...block);block=[];}}};
  put(clear);let pre=idx[0];
  for(let i=1;i<idx.length;i++){const k=idx[i],key=pre*256+k,hit=dict.get(key);
    if(hit!==undefined){pre=hit;continue;}
    put(pre);
    if(next<4096){dict.set(key,next++);if(next>(1<<size)&&size<12)size++;}
    else{put(clear);dict=new Map();size=minCode+1;next=eoi+1;}
    pre=k;}
  put(pre);put(eoi);if(nb>0)block.push(buf&255);
  if(block.length)out.push(block.length,...block);
  out.push(0);return out;};
/* frames: array of RGBA arrays (all w by h); delay in 1/100 s; loop 0 = forever */
const gif=(frames,w,h,delay,loop)=>{
  const a=[71,73,70,56,57,97];u16(a,w);u16(a,h);a.push(0x70,0,0);
  if(frames.length>1)a.push(0x21,0xFF,11,...'NETSCAPE2.0'.split('').map(c=>c.charCodeAt(0)),3,1,loop&255,(loop>>8)&255,0);
  frames.forEach(px=>{
    const n=w*h,pal=palette(px,n),cache=new Map(),idx=new Uint8Array(n);
    for(let i=0;i<n;i++){const p=i*4,al=px[p+3]/255,r=Math.round(px[p]*al+255*(1-al)),g=Math.round(px[p+1]*al+255*(1-al)),b=Math.round(px[p+2]*al+255*(1-al)),key=((r>>2)<<12)|((g>>2)<<6)|(b>>2);
      let k=cache.get(key);if(k===undefined){let best=1e9;k=0;for(let j=0;j<pal.length;j++){const d=(pal[j][0]-r)**2+(pal[j][1]-g)**2+(pal[j][2]-b)**2;if(d<best){best=d;k=j;}}cache.set(key,k);}idx[i]=k;}
    let bits=1;while((1<<bits)<pal.length)bits++;bits=Math.max(bits,2);
    a.push(0x21,0xF9,4,0,delay&255,(delay>>8)&255,0,0);
    a.push(0x2C);u16(a,0);u16(a,0);u16(a,w);u16(a,h);a.push(0x80|(bits-1));
    for(let j=0;j<(1<<bits);j++){const c=pal[j]||[0,0,0];a.push(c[0],c[1],c[2]);}
    const l=lzw(idx,bits);a.push(bits);for(let j=0;j<l.length;j++)a.push(l[j]);});
  a.push(0x3B);return Uint8Array.from(a);};
/* EPS: a PostScript wrapper around the pixels (hex coded RGB); size in points = pixels * 0.75 */
const eps=(px,w,h)=>{
  const wp=Math.round(w*0.75),hp=Math.round(h*0.75),hex='0123456789abcdef',parts=[];
  parts.push('%!PS-Adobe-3.0 EPSF-3.0\n%%BoundingBox: 0 0 '+wp+' '+hp+'\n%%Title: NumLab Gamma figure\n%%Creator: NumLab Gamma by amiyo\n%%EndComments\n');
  parts.push('gsave\n'+wp+' '+hp+' scale\n/pic '+(w*3)+' string def\n'+w+' '+h+' 8 ['+w+' 0 0 -'+h+' 0 '+h+']\n{currentfile pic readhexstring pop} false 3 colorimage\n');
  for(let y=0;y<h;y++){const s=new Array(w*3);let q=0;
    for(let x=0;x<w;x++){const p=(y*w+x)*4,al=px[p+3]/255;for(let c=0;c<3;c++){const v=Math.round(px[p+c]*al+255*(1-al));s[q++]=hex[v>>4]+hex[v&15];}}
    parts.push(s.join('')+'\n');}
  parts.push('grestore\nshowpage\n%%EOF\n');
  return new TextEncoder().encode(parts.join(''));};
window.NLenc={bmp:bmp,ppm:ppm,gif:gif,eps:eps,palette:palette};
/* -------- commands -------- */
const dl=(name,bytes,type)=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([bytes],{type:type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);};
const nameOf=(a,def,who)=>{const s=a.filter(v=>isStr(v));let n=s.length?s[s.length-1].str:def;if(!n.trim())throw Error(who+': the file name is empty.');if(!/\.[a-z0-9]+$/i.test(n))n+=def.slice(def.lastIndexOf('.'));return n;};
const nonEmpty=()=>fig.axs.some(a=>a&&(a.series.length||a.image||(a.sc3&&a.sc3.length)));
const grab=who=>{if(!nonEmpty())throw Error(who+': nothing to export, the figure is empty.');const o=NLexp.big(1),g=o.c.getContext('2d');return{px:g.getImageData(0,0,o.c.width,o.c.height).data,w:o.c.width,h:o.c.height};};
F.xs2bmp=a=>{const n=nameOf(a,'figure.bmp','xs2bmp'),o=grab('xs2bmp');dl(n,bmp(o.px,o.w,o.h),'image/bmp');return null;};
F.xs2ppm=a=>{const n=nameOf(a,'figure.ppm','xs2ppm'),o=grab('xs2ppm');dl(n,ppm(o.px,o.w,o.h),'image/x-portable-pixmap');return null;};
F.xs2gif=a=>{const n=nameOf(a,'figure.gif','xs2gif'),o=grab('xs2gif');dl(n,gif([o.px],o.w,o.h,10,0),'image/gif');return null;};
F.xs2eps=a=>{const n=nameOf(a,'figure.eps','xs2eps'),o=grab('xs2eps');dl(n,eps(o.px,o.w,o.h),'application/postscript');return null;};
/* xload(file): redraw a figure written by xsave (CSV blocks "# axes A, series S (kind)") from the file browser */
F.xload=a=>{
  if(a.length!==1||!isStr(a[0]))throw Error('xload: usage xload(\'file\') - a file written by xsave.');
  const nm=a[0].str,t=files[nm];if(typeof t!=='string')throw Error('xload: cannot find the file '+nm+'.');
  const blocks=[];let cur=null;
  t.split(/\r?\n/).forEach(l=>{let m;if((m=l.match(/^#\s*axes\s+(\d+),\s*series\s+(\d+)\s*\((\w+)\)/))){cur={ax:+m[1],kind:m[3],x:[],y:[]};blocks.push(cur);}
    else if(cur&&/^-?[\d.eE+-]+,-?[\d.eE+-]+$/.test(l.trim())||cur&&/^(NaN|-?Infinity),/.test(l.trim())){const p=l.trim().split(',');cur.x.push(Number(p[0]));cur.y.push(Number(p[1]));}});
  if(!blocks.length)throw Error('xload: '+nm+' does not contain any figure data written by xsave.');
  const nax=Math.max(...blocks.map(b=>b.ax));F.clf([]);
  const cols=Math.ceil(Math.sqrt(nax)),rows=Math.ceil(nax/cols);
  for(let k=1;k<=nax;k++){if(nax>1)F.subplot([S(rows),S(cols),S(k)]);
    blocks.filter(b=>b.ax===k).forEach(b=>{const X=M(1,b.x.length,b.x),Y=M(1,b.y.length,b.y);
      if(b.kind==='bar'&&F.bar)F.bar([X,Y]);else F.plot([X,Y]);if(F.hold)F.hold([STR('on')]);});
    if(F.hold)F.hold([STR('off')]);}
  Hooks.fig();return null;};
['xs2bmp','xs2ppm','xs2gif','xs2eps','xload'].forEach(n=>{if(window.__cmdSyntax)window.__cmdSyntax.add(n);});
if(window.nlTest){[
 [`clf(); plot(1:3); xs2bmp("a.bmp"); xs2ppm("a.ppm"); xs2gif("a.gif"); xs2eps("a.eps"); disp(1)`,'1'],
 [`clf(); surf(peaks(10)); xs2gif("s.gif"); xs2eps(); disp(2)`,'2'],
 [`clf(); try, xs2bmp(); catch, disp(lasterror()); end`,'empty'],
 [`clf(); plot(1:3); try, xs2eps(""); catch, disp(lasterror()); end`,'empty'],
 [`try, xload(); catch, disp(lasterror()); end`,'usage xload'],
 [`try, xload("nothere.dat"); catch, disp(lasterror()); end`,'cannot find'],
 [`clf(); plot(1:4,[2 4 3 5]); xsave("fig211.csv"); clf(); xload("fig211.csv"); disp(size(gca().children,"*"))`,'1'],
 [`clf(); subplot(1,2,1); plot(1:3); subplot(1,2,2); plot(3:-1:1); xsave("fig211b.csv"); clf(); xload("fig211b.csv"); disp(gca().axes_bounds(1))`,'0.5'],
 [`mputl("hello","bad211.csv"); try, xload("bad211.csv"); catch, disp(lasterror()); end`,'does not contain'],
 ].forEach(r=>nlTest('export-211',r[0],r[1]));
 /* encoder checks run straight in JS */
 const px=new Uint8ClampedArray(4*4*3);for(let i=0;i<12;i++){px[i*4]=i*20;px[i*4+1]=255-i*10;px[i*4+2]=(i%3)*100;px[i*4+3]=255;}
 const b=NLenc.bmp(px,4,3),p=NLenc.ppm(px,4,3),g=NLenc.gif([px],4,3,5,0),e=NLenc.eps(px,4,3);
 const s=(u,n)=>String.fromCharCode.apply(null,Array.from(u.slice(0,n)));
 window.__nlEnc211={bmp:s(b,2)+b.length,ppm:s(p,2),gif:s(g,6)+g[g.length-1],eps:s(e,10)};
}
addHelp(`cat:Graphics
xs2bmp|xs2bmp([win,] 'file.bmp')|Exports the figure as a 24-bit BMP image (download).|clf(); plot(1:10); xs2bmp('plot.bmp')
xs2ppm|xs2ppm([win,] 'file.ppm')|Exports the figure as a binary PPM (P6) image.|clf(); surf(peaks()); xs2ppm('surf.ppm')
xs2gif|xs2gif([win,] 'file.gif')|Exports the figure as a GIF image (adaptive 256-colour palette).|clf(); mesh(peaks()); xs2gif('mesh.gif')
xs2eps|xs2eps([win,] 'file.eps')|Exports the figure as an Encapsulated PostScript file (the picture is embedded as pixels, size in points = 0.75 x pixels).|clf(); plot(1:10); xs2eps('plot.eps')
xload|xload('file')|Redraws the 2-D curves of a figure written with xsave('file') from the file browser.|clf(); plot(1:5); xsave('f.csv'); clf(); xload('f.csv')
`);
addDemo('demo_step211_export.sce',String.raw`// Step 211: export the same 3-D figure in several formats
clf();
surf(peaks(40)); shading("interp"); colorbar();
xs2png("peaks.png");
xs2bmp("peaks.bmp");
xs2gif("peaks.gif");
xs2eps("peaks.eps");
xs2svg("peaks.svg");
`);
addNews('Step 211 – round X 2/20: more export formats','New xs2bmp, xs2ppm, xs2gif (adaptive palette) and xs2eps beside xs2png / xs2jpg / xs2svg / xs2pdf, all working for 3-D figures too, and xload to redraw a figure saved with xsave. See demo_step211_export.sce.');
}catch(err){console.error('step211 export',err);}
})();


