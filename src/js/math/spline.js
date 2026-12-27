/* ---- Step 31 ---- */
function splineEval(x,y,xq){const n=x.length;if(n<3)throw Error('spline: at least 3 points are required');const h=[],al=[0];for(let i=0;i<n-1;i++)h.push(x[i+1]-x[i]);if(h.some(v=>v<=0))throw Error('spline: x must be strictly increasing');
 for(let i=1;i<n-1;i++)al.push(3*((y[i+1]-y[i])/h[i]-(y[i]-y[i-1])/h[i-1]));const l=[1],mu=[0],z=[0];
 for(let i=1;i<n-1;i++){l[i]=2*(x[i+1]-x[i-1])-h[i-1]*mu[i-1];mu[i]=h[i]/l[i];z[i]=(al[i]-h[i-1]*z[i-1])/l[i];}
 const c=new Array(n).fill(0),b=[],d=[];for(let j=n-2;j>=0;j--){c[j]=z[j]-mu[j]*c[j+1];b[j]=(y[j+1]-y[j])/h[j]-h[j]*(c[j+1]+2*c[j])/3;d[j]=(c[j+1]-c[j])/(3*h[j]);}
 return xq.map(t=>{let j=0;while(j<n-2&&t>x[j+1])j++;const u=t-x[j];return y[j]+b[j]*u+c[j]*u*u+d[j]*u*u*u;});}
Object.assign(F,{
 spline:a=>{if(a.length<3)throw Error('spline: spline(x, y, xq)');const q=a[2];return M(q.r,q.c,splineEval(a[0].d,a[1].d,q.d));},
 cumtrapz:a=>{const n=a.filter(v=>!isStr(v)),y=(n[1]||n[0]).d,x=n[1]?n[0].d:y.map((_,i)=>i+1);let s=0;return M(1,y.length,y.map((v,i)=>i?(s+=(x[i]-x[i-1])*(v+y[i-1])/2):0));},
 gradient:a=>{const y=a[0].d,n=y.length,h=a[1]?(a[1].d.length>1?null:a[1].d[0]):1;return M(a[0].r,a[0].c,y.map((v,i)=>{const hx=h===null?1:h;if(n<2)return 0;if(i===0)return(y[1]-y[0])/hx;if(i===n-1)return(y[n-1]-y[n-2])/hx;return(y[i+1]-y[i-1])/(2*hx);}));},
 simpson:a=>{const f=a[0],lo=num(a[1],'simpson'),hi=num(a[2],'simpson'),n=a[3]?2*Math.ceil(num(a[3],'simpson')/2):200,h=(hi-lo)/n;let s=0;for(let i=0;i<=n;i++){const x=lo+i*h,v=callFn(f,[S(x)]).d[0];s+=v*(i===0||i===n?1:i%2?4:2);}return S(s*h/3);}
});
