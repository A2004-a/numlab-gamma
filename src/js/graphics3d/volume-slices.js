/* ===== Step 198 (3D plan VI, step 14/20): volume slices – slice with method (linear/cubic/nearest) and arbitrary slice surfaces, orthoslice, extractslice ===== */
(function(){
try{
const num=v=>!!v&&!isStr(v)&&!v.fn&&!v.ct&&!!v.d;
const ensure3=ax=>{if(!ax.is3d){ax.is3d=true;ax.sc3=[];}return ax;};
const NV=window.NLVOL;if(!NV)throw Error('NLVOL (volume helpers) is missing');
const nmx=['x','y','z'];
const parseMethod=(a,who)=>{let m='linear';
  a.filter(isStr).forEach(s=>{const k=s.str.toLowerCase();
    if(!/^(linear|cubic|nearest)$/.test(k))throw Error(who+': unknown option "'+s.str+'" (use linear, cubic or nearest).');m=k;});return m;};
const mkSampler=(V,A,method)=>{
  if(method!=='nearest')return NV.sampler(V,A);
  return(x,y,z)=>{const fj=NV.loc(A.x,x),fi=NV.loc(A.y,y),fk=NV.loc(A.z,z);
    return V.at(Math.min(V.ny-1,Math.round(fi)),Math.min(V.nx-1,Math.round(fj)),Math.min(V.nz-1,Math.round(fk)));};};
const rangeOf=(A,V)=>[[A.x[0],A.x[V.nx-1]],[A.y[0],A.y[V.ny-1]],[A.z[0],A.z[V.nz-1]]].map(r=>[Math.min(r[0],r[1]),Math.max(r[0],r[1])]);
const planeAxes=(A,ax)=>ax===0?[A.y,A.z]:ax===1?[A.x,A.z]:[A.x,A.y];
const planePt=(ax,val,u,v)=>ax===0?[val,u,v]:ax===1?[u,val,v]:[u,v,val];
const dirIdx=(s,who)=>{const i=nmx.indexOf(String(s).toLowerCase());
  if(i<0)throw Error(who+': the direction must be "x", "y" or "z".');return i;};
const volRange=V=>{let lo=Infinity,hi=-Infinity;
  for(let k=0;k<V.nz;k++)for(let j=0;j<V.nx;j++)for(let i=0;i<V.ny;i++){const q=V.at(i,j,k);if(isFinite(q)){if(q<lo)lo=q;if(q>hi)hi=q;}}
  if(!isFinite(lo))throw Error('slice: the volume has no finite values.');return[lo,hi];};
const parseVolArgs=(n,who,usage)=>{
  if(n.length===4)return{V:NV.vol(n[0],who),A:NV.axesOf([],NV.vol(n[0],who),who),S3:n.slice(1)};
  if(n.length===7){const V=NV.vol(n[3],who);return{V:V,A:NV.axesOf(n.slice(0,3),V,who),S3:n.slice(4)};}
  throw Error(usage);};
/* ------------------------------------------------------------------ slice */
const sliceCore=a=>{
  const method=parseMethod(a,'slice'),n=a.filter(num);
  const P=parseVolArgs(n,'slice','usage: slice(V, sx, sy, sz [, method]), slice(X, Y, Z, V, sx, sy, sz [, method]), or slice(..., xi, yi, zi) for a slice surface');
  const V=P.V,A=P.A,S3=P.S3,f=mkSampler(V,A,method),lh=volRange(V),lo=lh[0],hi=lh[1],sp=(hi-lo)||1,rng=rangeOf(A,V);
  const Xs=[],Ys=[],Zs=[],faces=[],cols=[];
  const mat=S3.map(s=>s.r>1&&s.c>1);
  if(mat.some(Boolean)){ /* arbitrary surface */
    const s0=S3[0];
    if(!mat.every(Boolean)||S3.some(s=>s.r!==s0.r||s.c!==s0.c))throw Error('slice: for a slice surface xi, yi and zi must all be matrices of the same size.');
    const R=s0.r,C=s0.c,smp=[];
    for(let i=0;i<R;i++)for(let j=0;j<C;j++){const k=i*C+j,x=S3[0].d[k],y=S3[1].d[k],z=S3[2].d[k];
      Xs.push(x);Ys.push(y);Zs.push(z);
      smp.push((x>=rng[0][0]&&x<=rng[0][1]&&y>=rng[1][0]&&y<=rng[1][1]&&z>=rng[2][0]&&z<=rng[2][1])?f(x,y,z):NaN);}
    for(let i=0;i<R-1;i++)for(let j=0;j<C-1;j++){const q=[i*C+j,i*C+j+1,(i+1)*C+j+1,(i+1)*C+j],m=(smp[q[0]]+smp[q[1]]+smp[q[2]]+smp[q[3]])/4;
      if(!isFinite(m))continue;faces.push(q);cols.push(cmap((m-lo)/sp));}
    if(!faces.length)throw Error('slice: the surface is outside the volume (no point of xi, yi, zi lies inside the data range).');
  }else{
    S3.forEach((sv,ax)=>{sv.d.forEach(val=>{
      const r=rng[ax];
      if(!(val>=r[0]&&val<=r[1]))throw Error('slice: s'+nmx[ax]+' value '+val+' is outside the '+nmx[ax]+' range ['+r[0]+', '+r[1]+'].');
      const uv=planeAxes(A,ax),u=uv[0],v=uv[1],nu=u.length,nv=v.length,base=Xs.length,smp=[];
      for(let q=0;q<nv;q++)for(let p=0;p<nu;p++){const pt=planePt(ax,val,u[p],v[q]);Xs.push(pt[0]);Ys.push(pt[1]);Zs.push(pt[2]);smp.push(f(pt[0],pt[1],pt[2]));}
      for(let q=0;q<nv-1;q++)for(let p=0;p<nu-1;p++){const i0=q*nu+p,m=(smp[i0]+smp[i0+1]+smp[i0+nu]+smp[i0+nu+1])/4;
        if(!isFinite(m))continue;faces.push([base+i0,base+i0+1,base+i0+nu+1,base+i0+nu]);cols.push(cmap((m-lo)/sp));}
    });});
    if(!faces.length)throw Error('slice: give at least one slice position in sx, sy or sz.');
  }
  const axs=ensure3(AX());if(axs.az==null){axs.az=125;axs.el=45;}
  axs.sc3.push({t:'fac',X:Xs,Y:Ys,Z:Zs,f:faces,cols:cols,mode:'surf',sci:'slice',noedge:true});
  axs.crange=[lo,hi];Hooks.fig();return null;};
F.slice=a=>sliceCore(a);
/* ------------------------------------------------------------------ extractslice */
FM.extractslice=(a,nout)=>{
  const who='extractslice',strs=a.filter(isStr),n=a.filter(num);
  if(!strs.length)throw Error('usage: [S,U,W] = extractslice(V, "x"|"y"|"z", value [, method]) or extractslice(X, Y, Z, V, dir, value)');
  const ax=dirIdx(strs[0].str,who),method=parseMethod(strs.slice(1),who);let V,A,val;
  if(n.length===2){V=NV.vol(n[0],who);A=NV.axesOf([],V,who);val=n[1];}
  else if(n.length===5){V=NV.vol(n[3],who);A=NV.axesOf(n.slice(0,3),V,who);val=n[4];}
  else throw Error('usage: [S,U,W] = extractslice(V, "x"|"y"|"z", value [, method]) or extractslice(X, Y, Z, V, dir, value)');
  if(val.d.length!==1||!isFinite(val.d[0]))throw Error(who+': the slice position must be a single finite number.');
  const r=rangeOf(A,V)[ax],pos=val.d[0];
  if(pos<r[0]||pos>r[1])throw Error(who+': the position '+pos+' is outside the '+nmx[ax]+' range ['+r[0]+', '+r[1]+'].');
  const f=mkSampler(V,A,method),uv=planeAxes(A,ax),u=uv[0],v=uv[1],S=[];
  for(let q=0;q<v.length;q++)for(let p=0;p<u.length;p++){const pt=planePt(ax,pos,u[p],v[q]);S.push(f(pt[0],pt[1],pt[2]));}
  return[M(v.length,u.length,S),M(1,u.length,u.slice()),M(1,v.length,v.slice())];};
F.extractslice=a=>FM.extractslice(a,1)[0];
/* ------------------------------------------------------------------ orthoslice */
F.orthoslice=a=>{
  const strs=a.filter(isStr),n=a.filter(num);let Vn,pre=[],idx=null;
  if(n.length===1||n.length===2){Vn=n[0];if(n.length===2)idx=n[1];}
  else if(n.length===4||n.length===5){pre=n.slice(0,3);Vn=n[3];if(n.length===5)idx=n[4];}
  else throw Error('usage: orthoslice(V [, dir [, index]]) or orthoslice(X, Y, Z, V [, dir [, index]])');
  const V=NV.vol(Vn,'orthoslice'),A=NV.axesOf(pre,V,'orthoslice'),dims=[V.nx,V.ny,V.nz],ac=[A.x,A.y,A.z];
  let method='linear',ax=-1;
  strs.forEach(s=>{const k=s.str.toLowerCase();if(/^(linear|cubic|nearest)$/.test(k))method=k;else ax=dirIdx(k,'orthoslice');});
  if(idx&&ax<0)throw Error('orthoslice: give the direction ("x", "y" or "z") together with the index.');
  const pos=[null,null,null];
  const posOf=d=>{let k=Math.ceil(dims[d]/2);
    if(idx&&d===ax){if(idx.d.length!==1||Math.floor(idx.d[0])!==idx.d[0]||idx.d[0]<1||idx.d[0]>dims[d])
      throw Error('orthoslice: the index must be an integer from 1 to '+dims[d]+' for '+nmx[d]+'.');k=idx.d[0];}
    return ac[d][k-1];};
  [0,1,2].forEach(d=>{if(ax<0||ax===d)pos[d]=posOf(d);});
  const arg=pos.map(p=>p===null?M(0,0,[]):M(1,1,[p]));
  return sliceCore(pre.concat([Vn]).concat(arg).concat([STR(method)]));};
if(window.nlTest){[
 ['[X,Y,Z]=meshgrid(-1:0.5:1); V=X+Y+Z; clf(); slice(X,Y,Z,V,0,0,0,"nearest"); a=gca(); disp(a.children(1).type)','Plot3d'],
 ['[X,Y,Z]=meshgrid(-1:0.5:1); V=X+Y+Z; try, slice(X,Y,Z,V,0,0,0,"spline"); catch, disp(lasterror()); end','unknown option'],
 ['[X,Y,Z]=meshgrid(-1:0.5:1); V=X+Y+Z; [xi,yi]=meshgrid(-1:0.5:1); zi=xi+yi; clf(); slice(X,Y,Z,V,xi,yi,zi); a=gca(); disp(a.children(1).type)','Plot3d'],
 ['[X,Y,Z]=meshgrid(-1:0.5:1); V=X+Y+Z; [xi,yi]=meshgrid(-1:0.5:1); zi=xi*0+5; try, slice(X,Y,Z,V,xi,yi,zi); catch, disp(lasterror()); end','outside the volume'],
 ['[X,Y,Z]=meshgrid(-1:0.5:1); V=X+Y+Z; [xi,yi]=meshgrid(-1:0.5:1); try, slice(X,Y,Z,V,xi,yi,0); catch, disp(lasterror()); end','same size'],
 ['[X,Y,Z]=meshgrid(-1:0.5:1); V=X+Y+Z; S=extractslice(X,Y,Z,V,"z",0); disp(size(S,1)); disp(S(1,1))','-2'],
 ['[X,Y,Z]=meshgrid(-1:0.5:1); V=X+Y+Z; [S,u,w]=extractslice(X,Y,Z,V,"x",0.5); disp(numel(u)); disp(w(1))','-1'],
 ['[X,Y,Z]=meshgrid(-1:0.5:1); V=X+Y+Z; try, extractslice(X,Y,Z,V,"z",9); catch, disp(lasterror()); end','outside the z range'],
 ['V=rand(4,5,6); clf(); orthoslice(V); a=gca(); disp(a.children(1).type)','Plot3d'],
 ['V=rand(4,5,6); clf(); orthoslice(V,"y",2); disp(1)','1'],
 ['V=rand(4,5,6); try, orthoslice(V,"y",99); catch, disp(lasterror()); end','from 1 to 4'],
 ['V=rand(4,5,6); try, orthoslice(V,"q"); catch, disp(lasterror()); end','direction'],
].forEach(r=>nlTest('3d-step198',r[0],r[1]));}
addHelp(`cat:3D graphics
slice|slice(X,Y,Z,V,sx,sy,sz [, method]) / slice(V,sx,sy,sz) / slice(X,Y,Z,V,xi,yi,zi)|Coloured planes through 3-D data at x=sx, y=sy, z=sz. method is "linear" (default), "cubic" or "nearest". If xi, yi and zi are matrices of the same size the data is sampled on that surface instead (points outside the volume are left out).|[X,Y,Z]=meshgrid(-2:0.25:2); [xi,yi]=meshgrid(-1:0.1:1); clf(); slice(X,Y,Z,X.*exp(-X.^2-Y.^2-Z.^2),xi,yi,xi+yi)
extractslice|[S,U,W] = extractslice(X,Y,Z,V,dir,value [, method])|Values of the volume on one plane as a matrix (no drawing). dir is "x", "y" or "z"; S has one row per W value and one column per U value (x plane: U=y, W=z; y plane: U=x, W=z; z plane: U=x, W=y), so surf(U,W,S) draws it.|[X,Y,Z]=meshgrid(-1:0.5:1); [S,u,w]=extractslice(X,Y,Z,X+Y+Z,"z",0)
orthoslice|orthoslice(V [, dir [, index]]) / orthoslice(X,Y,Z,V [, dir [, index]])|Orthogonal slices through the middle of the volume (all three directions), or one slice at a grid index along dir.|orthoslice(rand(8,8,8)); orthoslice(rand(8,8,8),"z",3)`);
addDemo('demo_step198_volume_slices.sce',`// Step 198: volume slices
[X,Y,Z] = meshgrid(-2:0.25:2);
V = X.*exp(-X.^2-Y.^2-Z.^2);
clf();
subplot(2,2,1); slice(X,Y,Z,V,[-1 1],0,[]); title("planes");
subplot(2,2,2); orthoslice(V); title("orthoslice");
[xi,yi] = meshgrid(-1.5:0.1:1.5);
subplot(2,2,3); slice(X,Y,Z,V,xi,yi,0.3*sin(3*xi)); title("wavy surface");
[S,u,w] = extractslice(X,Y,Z,V,"z",0);
subplot(2,2,4); surf(u,w,S); title("extractslice z=0");
disp(size(S));
`);
addNews('Step 198 – 3D plan VI 14/20: volume slices','slice now takes a method ("linear", "cubic", "nearest") and arbitrary slice surfaces (xi, yi, zi matrices; points outside the volume are skipped). New: orthoslice (middle slices or one index) and extractslice (values on a plane as a matrix). See demo_step198_volume_slices.sce.');
}catch(err){console.error('step198 slices',err);}
})();

