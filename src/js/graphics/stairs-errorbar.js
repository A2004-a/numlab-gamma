/* ---- Step 27 ---- */
Object.assign(F,{
 stairs:a=>{const n=a.filter(v=>!isStr(v)),y=(n[1]||n[0]).d,x=n[1]?n[0].d:y.map((_,j)=>j+1),X=[],Y=[];x.forEach((v,i)=>{X.push(v);Y.push(y[i]);if(i<x.length-1){X.push(x[i+1]);Y.push(y[i]);}});AX().series.push({x:X,y:Y,kind:'line',style:styleArg(a)||{color:null,marker:null,line:'-'}});Hooks.fig();return null;},
 errorbar:a=>{const x=a[0].d,y=a[1].d,e=a[2].d;if(x.length!==y.length)throw Error('errorbar: x and y must have the same number of elements');const st={color:'#d62728',marker:null,line:'-'};
  AX().series.push({x:x.slice(),y:y.slice(),kind:'line',style:{color:'#1f3fff',marker:'o',line:'-'}});
  x.forEach((v,i)=>{const d=e.length===1?e[0]:e[i];AX().series.push({x:[v,v],y:[y[i]-d,y[i]+d],kind:'line',style:st});});Hooks.fig();return null;},
 polarplot:a=>{const t=a[0].d,r=(a[1]||a[0]).d;if(t.length!==r.length)throw Error('polarplot: theta and rho must have the same number of elements');AX().series.push({x:t.map((v,i)=>r[i]*Math.cos(v)),y:t.map((v,i)=>r[i]*Math.sin(v)),kind:'line',style:styleArg(a)||{color:null,marker:null,line:'-'}});AX().equal=true;Hooks.fig();return null;},
 xtitle:a=>{const ax=AX();ax.title=toS(a[0]);if(a[1])ax.xlabel=toS(a[1]);if(a[2])ax.ylabel=toS(a[2]);Hooks.fig();return null;},
 xs2png:()=>{const b=document.getElementById('gfxPng');openGfx();drawFig();if(b)b.click();return null;}
});
F.step=F.stairs;F.polar=F.polarplot;
