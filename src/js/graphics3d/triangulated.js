/* ===== Step 176 (plan step 9/20, 3D round): triangulated and polygon surfaces – trisurf, trimesh, patch, fill3, polyline3d ===== */
(function(){
try{
const num=v=>!!v&&!isStr(v)&&!v.fn&&!v.ct&&!!v.d;
const ensure3=ax=>{if(!ax.is3d){ax.is3d=true;ax.sc3=[];}return ax;};
const CC={r:'rgb(214,39,40)',g:'rgb(44,160,44)',b:'rgb(31,63,255)',k:'rgb(17,17,17)',m:'rgb(204,0,204)',c:'rgb(23,190,207)',y:'rgb(201,160,0)',w:'rgb(250,250,250)'};
const NAMES={red:'r',green:'g',blue:'b',black:'k',magenta:'m',cyan:'c',yellow:'y',white:'w'};
const DEF='rgb(31,119,180)';
const view=ax=>{if(ax.az==null){ax.az=125;ax.el=45;}};
const colorOf=v=>{if(isStr(v)){const s=v.str.toLowerCase();return CC[s]||CC[NAMES[s]]||null;}
  if(num(v)&&v.d.length===3){const t=v.d.map(q=>Math.round(255*Math.max(0,Math.min(1,q))));return'rgb('+t.join(',')+')';}return null;};
const mapVals=(vals)=>{const f=vals.filter(isFinite);if(!f.length)return vals.map(()=>DEF);const lo=NLMXMIN(f),hi=NLMXMAX(f),sp=(hi-lo)||1;return vals.map(v=>cmap((v-lo)/sp));};
function push(nm,X,Y,Z,faces,cols,mesh,edge){
  if(!faces.length)throw Error(nm+': nothing to draw.');
  const ax=ensure3(AX());view(ax);const g={t:'fac',X:X,Y:Y,Z:Z,f:faces,cols:cols,mode:mesh?'mesh':'surf',sci:nm};
  if(edge===false)g.noedge=true;ax.sc3.push(g);
  if(!ax.crange){const fz=Z.filter(isFinite);if(fz.length)ax.crange=[NLMXMIN(fz),NLMXMAX(fz)];}
  Hooks.fig();return null;}
/* triangles: T is n-by-3 with 1-based vertex indices */
function tri(nm,T,x,y,z,c,mesh){
  if(![T,x,y,z].every(num))throw Error(nm+': T, x, y and z must be real matrices/vectors.');
  if(T.c!==3)throw Error(nm+': T must have 3 columns (one triangle per row), it has '+T.c+'.');
  const nv=x.d.length;if(y.d.length!==nv||z.d.length!==nv)throw Error(nm+': x, y and z must have the same number of elements.');
  const faces=[],zf=[];
  for(let i=0;i<T.r;i++){const idx=[0,1,2].map(k=>T.d[i*3+k]);
    if(idx.some(q=>!(q>=1&&q<=nv)||Math.floor(q)!==q))throw Error(nm+': row '+(i+1)+' of T has an index outside 1..'+nv+'.');
    faces.push(idx.map(q=>q-1));}
  let fv;
  if(c&&num(c)){if(c.d.length===nv)fv=faces.map(f=>(c.d[f[0]]+c.d[f[1]]+c.d[f[2]])/3);else if(c.d.length===faces.length)fv=c.d.slice();else throw Error(nm+': the colour data must have one value per vertex ('+nv+') or per triangle ('+faces.length+').');}
  else fv=faces.map(f=>(z.d[f[0]]+z.d[f[1]]+z.d[f[2]])/3);
  return push(nm,x.d.slice(),y.d.slice(),z.d.slice(),faces,mapVals(fv),mesh,mesh?true:true);}
const triArgs=(nm,a,mesh)=>{const n=a.filter(num);
  if(n.length===3)return tri(nm,F.delaunay([n[0],n[1]]),n[0],n[1],n[2],null,mesh);
  if(n.length>=4&&n[0].c===3&&!(n[0].d.length===n[1].d.length&&n[1].d.length===n[2].d.length&&n[2].d.length===n[3].d.length))return tri(nm,n[0],n[1],n[2],n[3],n[4],mesh);
  if(n.length>=4)return tri(nm,F.delaunay([n[0],n[1]]),n[0],n[1],n[2],n[3],mesh);
  throw Error(nm+': usage '+nm+'(T, x, y, z [,c]) or '+nm+'(x, y, z)');};
F.trisurf=a=>triArgs('trisurf',a,false);
F.trimesh=a=>triArgs('trimesh',a,true);
/* polygons stored as columns of xx, yy, zz */
function polys(nm,xx,yy,zz,c,mesh){
  if(![xx,yy,zz].every(num))throw Error(nm+': x, y and z must be real vectors/matrices.');
  if(xx.d.length!==yy.d.length||xx.d.length!==zz.d.length)throw Error(nm+': x, y and z must have the same size.');
  const vec=xx.r===1||xx.c===1,nv=vec?xx.d.length:xx.r,nf=vec?1:xx.c;
  if(nv<3)throw Error(nm+': a polygon needs at least 3 vertices.');
  const X=[],Y=[],Z=[],faces=[];
  for(let k=0;k<nf;k++){const ix=[];for(let i=0;i<nv;i++){const s=vec?i:i*xx.c+k;ix.push(X.length);X.push(xx.d[s]);Y.push(yy.d[s]);Z.push(zz.d[s]);}faces.push(ix);}
  let cols;const sc=c?colorOf(c):null;
  if(sc)cols=faces.map(()=>sc);
  else if(c&&num(c)){const per=c.d.length===nf?c.d.slice():c.d.length===X.length?faces.map(f=>f.reduce((s,q)=>s+c.d[q],0)/f.length):null;
    if(!per)throw Error(nm+': the colour data must have one value per polygon ('+nf+').');cols=mapVals(per);}
  else cols=faces.map((f,k)=>nf>1?mapVals(faces.map(g=>g.reduce((s,q)=>s+Z[q],0)/g.length))[k]:DEF);
  return push(nm,X,Y,Z,faces,cols,mesh,true);}
F.fill3=a=>{const n=a.filter(num),s=a.find(isStr);if(n.length<3)throw Error('fill3: usage fill3(x, y, z [,c])');
  return polys('fill3',n[0],n[1],n[2],n[3]||s||null,false);};
/* patch(x,y,z [,c]) or patch("Faces",F,"Vertices",V [,"FaceColor",c] [,"EdgeColor","none"] [,"FaceVertexCData",d]) */
F.patch=a=>{
  if(a.length&&isStr(a[0])){const o={};for(let i=0;i+1<a.length;i+=2){if(!isStr(a[i]))throw Error('patch: property names must be strings.');o[a[i].str.toLowerCase()]=a[i+1];}
    const Fc=o.faces,V=o.vertices;if(!num(Fc)||!num(V)||V.c!==3)throw Error('patch: "Faces" (nf-by-m) and "Vertices" (nv-by-3) are required.');
    const nv=V.r,faces=[];
    for(let i=0;i<Fc.r;i++){const idx=[];for(let j=0;j<Fc.c;j++){const q=Fc.d[i*Fc.c+j];if(!isFinite(q))continue;if(!(q>=1&&q<=nv)||Math.floor(q)!==q)throw Error('patch: Faces entry '+q+' is outside 1..'+nv+'.');idx.push(q-1);}
      if(idx.length<3)throw Error('patch: face '+(i+1)+' has fewer than 3 vertices.');faces.push(idx);}
    const X=[],Y=[],Z=[];for(let i=0;i<nv;i++){X.push(V.d[i*3]);Y.push(V.d[i*3+1]);Z.push(V.d[i*3+2]);}
    let cols;const fc=o.facecolor,cd=o.facevertexcdata,sc=fc?colorOf(fc):null;
    if(sc)cols=faces.map(()=>sc);
    else if(cd&&num(cd)){const fv=cd.d.length===faces.length?cd.d.slice():cd.d.length===nv?faces.map(f=>f.reduce((s,q)=>s+cd.d[q],0)/f.length):null;if(!fv)throw Error('patch: FaceVertexCData must have one value per face or per vertex.');cols=mapVals(fv);}
    else cols=mapVals(faces.map(f=>f.reduce((s,q)=>s+Z[q],0)/f.length));
    return push('patch',X,Y,Z,faces,cols,false,!(o.edgecolor&&isStr(o.edgecolor)&&/^none$/i.test(o.edgecolor.str))?true:false);}
  const n=a.filter(num),s=a.find(isStr);if(n.length<3)throw Error('patch: usage patch(x, y, z [,c]) or patch("Faces",F,"Vertices",V)');
  return polys('patch',n[0],n[1],n[2],n[3]||s||null,false);};
/* polyline3d(x,y,z [,style]) – a 3D polyline (same drawing as plot3 / param3d) */
F.polyline3d=a=>{const n=a.filter(num);if(n.length<3)throw Error('polyline3d: usage polyline3d(x, y, z [,style])');
  if(n[0].d.length!==n[1].d.length||n[0].d.length!==n[2].d.length)throw Error('polyline3d: x, y and z must have the same number of elements.');
  return F.plot3(a);};
if(window.nlTest){[
 ['x=[0 1 0 1]; y=[0 0 1 1]; z=[0 1 1 0]; clf(); trisurf([1 2 3;2 4 3],x,y,z); disp(gca().children(1).type)','Plot3d'],
 ['x=rand(1,30); y=rand(1,30); clf(); trisurf(x,y,x+y); disp(1)','1'],
 ['x=[0 1 0 1]; y=[0 0 1 1]; try, trisurf([1 2 9],x,y,x); catch, disp(lasterror()); end','outside'],
 ['x=[0 1 0 1]; y=[0 0 1 1]; clf(); trimesh([1 2 3;2 4 3],x,y,[0 1 1 0]); disp(2)','2'],
 ['clf(); fill3([0 1 1 0]\',[0 0 1 1]\',[0 1 1 0]\',"r"); disp(3)','3'],
 ['clf(); patch("Faces",[1 2 3;1 3 4],"Vertices",[0 0 0;1 0 0;1 1 1;0 1 0],"FaceColor","b"); disp(4)','4'],
 ['try, patch("Faces",[1 2 7],"Vertices",[0 0 0;1 0 0;1 1 1]); catch, disp(lasterror()); end','outside'],
 ['t=0:0.2:6; clf(); polyline3d(cos(t),sin(t),t,"r"); disp(size(gca().children))','1'],
].forEach(r=>nlTest('3d-tri',r[0],r[1]));}
addHelp(`cat:3D graphics
trisurf|trisurf(T, x, y, z [,c]) / trisurf(x, y, z)|Surface from triangles: T has one triangle per row (1-based indices). With only x, y, z the points are triangulated with delaunay.|x=rand(1,60); y=rand(1,60); clf(); trisurf(x,y,sin(4*x).*cos(4*y))
trimesh|trimesh(T, x, y, z) / trimesh(x, y, z)|Wireframe of a triangulated surface.|x=rand(1,40); y=rand(1,40); clf(); trimesh(x,y,x.*y)
patch|patch(x, y, z [,c]) / patch("Faces",F,"Vertices",V [,"FaceColor",c])|Polygons: columns of x, y, z, or a face list F (nf-by-m, 1-based) with vertex table V (nv-by-3).|clf(); patch("Faces",[1 2 3 4],"Vertices",[0 0 0;1 0 0;1 1 1;0 1 1],"FaceColor","c")
fill3|fill3(x, y, z [,c])|Filled 3D polygon(s); c is a colour letter, an RGB vector or a value mapped through the colormap.|clf(); fill3([0 1 1 0]',[0 0 1 1]',[0 1 1 0]',"m")
polyline3d|polyline3d(x, y, z [,style])|3D polyline through the points.|t=0:0.1:6; clf(); polyline3d(cos(t),sin(t),t,"r")`);
addDemo('demo_step176_triangles3d.sce',String.raw`// Step 176: triangulated surfaces and polygons
clf();
rand("seed",1); x = rand(1,80); y = rand(1,80); z = sin(4*x).*cos(4*y);
subplot(2,2,1); trisurf(x, y, z); title("trisurf (delaunay)");
subplot(2,2,2); trimesh(x, y, z); title("trimesh");
V = [0 0 0; 1 0 0; 1 1 0; 0 1 0; 0.5 0.5 1];
Fc = [1 2 5 %nan; 2 3 5 %nan; 3 4 5 %nan; 4 1 5 %nan; 1 2 3 4];   // rows padded with %nan: triangles and a quad
subplot(2,2,3); patch("Faces", Fc, "Vertices", V, "FaceVertexCData", [1 2 3 4 0]'); title("patch: pyramid");
subplot(2,2,4); fill3([0 1 1 0]', [0 0 1 1]', [0 1 1 0]', "m"); polyline3d([0 1 1 0 0],[0 0 1 1 0],[0 1 1 0 0],"k"); title("fill3 + polyline3d");
`);
addNews('Step 176 – 3D round 9/20: trisurf, trimesh, patch, fill3, polyline3d','Surfaces from triangles (with automatic Delaunay triangulation of scattered points), face/vertex patches with colour data, filled polygons and 3D polylines. See demo_step176_triangles3d.sce.');
}catch(err){console.error('step176 patch',err);}
})();

