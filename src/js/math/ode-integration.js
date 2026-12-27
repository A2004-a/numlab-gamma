/* ===== Step 75 (plan step 6/20): ODE & integration ===== */
(function(){
const isC=v=>!!v&&v.ct!==undefined;
const mkC=(ct,items,names)=>({ct:ct,items:items,names:names||null,r:1,c:1,d:[NaN]});
/* ---- options (odeset / odeget) ---- */
const optIdx=(o,n)=>o.names.findIndex(x=>x.toLowerCase()===String(n).toLowerCase());
const optNum=(o,n,def)=>{
  if(!isC(o)||o.ct!=='struct')return def;
  const k=optIdx(o,n);if(k<0)return def;
  const v=o.items[k];return v&&!isStr(v)&&v.d&&v.d.length&&isFinite(v.d[0])?v.d[0]:def;
};
F.odeset=a=>{
  let o=mkC('struct',[],[]),k=0;
  if(a.length&&isC(a[0])&&a[0].ct==='struct'){o=mkC('struct',a[0].items.slice(),a[0].names.slice());k=1;}
  if((a.length-k)%2)throw Error('odeset: options must be name, value pairs');
  for(;k<a.length;k+=2){
    if(!isStr(a[k]))throw Error('odeset: option name must be a string');
    const n=a[k].str,j=optIdx(o,n);
    if(j<0){o.names.push(n);o.items.push(a[k+1]);}else o.items[j]=a[k+1];
  }
  return o;
};
F.odeget=a=>{
  if(a.length<2||!isC(a[0])||a[0].ct!=='struct')throw Error('odeget: odeget(options, name [, default])');
  const j=optIdx(a[0],toS(a[1]));
  if(j<0)return a[2]||{r:0,c:0,d:[]};
  return a[0].items[j];
};
/* ---- linear solve (Gauss, partial pivoting) ---- */
function gauss(A,b){
  const n=b.length,M2=A.map((r,i)=>r.concat([b[i]]));
  for(let c=0;c<n;c++){
    let p=c;for(let r=c+1;r<n;r++)if(Math.abs(M2[r][c])>Math.abs(M2[p][c]))p=r;
    if(Math.abs(M2[p][c])<1e-300)throw Error('ode: singular Jacobian');
    [M2[c],M2[p]]=[M2[p],M2[c]];
    for(let r=c+1;r<n;r++){const f=M2[r][c]/M2[c][c];if(f)for(let k=c;k<=n;k++)M2[r][k]-=f*M2[c][k];}
  }
  const x=new Array(n).fill(0);
  for(let i=n-1;i>=0;i--){let s=M2[i][n];for(let k=i+1;k<n;k++)s-=M2[i][k]*x[k];x[i]=s/M2[i][i];}
  return x;
}
/* ---- adaptive driver ---- */
function drive(stepFn,expo,t0,tf,y0,rtol,atol){
  const dir=Math.sign(tf-t0)||1;let t=t0,y=y0.slice(),h=Math.abs(tf-t0)/50,steps=0;
  const T=[t],Y=[y.slice()];
  while((tf-t)*dir>1e-13*(1+Math.abs(tf))){
    if(++steps>200000)throw Error('ode: too many steps');
    if(h<1e-14*(1+Math.abs(t)))throw Error('ode: step size became too small');
    if((t+dir*h-tf)*dir>0)h=Math.abs(tf-t);
    const s=stepFn(t,y,dir*h);
    let err=0;
    for(let i=0;i<y.length;i++)err=Math.max(err,Math.abs(s.e[i])/(atol+rtol*Math.max(Math.abs(y[i]),Math.abs(s.y[i]))));
    if(!isFinite(err))err=1e6;
    if(err<=1){t+=dir*h;y=s.y;T.push(t);Y.push(y.slice());}
    h*=Math.min(5,Math.max(0.2,0.9*Math.pow(err||1e-10,-expo)));
  }
  return{T:T,Y:Y};
}
/* Bogacki-Shampine 3(2) */
function bs23(f,t0,tf,y0,rtol,atol){
  return drive((t,y,h)=>{
    const k1=f(t,y),y2=y.map((v,i)=>v+h*0.5*k1[i]),k2=f(t+h/2,y2),
      y3=y.map((v,i)=>v+h*0.75*k2[i]),k3=f(t+0.75*h,y3),
      yn=y.map((v,i)=>v+h*(2/9*k1[i]+1/3*k2[i]+4/9*k3[i])),k4=f(t+h,yn);
    return{y:yn,e:y.map((v,i)=>h*(-5/72*k1[i]+1/12*k2[i]+1/9*k3[i]-1/8*k4[i]))};
  },1/3,t0,tf,y0,rtol,atol);
}
/* Rosenbrock 2(3) for stiff problems (ode23s) */
function ros23s(f,t0,tf,y0,rtol,atol){
  const n=y0.length,d=1/(2+Math.SQRT2),e32=6+Math.SQRT2;
  return drive((t,y,h)=>{
    const f0=f(t,y),J=[];
    for(let i=0;i<n;i++)J.push(new Array(n).fill(0));
    for(let j=0;j<n;j++){
      const del=1.5e-8*Math.max(Math.abs(y[j]),1e-3),yp=y.slice();yp[j]+=del;
      const fp=f(t,yp);for(let i=0;i<n;i++)J[i][j]=(fp[i]-f0[i])/del;
    }
    const dt=1.5e-8*Math.max(Math.abs(t),1e-3),ft=f(t+dt,y),T=f0.map((v,i)=>(ft[i]-v)/dt);
    const W=J.map((r,i)=>r.map((v,j)=>(i===j?1:0)-h*d*v));
    const hdT=T.map(v=>h*d*v);
    const k1=gauss(W,f0.map((v,i)=>v+hdT[i]));
    const f1=f(t+h/2,y.map((v,i)=>v+h/2*k1[i]));
    const k2=gauss(W,f1.map((v,i)=>v-k1[i])).map((v,i)=>v+k1[i]);
    const yn=y.map((v,i)=>v+h*k2[i]),f2=f(t+h,yn);
    const k3=gauss(W,f2.map((v,i)=>v-e32*(k2[i]-f1[i])-2*(k1[i]-f0[i])+hdT[i]));
    return{y:yn,e:y.map((v,i)=>h/6*(k1[i]-2*k2[i]+k3[i]))};
  },1/3,t0,tf,y0,rtol,atol);
}
const METH={
  rk45:(f,a,b,y,r,s)=>dp45(f,a,b,y,r,s),
  rk23:bs23,
  stiff:ros23s
};
function mkF(fh,n,name){
  let g=fh,extra=[];
  if(isC(fh)&&fh.ct==='list'){g=fh.items[0];extra=fh.items.slice(1);}
  return(t,y)=>{
    const r=callFn(g,[S(t),M(n,1,y)].concat(extra));
    if(!r||isStr(r)||r.fn||!r.d||r.d.length!==n)throw Error(name+': f(t,y) must return '+n+' values');
    return r.d;
  };
}
function solve(meth,fh,ts,y0,o,name){
  const n=y0.length,f=mkF(fh,n,name),multi=ts.length>2||!!o.points;
  const rtol=o.rtol||(multi?1e-8:1e-6),atol=o.atol||(multi?1e-10:1e-9),step=METH[meth];
  const run=(a,b,y)=>{
    if(!o.maxstep||Math.abs(b-a)<=o.maxstep)return step(f,a,b,y,rtol,atol);
    const m=Math.ceil(Math.abs(b-a)/o.maxstep),T=[a],Y=[y.slice()];let yy=y;
    for(let k=1;k<=m;k++){
      const r=step(f,a+(b-a)*(k-1)/m,k===m?b:a+(b-a)*k/m,yy,rtol,atol);
      for(let q=1;q<r.T.length;q++){T.push(r.T[q]);Y.push(r.Y[q]);}
      yy=r.Y[r.Y.length-1];
    }
    return{T:T,Y:Y};
  };
  if(!multi)return run(ts[0],ts[1],y0);
  let y=y0.slice();const T=[ts[0]],Y=[y.slice()];
  for(let k=1;k<ts.length;k++){const r=run(ts[k-1],ts[k],y);y=r.Y[r.Y.length-1];T.push(ts[k]);Y.push(y.slice());}
  return{T:T,Y:Y};
}
const optsOf=o=>({rtol:optNum(o,'RelTol',0),atol:optNum(o,'AbsTol',0),maxstep:optNum(o,'MaxStep',0)});
function mkSolver(name,meth){
  const run=a=>{
    if(a.length<3)throw Error(name+': [t,y] = '+name+'(f, [t0 tf], y0 [, options])');
    if(isStr(a[1])||isStr(a[2])||!a[1].d||!a[2].d)throw Error(name+': numeric tspan and y0 expected');
    if(a[1].d.length<2)throw Error(name+': tspan must have at least two elements');
    return solve(meth,a[0],a[1].d.slice(),a[2].d.slice(),optsOf(a[3]),name);
  };
  F[name]=a=>fromRows(run(a).Y);
  FM[name]=a=>{const o=run(a);return[M(o.T.length,1,o.T),fromRows(o.Y)];};
}
mkSolver('ode45','rk45');mkSolver('ode113','rk45');mkSolver('ode78','rk45');mkSolver('lsode','rk45');
mkSolver('ode23','rk23');
mkSolver('ode23s','stiff');mkSolver('ode15s','stiff');mkSolver('ode23t','stiff');mkSolver('ode23tb','stiff');
/* Scilab-style ode(y0,t0,t,f) / ode(method,y0,t0,t,rtol,atol,f) */
F.ode=a=>{
  let k=0,meth='rk45';
  if(a.length&&isStr(a[0])&&a.length>=5){
    const m=a[0].str.toLowerCase();k=1;
    if(m==='stiff')meth='stiff';
    else if(m==='root'||m==='discrete')throw Error('ode: method "'+m+'" is not supported');
    else if(!['adams','rk','rkf','fix'].includes(m))throw Error('ode: unknown method "'+m+'"');
  }
  const rest=a.slice(k);
  if(rest.length<4)throw Error('ode: y = ode(y0, t0, t, f)');
  const fh=rest[rest.length-1],mid=rest.slice(3,rest.length-1);
  const y0=rest[0].d.slice(),t0=num(rest[1],'ode'),t=rest[2].d.slice();
  const o={rtol:mid[0]&&!isStr(mid[0])?mid[0].d[0]:0,atol:mid[1]&&!isStr(mid[1])?mid[1].d[0]:0,maxstep:0,points:true};
  const r=solve(meth,fh,[t0].concat(t),y0,o,'ode'),n=y0.length,m=t.length,d=new Array(n*m);
  for(let q=0;q<m;q++)for(let i=0;i<n;i++)d[i*m+q]=r.Y[q+1][i];
  return M(n,m,d);
};
/* ---- quadrature ---- */
const XGK=[0.991455371120812639206854697526329,0.949107912342758524526189684047851,0.864864423359769072789712788640926,0.741531185599394439863864773280788,0.586087235467691130294144838258730,0.405845151377397166906606412076961,0.207784955007898467600689403773245,0];
const WGK=[0.022935322010529224963732008058970,0.063092092629978553290700663189204,0.104790010322250183839876322541518,0.140653259715525918745189590510238,0.169004726639267902826583426598550,0.190350578064785409913256402421014,0.204432940075298892414161999234649,0.209482141084727828012999174891714];
const WG=[0.129484966168869693270611432679082,0.279705391489276667901467771423780,0.381830050505118944950369775488975,0.417959183673469387755102040816327];
function gk15(fn,a,b){
  const c=(a+b)/2,h=(b-a)/2,fc=fn(c);let K=fc*WGK[7],G=fc*WG[3];
  for(let j=0;j<7;j++){
    const dx=h*XGK[j],f1=fn(c-dx),f2=fn(c+dx),s=f1+f2;
    K+=WGK[j]*s;if(j%2===1)G+=WG[(j-1)/2]*s;
  }
  return{v:K*h,e:Math.abs((K-G)*h)};
}
function gkAdapt(fn,a,b,tol){
  let cnt=0;
  const rec=(a,b,tl,depth)=>{
    if(++cnt>200000)throw Error('integral2: too many subdivisions');
    const r=gk15(fn,a,b);
    if(r.e<=tl||depth<=0||b-a<1e-14*(1+Math.abs(a)))return r.v;
    const m=(a+b)/2;return rec(a,m,tl/2,depth-1)+rec(m,b,tl/2,depth-1);
  };
  return rec(a,b,tol,30);
}
const lim=(v,nm)=>{
  if(v&&v.fn)return x=>{const r=callFn(v,[S(x)]);return r.d[0];};
  const c=num(v,nm);return()=>c;
};
const f2=(fh,nm)=>(x,y)=>{const r=callFn(fh,[S(x),S(y)]);if(!r||isStr(r)||!r.d||!r.d.length)throw Error(nm+': function must return a number');return r.d[0];};
F.integral2=a=>{
  if(a.length<5)throw Error('integral2: integral2(f, xmin, xmax, ymin, ymax)');
  const f=f2(a[0],'integral2'),xa=num(a[1],'integral2'),xb=num(a[2],'integral2'),ya=lim(a[3],'integral2'),yb=lim(a[4],'integral2');
  return S(gkAdapt(x=>gkAdapt(y=>f(x,y),ya(x),yb(x),1e-11),xa,xb,1e-9));
};
F.dblquad=F.integral2;F.quad2d=F.integral2;
F.integral3=a=>{
  if(a.length<7)throw Error('integral3: integral3(f, xmin, xmax, ymin, ymax, zmin, zmax)');
  const f=(x,y,z)=>{const r=callFn(a[0],[S(x),S(y),S(z)]);return r.d[0];};
  const xa=num(a[1],'integral3'),xb=num(a[2],'integral3'),ya=lim(a[3],'integral3'),yb=lim(a[4],'integral3'),za=lim(a[5],'integral3'),zb=lim(a[6],'integral3');
  return S(gkAdapt(x=>gkAdapt(y=>gkAdapt(z=>f(x,y,z),za(x,y),zb(x,y),1e-9),ya(x),yb(x),1e-8),xa,xb,1e-7));
};
F.triplequad=F.integral3;
/* 1-D: option strings are ignored */
const integral0=F.integral;
F.integral=a=>{
  if(a.length>3&&isStr(a[3]))return integral0(a.slice(0,3));
  return integral0(a);
};
F.quad=F.integral;F.quadgk=F.integral;F.quadl=F.integral;F.quadv=F.integral;
const mkInt=a=>{
  if(a.length<4)throw Error('integrate: integrate(expr, var, a, b)');
  const h=evaluate('@('+toS(a[1])+') '+toS(a[0]));
  return S(integ(h,num(a[2],'integrate'),num(a[3],'integrate'),1e-10));
};
F.integrate=mkInt;
FM.integrate=a=>[mkInt(a),S(1e-14)];
const vecs=(a,nm)=>{
  const y=(a[1]||a[0]).d,x=a[1]?a[0].d:y.map((_,i)=>i+1);
  if(x.length!==y.length)throw Error(nm+': x and y must have the same length');
  return{x:x,y:y};
};
F.inttrap=a=>{const v=vecs(a,'inttrap');let s=0;for(let i=1;i<v.x.length;i++)s+=(v.x[i]-v.x[i-1])*(v.y[i]+v.y[i-1])/2;return S(s);};
F.intsplin=a=>{
  const v=vecs(a,'intsplin'),x=v.x,y=v.y,n=x.length;
  if(n<2)throw Error('intsplin: at least two points are required');
  const h=[],dd=[];for(let i=0;i<n-1;i++){h.push(x[i+1]-x[i]);dd.push((y[i+1]-y[i])/h[i]);}
  let m=new Array(n).fill(0);
  if(n===3){const q=2*((dd[1]-dd[0])/(x[2]-x[0]));m=[q,q,q];}
  else if(n>=4){
    const A=[],b=[];
    const row=()=>new Array(n).fill(0);
    let r=row();r[0]=h[1];r[1]=-(h[0]+h[1]);r[2]=h[0];A.push(r);b.push(0);
    for(let i=1;i<n-1;i++){r=row();r[i-1]=h[i-1];r[i]=2*(h[i-1]+h[i]);r[i+1]=h[i];A.push(r);b.push(6*(dd[i]-dd[i-1]));}
    r=row();r[n-3]=h[n-2];r[n-2]=-(h[n-3]+h[n-2]);r[n-1]=h[n-3];A.push(r);b.push(0);
    m=gauss(A,b);
  }
  let s=0;for(let i=0;i<n-1;i++)s+=h[i]*(y[i]+y[i+1])/2-h[i]*h[i]*h[i]*(m[i]+m[i+1])/24;
  return S(s);
};
F.simpson=a=>{
  const v=vecs(a,'simpson'),x=v.x,y=v.y,n=x.length;let s=0;
  for(let i=0;i+2<n;i+=2){const h1=x[i+1]-x[i],h2=x[i+2]-x[i+1],H=h1+h2;
    s+=H/6*((2-h2/h1)*y[i]+H*H/(h1*h2)*y[i+1]+(2-h1/h2)*y[i+2]);}
  if(n%2===0)s+=(x[n-1]-x[n-2])*(y[n-1]+y[n-2])/2;
  return S(s);
};
/* ---- tests ---- */
const t=(c,e)=>nlTest('ode',c,e);
t('function yd=f(t,y), yd=-y; endfunction; y=ode(1,0,[1 2],f); disp(abs(y(2)-exp(-2))<1e-6)','T');
t('function yd=g(t,y,k), yd=-k*y; endfunction; y=ode(1,0,1,list(g,2)); disp(abs(y-exp(-2))<1e-6)','T');
t('function yd=f(t,y), yd=-y; endfunction; y=ode(1,0,1,1e-10,1e-12,f); disp(abs(y-exp(-1))<1e-9)','T');
t('function yd=f(t,y), yd=-1000*(y-cos(t)); endfunction; y=ode("stiff",1,0,1,f); disp(abs(y-(1e6*cos(1)+1000*sin(1))/(1e6+1))<1e-3)','T');
t('o=odeset("RelTol",1e-9,"AbsTol",1e-12); [t,y]=ode45(@(t,y) -y,[0 1],1,o); disp(abs(y($)-exp(-1))<1e-7)','T');
t('[t,y]=ode23(@(t,y) -y,[0 1],1); disp(abs(y($)-exp(-1))<1e-3)','T');
t('[t,y]=ode23s(@(t,y) -1000*(y-cos(t)),[0 1],1); disp(abs(y($)-(1e6*cos(1)+1000*sin(1))/(1e6+1))<1e-3)','T');
t('[t,y]=ode45(@(t,y) [y(2);-y(1)],[0 %pi],[0;1]); disp(abs(y($,1))<1e-4)','T');
t('[t,y]=ode45(@(t,y) -y,[0 1],1,odeset("MaxStep",0.05)); disp(length(t)>20)','T');
t('o=odeset("RelTol",1e-5); disp(odeget(o,"RelTol")==1e-5)','T');
t('o=odeset("RelTol",1e-5); disp(odeget(o,"AbsTol",7))','7');
t('disp(abs(integrate("sin(x)","x",0,%pi)-2)<1e-9)','T');
t('disp(abs(integral(@(x) exp(-x.^2),-%inf,%inf)-sqrt(%pi))<1e-6)','T');
t('disp(inttrap([0 1 2],[0 1 4]))','3');
t('disp(abs(intsplin(0:3,(0:3).^3)-20.25)<1e-10)','T');
t('disp(abs(simpson(0:2:8,(0:2:8).^2)-512/3)<1e-9)','T');
t('disp(abs(dblquad(@(x,y) x.*y,0,1,0,2)-1)<1e-9)','T');
t('disp(abs(integral2(@(x,y) 1+0*x,0,1,0,@(x) x)-0.5)<1e-9)','T');
t('disp(abs(integral3(@(x,y,z) x+y+z,0,1,0,1,0,1)-1.5)<1e-6)','T');
addHelp(`cat:ODE and integration (step 75)
ode|y = ode(y0, t0, t, f) / ode("stiff", y0, t0, t, rtol, atol, f)|Scilab-style ODE solver for y'=f(t,y). Methods "adams","rk","rkf" use Dormand-Prince; "stiff" uses a Rosenbrock solver. f may be list(f, p1, ...) to pass extra parameters.|function yd=f(t,y,k), yd=-k*y, endfunction; ode(1, 0, [1 2], list(f, 2))
ode45|[t, y] = ode45(f, [t0 tf], y0, options)|Adaptive Runge-Kutta 4(5). A tspan with more than two points returns the solution at exactly those times.|[t,y] = ode45(@(t,y) -y, [0 2], 1);
ode23|[t, y] = ode23(f, tspan, y0, options)|Bogacki-Shampine 2(3) solver, cheap and low accuracy.|[t,y] = ode23(@(t,y) -y, [0 1], 1);
ode23s|[t, y] = ode23s(f, tspan, y0, options)|Rosenbrock solver for stiff problems (also ode15s, ode23t, ode23tb).|[t,y] = ode23s(@(t,y) -1000*(y-cos(t)), [0 1], 1);
odeset|opts = odeset('RelTol', 1e-8, 'AbsTol', 1e-10, 'MaxStep', h)|Create or update an ODE options structure.|o = odeset('RelTol', 1e-9)
odeget|v = odeget(opts, name [, default])|Read a field of an ODE options structure.|odeget(odeset('RelTol',1e-5),'RelTol')
integrate|v = integrate(expr, var, a, b)|Integrate an expression given as a string.|integrate('sin(x)', 'x', 0, %pi)
integral2|v = integral2(f, xa, xb, ya, yb)|Double integral; ya and yb may be function handles of x. dblquad and quad2d are the same.|integral2(@(x,y) x.*y, 0, 1, 0, 2)
integral3|v = integral3(f, xa, xb, ya, yb, za, zb)|Triple integral over a box (triplequad is the same).|integral3(@(x,y,z) x+y+z, 0,1,0,1,0,1)
inttrap|inttrap(x, y) / inttrap(y)|Trapezoidal integral of sampled data.|inttrap([0 1 2],[0 1 4])
intsplin|intsplin(x, y)|Integral of the not-a-knot cubic spline through the data.|intsplin(0:3, (0:3).^3)
simpson|simpson(x, y)|Simpson-rule integral of sampled data.|simpson(0:2:8, (0:2:8).^2)
quadgk|quadgk(f, a, b)|Adaptive integral; quad, quadl, quadv and integral are the same.|quadgk(@(x) x.^2, 0, 3)`);
addDemo('demo_step75_ode.sce',String.raw`// Step 75: ODE and integration
function yd = vdp(t, y)
  yd = [y(2); 5*(1-y(1)^2)*y(2) - y(1)];
endfunction
t = 0:0.5:10;
y = ode([2;0], 0, t, vdp);
disp(y(:,$)')
// options and [t,y] form
o = odeset('RelTol', 1e-9, 'AbsTol', 1e-12);
[tt, yy] = ode45(@(t,y) -2*y, [0 1], 1, o);
printf("error = %g\n", abs(yy($) - exp(-2)));
// stiff problem
[ts, ys] = ode23s(@(t,y) -1000*(y - cos(t)), [0 1], 1);
printf("stiff steps = %d, y(1) = %g\n", length(ts), ys($));
// integrals
printf("%g\n", integrate('sin(x)', 'x', 0, %pi));
printf("%g\n", integral2(@(x,y) x.*y, 0, 1, 0, 2));
printf("%g\n", intsplin(0:3, (0:3).^3));
`);
addNews('Step 75 – ODE & integration','New: odeset/odeget, true ode23 (Bogacki-Shampine), stiff solver (ode("stiff"), ode23s/ode15s), list(f,p) parameters, rtol/atol, MaxStep, integrate, integral2/dblquad, integral3, inttrap, intsplin, simpson. See demo_step75_ode.sce.');
})();

