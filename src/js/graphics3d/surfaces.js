/* ===== Step 78 (plan step 9/20): real 3D graphics – surf/mesh/surfc/meshc/plot3/scatter3/contour3/contourf/view/colorbar ===== */
(function(){
const CH={r:'#d62728',g:'#2ca02c',b:'#1f3fff',k:'#111',m:'#c0c',c:'#17becf',y:'#c9a000'};
const rgbOf=s=>{const m=/rgba?\(([^)]+)\)/.exec(s);return m?m[1].split(',').slice(0,3).map(Number):[80,80,200];};
const shade=(s,k)=>{const c=rgbOf(s).map(v=>Math.max(0,Math.min(255,Math.round(v*k))));return'rgb('+c.join(',')+')';};
const numArgs=a=>a.filter(v=>v&&!isStr(v)&&!v.fn&&!v.ct);
function grid3(a,nm){
  const n=numArgs(a);let X,Y,Z;if(n.length>=3){X=n[0];Y=n[1];Z=n[2];}else Z=n[0];
  if(!Z||Z.r<2||Z.c<2)throw Error(nm+': a matrix with at least 2x2 elements is required');
  const r=Z.r,c=Z.c,Xd=new Array(r*c),Yd=new Array(r*c);
  if(X&&!(X.r===r&&X.c===c)&&X.d.length!==c)throw Error(nm+': X must be a vector of length '+c+' or a '+r+'x'+c+' matrix');
  if(Y&&!(Y.r===r&&Y.c===c)&&Y.d.length!==r)throw Error(nm+': Y must be a vector of length '+r+' or a '+r+'x'+c+' matrix');
  for(let i=0;i<r;i++)for(let j=0;j<c;j++){const k=i*c+j;
    Xd[k]=X?(X.r===r&&X.c===c?X.d[k]:X.d[j]):j+1;Yd[k]=Y?(Y.r===r&&Y.c===c?Y.d[k]:Y.d[i]):i+1;}
  return{r:r,c:c,X:Xd,Y:Yd,Z:Z.d.slice()};
}
const to3=ax=>{if(!ax.is3d){ax.is3d=true;ax.sc3=[];}return ax;};
const surfFn=(mode,cont,nm)=>a=>{
  const g=grid3(a,nm),ax=to3(AX());g.t='surf';g.mode=mode;g.cont=cont;
  const lv=a.filter(v=>v&&!isStr(v)&&!v.fn);if(cont&&lv.length>3&&lv[3].d.length===1)g.cont=lv[3].d[0];
  ax.sc3.push(g);const f=g.Z.filter(isFinite);ax.crange=[NLMXMIN(f),NLMXMAX(f)];Hooks.fig();return null;};
F.surf=surfFn('surf',0,'surf');F.mesh=surfFn('mesh',0,'mesh');F.surfc=surfFn('surf',8,'surfc');F.meshc=surfFn('mesh',8,'meshc');
F.plot3d=surfFn('surf',0,'plot3d');
F.contour3=a=>{const g=grid3(a,'contour3'),ax=to3(AX());g.t='c3';const n=a.filter(v=>v&&!isStr(v)&&!v.fn);g.n=n.length>3?n[3].d[0]:8;ax.sc3.push(g);Hooks.fig();return null;};
const parseSt=s=>{const o={col:null,mk:null,dash:false};if(!s)return o;for(const ch of s){if(CH[ch])o.col=CH[ch];else if('o*.+x'.includes(ch))o.mk=ch;}if(s.includes('--'))o.dash=true;return o;};
F.plot3=F.param3d=a=>{
  const ax=to3(AX());let k=0,idx=ax.sc3.filter(p=>p.t==='line').length;
  while(k<a.length){
    if(k+2>=a.length||isStr(a[k])||isStr(a[k+1])||isStr(a[k+2]))throw Error('plot3: expected x, y, z vectors');
    const x=a[k].d,y=a[k+1].d,z=a[k+2].d;if(x.length!==y.length||x.length!==z.length)throw Error('plot3: x, y and z must have the same length');
    let st=null;k+=3;if(a[k]&&isStr(a[k])){st=parseSt(a[k].str);k++;}else st=parseSt('');
    ax.sc3.push({t:'line',x:x.slice(),y:y.slice(),z:z.slice(),col:st.col||PALETTE[idx++%PALETTE.length],mk:st.mk,dash:st.dash});
  }
  Hooks.fig();return null;};
F.scatter3=a=>{
  const ax=to3(AX());if(a.length<3)throw Error('scatter3: expected x, y, z');
  let sz=6,col=null;for(let k=3;k<a.length;k++){if(isStr(a[k])){const s=parseSt(a[k].str);col=s.col;}else if(a[k].d.length===1)sz=Math.max(2,Math.sqrt(a[k].d[0]));}
  ax.sc3.push({t:'pts',x:a[0].d.slice(),y:a[1].d.slice(),z:a[2].d.slice(),sz:sz,col:col});Hooks.fig();return null;};
F.view=a=>{const ax=to3(AX());if(a.length===1&&a[0].d.length===1){if(a[0].d[0]===2){ax.az=0;ax.el=90;}else{ax.az=-37.5;ax.el=30;}}else if(a.length>=2){ax.az=a[0].d[0];ax.el=a[1].d[0];}else if(a.length===1&&a[0].d.length>=2){ax.az=a[0].d[0];ax.el=a[0].d[1];}Hooks.fig();return null;};
F.zlabel=a=>{AX().zlabel=toS(a[0]);Hooks.fig();return null;};
F.zlim=a=>{const ax=AX();ax.zl=a[0].d.length>=2?[a[0].d[0],a[0].d[1]]:null;Hooks.fig();return null;};
F.colorbar=a=>{const ax=AX();ax.cbar=!(a[0]&&isStr(a[0])&&a[0].str==='off');Hooks.fig();return null;};
const op=F.plot;F.plot=a=>{const ax=AX();if(ax.is3d){ax.is3d=false;ax.sc3=null;ax.cbar=false;}return op(a);};
/* filled contour in 2D */
F.contourf=a=>{
  const g=grid3(a,'contourf'),ax=AX(),r=g.r,c=g.c,n0=numArgs(a),nl=n0.length>3?n0[3].d[0]:8;
  const f=g.Z.filter(isFinite),lo=NLMXMIN(f),hi=NLMXMAX(f),sp=hi-lo||1,xs=[],ys=[];
  for(let j=0;j<c;j++)xs.push(g.X[j]);for(let i=0;i<r;i++)ys.push(g.Y[i*c]);
  const edge=(v,k)=>{const n=v.length;return[k===0?v[0]-(v[1]-v[0])/2:(v[k-1]+v[k])/2,k===n-1?v[n-1]+(v[n-1]-v[n-2])/2:(v[k]+v[k+1])/2];};
  const lev=v=>Math.max(0,Math.min(nl-1,Math.floor((v-lo)/sp*nl)));
  for(let i=0;i<r;i++){const[y0,y1]=edge(ys,i);let j=0;
    while(j<c){const v=g.Z[i*c+j];if(!isFinite(v)){j++;continue;}const L=lev(v);let e=j;while(e+1<c&&isFinite(g.Z[i*c+e+1])&&lev(g.Z[i*c+e+1])===L)e++;
      const xa=edge(xs,j)[0],xb=edge(xs,e)[1];
      ax.series.push({x:[xa,xb,xb,xa],y:[y0,y0,y1,y1],kind:'fill',alpha:1,style:{color:cmap((L+0.5)/nl),marker:null,line:'-'}});j=e+1;}}
  for(let k=1;k<nl;k++)contourSegs(g.Z,r,c,lo+sp*k/nl).forEach(sg=>{const px=p=>{const j=Math.min(c-2,Math.floor(p[0])),t=p[0]-j;return xs[j]+(xs[j+1]-xs[j])*t;},py=p=>{const i=Math.min(r-2,Math.floor(p[1])),t=p[1]-i;return ys[i]+(ys[i+1]-ys[i])*t;};
    ax.series.push({x:sg.map(px),y:sg.map(py),kind:'line',style:{color:'#222',marker:null,line:'-'}});});
  ax.crange=[lo,hi];ax.legend=null;Hooks.fig();return null;};
window.NLcbar=(g,ax,x,y,h)=>{
  if(!ax.cbar)return;let lo,hi;
  if(ax.cfix||ax.crange){const cr_=ax.cfix||ax.crange;lo=cr_[0];hi=cr_[1];}else if(ax.image){const f=ax.image.d.filter(isFinite);lo=NLMXMIN(f);hi=NLMXMAX(f);}else return;
  const n=48;for(let k=0;k<n;k++){g.fillStyle=cmap(1-(k+0.5)/n);g.fillRect(x,y+k*h/n,14,h/n+0.8);}
  g.strokeStyle='#333';g.lineWidth=1;g.strokeRect(x,y,14,h);g.fillStyle='#333';g.font='11px system-ui, sans-serif';g.textAlign='left';g.textBaseline='middle';
  ticksOf(lo,hi,false,5).filter(t=>t.major&&t.v>=lo&&t.v<=hi).forEach(t=>{const yy=y+h-(t.v-lo)/((hi-lo)||1)*h;g.beginPath();g.moveTo(x+14,yy);g.lineTo(x+18,yy);g.stroke();g.fillText(t.label||String(+t.v.toPrecision(4)),x+21,yy);});
};
/* the 3D renderer */
window.NL3D=(g,ax,ox,oy,W,H)=>{
  const P=ax.sc3||[],A=(ax.az==null?-37.5:ax.az)*Math.PI/180,E=(ax.el==null?30:ax.el)*Math.PI/180;
  let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity,z0=Infinity,z1=-Infinity;
  const ext=(x,y,z)=>{if(isFinite(x)){x0=Math.min(x0,x);x1=Math.max(x1,x);}if(isFinite(y)){y0=Math.min(y0,y);y1=Math.max(y1,y);}if(isFinite(z)){z0=Math.min(z0,z);z1=Math.max(z1,z);}};
  P.forEach(p=>{if(p.X)for(let k=0;k<p.X.length;k++)ext(p.X[k],p.Y[k],p.Z[k]);else for(let k=0;k<p.x.length;k++)ext(p.x[k],p.y[k],p.z[k]);});
  if(ax.xl){x0=ax.xl[0];x1=ax.xl[1];}if(ax.yl){y0=ax.yl[0];y1=ax.yl[1];}if(ax.zl){z0=ax.zl[0];z1=ax.zl[1];}
  if(!isFinite(x0)){x0=0;x1=1;y0=0;y1=1;z0=0;z1=1;}
  if(x0===x1){x0-=1;x1+=1;}if(y0===y1){y0-=1;y1+=1;}if(z0===z1){z0-=1;z1+=1;}
  if(ax.equal3){const hh=Math.max(x1-x0,y1-y0,z1-z0)/2,qx=(x0+x1)/2,qy=(y0+y1)/2,qz=(z0+z1)/2;x0=qx-hh;x1=qx+hh;y0=qy-hh;y1=qy+hh;z0=qz-hh;z1=qz+hh;}
  const _dr=ax.dir3||{},nx=v=>(_dr.x?-1:1)*((v-x0)/(x1-x0)*2-1),ny=v=>(_dr.y?-1:1)*((v-y0)/(y1-y0)*2-1),nz=v=>(_dr.z?-1:1)*((v-z0)/(z1-z0)*2-1);
  const ca=Math.cos(A),sa=Math.sin(A),ce=Math.cos(E),se=Math.sin(E);
  const _tg=ax.camt||[0,0,0],_rl=(ax.roll||0)*Math.PI/180,_cr=Math.cos(_rl),_sr=Math.sin(_rl),_D=ax.persp?(ax.camD||19.1):0;
  const pr0=(x,y,z)=>{const u=x*ca+y*sa,t=-x*sa+y*ca;return[u,z*ce+t*se,t*ce-z*se];};
  /* camera: target shift, roll about the view axis, optional perspective (camera at distance _D from the target) */
  const pr=(x,y,z)=>{const q=pr0(x-_tg[0],y-_tg[1],z-_tg[2]);let a=q[0],b=q[1];
    if(_rl){const a2=a*_cr-b*_sr;b=a*_sr+b*_cr;a=a2;}
    if(_D){const dd=_D+q[2];if(dd<0.05)return[NaN,NaN,NaN];const k=_D/dd;a*=k;b*=k;}
    return[a,b,q[2]];};
  const cbw=ax.cbar?58:0,Lm=10,Rm=10+cbw,Tm=(ax.title?34:(ax.subtitle?24:14))+(ax.title&&ax.subtitle?16:0),Bm=14,w=W-Lm-Rm,h=H-Tm-Bm;
  g.save();g.translate(ox,oy);g.beginPath();g.rect(0,0,W,H);g.clip();
  let bx0=Infinity,bx1=-Infinity,by0=Infinity,by1=-Infinity;
  for(const x of[-1,1])for(const y of[-1,1])for(const z of[-1,1]){const q=pr0(x,y,z);bx0=Math.min(bx0,q[0]);bx1=Math.max(bx1,q[0]);by0=Math.min(by0,q[1]);by1=Math.max(by1,q[1]);}
  const mg=60,s=Math.max(10,Math.min((w-mg)/((bx1-bx0)||1),(h-mg)/((by1-by0)||1)))*(ax.z3||1)*(window.NLcamZ?NLcamZ(ax):1),cx=Lm+w/2+(ax.pan3?ax.pan3[0]:0),cy=Tm+h/2+(ax.pan3?ax.pan3[1]:0),mx=0,my=0;
  const T=(x,y,z)=>{const q=pr(x,y,z);return[cx+(q[0]-mx)*s,cy-(q[1]-my)*s,q[2]];};ax._pj=(x,y,z)=>T(nx(x),ny(y),nz(z));
  g.font='11px system-ui, sans-serif';g.lineWidth=1;g.lineJoin='round';
  /* cube */
  g.strokeStyle='#c4c9d1';g.beginPath();
  const cu=[[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]];
  (ax.box3===false?[]:[[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]]).forEach(e=>{const p=T(...cu[e[0]]),q=T(...cu[e[1]]);g.moveTo(p[0],p[1]);g.lineTo(q[0],q[1]);});g.stroke();
  if(window.NL3X)NL3X.grid(g,ax,{T:T,nx:nx,ny:ny,nz:nz,B:[x0,x1,y0,y1,z0,z1]});
  /* primitives */
  const items=[],zr=(()=>{const f=ax.cfix||ax.crange;return f?[f[0],f[1]]:[z0,z1];})(),zsp=(zr[1]-zr[0])||1,Ld=[0.4,-0.5,0.77],LIT=window.NLlit?NLlit(ax,A,E,Ld):((n,nl)=>0.62+0.38*Math.abs((n[0]*Ld[0]+n[1]*Ld[1]+n[2]*Ld[2])/nl));
  const cmapLine=(x,y,z)=>cmap((z-zr[0])/zsp);
  P.forEach(p=>{
    if(p.hidden)return;
    const _n0=items.length;
    if(p.t==='surf'){
      const r=p.r,c=p.c,CZ=p.C||p.Z,V=(i,j)=>{const k=i*c+j;return[nx(p.X[k]),ny(p.Y[k]),nz(p.Z[k])];};
      const st=Math.max(1,Math.ceil(Math.max(r,c)/(window.NLPerf?NLPerf.cap(g,W,H):((window.NLRaster&&NLRaster.can(g))?(window.__fast3?60:150):(window.__fast3?24:48)))));
      for(let i=0;i<r-1;i+=st)for(let j=0;j<c-1;j+=st){
        const i2=Math.min(i+st,r-1),j2=Math.min(j+st,c-1);
        const k=[i*c+j,i*c+j2,i2*c+j2,i2*c+j];if(k.some(q=>!isFinite(p.Z[q])||!isFinite(p.X[q])||!isFinite(p.Y[q])))continue;
        const v=k.map(q=>[nx(p.X[q]),ny(p.Y[q]),nz(p.Z[q])]),pp=v.map(q=>T(...q)),zm=(CZ[k[0]]+CZ[k[1]]+CZ[k[2]]+CZ[k[3]])/4;
        const d=(pp[0][2]+pp[1][2]+pp[2][2]+pp[3][2])/4,base=p.solid||cmap((zm-zr[0])/zsp);
        if(p.mode==='mesh')items.push({d:d,k:'poly',pts:pp,fill:'#fff',stroke:base,lw:1});
        else if(p.interp){
          const Pq=(I,J)=>{const q=I*c+J;return[nx(p.X[q]),ny(p.Y[q]),nz(p.Z[q])];};
          const cs=k.map(q=>{const ii=Math.floor(q/c),jj=q%c,e1=Pq(ii,Math.min(c-1,jj+1)),e0=Pq(ii,Math.max(0,jj-1)),f1=Pq(Math.min(r-1,ii+1),jj),f0=Pq(Math.max(0,ii-1),jj),
            u=[e1[0]-e0[0],e1[1]-e0[1],e1[2]-e0[2]],w=[f1[0]-f0[0],f1[1]-f0[1],f1[2]-f0[2]],nn=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]],nl2=Math.hypot(...nn);
            return shade(p.solid||cmap((CZ[q]-zr[0])/zsp),isFinite(nl2)&&nl2>0?LIT(nn,nl2):1);});
          items.push({d:d,k:'poly',pts:pp,fill:cs[0],cols:cs,stroke:cs[0],lw:0.5});}
        else{const a1=[v[1][0]-v[0][0],v[1][1]-v[0][1],v[1][2]-v[0][2]],b1=[v[3][0]-v[0][0],v[3][1]-v[0][1],v[3][2]-v[0][2]],n=[a1[1]*b1[2]-a1[2]*b1[1],a1[2]*b1[0]-a1[0]*b1[2],a1[0]*b1[1]-a1[1]*b1[0]],nl=Math.hypot(...n)||1;
          const fl=shade(base,LIT(n,nl));items.push({d:d,k:'poly',pts:pp,fill:fl,stroke:p.noedge?fl:(p.edgeCol||'rgba(0,0,0,.28)'),lw:p.noedge?0.6:(p.lw||0.5)});}
      }
      if(p.cont){const f=p.Z.filter(isFinite),lo=NLMXMIN(f),hi=NLMXMAX(f);
        const at=(fi,fj,arr)=>{const i=Math.min(r-2,Math.floor(fi)),j=Math.min(c-2,Math.floor(fj)),u=fi-i,t=fj-j,q=(a,b)=>arr[a*c+b];return q(i,j)*(1-u)*(1-t)+q(i,j+1)*(1-u)*t+q(i+1,j)*u*(1-t)+q(i+1,j+1)*u*t;};
        for(let m=1;m<=p.cont;m++){const lv=lo+(hi-lo)*m/(p.cont+1);contourSegs(p.Z,r,c,lv).forEach(sg=>{const pts=sg.map(q=>T(nx(at(q[1],q[0],p.X)),ny(at(q[1],q[0],p.Y)),-1));items.push({d:1e6,k:'line',pts:pts,stroke:cmapLine(0,0,lv),lw:1.2});});}}
    }else if(p.t==='c3'){
      const f=p.Z.filter(isFinite),lo=NLMXMIN(f),hi=NLMXMAX(f),r=p.r,c=p.c;
      const at=(fi,fj,arr)=>{const i=Math.min(r-2,Math.floor(fi)),j=Math.min(c-2,Math.floor(fj)),u=fi-i,t=fj-j,q=(a,b)=>arr[a*c+b];return q(i,j)*(1-u)*(1-t)+q(i,j+1)*(1-u)*t+q(i+1,j)*u*(1-t)+q(i+1,j+1)*u*t;};
      for(const lv of (p.levels||Array.from({length:p.n},(_,m)=>lo+(hi-lo)*(m+1)/(p.n+1)))){contourSegs(p.Z,r,c,lv).forEach(sg=>{const pts=sg.map(q=>T(nx(at(q[1],q[0],p.X)),ny(at(q[1],q[0],p.Y)),nz(lv)));items.push({d:(pts[0][2]+pts[1][2])/2-1e-3,k:'line',pts:pts,stroke:cmapLine(0,0,lv),lw:1.3});});}
    }else if(p.t==='fac'){
      p.f.forEach((idx,fi)=>{
        if(idx.some(q=>!isFinite(p.X[q])||!isFinite(p.Y[q])||!isFinite(p.Z[q])))return;
        const v=idx.map(q=>[nx(p.X[q]),ny(p.Y[q]),nz(p.Z[q])]),pp=v.map(q=>T(...q));
        const zm=idx.reduce((s_,q)=>s_+p.Z[q],0)/idx.length,d=pp.reduce((s_,q)=>s_+q[2],0)/pp.length;
        const base=(p.cols&&p.cols[fi])||p.solid||cmap((zm-zr[0])/zsp);
        if(p.mode==='mesh'){items.push({d:d,k:'poly',pts:pp,fill:'#fff',stroke:base,lw:1});return;}
        const a1=[v[1][0]-v[0][0],v[1][1]-v[0][1],v[1][2]-v[0][2]],b1=[v[2][0]-v[0][0],v[2][1]-v[0][1],v[2][2]-v[0][2]],n=[a1[1]*b1[2]-a1[2]*b1[1],a1[2]*b1[0]-a1[0]*b1[2],a1[0]*b1[1]-a1[1]*b1[0]],nl=Math.hypot(...n)||1;
        const fl=shade(base,LIT(n,nl));
        items.push({d:d,k:'poly',pts:pp,fill:fl,stroke:p.noedge?fl:(p.edgeCol||'rgba(0,0,0,.28)'),lw:p.noedge?0.6:0.5});
      });
    }else if(p.t==='line'){
      const pts=p.x.map((_,i)=>T(nx(p.x[i]),ny(p.y[i]),nz(p.z[i])));
      for(let i=0;i<pts.length-1;i++){if(!pts[i].every(isFinite)||!pts[i+1].every(isFinite))continue;items.push({d:(pts[i][2]+pts[i+1][2])/2-1e-3,k:'line',pts:[pts[i],pts[i+1]],stroke:p.col,lw:1.6,dash:p.dash});}
      if(p.mk)pts.forEach(q=>{if(q.every(isFinite))items.push({d:q[2]-2e-3,k:'dot',pts:[q],fill:p.col,r:3,mk:p.mk});});
    }else if(p.t==='pts'){
      p.x.forEach((_,i)=>{const q=T(nx(p.x[i]),ny(p.y[i]),nz(p.z[i]));if(!q.every(isFinite))return;items.push({d:q[2]-2e-3,k:'dot',pts:[q],fill:p.col||cmap((p.z[i]-zr[0])/zsp),r:p.sz/2,mk:'.'});});
    }
    if(p.alpha!=null&&p.alpha<1){for(let q=_n0;q<items.length;q++)if(items[q].k==='poly')items[q].alpha=p.alpha;}
    if(p.ealpha!=null&&p.ealpha<1){for(let q=_n0;q<items.length;q++)if(items[q].k==='poly')items[q].ealpha=p.ealpha;}
  });
  if(ax.hidden3===false)items.forEach(it=>{if(it.k==='poly'&&it.fill==='#fff')it.alpha=0;});
  const _rast=window.NLRaster&&NLRaster.paint(g,items,W,H,ax);
  if(!_rast){items.sort((a,b)=>b.d-a.d);
  items.forEach(it=>{
    if(it.k==='poly'){g.beginPath();it.pts.forEach((q,i)=>i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]));g.closePath();if(it.alpha!==0){g.fillStyle=it.fill;g.fill();}g.strokeStyle=it.stroke;g.lineWidth=it.lw;g.stroke();}
    else if(it.k==='line'){g.strokeStyle=it.stroke;g.lineWidth=it.lw;g.setLineDash(it.dash?[6,3]:[]);g.beginPath();g.moveTo(it.pts[0][0],it.pts[0][1]);g.lineTo(it.pts[1][0],it.pts[1][1]);g.stroke();g.setLineDash([]);}
    else{const q=it.pts[0];g.fillStyle=it.fill;g.strokeStyle=it.fill;g.lineWidth=1.2;g.beginPath();
      if(it.mk==='+'||it.mk==='x'||it.mk==='*'){g.moveTo(q[0]-4,q[1]);g.lineTo(q[0]+4,q[1]);g.moveTo(q[0],q[1]-4);g.lineTo(q[0],q[1]+4);g.stroke();}
      else{g.arc(q[0],q[1],it.r,0,6.2832);if(it.mk==='o'){g.stroke();}else g.fill();}}
  });}
  if(window.NL3X){NL3X.axes(g,ax,{T:T,nx:nx,ny:ny,nz:nz,B:[x0,x1,y0,y1,z0,z1]});}else{
  /* ticks and labels on the edges nearest the viewer */
  const dd=(x,y,z)=>T(x,y,z)[2],ys_=dd(0,-1,-1)<dd(0,1,-1)?-1:1,xs_=dd(-1,0,-1)<dd(1,0,-1)?-1:1;
  let zc=[[-1,-1],[1,-1],[1,1],[-1,1]].map(q=>({q:q,sx:T(q[0],q[1],0)[0]})).sort((p,q)=>p.sx-q.sx)[0].q;
  g.fillStyle='#333';g.strokeStyle='#333';
  const lab=(pt,dir,txt,off)=>{const l=Math.hypot(dir[0],dir[1])||1;g.textAlign='center';g.textBaseline='middle';g.fillText(txt,pt[0]+dir[0]/l*off,pt[1]+dir[1]/l*off);};
  const edgeTicks=(lo,hi,mk)=>ticksOf(lo,hi,false,5).filter(t=>t.major&&t.v>=lo&&t.v<=hi).forEach(t=>{const e=mk(t.v);g.beginPath();g.moveTo(e.p[0],e.p[1]);g.lineTo(e.p[0]+e.d[0]/(Math.hypot(...e.d)||1)*5,e.p[1]+e.d[1]/(Math.hypot(...e.d)||1)*5);g.stroke();lab(e.p,e.d,t.label||String(+t.v.toPrecision(4)),15);});
  const ctr=T(0,0,0),outDir=p=>[p[0]-ctr[0],p[1]-ctr[1]];
  edgeTicks(x0,x1,v=>{const p=T(nx(v),ys_,-1);return{p:p,d:outDir(p)};});
  edgeTicks(y0,y1,v=>{const p=T(xs_,ny(v),-1);return{p:p,d:outDir(p)};});
  edgeTicks(z0,z1,v=>{const p=T(zc[0],zc[1],nz(v));return{p:p,d:[-1,0]};});
  g.font='12px system-ui, sans-serif';
  if(ax.xlabel){const p=T(0,ys_,-1);lab(p,outDir(p),ax.xlabel,40);}
  if(ax.ylabel){const p=T(xs_,0,-1);lab(p,outDir(p),ax.ylabel,40);}
  if(ax.zlabel){const p=T(zc[0],zc[1],0);lab(p,[-1,0],ax.zlabel,46);}
  }
  if(ax.title){g.font='bold 14px system-ui, sans-serif';g.textAlign='center';g.textBaseline='alphabetic';g.fillText(ax.title,W/2-cbw/2,22);}
  if(ax.subtitle){g.font='12px system-ui, sans-serif';g.fillStyle='#555';g.textAlign='center';g.textBaseline='alphabetic';g.fillText(ax.subtitle,W/2-cbw/2,ax.title?38:22);}
  if(window.NL3X&&NL3X.ann)NL3X.ann(g,ax,W,H);
  if(ax.cbar)NLcbar(g,ax,W-Rm+12,Tm+h*0.15,h*0.7);
  g.restore();
  return{ax:ax,ox:ox,oy:oy,L:Lm,T:Tm,pw:w,ph:h,xmin:x0,xmax:x1,ymin:y0,ymax:y1,img:false,is3d:true};
};
/* mouse: drag = rotate, wheel = zoom, double-click = reset view */
const at3=e=>{const r=cv.getBoundingClientRect(),px=e.clientX-r.left,py=e.clientY-r.top;for(const l of lays){if(!l.is3d)continue;const x=px-l.ox,y=py-l.oy;if(x>=l.L&&x<=l.L+l.pw&&y>=l.T&&y<=l.T+l.ph)return l;}return null;};
const pts=new Map();let rot=null,pinch=null,inertia=0;
const clampZ=z=>Math.max(0.3,Math.min(8,z));
cv.style.touchAction='none';
cv.addEventListener('contextmenu',e=>{if(at3(e))e.preventDefault();});
cv.addEventListener('pointerdown',e=>{const l=at3(e);if(!l)return;cancelAnimationFrame(inertia);
  pts.set(e.pointerId,{x:e.clientX,y:e.clientY,l:l});try{cv.setPointerCapture(e.pointerId);}catch(_){}
  if(pts.size===2){const q=[...pts.values()],p0=q[0],p1=q[1];pinch={l:p0.l,d:Math.hypot(p0.x-p1.x,p0.y-p1.y)||1,mx:(p0.x+p1.x)/2,my:(p0.y+p1.y)/2,z:p0.l.ax.z3||1,pan:(p0.l.ax.pan3||[0,0]).slice()};rot=null;return;}
  const pan=e.shiftKey||e.ctrlKey||e.button===1||e.button===2;
  rot={l:l,x:e.clientX,y:e.clientY,az:l.ax.az==null?-37.5:l.ax.az,el:l.ax.el==null?30:l.ax.el,pan:pan,pan0:(l.ax.pan3||[0,0]).slice(),lt:performance.now(),va:0,ve:0};
  cv.style.cursor=pan?'move':'grabbing';});
cv.addEventListener('pointermove',e=>{const pt=pts.get(e.pointerId);if(pt){pt.x=e.clientX;pt.y=e.clientY;}
  if(pinch&&pts.size>=2){const q=[...pts.values()],p0=q[0],p1=q[1],d=Math.hypot(p0.x-p1.x,p0.y-p1.y)||1,mx=(p0.x+p1.x)/2,my=(p0.y+p1.y)/2,ax=pinch.l.ax;
    ax.z3=clampZ(pinch.z*d/pinch.d);ax.pan3=[pinch.pan[0]+mx-pinch.mx,pinch.pan[1]+my-pinch.my];drawSoon();return;}
  if(!rot)return;const ax=rot.l.ax;
  if(rot.pan){ax.pan3=[rot.pan0[0]+e.clientX-rot.x,rot.pan0[1]+e.clientY-rot.y];}
  else{const oa=ax.az==null?rot.az:ax.az,oe=ax.el==null?rot.el:ax.el,na=rot.az-(e.clientX-rot.x)*0.5,ne=Math.max(-90,Math.min(90,rot.el+(e.clientY-rot.y)*0.5)),now=performance.now(),dt=Math.max(1,now-rot.lt);
    ax.az=na;ax.el=ne;rot.va=(na-oa)/dt;rot.ve=(ne-oe)/dt;rot.lt=now;}
  drawSoon();});
const endRot=e=>{pts.delete(e.pointerId);if(pts.size<2)pinch=null;
  if(pts.size===0){const r=rot;rot=null;cv.style.cursor='';
    if(r&&!r.pan&&performance.now()-r.lt<80&&(Math.abs(r.va)>0.03||Math.abs(r.ve)>0.03)){
      let va=r.va*16,ve=r.ve*16;const ax=r.l.ax;
      const step=()=>{va*=0.92;ve*=0.92;ax.az=(ax.az==null?-37.5:ax.az)+va;ax.el=Math.max(-90,Math.min(90,(ax.el==null?30:ax.el)+ve));drawSoon();if(Math.abs(va)+Math.abs(ve)>0.05)inertia=requestAnimationFrame(step);};
      inertia=requestAnimationFrame(step);}}
  else rot=null;};
cv.addEventListener('pointerup',endRot);cv.addEventListener('pointercancel',endRot);
cv.addEventListener('wheel',e=>{const l=at3(e);if(!l)return;e.preventDefault();l.ax.z3=clampZ((l.ax.z3||1)*(e.deltaY<0?1.12:0.89));drawSoon();},{passive:false});
cv.addEventListener('dblclick',e=>{const l=at3(e);if(l){cancelAnimationFrame(inertia);l.ax.az=-37.5;l.ax.el=30;l.ax.z3=1;l.ax.pan3=null;drawSoon();}});
addHelp(`cat:3D graphics
surf|surf(X, Y, Z) / surf(Z)|Shaded 3D surface with the current colormap. X,Y may be vectors or full matrices (parametric surfaces such as spheres work). Drag to rotate, wheel to zoom, double-click to reset.|[X,Y]=meshgrid(-2:0.2:2); surf(X,Y,X.^2-Y.^2)
mesh|mesh(X, Y, Z)|Wireframe surface with hidden lines removed.|[X,Y]=meshgrid(-2:0.2:2); mesh(X,Y,sin(X).*cos(Y))
surfc/meshc|surfc(X, Y, Z [,n])|Surface or mesh with n contour lines projected on the base plane.|[X,Y]=meshgrid(-3:0.3:3); surfc(X,Y,peaks(X,Y))
contour3|contour3(X, Y, Z [,n])|Contour lines drawn at their real height.|[X,Y]=meshgrid(-2:0.2:2); contour3(X,Y,X.^2+Y.^2)
contourf|contourf(X, Y, Z [,n])|Filled 2D contour plot (n colour bands, default 8).|[X,Y]=meshgrid(-2:0.1:2); contourf(X,Y,X.^2+Y.^2)
plot3|plot3(x, y, z [, style])|3D line or marker plot (also param3d).|t=0:0.1:6*%pi; plot3(cos(t),sin(t),t)
scatter3|scatter3(x, y, z [, size, color])|3D scatter plot; points are coloured by height unless a colour is given.|scatter3(rand(1,50),rand(1,50),rand(1,50))
view|view(az, el) / view(2) / view(3)|Set the 3D camera (degrees). view(2) is a top view.|view(0,90)
zlabel/zlim|zlabel(text) / zlim([lo hi])|Z axis label and range.|zlabel("height")
colorbar|colorbar() / colorbar("off")|Show the colour scale for surf, contourf and imagesc.|surf(peaks()); colorbar()`);
if(window.nlTest){[['[X,Y]=meshgrid(-2:1:2); surf(X,Y,X.^2-Y.^2); view(0,90); zlabel("z"); colorbar(); disp(1)','1'],
 ['t=0:0.5:6; plot3(cos(t),sin(t),t,"r--"); scatter3(t,t,t); disp(2)','2'],
 ['[X,Y]=meshgrid(-2:0.5:2); contourf(X,Y,X.^2+Y.^2,5); contour3(X,Y,X.^2+Y.^2); disp(3)','3'],
 ['[X,Y]=meshgrid(-2:1:2); surfc(X,Y,X.*Y); meshc(X,Y,X.*Y); plot(1:3); disp(4)','4']].forEach(r=>nlTest('3d',r[0],r[1]));}
addDemo('demo_step78_3d.sce',String.raw`// Step 78: 3D graphics (drag to rotate, wheel to zoom)
clf();
[X,Y]=meshgrid(-3:0.25:3);
Z=sin(sqrt(X.^2+Y.^2)) ./ (sqrt(X.^2+Y.^2)+0.5);
subplot(2,2,1); surf(X,Y,Z); title("surf"); colorbar();
subplot(2,2,2); meshc(X,Y,Z); title("meshc");
subplot(2,2,3); contourf(X,Y,Z,10); title("contourf"); colorbar();
t=0:0.1:6*%pi;
subplot(2,2,4); plot3(cos(t),sin(t),t); scatter3(cos(t(1:6:$)),sin(t(1:6:$)),t(1:6:$)); title("plot3"); zlabel("t");
`);
addNews('Step 78 – Real 3D graphics','surf/mesh/surfc/meshc with shading and hidden surfaces, plot3/param3d, scatter3, contour3, filled contourf, view(az,el), zlabel/zlim, colorbar. Drag to rotate, wheel to zoom. Works with SVG/PDF export. See demo_step78_3d.sce.');
})();

