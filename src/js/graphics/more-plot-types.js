/* ---- Step 56: more plot types (stem, area, fill, barh, boxplot, cdfplot, hline, vline) ---- */
const lineSty=(c,ln)=>({color:c||null,marker:null,line:ln||'-'});
const pushFill=(ax,x,y,col,edge)=>ax.series.push({x:x.slice(),y:y.slice(),kind:'fill',style:{color:col||null,marker:null,line:'-'},alpha:edge});
function xyArgs(a,nm){const n=a.filter(v=>!isStr(v)&&!v.fn);if(!n.length)throw Error(nm+': wrong number of input arguments');const y=(n[1]||n[0]).d,x=n[1]?n[0].d:y.map((_,i)=>i+1);if(x.length!==y.length)throw Error(nm+': x and y must have the same number of elements');return{x:x,y:y,st:styleArg(a)||{}};}
function boxStats(d){
  const s=d.filter(v=>!Number.isNaN(v)).sort((p,q)=>p-q);if(!s.length)throw Error('boxplot: no data');
  const q1=quantile5(s,0.25),md=quantile5(s,0.5),q3=quantile5(s,0.75),iq=q3-q1,lo=q1-1.5*iq,hi=q3+1.5*iq,inn=s.filter(v=>v>=lo&&v<=hi);
  return{q1:q1,md:md,q3:q3,wl:NLMXMIN(inn),wh:NLMXMAX(inn),out:s.filter(v=>v<lo||v>hi)};
}
Object.assign(F,{
  stem:a=>{const p=xyArgs(a,'stem'),ax=AX(),col=p.st.color||PALETTE[ax.series.length%PALETTE.length];p.x.forEach((x,i)=>ax.series.push({x:[x,x],y:[0,p.y[i]],kind:'line',style:lineSty(col)}));ax.series.push({x:p.x.slice(),y:p.y.slice(),kind:'line',style:{color:col,marker:'o',line:null}});Hooks.fig();return null;},
  area:a=>{const p=xyArgs(a,'area'),ax=AX();pushFill(ax,p.x.concat([p.x[p.x.length-1],p.x[0]]),p.y.concat([0,0]),p.st.color);Hooks.fig();return null;},
  fill:a=>{const p=xyArgs(a,'fill'),ax=AX();pushFill(ax,p.x,p.y,p.st.color);Hooks.fig();return null;},
  barh:a=>{
    const n=a.filter(v=>!isStr(v)),v=(n[1]||n[0]).d,pos=n[1]?n[0].d:v.map((_,i)=>i+1),ax=AX(),col=(styleArg(a)||{}).color;
    v.forEach((val,i)=>pushFill(ax,[0,val,val,0],[pos[i]-0.4,pos[i]-0.4,pos[i]+0.4,pos[i]+0.4],col||PALETTE[0]));Hooks.fig();return null;
  },
  boxplot:a=>{
    const m=a[0];if(!m||isStr(m)||m.fn)throw Error('boxplot: numeric data expected');const cols=colsOf(m),ax=AX(),w=0.28,out=[],ox=[];
    cols.forEach((d,k)=>{
      const b=boxStats(d),x0=k+1,col=PALETTE[k%PALETTE.length];
      pushFill(ax,[x0-w,x0+w,x0+w,x0-w,x0-w],[b.q1,b.q1,b.q3,b.q3,b.q1],col);
      ax.series.push({x:[x0-w,x0+w],y:[b.md,b.md],kind:'line',style:lineSty('#111111')});
      ax.series.push({x:[x0,x0],y:[b.q3,b.wh],kind:'line',style:lineSty('#111111')});ax.series.push({x:[x0,x0],y:[b.wl,b.q1],kind:'line',style:lineSty('#111111')});
      ax.series.push({x:[x0-w/2,x0+w/2],y:[b.wh,b.wh],kind:'line',style:lineSty('#111111')});ax.series.push({x:[x0-w/2,x0+w/2],y:[b.wl,b.wl],kind:'line',style:lineSty('#111111')});
      b.out.forEach(v=>{ox.push(x0);out.push(v);});
    });
    if(out.length)ax.series.push({x:ox,y:out,kind:'line',style:{color:'#d62728',marker:'o',line:null}});
    ax.xl=[0.4,cols.length+0.6];Hooks.fig();return null;
  },
  cdfplot:a=>{const d=vecArg(a[0],'cdfplot').d.filter(v=>!Number.isNaN(v)).sort((p,q)=>p-q),n=d.length,X=[d[0]],Y=[0];d.forEach((v,i)=>{X.push(v);Y.push(i/n);X.push(v);Y.push((i+1)/n);});AX().series.push({x:X,y:Y,kind:'line',style:lineSty((styleArg(a)||{}).color)});Hooks.fig();return null;},
  hline:a=>{const ax=AX();ax.refs=ax.refs||[];a.filter(v=>!isStr(v)).forEach(v=>v.d.forEach(y=>ax.refs.push({dir:'h',v:y,st:styleArg(a)||{}})));Hooks.fig();return null;},
  vline:a=>{const ax=AX();ax.refs=ax.refs||[];a.filter(v=>!isStr(v)).forEach(v=>v.d.forEach(x=>ax.refs.push({dir:'v',v:x,st:styleArg(a)||{}})));Hooks.fig();return null;}
});
F.stairs=F.stairs;
addHelp(String.raw`cat:More plot types (step 56)
stem|stem(x, y)|Vertical stems with round heads.|clf(); stem(1:6, [3 1 4 1 5 9])
area|area(x, y)|Filled area between the curve and the x axis.|clf(); area(0:5, [1 3 2 5 4 6])
fill|fill(x, y, 'g')|Filled polygon.|clf(); fill([0 1 1 0], [0 0 1 1], 'r')
barh|barh(y)|Horizontal bar chart (barh(pos, values) sets the positions).|clf(); barh([3 5 2 8])
boxplot|boxplot(data)|Box-and-whisker plot of a vector or of each column of a matrix: median, quartiles, whiskers at 1.5 IQR and outliers.|clf(); rng(2); boxplot(randn(40, 3))
cdfplot|cdfplot(x)|Empirical cumulative distribution function.|clf(); rng(1); cdfplot(randn(1, 50))
hline/vline|hline(y, 'r--')|Reference line across the whole axes (vline for vertical). Several values may be passed in a vector.|clf(); plot(1:5); hline(3, 'r--')
`);
addDemo('demo_plot_types.sce',String.raw`// Step 56: more plot types
rng(5);
clf();
subplot(2, 3, 1); stem(1:8, [3 1 4 1 5 9 2 6]); title('stem');
subplot(2, 3, 2); area(0:6, [1 3 2 5 4 6 2]); title('area');
subplot(2, 3, 3); barh([4 7 3 9 5]); title('barh');
subplot(2, 3, 4); boxplot([randn(60, 1), 2 + 0.5*randn(60, 1), 1 + 2*randn(60, 1)]); title('boxplot');
subplot(2, 3, 5); cdfplot(randn(1, 100)); hline([0.25 0.5 0.75], 'r:'); title('empirical CDF');
subplot(2, 3, 6); t = linspace(0, 2*%pi, 100); plot(t, sin(t), 'b'); fill([2 3 3 2], [-1 -1 1 1], 'g'); vline(%pi, 'k--'); title('fill + vline');
`);
addNews('Step 56 – More plot types','stem, area, fill, barh, boxplot, cdfplot and full-width hline/vline reference lines, drawn by the figure window. See demo_plot_types.sce.');

