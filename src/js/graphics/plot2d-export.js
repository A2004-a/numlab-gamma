/* ===== Step 77 (plan step 8/20): 2D plot upgrade – legend, ticks, suptitle, SVG/PNG/JPG/PDF export ===== */
(function(){
const LOCS={north:'n',south:'s',east:'e',west:'w',northeast:'ne',northwest:'nw',southeast:'se',southwest:'sw',best:'ne',
 in_upper_right:'ne',in_upper_left:'nw',in_lower_right:'se',in_lower_left:'sw',upper_right:'ne',upper_left:'nw',lower_right:'se',lower_left:'sw'};
window.NLL={
 x:(ax,L,pw,w)=>{const p=ax.legLoc||'ne';return p.includes('w')?L+8:p.includes('e')?L+pw-w-8:L+(pw-w)/2;},
 y:(ax,T,ph,h)=>{const p=ax.legLoc||'ne';return p.includes('s')?T+ph-h-8:p.includes('n')?T+8:T+(ph-h)/2;}
};
window.NLT=(ax,k,ticks)=>{
  const c=ax[k+'t'];if(!c)return ticks;
  return c.v.map((v,i)=>({v:v,major:true,label:c.l&&c.l[i]!==undefined?c.l[i]:String(+v.toPrecision(6))}));
};
window.NLfig=(g,W,H,reg)=>{
  const sT=fig.sup?26:0,cw=W/fig.cols,ch=(H-sT)/fig.rows;
  fig.axs.forEach((ax,i)=>{if(!ax)return;const lay=drawAxes(g,ax,(i%fig.cols)*cw,sT+Math.floor(i/fig.cols)*ch,cw,ch);if(lay&&reg)lays.push(lay);});
  if(fig.sup){g.save();g.fillStyle='#111';g.font='bold 16px system-ui, sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(fig.sup,W/2,14);g.restore();}
};
/* legend: location, off, automatic names */
const lgd=a=>{
  const ax=AX();let loc=null,names=[];
  a.forEach(v=>{if(isStr(v)&&LOCS[v.str.toLowerCase()])loc=LOCS[v.str.toLowerCase()];else if(isStr(v)&&['off','hide'].includes(v.str.toLowerCase()))ax.legend=null;else if(v&&v.sm)names=names.concat(v.items.map(toS));else if(v&&!v.fn&&v.d&&v.d.length===1&&!isStr(v)){}else names.push(toS(v));});
  const off=a.some(v=>isStr(v)&&['off','hide'].includes(v.str.toLowerCase()));
  if(loc)ax.legLoc=loc;
  if(off)ax.legend=null;else if(names.length)ax.legend=names;else if(!ax.legend||!a.length)ax.legend=ax.series.map((_,i)=>'data'+(i+1));
  Hooks.fig();return null;
};
F.legend=lgd;
/* ticks */
const tk=k=>a=>{
  const ax=AX();if(!a.length||!a[0].d||!a[0].d.length||isStr(a[0])){ax[k+'t']=null;Hooks.fig();return null;}
  const l=a[1]?(a[1].sm?a[1].items.map(toS):a[1].d.map(String)):null;
  ax[k+'t']={v:a[0].d.slice(),l:l};Hooks.fig();return null;
};
F.xticks=tk('x');F.yticks=tk('y');
const oldAxis=F.axis;
F.axis=a=>{const v=a[0];if(v&&isStr(v)&&v.str==='square'){const ax=AX();ax.equal=true;Hooks.fig();return null;}return oldAxis(a);};
F.sgtitle=F.suptitle=a=>{fig.sup=a.length?toS(a[0]):'';Hooks.fig();return null;};
const oldClf=F.clf;F.clf=a=>{fig.sup='';return oldClf(a);};
/* SVG drawing context that mimics the canvas calls used by drawAxes */
class SvgCtx{
  constructor(w,h){this.w=w;this.h=h;this.o=[];this.defs=[];this.st=[{n:0}];this.n=0;this.fillStyle='#000';this.strokeStyle='#000';this.lineWidth=1;this.font='10px sans-serif';this.textAlign='start';this.textBaseline='alphabetic';this.globalAlpha=1;this.lineJoin='miter';this.dash=[];this.p='';this.lastX=0;this.lastY=0;}
  _c(c){const m=/^rgba?\(([^)]+)\)$/.exec(c||'');if(m){const q=m[1].split(',').map(s=>parseFloat(s));return[`rgb(${q[0]|0},${q[1]|0},${q[2]|0})`,q.length>3?q[3]:1];}return[c||'none',1];}
  _open(s){this.o.push(s);this.st[this.st.length-1].n++;}
  save(){this.st.push({n:0});}
  restore(){const t=this.st.pop();for(let i=0;i<t.n;i++)this.o.push('</g>');if(!this.st.length)this.st.push({n:0});}
  translate(x,y){this._open(`<g transform="translate(${x} ${y})">`);}
  rotate(a){this._open(`<g transform="rotate(${a*180/Math.PI})">`);}
  scale(x,y){this._open(`<g transform="scale(${x} ${y})">`);}
  beginPath(){this.p='';}closePath(){this.p+='Z';}
  moveTo(x,y){this.p+=`M${+x.toFixed(2)} ${+y.toFixed(2)}`;}lineTo(x,y){this.p+=`L${+x.toFixed(2)} ${+y.toFixed(2)}`;}
  rect(x,y,w,h){this.p+=`M${x} ${y}h${w}v${h}h${-w}Z`;}
  arc(x,y,r,a0,a1){if(Math.abs(a1-a0)>=6.28){this.p+=`M${x-r} ${y}A${r} ${r} 0 1 0 ${x+r} ${y}A${r} ${r} 0 1 0 ${x-r} ${y}`;return;}
    const px=x+r*Math.cos(a0),py=y+r*Math.sin(a0),qx=x+r*Math.cos(a1),qy=y+r*Math.sin(a1);this.p+=`M${px} ${py}A${r} ${r} 0 ${Math.abs(a1-a0)>Math.PI?1:0} 1 ${qx} ${qy}`;}
  clip(){const id='c'+(++this.n);this.defs.push(`<clipPath id="${id}"><path d="${this.p}"/></clipPath>`);this._open(`<g clip-path="url(#${id})">`);}
  setLineDash(d){this.dash=d||[];}
  _fillA(){const[c,o]=this._c(this.fillStyle);return`fill="${c}" fill-opacity="${o*this.globalAlpha}"`;}
  _strA(){const[c,o]=this._c(this.strokeStyle);return`fill="none" stroke="${c}" stroke-opacity="${o*this.globalAlpha}" stroke-width="${this.lineWidth}" stroke-linejoin="${this.lineJoin==='miter'?'miter':this.lineJoin}"`+(this.dash.length?` stroke-dasharray="${this.dash.join(' ')}"`:'');}
  stroke(){if(this.p)this.o.push(`<path d="${this.p}" ${this._strA()}/>`);}
  fill(){if(this.p)this.o.push(`<path d="${this.p}" ${this._fillA()}/>`);}
  fillRect(x,y,w,h){this.o.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" ${this._fillA()}/>`);}
  strokeRect(x,y,w,h){this.o.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" ${this._strA()}/>`);}
  fillText(t,x,y){
    const m=/(bold|italic)?\s*(\d+(?:\.\d+)?)px\s*(.*)/.exec(this.font)||[],a={center:'middle',right:'end',end:'end'}[this.textAlign]||'start';
    const b={top:'hanging',middle:'middle',bottom:'text-after-edge',hanging:'hanging'}[this.textBaseline]||'alphabetic';
    const esc=String(t).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
    this.o.push(`<text x="${x}" y="${y}" text-anchor="${a}" dominant-baseline="${b}" font-size="${m[2]||10}" font-family="${(m[3]||'sans-serif').replace(/"/g,'')}"${m[1]==='bold'?' font-weight="bold"':''} ${this._fillA()}>${esc}</text>`);}
  measureText(t){const c=document.createElement('canvas').getContext('2d');c.font=this.font;return c.measureText(t);}
  toString(){let s=this.o.join('');for(let i=1;i<this.st.length;i++)s+='';return`<svg xmlns="http://www.w3.org/2000/svg" width="${this.w}" height="${this.h}" viewBox="0 0 ${this.w} ${this.h}"><defs>${this.defs.join('')}</defs><rect width="100%" height="100%" fill="#fff"/>${s}</svg>`;}
}
const dim=()=>({W:Math.max(300,cv.clientWidth||900),H:Math.max(200,cv.clientHeight||600)});
const dlBlob=(name,b)=>{const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);};
const fname=(a,def)=>{const s=a.find(v=>isStr(v));let n=s?s.str:def;if(!/\.[a-z0-9]+$/i.test(n))n+=def.slice(def.lastIndexOf('.'));return n;};
const bigCanvas=(k)=>{const d=dim(),c=document.createElement('canvas');c.width=d.W*k;c.height=d.H*k;const g=c.getContext('2d');g.setTransform(k,0,0,k,0,0);g.fillStyle='#fff';g.fillRect(0,0,d.W,d.H);NLfig(g,d.W,d.H,false);return{c:c,d:d};};
const empty=()=>fig.axs.every(a=>!a||(!a.series.length&&!a.image));
window.NLexp={big:bigCanvas,dim:dim};window.nlSvgCtx=SvgCtx;
const guard=()=>{if(empty())throw Error('Nothing to export: the figure is empty.');};
F.xs2svg=a=>{guard();const d=dim(),g=new SvgCtx(d.W,d.H);NLfig(g,d.W,d.H,false);dlBlob(fname(a,'figure.svg'),new Blob([g.toString()],{type:'image/svg+xml'}));return null;};
F.xs2png=a=>{guard();const o=bigCanvas(2);o.c.toBlob(b=>dlBlob(fname(a,'figure.png'),b),'image/png');return null;};
F.xs2jpg=a=>{guard();const o=bigCanvas(2);o.c.toBlob(b=>dlBlob(fname(a,'figure.jpg'),b),'image/jpeg',0.95);return null;};
F.xs2pdf=a=>{
  guard();const o=bigCanvas(2),bin=atob(o.c.toDataURL('image/jpeg',0.95).split(',')[1]),jb=new Uint8Array(bin.length);
  for(let i=0;i<bin.length;i++)jb[i]=bin.charCodeAt(i);
  const enc=new TextEncoder(),parts=[],offs=[];let pos=0;const add=x=>{const b=typeof x==='string'?enc.encode(x):x;parts.push(b);pos+=b.length;};
  const W=o.d.W*0.75,H=o.d.H*0.75;
  add('%PDF-1.4\n');offs[1]=pos;add('1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n');offs[2]=pos;add('2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n');
  offs[3]=pos;add(`3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${W.toFixed(1)} ${H.toFixed(1)}]/Resources<</XObject<</Im0 4 0 R>>>>/Contents 5 0 R>>endobj\n`);
  offs[4]=pos;add(`4 0 obj<</Type/XObject/Subtype/Image/Width ${o.c.width}/Height ${o.c.height}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${jb.length}>>stream\n`);add(jb);add('\nendstream endobj\n');
  const cs=`q ${W.toFixed(1)} 0 0 ${H.toFixed(1)} 0 0 cm /Im0 Do Q`;offs[5]=pos;add(`5 0 obj<</Length ${cs.length}>>stream\n${cs}\nendstream endobj\n`);
  const xr=pos;let x='xref\n0 6\n0000000000 65535 f \n';for(let i=1;i<=5;i++)x+=String(offs[i]).padStart(10,'0')+' 00000 n \n';
  add(x+`trailer<</Size 6/Root 1 0 R>>\nstartxref\n${xr}\n%%EOF`);
  dlBlob(fname(a,'figure.pdf'),new Blob(parts,{type:'application/pdf'}));return null;};
window.NLsvg=()=>{const d=dim(),g=new SvgCtx(d.W,d.H);NLfig(g,d.W,d.H,false);return g.toString();};
const wm=document.querySelector('#gfx .wm'),png=document.getElementById('gfxPng');
if(wm&&png){png.textContent='Export PNG';png.onclick=()=>{try{F.xs2png([]);}catch(e){}};
  [['Export SVG','xs2svg'],['Export PDF','xs2pdf']].forEach(([t,f])=>{const b=document.createElement('button');b.textContent=t;b.onclick=()=>{try{F[f]([]);}catch(e){}};png.insertAdjacentElement('afterend',b);});}
addHelp(`cat:Graphics export & axes
xs2png|xs2png([win,] file)|Save the figure as a 2x resolution PNG.|plot(1:5); xs2png("fig.png")
xs2jpg|xs2jpg([win,] file)|Save the figure as a JPEG.|plot(1:5); xs2jpg("fig.jpg")
xs2svg|xs2svg([win,] file)|Save the figure as a scalable SVG vector image.|plot(1:5); xs2svg("fig.svg")
xs2pdf|xs2pdf([win,] file)|Save the figure as a PDF page.|plot(1:5); xs2pdf("fig.pdf")
legend|legend(names... [, location])|Add a legend. Locations: northwest, north, northeast, southwest, south, southeast, west, east, in_lower_left ... ; 'off' hides it; legend() names series data1, data2 ...|legend("a","b","northwest")
xticks/yticks|xticks(v [, labels])|Set tick positions (and optional labels). xticks() restores automatic ticks.|xticks([0 1 2],["a","b","c"])
sgtitle/suptitle|sgtitle(text)|Overall title above all subplots.|subplot(1,2,1); plot(1:3); subplot(1,2,2); plot(3:-1:1); sgtitle("Two plots")
axis|axis("square"|"equal"|"tight"|[xmin xmax ymin ymax])|Set axis limits or aspect.|axis("square")`);
const t=(g,r)=>{if(window.nlTest)nlTest(g,r[0],r[1]);};
[['plot(1:3); legend("a","northwest"); xticks([1 2 3],["a","b","c"]); sgtitle("T"); disp(1)','1'],
 ['plot(1:3); legend(); xticks(); disp(2)','2']].forEach(r=>t('plot2d',r));
addDemo('demo_step77_plot2d.sce',String.raw`// Step 77: legend locations, tick labels, suptitle, export
x=linspace(0,2*%pi,60);
subplot(1,2,1); plot(x,sin(x)); plot(x,cos(x)); legend("sin","cos","southwest");
xticks([0 %pi 2*%pi],["0","pi","2pi"]); xlabel("x"); title("Waves");
subplot(1,2,2); bar(1:5,[3 5 2 6 4]); title("Bars");
sgtitle("Step 77 demo");
// xs2svg("demo.svg"); xs2pdf("demo.pdf"); xs2png("demo.png");
`);
addNews('Step 77 – 2D plots & export','legend locations/off/auto-names, xticks/yticks with labels, sgtitle, axis("square"). Export PNG (2x), JPG, SVG (true vector) and PDF with a file name; toolbar has Export SVG/PDF buttons. See demo_step77_plot2d.sce.');
})();

