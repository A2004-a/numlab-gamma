/* ===== Step 131 (plan step 1/20): baseline fixes ===== */
try{(function(){
/* Step 1: baseline fixes – small numbers use D-notation below 1e-3, vector weekday, peaks, trimmean, lstsq alias */
const fn1=fmtNum;
fmtNum=function(x){
  if(Number.isFinite(x)&&x!==0&&Math.abs(x)<1e-3){
    const s=x.toExponential(Math.max(0,FMT_DIGITS-1));
    const m=/^(-?\d)(?:\.(\d+))?e([+-])(\d+)$/.exec(s);
    if(m){let dec=(m[2]||'').replace(/0+$/,'');while(dec.length<3)dec+='0';return m[1]+'.'+dec+'D'+m[3]+(m[4].length<2?'0'+m[4]:m[4]);}
  }
  return fn1(x);
};
const wd0=FM.weekday,WN=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
FM.weekday=a=>{if(a.length===1&&!isStr(a[0])){const v=a[0].d.map(d=>((Math.floor(d)-2)%7+7)%7+1);return[M(a[0].r,a[0].c,v),STR(WN[v[0]-1])];}return wd0(a);};
F.peaks=a=>{let n=49,X,Y;
  if(a.length===0){X=[];for(let i=0;i<n;i++)X.push(-3+6*i/(n-1));Y=X;}
  else if(a.length===1&&isS(a[0])){n=a[0].d[0];X=[];for(let i=0;i<n;i++)X.push(-3+6*i/Math.max(n-1,1));Y=X;}
  else{X=a[0].d;Y=a[1]?a[1].d:a[0].d;if(a[1]&&a[1].d.length===a[0].d.length&&a[0].r===a[1].r&&a[0].c>1&&a[0].r>1){const d=a[0].d.map((x,i)=>pk(x,a[1].d[i]));return M(a[0].r,a[0].c,d);}}
  function pk(x,y){return 3*(1-x)**2*Math.exp(-x*x-((y+1)**2))-10*(x/5-x**3-y**5)*Math.exp(-x*x-y*y)-Math.exp(-((x+1)**2)-y*y)/3;}
  const d=[];for(let i=0;i<Y.length;i++)for(let j=0;j<X.length;j++)d.push(pk(X[j],Y[i]));
  return M(Y.length,X.length,d);};
F.trimmean=a=>{const v=a[0].d.filter(x=>!Number.isNaN(x)).sort((p,q)=>p-q),pc=a[1]?a[1].d[0]:10,k=Math.floor(v.length*pc/200);const w=v.slice(k,v.length-k);if(!w.length)return S(NaN);return S(w.reduce((s,x)=>s+x,0)/w.length);};
F.nanmean=a=>{const v=a[0].d.filter(x=>!Number.isNaN(x));return S(v.length?v.reduce((s,x)=>s+x,0)/v.length:NaN);};
F.lstsq=a=>F.pinv([a[0]]).d?matmul(F.pinv([a[0]]),a[1]):a[1];
addNews('Step 1 – baseline fixes','Values below 1e-3 now print in Scilab D-notation (1.234D-04), weekday accepts vectors, new peaks, trimmean, nanmean, lstsq.');

})();}catch(e){console.error('patch failed',e);}
