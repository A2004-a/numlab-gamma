/* ===== Step 207 (3D plan VIII, step 2/20): mesh files – stlwrite/stlread, objwrite/objread, plywrite/plyread (ASCII formats, faces + vertices, or X,Y,Z surfaces) ===== */
(function(){
try{
const num=v=>!!v&&!isStr(v)&&!v.fn&&!v.ct&&!!v.d;
const mkS=(names,items)=>({ct:'struct',names:names,items:items,r:1,c:1,d:[NaN]});
const nrm=p=>String(p).replace(/\\/g,'/').replace(/^\.\//,'').replace(/\/{2,}/g,'/');
const fname=(a,who)=>{if(!a.length||!isStr(a[0]))throw Error(who+': the first argument must be a file name (string).');return a[0].str;};
const readTxt=(fn,who)=>{const t=Hooks.fsGet(nrm(fn));if(t===null||t===undefined||!(nrm(fn) in files))throw Error(who+': Cannot open file '+fn+'.');return String(t);};
const fnum=v=>String(+(+v).toPrecision(9));
/* faces + vertices from (file, f, v) or (file, struct) or (file, X, Y, Z) */
const getFV=(a,who)=>{
  const r=a.slice(1);let Fm,Vm;
  if(r.length===1&&r[0]&&r[0].ct==='struct'&&r[0].names){const s=r[0],fi=s.names.indexOf('faces'),vi=s.names.indexOf('vertices');
    if(fi<0||vi<0)throw Error(who+': the struct needs the fields faces and vertices.');Fm=s.items[fi];Vm=s.items[vi];}
  else if(r.length===2&&num(r[0])&&num(r[1])){Fm=r[0];Vm=r[1];}
  else if(r.length===3&&r.every(num)){const X=r[0],Y=r[1],Z=r[2];
    if(X.r!==Y.r||X.r!==Z.r||X.c!==Y.c||X.c!==Z.c||X.r<2||X.c<2)throw Error(who+': X, Y and Z must be matrices of the same size (at least 2 by 2).');
    const R=X.r,C=X.c,V=[],Fd=[];for(let i=0;i<R;i++)for(let j=0;j<C;j++){const k=i*C+j;V.push(X.d[k],Y.d[k],Z.d[k]);}
    for(let i=0;i<R-1;i++)for(let j=0;j<C-1;j++){const p=i*C+j+1,q=p+1,s=p+C,t=s+1;Fd.push(p,q,t,p,t,s);}
    Fm=M(Fd.length/3,3,Fd);Vm=M(R*C,3,V);}
  else throw Error(who+': usage '+who+'(file, f, v) / '+who+'(file, struct) / '+who+'(file, X, Y, Z)');
  if(!num(Fm)||!num(Vm)||Vm.c!==3||Fm.c<3)throw Error(who+': faces need 3 or more columns and vertices exactly 3 columns (x, y, z).');
  for(let k=0;k<Fm.d.length;k++){const q=Fm.d[k];if(!(q>=1&&q<=Vm.r&&Math.floor(q)===q))throw Error(who+': a face refers to vertex '+q+', but there are only '+Vm.r+' vertices.');}
  return{F:Fm,V:Vm};};
const tris=Fm=>{const T=[],k=Fm.c;for(let i=0;i<Fm.r;i++)for(let q=1;q<k-1;q++)T.push([Fm.d[i*k],Fm.d[i*k+q],Fm.d[i*k+q+1]]);return T;};
const outFV=(Fl,Vl,nout)=>{const k=Fl.length?Math.max(...Fl.map(f=>f.length)):3,Fd=[];
  const mixed=Fl.some(f=>f.length!==k);let rows=Fl;
  if(mixed){rows=[];Fl.forEach(f=>{for(let q=1;q<f.length-1;q++)rows.push([f[0],f[q],f[q+1]]);});}
  const kk=mixed?3:k;rows.forEach(f=>Fd.push(...f));
  const Fm=M(rows.length,kk,Fd),Vm=M(Vl.length,3,[].concat(...Vl));
  return nout>=2?[Fm,Vm]:[mkS(['faces','vertices'],[Fm,Vm])];};
/* -------- STL (ASCII) -------- */
const stlw=a=>{const fn=fname(a,'stlwrite'),o=getFV(a,'stlwrite'),V=o.V.d,T=tris(o.F),nm=(fn.replace(/^.*\//,'').replace(/\.[^.]*$/,'')||'numlab').replace(/\s+/g,'_');
  let s='solid '+nm+'\n';
  T.forEach(t=>{const p=t.map(i=>[V[(i-1)*3],V[(i-1)*3+1],V[(i-1)*3+2]]),u=[p[1][0]-p[0][0],p[1][1]-p[0][1],p[1][2]-p[0][2]],w=[p[2][0]-p[0][0],p[2][1]-p[0][1],p[2][2]-p[0][2]],
    n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]],l=Math.hypot(...n)||1;
    s+='  facet normal '+n.map(v=>(v/l).toExponential(6)).join(' ')+'\n    outer loop\n'+p.map(q=>'      vertex '+q.map(v=>v.toExponential(6)).join(' ')).join('\n')+'\n    endloop\n  endfacet\n';});
  s+='endsolid '+nm+'\n';Hooks.fsPut(nrm(fn),s);return null;};
const stlr=(a,nout)=>{const fn=fname(a,'stlread'),t=readTxt(fn,'stlread');
  if(!/\bfacet\b/i.test(t)||!/\bvertex\b/i.test(t))throw Error('stlread: '+fn+' is not an ASCII STL file (binary STL cannot be stored as text).');
  const re=/vertex\s+(\S+)\s+(\S+)\s+(\S+)/gi,map=new Map(),Vl=[],cur=[],Fl=[];let m;
  while((m=re.exec(t))){const p=[+m[1],+m[2],+m[3]];if(p.some(v=>!isFinite(v)))throw Error('stlread: a vertex in '+fn+' is not a number.');
    const key=p.map(v=>v.toPrecision(9)).join(','),id=map.has(key)?map.get(key):(Vl.push(p),map.set(key,Vl.length),Vl.length);cur.push(id);
    if(cur.length===3){Fl.push(cur.splice(0,3));}}
  if(cur.length)throw Error('stlread: '+fn+' ends in the middle of a triangle.');
  return outFV(Fl,Vl,nout);};
/* -------- OBJ -------- */
const objw=a=>{const fn=fname(a,'objwrite'),o=getFV(a,'objwrite'),V=o.V.d,k=o.F.c;
  let s='# NumLab Gamma OBJ\no '+(fn.replace(/^.*\//,'').replace(/\.[^.]*$/,'')||'mesh').replace(/\s+/g,'_')+'\n';
  for(let i=0;i<o.V.r;i++)s+='v '+fnum(V[i*3])+' '+fnum(V[i*3+1])+' '+fnum(V[i*3+2])+'\n';
  for(let i=0;i<o.F.r;i++){const r=[];for(let q=0;q<k;q++)r.push(o.F.d[i*k+q]);s+='f '+r.join(' ')+'\n';}
  Hooks.fsPut(nrm(fn),s);return null;};
const objr=(a,nout)=>{const fn=fname(a,'objread'),t=readTxt(fn,'objread'),Vl=[],Fl=[];
  t.split(/\r?\n/).forEach((ln,li)=>{const w=ln.trim().split(/\s+/);
    if(w[0]==='v'){const p=[+w[1],+w[2],+w[3]];if(w.length<4||p.some(v=>!isFinite(v)))throw Error('objread: line '+(li+1)+' of '+fn+' is not a valid vertex.');Vl.push(p);}
    else if(w[0]==='f'){if(w.length<4)throw Error('objread: line '+(li+1)+' of '+fn+': a face needs at least 3 vertices.');
      Fl.push(w.slice(1).map(x=>{let n=parseInt(x.split('/')[0],10);if(!isFinite(n)||n===0)throw Error('objread: line '+(li+1)+' of '+fn+' has a bad face index \"'+x+'\".');return n<0?Vl.length+n+1:n;}));}});
  if(!Vl.length)throw Error('objread: no vertices found in '+fn+'.');
  Fl.forEach(f=>f.forEach(n=>{if(n<1||n>Vl.length)throw Error('objread: a face refers to vertex '+n+', but '+fn+' has only '+Vl.length+' vertices.');}));
  return outFV(Fl,Vl,nout);};
/* -------- PLY (ASCII) -------- */
const plyw=a=>{const fn=fname(a,'plywrite'),o=getFV(a,'plywrite'),V=o.V.d,k=o.F.c;
  let s='ply\nformat ascii 1.0\ncomment written by NumLab Gamma\nelement vertex '+o.V.r+'\nproperty float x\nproperty float y\nproperty float z\nelement face '+o.F.r+'\nproperty list uchar int vertex_indices\nend_header\n';
  for(let i=0;i<o.V.r;i++)s+=fnum(V[i*3])+' '+fnum(V[i*3+1])+' '+fnum(V[i*3+2])+'\n';
  for(let i=0;i<o.F.r;i++){const r=[];for(let q=0;q<k;q++)r.push(o.F.d[i*k+q]-1);s+=k+' '+r.join(' ')+'\n';}
  Hooks.fsPut(nrm(fn),s);return null;};
const plyr=(a,nout)=>{const fn=fname(a,'plyread'),t=readTxt(fn,'plyread'),L=t.split(/\r?\n/);
  if(L[0].trim()!=='ply')throw Error('plyread: '+fn+' is not a PLY file.');
  let nv=0,nf=0,props=[],cur='',k=1,fmt='';
  for(;k<L.length;k++){const w=L[k].trim().split(/\s+/);if(w[0]==='end_header'){k++;break;}
    if(w[0]==='format')fmt=w[1];else if(w[0]==='element'){cur=w[1];if(cur==='vertex')nv=+w[2];else if(cur==='face')nf=+w[2];}
    else if(w[0]==='property'&&cur==='vertex')props.push(w[w.length-1]);}
  if(fmt!=='ascii')throw Error('plyread: only ASCII PLY files are supported (this one is '+(fmt||'unknown')+').');
  const ix=['x','y','z'].map(n=>props.indexOf(n));if(ix.some(i=>i<0))throw Error('plyread: the vertex element needs x, y and z properties.');
  const Vl=[],Fl=[];
  for(let i=0;i<nv;i++){const w=(L[k++]||'').trim().split(/\s+/).map(Number);if(w.length<props.length||w.some(v=>!isFinite(v)))throw Error('plyread: bad vertex line '+(i+1)+' in '+fn+'.');Vl.push(ix.map(j=>w[j]));}
  for(let i=0;i<nf;i++){const w=(L[k++]||'').trim().split(/\s+/).map(Number),n=w[0];if(!(n>=3)||w.length<n+1||w.some(v=>!isFinite(v)))throw Error('plyread: bad face line '+(i+1)+' in '+fn+'.');
    const f=w.slice(1,n+1).map(v=>v+1);if(f.some(v=>v<1||v>nv))throw Error('plyread: face '+(i+1)+' refers to a missing vertex.');Fl.push(f);}
  return outFV(Fl,Vl,nout);};
[['stlwrite',stlw],['objwrite',objw],['plywrite',plyw]].forEach(([n,f])=>{F[n]=f;});
[['stlread',stlr],['objread',objr],['plyread',plyr]].forEach(([n,f])=>{FM[n]=(a,nout)=>f(a,nout);F[n]=a=>f(a,1)[0];});
['stlwrite','stlread','objwrite','objread','plywrite','plyread'].forEach(n=>{if(window.__cmdSyntax)window.__cmdSyntax.add(n);});
if(window.nlTest){const rt=(ext,w,r)=>'[f,v]=icosphere(1); '+w+'(\"_t207.'+ext+'\",f,v); [f2,v2]=' + r + '(\"_t207.'+ext+'\"); disp(size(f2,1)==size(f,1)&&size(v2,1)==size(v,1)); disp(round(max(v2(:,1))*1000)==round(max(v(:,1))*1000)); deletefile(\"_t207.'+ext+'\")';
 [[rt('stl','stlwrite','stlread'),'T'],[rt('obj','objwrite','objread'),'T'],[rt('ply','plywrite','plyread'),'T'],
 ['[X,Y,Z]=sphere(6); stlwrite(\"_t207b.stl\",X,Y,Z); [f,v]=stlread(\"_t207b.stl\"); disp(size(f,1)); deletefile(\"_t207b.stl\")','72'],
 ['mputl([\"v 0 0 0\",\"v 1 0 0\",\"v 1 1 0\",\"v 0 1 0\",\"f 1 2 3 4\"],\"_t207.obj\"); [f,v]=objread(\"_t207.obj\"); disp(size(f)); deletefile(\"_t207.obj\")','4'],
 ['mputl([\"v 0 0 0\",\"v 1 0 0\",\"v 1 1 0\",\"f -3 -2 -1\"],\"_t207.obj\"); [f,v]=objread(\"_t207.obj\"); disp(f); deletefile(\"_t207.obj\")','1.'],
 ['s=objread(\"nofile.obj\")','Cannot open'],
 ['mputl([\"v 0 0 0\",\"v 1 0 0\",\"v 1 1 0\",\"f 1 2 9\"],\"_t207.obj\"); try, objread(\"_t207.obj\"); catch, disp(lasterror()); end; deletefile(\"_t207.obj\")','vertex 9'],
 ['mputl([\"hello\"],\"_t207.stl\"); try, stlread(\"_t207.stl\"); catch, disp(lasterror()); end; deletefile(\"_t207.stl\")','not an ASCII STL'],
 ['try, stlwrite(\"_t207.stl\",[1 2 7],[0 0 0;1 0 0;1 1 0]); catch, disp(lasterror()); end','vertex 7'],
 ['try, plywrite(\"_t207.ply\",[1 2],[0 0 0]); catch, disp(lasterror()); end','3 or more'],
 ['[f,v]=icosphere(0); s=struct(\"faces\",f,\"vertices\",v); objwrite(\"_t207.obj\",s); t=objread(\"_t207.obj\"); disp(size(t.faces,1)==size(f,1)); deletefile(\"_t207.obj\")','T'],
 ].forEach(r=>nlTest('3d-meshfiles',r[0],r[1]));}
addHelp(`cat:3D graphics
stlwrite|stlwrite(file, f, v) / stlwrite(file, struct) / stlwrite(file, X, Y, Z)|Writes an ASCII STL file with one triangle per row of f (polygons are split into triangles). With X, Y, Z a surface is triangulated.|[f,v]=icosphere(2); stlwrite("ball.stl", f, v)
stlread|[f, v] = stlread(file) / s = stlread(file)|Reads an ASCII STL file; shared vertices are merged. With one output you get a struct with faces and vertices.|[f,v]=icosphere(1); stlwrite("ball.stl",f,v); [f,v]=stlread("ball.stl"); clf(); patch("Faces",f,"Vertices",v,"FaceColor","c")
objwrite|objwrite(file, f, v) / objwrite(file, struct) / objwrite(file, X, Y, Z)|Writes a Wavefront OBJ file (v and f lines).|[f,v]=icosphere(1); objwrite("ball.obj", f, v)
objread|[f, v] = objread(file) / s = objread(file)|Reads the vertices and faces of an OBJ file (v/vt/vn indices and negative indices are understood; mixed polygons are split into triangles).|[f,v]=icosphere(1); objwrite("ball.obj",f,v); [f,v]=objread("ball.obj"); disp(size(f))
plywrite|plywrite(file, f, v) / plywrite(file, struct) / plywrite(file, X, Y, Z)|Writes an ASCII PLY file.|[f,v]=icosphere(1); plywrite("ball.ply", f, v)
plyread|[f, v] = plyread(file) / s = plyread(file)|Reads an ASCII PLY file (x, y, z of the vertex element and its face list).|[f,v]=icosphere(1); plywrite("ball.ply",f,v); [f,v]=plyread("ball.ply"); disp(size(v))
`);
addDemo('demo_step207_meshfiles.sce',String.raw`// Step 207: write a mesh to STL / OBJ / PLY and read it back
[f,v] = icosphere(2);
stlwrite("demo_ball.stl", f, v);
objwrite("demo_ball.obj", f, v);
plywrite("demo_ball.ply", f, v);
[f2,v2] = stlread("demo_ball.stl");
mprintf("STL: %d faces, %d vertices\n", size(f2,1), size(v2,1));
clf(); patch("Faces",f2,"Vertices",v2,"FaceColor","c"); view(3); axis("equal");
`);
addNews('Step 207 – 3D round IX 2/20: mesh files','New stlwrite/stlread, objwrite/objread, plywrite/plyread (ASCII formats). Write a faces+vertices mesh, a struct, or a surface (X,Y,Z); read it back and draw it with patch. See demo_step207_meshfiles.sce.');
}catch(err){console.error('step207 meshfiles',err);}
})();


