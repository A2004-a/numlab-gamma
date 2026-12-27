/* ===== Step 127 (plan step 9/20): plot polish – hold on/off/ishold, saveas/print, errorbar (asymmetric, caps, x errors, style), quiver (scale, u/v-only form), compass, box, histogram, ezplot, daspect ===== */
(function(){
let HOLDOFF=false,depth=0;
const clearAx=()=>{const ax=AX();ax.series=[];ax.image=null;ax.texts=[];ax.legend=null;ax.lgs=null;delete ax.lgo;if(!ax.is3d&&ax.crange){ax.crange=null;ax.cfix=null;}};
F.hold=a=>{const v=a.length&&isStr(a[0])?a[0].str.toLowerCase():'';if(v==='on')HOLDOFF=false;else if(v==='off')HOLDOFF=true;else if(v==='')HOLDOFF=!HOLDOFF;else if(v==='all')HOLDOFF=false;else throw Error("hold: argument must be 'on' or 'off'");return null;};
F.ishold=a=>M(1,1,[HOLDOFF?0:1],true);
const COL={r:'#d62728',g:'#2ca02c',b:'#1f3fff',c:'#17becf',m:'#9467bd',y:'#e0b000',k:'#222222',w:'#ffffff'};
const styl=(s,def)=>{const o={color:def,marker:null,line:'-'};if(!s)return o;const t=s.str;let lineSet=false;
  for(const ch of t){if(COL[ch])o.color=COL[ch];else if('o+*.xsd^v'.includes(ch))o.marker=ch;else if(ch==='-'||ch===':')lineSet=true;}
  if(t.includes('--'))o.line='--';else if(t.includes(':'))o.line=':';else if(o.marker&&!lineSet)o.line='none';return o;};
const bc=(v,n,nm)=>{if(v.length===1)return Array(n).fill(v[0]);if(v.length!==n)throw Error(nm+': error vectors must match the size of x and y');return v;};
F.errorbar=a=>{const nums=a.filter(v=>!isStr(v)),sty=a.find(isStr);if(nums.length<2)throw Error('errorbar: usage errorbar(x, y, err) | errorbar(x, y, lower, upper) | errorbar(x, y, yl, yu, xl, xu)');
  let x,y,yl,yu,xl=null,xu=null;
  if(nums.length===2){y=nums[0].d;x=y.map((_,i)=>i+1);yl=yu=nums[1].d;}
  else if(nums.length===3){[x,y,yl]=[nums[0].d,nums[1].d,nums[2].d];yu=yl;}
  else if(nums.length<6){[x,y,yl,yu]=nums.slice(0,4).map(v=>v.d);}
  else{[x,y,yl,yu,xl,xu]=nums.slice(0,6).map(v=>v.d);}
  const n=y.length;if(x.length!==n)throw Error('errorbar: x and y must have the same number of elements');
  yl=bc(yl,n,'errorbar');yu=bc(yu,n,'errorbar');if(xl){xl=bc(xl,n,'errorbar');xu=bc(xu,n,'errorbar');}
  const ax=AX(),st=styl(sty,PALETTE[ax.series.length%PALETTE.length]);if(!st.marker&&!sty)st.marker='o';
  const rx=(NLMXMAX(x)-NLMXMIN(x))||1,ry=(NLMXMAX(y)-NLMXMIN(y))||1,cx=0.02*rx,cy=0.02*ry,X=[],Y=[];
  for(let i=0;i<n;i++){X.push(x[i],x[i],NaN,x[i]-cx,x[i]+cx,NaN,x[i]-cx,x[i]+cx,NaN);Y.push(y[i]-yl[i],y[i]+yu[i],NaN,y[i]-yl[i],y[i]-yl[i],NaN,y[i]+yu[i],y[i]+yu[i],NaN);
    if(xl){X.push(x[i]-xl[i],x[i]+xu[i],NaN,x[i]-xl[i],x[i]-xl[i],NaN,x[i]+xu[i],x[i]+xu[i],NaN);Y.push(y[i],y[i],NaN,y[i]-cy,y[i]+cy,NaN,y[i]-cy,y[i]+cy,NaN);}}
  ax.series.push({x:x.slice(),y:y.slice(),kind:'line',style:st});
  ax.series.push({x:X,y:Y,kind:'line',style:{color:st.color,marker:null,line:'-'}});Hooks.fig();return null;};
F.quiver=a=>{const nums=a.filter(v=>!isStr(v)),sty=a.find(isStr);let X,Y,U,V,scale=1;
  if(nums.length>=4){[X,Y,U,V]=nums.slice(0,4).map(v=>v.d);if(nums.length>4)scale=nums[4].d[0];}
  else if(nums.length>=2){const A=nums[0];U=A.d;V=nums[1].d;X=[];Y=[];for(let i=0;i<A.r;i++)for(let j=0;j<A.c;j++){X.push(j+1);Y.push(i+1);}if(nums.length>2)scale=nums[2].d[0];}
  else throw Error('quiver: usage quiver(x, y, u, v [,scale]) or quiver(u, v)');
  if(X.length!==U.length||Y.length!==U.length||V.length!==U.length){if(nums.length>=4&&X.length*Y.length===U.length){const xs=X,ys=Y;X=[];Y=[];for(let i=0;i<ys.length;i++)for(let j=0;j<xs.length;j++){X.push(xs[j]);Y.push(ys[i]);}}else throw Error('quiver: x, y, u and v must have the same number of elements');}
  const mx=nlAbsMax(U.map((u,i)=>Math.hypot(u,V[i])),1e-12),rx=(NLMXMAX(X)-NLMXMIN(X))||1,ry=(NLMXMAX(Y)-NLMXMIN(Y))||1;
  const sp=Math.sqrt(rx*ry/Math.max(1,X.length))*1.25,sc=scale===0?1:0.9*sp/mx*scale,st=styl(sty,PALETTE[0]);st.marker=null;st.line='-';
  const ax=AX(),P=[],Q=[];
  X.forEach((x,i)=>{const dx=U[i]*sc,dy=V[i]*sc,x2=x+dx,y2=Y[i]+dy,L=Math.hypot(dx,dy),an=Math.atan2(dy,dx),h=L*0.28;
    P.push(x,x2,x2-h*Math.cos(an-0.45),NaN,x2,x2-h*Math.cos(an+0.45),NaN);Q.push(Y[i],y2,y2-h*Math.sin(an-0.45),NaN,y2,y2-h*Math.sin(an+0.45),NaN);});
  ax.series.push({x:P,y:Q,kind:'line',style:st});Hooks.fig();return null;};
F.champ=F.quiver;
F.compass=a=>{const u=a[0].d,v=a[1].d;if(u.length!==v.length)throw Error('compass: u and v must have the same size');AX().equal=true;return F.quiver([M(1,u.length,new Array(u.length).fill(0)),M(1,u.length,new Array(u.length).fill(0)),a[0],a[1],S(0),...a.slice(2)]);};
const saveFmt=(name,fmt)=>{const m=/\.(png|svg|jpe?g|pdf)$/i.exec(name),f=(fmt||(m?m[1]:'png')).toLowerCase().replace(/^-?d/,'');
  const fn={png:F.xs2png,svg:F.xs2svg,jpg:F.xs2jpg,jpeg:F.xs2jpg,pdf:F.xs2pdf}[f];if(!fn)throw Error("saveas: unsupported format '"+f+"' (use png, svg, jpg or pdf)");
  return fn([STR(/\.\w+$/.test(name)?name:name+'.'+(f==='jpeg'?'jpg':f))]);};
F.saveas=a=>{const s=a.filter(isStr);if(!s.length)throw Error('saveas: usage saveas(fig, "name.png" [, "format"])');return saveFmt(s[0].str,s[1]?s[1].str:null);};
F.print=a=>{const s=a.filter(isStr);const nm=s.find(x=>!/^-/.test(x.str)),fl=s.find(x=>/^-d/.test(x.str));return saveFmt(nm?nm.str:'figure',fl?fl.str:null);};
F.box=a=>null;F.pbaspect=a=>null;F.daspect=a=>{AX().equal=true;Hooks.fig();return null;};
F.histogram=a=>F.hist(a);
F.ezplot=a=>{let f=a[0];/* ezplot("x^2") takes a formula in x, also with ^ and * between vectors */
  if(isStr(f)&&!funcs.has(f.str)&&!F[f.str])f={r:1,c:1,d:[NaN],fn:true,params:['x'],body:f.str.replace(/(?<!\.)([*\/^])/g,'.$1'),cap:new Map(scope)};const lim=a[1]&&!isStr(a[1])&&a[1].d.length===2?a[1]:M(1,2,[-6.2832,6.2832]);return F.fplot?F.fplot([f,lim]):FM.fplot([f,lim])[0];};
['plot','plot2d','semilogx','semilogy','loglog','scatter','bar','barh','hist','histogram','errorbar','quiver','champ','compass','stairs','step','stem','area','fill','pie','imshow','imagesc','pcolor','polarplot','polar','fplot','ezplot'].forEach(n=>{const o=F[n];if(typeof o!=='function')return;
  F[n]=a=>{if(HOLDOFF&&depth===0)clearAx();depth++;try{return o(a);}finally{depth--;}};});
addHelp(String.raw`cat:Plot polish (step 127)
hold|hold on / hold off|hold on keeps adding to the axes (default, like Scilab); hold off makes the next plot call replace the current contents.|hold off; plot(1:3); plot(3:-1:1)
ishold|tf = ishold()|True when new plots are added to the axes (hold on).|ishold()
saveas|saveas(fig,"name.png")|Save the current figure; format from the extension (png, svg, jpg, pdf) or a third argument.|plot(1:5); saveas(gcf(),"fig.svg")
print|print("name","-dpng")|Save the figure: -dpng, -dsvg, -djpeg, -dpdf.|print("fig","-dsvg")
errorbar|errorbar(x,y,err) / errorbar(x,y,lo,hi) / errorbar(x,y,yl,yu,xl,xu)|Data with error bars and caps; optional style string like "r-o".|errorbar(1:5,[2 4 3 5 4],[.3 .5 .2 .4 .3])
quiver|quiver(x,y,u,v,scale) / quiver(u,v)|Arrow field. scale multiplies the automatic arrow length; scale 0 draws true length.|[x,y]=meshgrid(1:5,1:5); quiver(x,y,-(y-3),x-3)
compass|compass(u,v)|Arrows from the origin.|compass([1 0 -1],[0 1 1])
box|box on / box off|Accepted for compatibility.|box off
histogram|histogram(x,n)|Alias of hist.|histogram(rand(1,100))
ezplot|ezplot(f,[a b])|Quick function plot.|ezplot("sin(x)",[0 6.28])`);
addNews('Step 127 – plot polish','hold off now replaces the plot (hold on keeps adding), ishold, saveas/print to PNG, SVG, JPG, PDF, errorbar with asymmetric and x errors plus caps, quiver with scale, compass.');
nlTest('step127','hold off; clf(); plot(1:3); plot(3:-1:1); a=gca(); disp(length(a.children)); hold on','1.');
nlTest('step127','hold on; clf(); plot(1:3); plot(3:-1:1); a=gca(); disp(length(a.children))','2.');
nlTest('step127','hold off; disp(ishold()); hold on; disp(ishold())','F');
nlTest('step127','clf(); errorbar(1:3,[1 2 3],[.1 .2 .1],[.2 .2 .2],"r-o"); disp(1)','1');
nlTest('step127','clf(); [x,y]=meshgrid(1:3,1:3); quiver(x,y,-(y-2),x-2,1.5); compass([1 2],[1 0]); disp(2)','2');
})();
