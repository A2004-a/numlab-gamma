/* ===== Step 195 (3D plan V, step 11/20): legends and colorbars for 3-D axes – legend(names | handles | Location | off | boxoff), colorbar(Location, Label, Ticks, TickLabels), readable colorbar and legend axes properties ===== */
(function(){
try{
const num=v=>!!v&&!isStr(v)&&!v.fn&&!v.ct&&!!v.d;
const sval=x=>(x&&x.str!==undefined)?x.str:String(x);
const LOCS={north:'n',south:'s',east:'e',west:'w',northeast:'ne',northwest:'nw',southeast:'se',southwest:'sw',best:'ne',
  in_upper_right:'ne',in_upper_left:'nw',in_lower_right:'se',in_lower_left:'sw',upper_right:'ne',upper_left:'nw',lower_right:'se',lower_left:'sw'};
const LONG={n:'north',s:'south',e:'east',w:'west',ne:'northeast',nw:'northwest',se:'southeast',sw:'southwest'};
const LOCN={east:'east',eastoutside:'east',west:'west',westoutside:'west',south:'south',southoutside:'south',north:'north',northoutside:'north'};
const MAXLEG=12;
const niceTicks=(lo,hi,n)=>{const sp=hi-lo;if(!(sp>0))return[lo];const raw=sp/Math.max(1,n),p=Math.pow(10,Math.floor(Math.log10(raw))),f=raw/p,st=(f<1.5?1:f<3.5?2:f<7.5?5:10)*p,out=[];
  for(let v=Math.ceil(lo/st-1e-9)*st;v<=hi+st*1e-9;v+=st)out.push(+v.toPrecision(12));return out;};
const fmtV=v=>String(+v.toPrecision(4));
const strList=v=>{if(isStr(v))return v.str.split('|');if(v&&(v.ct==='cell'||v.ct==='list'||v.sm)&&v.items)return v.items.map(sval);return null;};
/* ------------------------------------------------------------------ colorbar */
const oc=F.colorbar;
F.colorbar=a=>{
  const ax=AX();const args=a.filter(v=>!(v&&v.gh));
  if(!ax.is3d)return oc(a);
  let on=true;const opt=Object.assign({},ax.cbarOpt||{});
  const use='colorbar: usage colorbar(\"off\") / colorbar(\"southoutside\") / colorbar(\"Location\", loc, \"Label\", text, \"Ticks\", v, \"TickLabels\", labels)';
  for(let i=0;i<args.length;){
    const v=args[i];if(!isStr(v))throw Error(use);const s=v.str.toLowerCase();
    if(s==='off'||s==='hide'||s==='delete'){on=false;i++;continue;}
    if(s==='on'){on=true;i++;continue;}
    if(LOCN[s]){opt.loc=LOCN[s];i++;continue;}
    if(s==='location'||s==='label'||s==='ticks'||s==='ticklabels'){
      if(i+1>=args.length)throw Error('colorbar: options come in name, value pairs.');
      const w=args[i+1];i+=2;
      if(s==='location'){if(!isStr(w)||!LOCN[w.str.toLowerCase()])throw Error('colorbar: Location must be eastoutside, westoutside, southoutside or northoutside.');opt.loc=LOCN[w.str.toLowerCase()];}
      else if(s==='label'){if(!isStr(w))throw Error('colorbar: Label must be a string.');opt.label=w.str;}
      else if(s==='ticks'){
        if(isStr(w)){if(w.str.toLowerCase()!=='auto')throw Error('colorbar: Ticks must be a vector or \"auto\".');delete opt.ticks;delete opt.tl;}
        else{if(!num(w)||!w.d.every(isFinite))throw Error('colorbar: Ticks must be a vector of finite numbers.');opt.ticks=w.d.slice().sort((p,q)=>p-q);}}
      else{
        if(isStr(w)&&w.str.toLowerCase()==='auto'){delete opt.tl;}
        else{const L=strList(w);if(!L||!L.length)throw Error('colorbar: TickLabels must be strings: a cell, a string matrix or one string with | separators.');opt.tl=L;}}
      continue;}
    throw Error('colorbar: unknown option \"'+v.str+'\" (use on, off, a location, Location, Label, Ticks or TickLabels).');}
  ax.cbar=on;
  if(on&&!ax.cfix&&!ax.crange)ax.crange=[0,1];
  ax.cbarOpt=(on&&Object.keys(opt).length)?opt:null;
  Hooks.fig();return null;};
/* a colorbar with options is drawn in a strip of its own beside the plot */
const drawBar=(g,ax,op,loc,ox,oy,W,H,S,rg)=>{
  const lo=rg[0],hi=rg[1],sp=(hi-lo)||1,lab=op.label||'',vert=(loc==='east'||loc==='west'),n=48;
  const base=op.ticks||niceTicks(lo,hi,5),T=[];
  base.forEach((v,i)=>{if(v>=lo&&v<=hi)T.push({v:v,s:(op.tl&&op.tl.length)?op.tl[i%op.tl.length]:fmtV(v)});});
  g.save();g.lineWidth=1;
  if(vert){
    const bh=H*0.6,by=oy+H*0.2,bx=loc==='east'?ox+W-S+10:ox+S-24;
    for(let k=0;k<n;k++){g.fillStyle=cmap(1-(k+0.5)/n);g.fillRect(bx,by+k*bh/n,14,bh/n+0.8);}
    g.strokeStyle='#333';g.strokeRect(bx,by,14,bh);g.fillStyle='#333';g.font='11px system-ui, sans-serif';g.textBaseline='middle';
    T.forEach(t=>{const yy=by+bh-(t.v-lo)/sp*bh;g.beginPath();
      if(loc==='east'){g.moveTo(bx+14,yy);g.lineTo(bx+18,yy);g.stroke();g.textAlign='left';g.fillText(t.s,bx+21,yy);}
      else{g.moveTo(bx,yy);g.lineTo(bx-4,yy);g.stroke();g.textAlign='right';g.fillText(t.s,bx-7,yy);}});
    if(lab){g.save();g.translate(loc==='east'?ox+W-10:ox+10,by+bh/2);g.rotate(-Math.PI/2);g.font='12px system-ui, sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillStyle='#111';g.fillText(lab,0,0);g.restore();}
  }else{
    const bw=W*0.6,bx=ox+W*0.2,by=loc==='south'?oy+H-S+8:oy+S-14;
    for(let k=0;k<n;k++){g.fillStyle=cmap((k+0.5)/n);g.fillRect(bx+k*bw/n,by,bw/n+0.8,12);}
    g.strokeStyle='#333';g.strokeRect(bx,by,bw,12);g.fillStyle='#333';g.font='11px system-ui, sans-serif';g.textAlign='center';
    T.forEach(t=>{const xx=bx+(t.v-lo)/sp*bw;g.beginPath();
      if(loc==='south'){g.moveTo(xx,by+12);g.lineTo(xx,by+16);g.stroke();g.textBaseline='top';g.fillText(t.s,xx,by+19);}
      else{g.moveTo(xx,by);g.lineTo(xx,by-4);g.stroke();g.textBaseline='bottom';g.fillText(t.s,xx,by-6);}});
    if(lab){g.font='12px system-ui, sans-serif';g.fillStyle='#111';g.textAlign='center';g.textBaseline='middle';g.fillText(lab,ox+W/2,loc==='south'?oy+H-9:oy+10);}
  }
  g.restore();};
const o3=window.NL3D;
window.NL3D=function(g,ax,ox,oy,W,H){
  const op=(ax.cbar&&ax.cbarOpt&&Object.keys(ax.cbarOpt).length)?ax.cbarOpt:null,rg=ax.cfix||ax.crange;
  if(!op||!rg)return o3(g,ax,ox,oy,W,H);
  const loc=op.loc||'east',lab=op.label||'',vert=(loc==='east'||loc==='west'),S=vert?58+(lab?22:0):48+(lab?18:0);
  let rx=ox,ry=oy,rw=W,rh=H;
  if(loc==='east')rw=W-S;else if(loc==='west'){rx=ox+S;rw=W-S;}else if(loc==='south')rh=H-S;else{ry=oy+S;rh=H-S;}
  let lay;ax.cbar=false;try{lay=o3(g,ax,rx,ry,rw,rh);}finally{ax.cbar=true;}
  drawBar(g,ax,op,loc,ox,oy,W,H,S,rg);return lay;};
/* ------------------------------------------------------------------ legend */
const eligible=ax=>(ax.sc3||[]).filter(p=>p&&/^(line|pts|surf|fac|c3)$/.test(p.t)&&!p.hidden&&p.visible!==false);
const entries=ax=>{const L=ax.leg3;if(!L||!L.on||!ax.sc3)return[];
  const it=L.items?L.items.filter(p=>ax.sc3.indexOf(p)>=0):eligible(ax),nm=L.names,n=nm?Math.min(nm.length,it.length):Math.min(it.length,MAXLEG);
  return it.slice(0,n).map((p,i)=>({p:p,name:nm?nm[i]:(p.name||'data'+(i+1))}));};
const ol=F.legend;
F.legend=a=>{
  const ax=AX();if(!ax.is3d)return ol(a);
  const L=Object.assign({on:true},ax.leg3||{}),names=[];let items=null;
  for(let i=0;i<a.length;i++){const v=a[i];
    if(v&&v.gh){if(v.gh!=='entity3'||!v.p||v.p.t==='ann')throw Error('legend: handles must come from 3-D plots, for example h = plot3(...).');(items=items||[]).push(v.p);continue;}
    if(v&&(v.ct==='cell'||v.ct==='list'||v.sm)&&v.items){v.items.forEach(x=>names.push(sval(x)));continue;}
    if(!isStr(v))throw Error('legend: usage legend(\"name1\", \"name2\") / legend(h, \"name\") / legend(\"Location\", \"southwest\") / legend(\"off\")');
    const s=v.str.toLowerCase();
    if(s==='off'||s==='hide'){L.on=false;continue;}
    if(s==='on'||s==='show'){L.on=true;continue;}
    if(s==='boxoff'){L.box=false;continue;}if(s==='boxon'){L.box=true;continue;}
    if(s==='location'){const w=a[i+1];if(!w||!isStr(w)||!LOCS[w.str.toLowerCase()])throw Error('legend: Location must be north, south, east, west, northeast, northwest, southeast, southwest or best.');L.loc=LOCS[w.str.toLowerCase()];i++;continue;}
    if(LOCS[s]){L.loc=LOCS[s];continue;}
    names.push(v.str);}
  if(names.length){L.names=names;L.on=true;}else if(!a.length||!ax.leg3){L.names=null;}
  if(!a.length)L.on=true;
  L.items=items||(names.length||!a.length?null:L.items||null);
  if(L.on&&!eligible(ax).length)throw Error('legend: there is nothing to put in a legend – plot something first.');
  ax.leg3=L;Hooks.fig();return null;};
const swatch=(g,e,x,yy)=>{const p=e.p;
  if(p.t==='line'){g.strokeStyle=p.col||'#1f77b4';g.lineWidth=2;g.setLineDash(p.dash?[6,3]:[]);g.beginPath();g.moveTo(x+6,yy-4);g.lineTo(x+28,yy-4);g.stroke();g.setLineDash([]);
    if(p.mk){g.fillStyle=p.col||'#1f77b4';g.fillRect(x+14,yy-7,6,6);}}
  else if(p.t==='pts'){g.fillStyle=p.col||'#1f77b4';g.fillRect(x+14,yy-8,7,7);}
  else{g.fillStyle=p.solid||cmap(0.65);g.fillRect(x+6,yy-10,22,10);if(!p.noedge){g.strokeStyle='#333';g.lineWidth=0.6;g.strokeRect(x+6,yy-10,22,10);}}};
const drawLegend=(g,ax,W,H)=>{
  if(!ax.is3d||!ax.leg3||!ax.leg3.on)return;const E=entries(ax);if(!E.length)return;
  const cbw=ax.cbar?58:0,Lm=10,Rm=10+cbw,Tm=(ax.title?34:(ax.subtitle?24:14))+(ax.title&&ax.subtitle?16:0),Bm=14;
  g.save();g.font='12px system-ui, sans-serif';
  let tw=0;E.forEach(e=>{tw=Math.max(tw,g.measureText(e.name).width);});
  const w=tw+40,h=E.length*18+8,pw=W-Lm-Rm,ph=H-Tm-Bm,loc=ax.leg3.loc||'ne';
  const x=loc.includes('w')?Lm+8:loc.includes('e')?Lm+pw-w-8:Lm+(pw-w)/2,y=loc.includes('s')?Tm+ph-h-8:loc.includes('n')?Tm+8:Tm+(ph-h)/2;
  if(ax.leg3.box!==false){g.fillStyle='rgba(255,255,255,.92)';g.strokeStyle='#999';g.lineWidth=1;g.fillRect(x,y,w,h);g.strokeRect(x,y,w,h);}
  E.forEach((e,k)=>{const yy=y+14+k*18;swatch(g,e,x,yy);g.fillStyle='#111';g.textAlign='left';g.textBaseline='alphabetic';g.fillText(e.name,x+33,yy);});
  g.restore();};
if(window.NL3X){const oa=NL3X.ann;NL3X.ann=function(g,ax,W,H){if(oa)oa(g,ax,W,H);drawLegend(g,ax,W,H);};}
/* ------------------------------------------------------------------ axes properties */
const ag=NL3H.aget,as=NL3H.aset;
NL3H.aget=function(ax,key,u){
  if(ax.is3d){
    if(key==='colorbarvisible')return u.STR(ax.cbar?'on':'off');
    if(key==='colorbarlocation')return u.STR(((ax.cbarOpt&&ax.cbarOpt.loc)||'east')+'outside');
    if(key==='colorbarlabel')return u.STR((ax.cbarOpt&&ax.cbarOpt.label)||'');
    if(key==='colorbarticks'){const t=ax.cbarOpt&&ax.cbarOpt.ticks;return t?u.mat(1,t.length,t.slice()):u.mat(0,0,[]);}
    if(key==='legendvisible')return u.STR(ax.leg3&&ax.leg3.on?'on':'off');
    if(key==='legendlocation')return u.STR(LONG[(ax.leg3&&ax.leg3.loc)||'ne']);
    if(key==='legendcount')return u.S(entries(ax).length);}
  return ag(ax,key,u);};
NL3H.aset=function(ax,key,v,u){
  const onoff=nm=>{const s=isStr(v)?v.str.toLowerCase():'';if(s!=='on'&&s!=='off')throw Error('set: '+nm+' must be \"on\" or \"off\"');return s==='on';};
  if(ax.is3d){
    if(key==='colorbarvisible'){F.colorbar([STR(onoff('ColorbarVisible')?'on':'off')]);return true;}
    if(key==='colorbarlocation'){F.colorbar([STR('Location'),v]);return true;}
    if(key==='colorbarlabel'){F.colorbar([STR('Label'),v]);return true;}
    if(key==='legendvisible'){F.legend([STR(onoff('LegendVisible')?'on':'off')]);return true;}
    if(key==='legendlocation'){F.legend([STR('Location'),v]);return true;}}
  return as(ax,key,v,u);};
/* ------------------------------------------------------------------ tests */
const t=(c,e)=>nlTest('3d-plan5-step11',c,e);
const S0='clf(); [X,Y,Z]=peaks(25); surf(X,Y,Z); ',L3='clf(); plot3(1:5,1:5,1:5); plot3(1:5,5:-1:1,1:5); ';
const OUT=(w)=>'exportgraphics(gcf(),\"'+w+'\",\"Download\",\"off\"); i=exportinfo(); disp(i.bytes>500)';
if(window.nlTest){
 t(S0+'colorbar(); a=gca(); disp(a.colorbarvisible)','on');
 t(S0+'colorbar(); colorbar(\"off\"); a=gca(); disp(a.colorbarvisible)','off');
 t(S0+'a=gca(); disp(a.colorbarvisible)','off');
 t(S0+'colorbar(); a=gca(); disp(a.colorbarlocation)','eastoutside');
 t(S0+'colorbar(\"southoutside\"); a=gca(); disp(a.colorbarlocation)','southoutside');
 t(S0+'colorbar(\"south\"); a=gca(); disp(a.colorbarlocation)','southoutside');
 t(S0+'colorbar(\"Location\",\"westoutside\"); a=gca(); disp(a.colorbarlocation)','westoutside');
 t(S0+'colorbar(\"north\"); a=gca(); disp(a.colorbarlocation)','northoutside');
 t(S0+'colorbar(\"Label\",\"height\"); a=gca(); disp(a.colorbarlabel)','height');
 t(S0+'colorbar(\"Ticks\",[-5 0 5]); a=gca(); disp(numel(a.colorbarticks))','3');
 t(S0+'colorbar(\"Ticks\",[5 -5 0]); a=gca(); disp(a.colorbarticks(1))','-5');
 t(S0+'colorbar(\"Ticks\",[-5 0 5]); colorbar(\"Ticks\",\"auto\"); a=gca(); disp(numel(a.colorbarticks))','0');
 t(S0+'colorbar(\"south\"); colorbar(); a=gca(); disp(a.colorbarlocation)','southoutside');
 t(S0+'colorbar(\"south\"); colorbar(\"off\"); colorbar(); a=gca(); disp(a.colorbarlocation)','eastoutside');
 t(S0+'colorbar(\"Location\",\"southoutside\",\"Label\",\"z\",\"Ticks\",[-5 0 5],\"TickLabels\",[\"lo\",\"mid\",\"hi\"]); a=gca(); disp(a.colorbarlabel)','z');
 t(S0+'colorbar(\"Ticks\",[-5 0 5],\"TickLabels\",\"lo|mid|hi\"); '+OUT('c1.png'),'T');
 t(S0+'colorbar(\"east\",\"Label\",\"height\"); '+OUT('c2.png'),'T');
 t(S0+'colorbar(\"west\",\"Label\",\"height\"); '+OUT('c3.png'),'T');
 t(S0+'colorbar(\"south\",\"Label\",\"height\"); '+OUT('c4.png'),'T');
 t(S0+'colorbar(\"north\",\"Label\",\"height\"); '+OUT('c5.svg'),'T');
 t(S0+'colorbar(\"west\"); '+OUT('c6.pdf'),'T');
 t(S0+'caxis([-2 2]); colorbar(\"south\",\"Ticks\",[-2 0 1 2]); '+OUT('c7.png'),'T');
 t(S0+'colorbar(\"Ticks\",[100 200]); '+OUT('c8.png'),'T');
 t(S0+'colorbar(); '+OUT('c9.png'),'T');
 t(S0+'colormap(\"hot\"); colorbar(\"south\"); '+OUT('c10.png'),'T');
 t(S0+'a=gca(); a.colorbarvisible=\"on\"; a.colorbarlocation=\"southoutside\"; a.colorbarlabel=\"q\"; disp(a.colorbarlocation+a.colorbarlabel)','southoutsideq');
 t(S0+'a=gca(); try, a.colorbarvisible=\"maybe\"; catch, disp(lasterror()); end','must be');
 t('clf(); plot3(1:5,1:5,1:5); colorbar(); a=gca(); disp(a.colorbarvisible)','on');
 t('clf(); plot3(1:5,1:5,1:5); colorbar(\"south\"); '+OUT('c11.png'),'T');
 t('clf(); plot(1:3); colorbar(); disp(1)','1');
 t(S0+'try, colorbar(\"sideways\"); catch, disp(lasterror()); end','unknown option');
 t(S0+'try, colorbar(\"Location\",\"middle\"); catch, disp(lasterror()); end','Location must be');
 t(S0+'try, colorbar(\"Ticks\",[1 %nan]); catch, disp(lasterror()); end','finite');
 t(S0+'try, colorbar(\"Label\"); catch, disp(lasterror()); end','name, value pairs');
 t(S0+'try, colorbar(\"Label\",5); catch, disp(lasterror()); end','Label must be');
 t(S0+'try, colorbar(\"Ticks\",\"some\"); catch, disp(lasterror()); end','vector or');
 t(S0+'try, colorbar("zz"); catch, disp(lasterror()); end','unknown option');
 t(L3+'legend(\"a\",\"b\"); a=gca(); disp(a.legendcount)','2');
 t(L3+'legend(\"a\",\"b\"); a=gca(); disp(a.legendvisible)','on');
 t(L3+'a=gca(); disp(a.legendvisible)','off');
 t(L3+'legend(\"a\",\"b\"); legend(\"off\"); a=gca(); disp(a.legendvisible)','off');
 t(L3+'legend(\"a\",\"b\"); legend(\"off\"); legend(\"on\"); a=gca(); disp(a.legendcount)','2');
 t(L3+'legend(\"a\",\"b\",\"Location\",\"southwest\"); a=gca(); disp(a.legendlocation)','southwest');
 t(L3+'legend(\"a\",\"b\",\"south\"); a=gca(); disp(a.legendlocation)','south');
 t(L3+'legend(\"a\",\"b\"); a=gca(); disp(a.legendlocation)','northeast');
 t(L3+'legend(); a=gca(); disp(a.legendcount)','2');
 t(L3+'plot3(1:5,1:5,5:-1:1); legend(\"a\",\"b\"); a=gca(); disp(a.legendcount)','2');
 t(L3+'plot3(1:5,1:5,5:-1:1); legend(); a=gca(); disp(a.legendcount)','3');
 t(L3+'plot3(1:5,1:5,5:-1:1); legend(\"a\"); legend(); a=gca(); disp(a.legendcount)','3');
 t(L3+'legend(\"a\",\"b\"); legend(\"Location\",\"south\"); a=gca(); disp(a.legendcount)','2');
 t('clf(); h1=plot3(1:5,1:5,1:5); h2=plot3(1:5,5:-1:1,1:5); legend(h2,\"only\"); a=gca(); disp(a.legendcount)','1');
 t('clf(); surf(peaks(),\"DisplayName\",\"hill\"); legend(); a=gca(); disp(a.legendcount)','1');
 t('clf(); for k=1:15, plot3(1:3,(1:3)*k,1:3); end; legend(); a=gca(); disp(a.legendcount)','12');
 t('clf(); for k=1:15, plot3(1:3,(1:3)*k,1:3); end; legend(\"a\",\"b\",\"c\",\"d\",\"e\",\"f\",\"g\",\"h\",\"i\",\"j\",\"k\",\"l\",\"m\",\"n\"); a=gca(); disp(a.legendcount)','14');
 t('clf(); scatter3(1:5,1:5,1:5); plot3(1:5,1:5,1:5,\"r--o\"); surf(peaks(8)); legend(\"pts\",\"line\",\"surf\"); '+OUT('l1.png'),'T');
 t(L3+'legend(\"a\",\"b\"); '+OUT('l2.svg'),'T');
 t(L3+'legend(\"a\",\"b\",\"boxoff\"); '+OUT('l3.png'),'T');
 t(L3+'legend(\"Location\",\"northwest\"); '+OUT('l4.pdf'),'T');
 t(S0+'legend(\"surface\"); colorbar(\"south\",\"Label\",\"z\"); title(\"T\"); '+OUT('l5.png'),'T');
 t(L3+'legend({\"a\",\"b\"}); a=gca(); disp(a.legendcount)','2');
 t(L3+'a=gca(); a.legendvisible=\"on\"; a.legendlocation=\"south\"; disp(a.legendlocation)','south');
 t('clf(); plot(1:3); legend(\"a\"); disp(1)','1');
 t('clf(); view(3); try, legend(); catch, disp(lasterror()); end','nothing to put in a legend');
 t(L3+'try, legend(\"Location\",\"moon\"); catch, disp(lasterror()); end','Location must be');
 t(L3+'try, legend(5); catch, disp(lasterror()); end','usage');
 t(L3+'legend(\"a\",\"b\"); clf(); plot3(1:3,1:3,1:3); a=gca(); disp(a.legendvisible)','off');
}
addHelp(`cat:3D graphics
legend3d|legend(\"a\",\"b\") / legend(h,\"name\") / legend(\"Location\",\"southwest\") / legend(\"off\") / legend(\"boxoff\")|In 3-D axes the legend lists lines (plot3), points (scatter3), surfaces and patches: a colour swatch, line style or marker beside each name. Without names it uses each plot's DisplayName (or data1, data2 ...), up to 12 entries. Handles choose which plots are listed. Locations: north, south, east, west, northeast (default), northwest, southeast, southwest, best. Axes properties legendvisible, legendlocation and legendcount can be read, the first two set.|clf(); t=0:0.1:6; plot3(cos(t),sin(t),t); plot3(t,t,t); legend(\"helix\",\"line\",\"Location\",\"northwest\")
colorbar3d|colorbar() / colorbar(\"south\") / colorbar(\"Location\",loc,\"Label\",text,\"Ticks\",v,\"TickLabels\",labels) / colorbar(\"off\")|Colour scale for 3-D axes. Locations: eastoutside (default), westoutside, southoutside, northoutside (the short forms east, west, south, north also work). Label is a title for the bar, Ticks puts the ticks at the given values (\"auto\" restores them), TickLabels names them (a cell, a string matrix, or one string with bars between the labels). The range follows caxis. Axes properties colorbarvisible, colorbarlocation, colorbarlabel and colorbarticks can be read, the first three set.|[X,Y,Z]=peaks(); surf(X,Y,Z); colorbar(\"southoutside\",\"Label\",\"height\",\"Ticks\",[-5 0 5])
`);
addDemo('demo_step195_legend_colorbar3d.sce',`// Step 195: legends and colorbars in 3-D axes
clf();
tt = 0:0.05:6*%pi;
plot3(cos(tt), sin(tt), tt);
plot3(0.5*cos(tt), 0.5*sin(tt), tt, \"r--\");
scatter3(cos(tt(1:20:$)), sin(tt(1:20:$)), tt(1:20:$));
legend(\"helix\", \"inner helix\", \"samples\", \"Location\", \"northwest\");
title(\"legend in 3-D\");
figure();
[X,Y,Z] = peaks(40);
surf(X, Y, Z);
colorbar(\"Location\", \"southoutside\", \"Label\", \"height\", \"Ticks\", [-5 0 5], \"TickLabels\", [\"low\", \"zero\", \"high\"]);
legend(\"peaks surface\");
a = gca();
disp(a.colorbarlocation);
disp(a.legendcount);
`);
addNews('Step 195 – 3D plan V 11/20: legends and colorbars for 3-D','legend now works in 3-D axes (names, DisplayName, plot handles, Location, off, boxoff) with swatches for lines, markers and surfaces. colorbar accepts east, west, south or north placement, a Label, Ticks and TickLabels, and follows caxis. New readable axes properties: colorbarvisible, colorbarlocation, colorbarlabel, colorbarticks, legendvisible, legendlocation, legendcount. Exports (PNG, SVG, PDF) include both. See demo_step195_legend_colorbar3d.sce.');
}catch(err){console.error('step195 patch',err);}
})();
