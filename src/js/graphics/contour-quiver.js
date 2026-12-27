/* ---- Step 28 ---- */
function contourSegs(Z,r,c,lv){const S=[],at=(i,j)=>Z[i*c+j];
 for(let i=0;i<r-1;i++)for(let j=0;j<c-1;j++){const v=[at(i,j),at(i,j+1),at(i+1,j+1),at(i+1,j)],P=[[j,i],[j+1,i],[j+1,i+1],[j,i+1]],pts=[];
  for(let k=0;k<4;k++){const a=v[k],b=v[(k+1)%4];if((a<lv)!==(b<lv)){const t=(lv-a)/(b-a);pts.push([P[k][0]+(P[(k+1)%4][0]-P[k][0])*t,P[k][1]+(P[(k+1)%4][1]-P[k][1])*t]);}}
  if(pts.length===2)S.push(pts);else if(pts.length===4){S.push([pts[0],pts[1]]);S.push([pts[2],pts[3]]);}}return S;}
function gridArgs(a,nm){const n=a.filter(v=>!isStr(v));let X,Y,Z,rest;if(n.length>=3){X=n[0];Y=n[1];Z=n[2];rest=n[3];}else{Z=n[0];rest=n[1];}if(!Z||Z.r<2||Z.c<2)throw Error(nm+': a matrix with at least 2x2 elements is required');
 const mat=X&&Y&&Y.r===Z.r&&Y.c===Z.c,
  xs=j=>{if(!X)return j+1;const f=Math.floor(j);if(f===j)return X.d[j];const l=Math.min(f+1,Z.c-1),a=X.d[f],b=X.d[l];return a+(b-a)*(j-f);},
  ys=i=>{if(!Y)return i+1;const f=Math.floor(i);if(f===i)return mat?Y.d[i*Z.c]:Y.d[i];const l=Math.min(f+1,Z.r-1),a=mat?Y.d[f*Z.c]:Y.d[f],b=mat?Y.d[l*Z.c]:Y.d[l];return a+(b-a)*(i-f);};return{Z:Z,xs:xs,ys:ys,rest:rest};}
Object.assign(F,{
 contour:a=>{const g=gridArgs(a,'contour'),Z=g.Z,fin=Z.d.filter(isFinite),lo=NLMXMIN(fin),hi=NLMXMAX(fin);let L;
  if(g.rest&&g.rest.d.length>1)L=g.rest.d;else{const n=g.rest?g.rest.d[0]:8;L=Array.from({length:n},(_,k)=>lo+(hi-lo)*(k+1)/(n+1));}
  L.forEach((lv,k)=>{const col=PALETTE[k%PALETTE.length],X=[],Y=[];contourSegs(Z.d,Z.r,Z.c,lv).forEach(sg=>{if(X.length){X.push(NaN);Y.push(NaN);}sg.forEach(p=>{X.push(g.xs(p[0]));Y.push(g.ys(p[1]));});});if(X.length)AX().series.push({x:X,y:Y,kind:'line',style:{color:col,marker:null,line:'-'}});});Hooks.fig();return null;},
 mesh:a=>{const g=gridArgs(a,'mesh'),Z=g.Z,fin=Z.d.filter(isFinite),zl=NLMXMIN(fin),zh=NLMXMAX(fin),xs=[...Array(Z.c).keys()].map(g.xs),ys=[...Array(Z.r).keys()].map(g.ys),
  xr=(NLMXMAX(xs)-NLMXMIN(xs))||1,yr=(NLMXMAX(ys)-NLMXMIN(ys))||1,zr=(zh-zl)||1,ca=Math.cos(Math.PI/6),sa=Math.sin(Math.PI/6);
  const P=(i,j)=>{const u=(xs[j]-xs[0])/xr,v=(ys[i]-ys[0])/yr,w=(Z.d[i*Z.c+j]-zl)/zr;return[u*ca-v*ca,u*sa+v*sa+w*0.9];};
  const line=(pp,k)=>AX().series.push({x:pp.map(p=>p[0]),y:pp.map(p=>p[1]),kind:'line',style:{color:PALETTE[0],marker:null,line:'-'}});
  for(let i=0;i<Z.r;i++)line(Array.from({length:Z.c},(_,j)=>P(i,j)));for(let j=0;j<Z.c;j++)line(Array.from({length:Z.r},(_,i)=>P(i,j)));
  const ax=AX();ax.equal=true;ax.legend=null;Hooks.fig();return null;}
});
F.surf=F.mesh;F.plot3d=F.mesh;F.contourf=F.contour;
