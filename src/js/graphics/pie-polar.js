/* ---- Step 49 ---- */
Object.assign(F,{
 pie:a=>{const v=a[0].d,tot=v.reduce((s,x)=>s+Math.abs(x),0)||1,ax=AX();let t0=Math.PI/2;
  v.forEach((x,k)=>{const dt=-2*Math.PI*Math.abs(x)/tot,n=Math.max(2,Math.ceil(Math.abs(dt)*20)),X=[0],Y=[0];for(let i=0;i<=n;i++){const t=t0+dt*i/n;X.push(Math.cos(t));Y.push(Math.sin(t));}X.push(0);Y.push(0);
   ax.series.push({x:X,y:Y,kind:'line',style:{color:PALETTE[k%PALETTE.length],marker:null,line:'-'}});const tm=t0+dt/2;ax.texts.push({x:0.62*Math.cos(tm),y:0.62*Math.sin(tm),s:(100*Math.abs(x)/tot).toFixed(1)+'%'});t0+=dt;});ax.equal=true;Hooks.fig();return null;},
 histplot:a=>{const d=a[1].d.filter(isFinite),nb=a[0].d.length>1?a[0].d.length-1:num(a[0],'histplot'),lo=NLMXMIN(d),hi=NLMXMAX(d),w=(hi-lo)/nb||1,c=new Array(nb).fill(0);d.forEach(x=>{c[Math.min(nb-1,Math.floor((x-lo)/w))]++;});
  AX().series.push({x:c.map((_,k)=>lo+(k+0.5)*w),y:c.map(x=>x/(d.length*w)),kind:'bar',w:w,style:null});Hooks.fig();return null;},
 quiver:a=>{const n=a.filter(v=>!isStr(v));let X,Y,U,V;if(n.length>=4){X=n[0].d;Y=n[1].d;U=n[2].d;V=n[3].d;}else throw Error('quiver: quiver(x, y, u, v)');
  const mx=nlAbsMax(U.map((u,i)=>Math.hypot(u,V[i])),1e-12),rx=(NLMXMAX(X)-NLMXMIN(X))||1,ry=(NLMXMAX(Y)-NLMXMIN(Y))||1,sc=0.08*Math.max(rx,ry)/mx*Math.sqrt(X.length>1?Math.min(X.length,40):1)*2;
  X.forEach((x,i)=>{const dx=U[i]*sc,dy=V[i]*sc,x2=x+dx,y2=y2f(Y[i],dy),L=Math.hypot(dx,dy),ang=Math.atan2(dy,dx),h=L*0.28;
   AX().series.push({x:[x,x2,x2-h*Math.cos(ang-0.45),NaN,x2,x2-h*Math.cos(ang+0.45)],y:[Y[i],y2,y2-h*Math.sin(ang-0.45),NaN,y2,y2-h*Math.sin(ang+0.45)],kind:'line',style:{color:PALETTE[0],marker:null,line:'-'}});});Hooks.fig();return null;}
});
function y2f(y,dy){return y+dy;}
F.champ=F.quiver;
