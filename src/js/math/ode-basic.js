/* ---- Step 46 ---- */
F.ode=a=>{if(a.length<4)throw Error('ode: y = ode(y0, t0, t, f)');const y0=a[0].d,t0=num(a[1],'ode'),t=a[2].d,o=odeRun(a[3],[t0].concat(t),y0),n=y0.length,m=t.length,d=new Array(n*m);for(let k=0;k<m;k++)for(let i=0;i<n;i++)d[i*m+k]=o.Y[k+1][i];return M(n,m,d);};
F.ode23=F.ode45;FM.ode23=FM.ode45;F.lsode=F.ode45;FM.lsode=FM.ode45;F.ode15s=F.ode45;FM.ode15s=FM.ode45;
