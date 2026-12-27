/* ===== Step 212 (round X, step 3/20): 3-D rotations and transforms – rotx/roty/rotz, axang2rotm, eul2rotm, quaternions, slerp, makehgtform ===== */
(function(){
try{
const num=v=>!!v&&!isStr(v)&&!v.fn&&!v.ct&&!!v.d&&!v.im;
const D2R=Math.PI/180,E=1e-12;
const scal=(v,who,nm)=>{if(!num(v)||v.d.length!==1||!isFinite(v.d[0]))throw Error(who+': '+(nm||'the angle')+' must be a finite number.');return v.d[0];};
const R3=(c,s,ax)=>ax==='x'?[1,0,0,0,c,-s,0,s,c]:ax==='y'?[c,0,s,0,1,0,-s,0,c]:[c,-s,0,s,c,0,0,0,1];
const mul=(A,B)=>{const C=new Array(9).fill(0);for(let i=0;i<3;i++)for(let j=0;j<3;j++)for(let k=0;k<3;k++)C[i*3+j]+=A[i*3+k]*B[k*3+j];return C;};
const isRot=R=>{const T=[R[0],R[3],R[6],R[1],R[4],R[7],R[2],R[5],R[8]],P=mul(R,T);let e=0;for(let i=0;i<9;i++)e=Math.max(e,Math.abs(P[i]-(i%4===0?1:0)));
  const det=R[0]*(R[4]*R[8]-R[5]*R[7])-R[1]*(R[3]*R[8]-R[5]*R[6])+R[2]*(R[3]*R[7]-R[4]*R[6]);return e<1e-6&&Math.abs(det-1)<1e-6;};
const mat3=(v,who)=>{if(!num(v)||v.r!==3||v.c!==3||v.d.some(x=>!isFinite(x)))throw Error(who+': the argument must be a finite 3-by-3 rotation matrix.');if(!isRot(v.d))throw Error(who+': the matrix is not a rotation matrix (orthonormal with determinant 1).');return v.d;};
const out3=d=>M(3,3,d);
/* rotx(angle in degrees) ... */
['x','y','z'].forEach(ax=>{F['rot'+ax]=a=>{if(a.length!==1)throw Error('rot'+ax+': usage R = rot'+ax+'(angle_in_degrees)');const t=scal(a[0],'rot'+ax)*D2R;return out3(R3(Math.cos(t),Math.sin(t),ax));};});
/* axis-angle (radians) */
const axang=(ax,t)=>{const n=Math.hypot(ax[0],ax[1],ax[2]);if(!(n>0))throw Error('axang2rotm: the axis must not be the zero vector.');const x=ax[0]/n,y=ax[1]/n,z=ax[2]/n,c=Math.cos(t),s=Math.sin(t),v=1-c;
  return[c+x*x*v,x*y*v-z*s,x*z*v+y*s, y*x*v+z*s,c+y*y*v,y*z*v-x*s, z*x*v-y*s,z*y*v+x*s,c+z*z*v];};
F.axang2rotm=a=>{if(a.length!==1||!num(a[0])||a[0].d.length!==4||a[0].d.some(x=>!isFinite(x)))throw Error('axang2rotm: usage R = axang2rotm([ux uy uz angle]) with the angle in radians');return out3(axang(a[0].d.slice(0,3),a[0].d[3]));};
const rotm2axangD=R=>{
  const tr=R[0]+R[4]+R[8],c=Math.max(-1,Math.min(1,(tr-1)/2));let t=Math.acos(c);
  if(t<1e-9)return[0,0,1,0];
  if(Math.abs(Math.PI-t)<1e-6){const d=[R[0],R[4],R[8]].map(x=>Math.max(0,(x+1)/2)),k=d.indexOf(Math.max(...d));let v=[0,0,0];v[k]=Math.sqrt(d[k]);
    const o=[[1,2],[0,2],[0,1]][k];const big=R[k*3+k===0?0:0];
    if(k===0){v[1]=(R[1]+R[3])/(4*v[0]);v[2]=(R[2]+R[6])/(4*v[0]);}else if(k===1){v[0]=(R[1]+R[3])/(4*v[1]);v[2]=(R[5]+R[7])/(4*v[1]);}else{v[0]=(R[2]+R[6])/(4*v[2]);v[1]=(R[5]+R[7])/(4*v[2]);}
    const n=Math.hypot(...v);return[v[0]/n,v[1]/n,v[2]/n,t];}
  const s=2*Math.sin(t),v=[(R[7]-R[5])/s,(R[2]-R[6])/s,(R[3]-R[1])/s],n=Math.hypot(...v);return[v[0]/n,v[1]/n,v[2]/n,t];};
F.rotm2axang=a=>{if(a.length!==1)throw Error('rotm2axang: usage [ux uy uz angle] = rotm2axang(R)');return M(1,4,rotm2axangD(mat3(a[0],'rotm2axang')));};
/* Euler angles (radians): eul = [a1 a2 a3] for the sequence, default 'ZYX': R = Rz(a1)*Ry(a2)*Rx(a3) */
const seqOf=(a,i,who)=>{if(a.length<=i)return'ZYX';if(!isStr(a[i]))throw Error(who+': the sequence must be a string such as \'ZYX\'.');const s=a[i].str.toUpperCase();if(!['ZYX','XYZ','ZYZ'].includes(s))throw Error(who+': the sequence must be \'ZYX\', \'XYZ\' or \'ZYZ\'.');return s;};
F.eul2rotm=a=>{
  if(!a.length||a.length>2||!num(a[0])||a[0].d.length!==3||a[0].d.some(x=>!isFinite(x)))throw Error('eul2rotm: usage R = eul2rotm([a1 a2 a3] [, \'ZYX\']) with angles in radians');
  const s=seqOf(a,1,'eul2rotm'),e=a[0].d;let R=R3(Math.cos(e[0]),Math.sin(e[0]),s[0].toLowerCase());
  R=mul(R,R3(Math.cos(e[1]),Math.sin(e[1]),s[1].toLowerCase()));R=mul(R,R3(Math.cos(e[2]),Math.sin(e[2]),s[2].toLowerCase()));return out3(R);};
F.rotm2eul=a=>{
  if(!a.length||a.length>2)throw Error('rotm2eul: usage eul = rotm2eul(R [, \'ZYX\'])');
  const R=mat3(a[0],'rotm2eul'),s=seqOf(a,1,'rotm2eul'),at=Math.atan2;let e;
  if(s==='ZYX'){const b=Math.asin(Math.max(-1,Math.min(1,-R[6])));e=Math.abs(R[6])>1-1e-9?[at(-R[1],R[4]),b,0]:[at(R[3],R[0]),b,at(R[7],R[8])];}
  else if(s==='XYZ'){const b=Math.asin(Math.max(-1,Math.min(1,R[2])));e=Math.abs(R[2])>1-1e-9?[at(R[7],R[4]),b,0]:[at(-R[5],R[8]),b,at(-R[1],R[0])];}
  else{const b=Math.acos(Math.max(-1,Math.min(1,R[8])));e=Math.abs(Math.sin(b))<1e-9?[at(R[3],R[0]),b,0]:[at(R[5],R[2]),b,at(R[7],-R[6])];}
  return M(1,3,e);};
/* quaternions [w x y z], one per row */
const quats=(v,who,nm)=>{if(!num(v)||v.c!==4||v.r<1||v.d.some(x=>!isFinite(x)))throw Error(who+': '+(nm||'q')+' must be an N-by-4 matrix of quaternions [w x y z].');return v;};
const row=(Q,i)=>Q.d.slice(i*4,i*4+4);
const qmul=(p,q)=>[p[0]*q[0]-p[1]*q[1]-p[2]*q[2]-p[3]*q[3],p[0]*q[1]+p[1]*q[0]+p[2]*q[3]-p[3]*q[2],p[0]*q[2]-p[1]*q[3]+p[2]*q[0]+p[3]*q[1],p[0]*q[3]+p[1]*q[2]-p[2]*q[1]+p[3]*q[0]];
const qn=q=>{const n=Math.hypot(...q);if(!(n>0))throw Error('quaternion: the zero quaternion cannot be normalised.');return q.map(x=>x/n);};
const each=(Q,f)=>{const o=[];for(let i=0;i<Q.r;i++)o.push(...f(row(Q,i)));return M(Q.r,4,o);};
F.quatnormalize=a=>{if(a.length!==1)throw Error('quatnormalize: usage qn = quatnormalize(q)');return each(quats(a[0],'quatnormalize'),qn);};
F.quatconj=a=>{if(a.length!==1)throw Error('quatconj: usage qc = quatconj(q)');return each(quats(a[0],'quatconj'),q=>[q[0],-q[1],-q[2],-q[3]]);};
F.quatinv=a=>{if(a.length!==1)throw Error('quatinv: usage qi = quatinv(q)');return each(quats(a[0],'quatinv'),q=>{const n=q[0]*q[0]+q[1]*q[1]+q[2]*q[2]+q[3]*q[3];if(!(n>0))throw Error('quatinv: the zero quaternion has no inverse.');return[q[0]/n,-q[1]/n,-q[2]/n,-q[3]/n];});};
F.quatmultiply=a=>{if(a.length!==2)throw Error('quatmultiply: usage q = quatmultiply(p, q)');const P=quats(a[0],'quatmultiply','p'),Q=quats(a[1],'quatmultiply','q');
  if(P.r!==Q.r&&P.r!==1&&Q.r!==1)throw Error('quatmultiply: p and q must have the same number of rows (or one of them a single row).');
  const n=Math.max(P.r,Q.r),o=[];for(let i=0;i<n;i++)o.push(...qmul(row(P,P.r===1?0:i),row(Q,Q.r===1?0:i)));return M(n,4,o);};
F.quat2rotm=a=>{if(a.length!==1)throw Error('quat2rotm: usage R = quat2rotm(q) for one quaternion [w x y z]');const Q=quats(a[0],'quat2rotm');if(Q.r!==1)throw Error('quat2rotm: give one quaternion (a 1-by-4 vector).');
  const[w,x,y,z]=qn(row(Q,0));return out3([1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w), 2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w), 2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]);};
F.rotm2quat=a=>{if(a.length!==1)throw Error('rotm2quat: usage q = rotm2quat(R)');const R=mat3(a[0],'rotm2quat'),tr=R[0]+R[4]+R[8];let q;
  if(tr>0){const s=Math.sqrt(tr+1)*2;q=[s/4,(R[7]-R[5])/s,(R[2]-R[6])/s,(R[3]-R[1])/s];}
  else if(R[0]>R[4]&&R[0]>R[8]){const s=Math.sqrt(1+R[0]-R[4]-R[8])*2;q=[(R[7]-R[5])/s,s/4,(R[1]+R[3])/s,(R[2]+R[6])/s];}
  else if(R[4]>R[8]){const s=Math.sqrt(1+R[4]-R[0]-R[8])*2;q=[(R[2]-R[6])/s,(R[1]+R[3])/s,s/4,(R[5]+R[7])/s];}
  else{const s=Math.sqrt(1+R[8]-R[0]-R[4])*2;q=[(R[3]-R[1])/s,(R[2]+R[6])/s,(R[5]+R[7])/s,s/4];}
  if(q[0]<0)q=q.map(x=>-x);return M(1,4,q);};
F.quatrotate=a=>{if(a.length!==2)throw Error('quatrotate: usage v2 = quatrotate(q, v) with v an N-by-3 matrix');const Q=quats(a[0],'quatrotate');
  if(!num(a[1])||a[1].c!==3||a[1].d.some(x=>!isFinite(x)))throw Error('quatrotate: v must be an N-by-3 matrix of finite numbers.');
  if(Q.r!==1&&Q.r!==a[1].r)throw Error('quatrotate: q must be one quaternion or have as many rows as v.');
  const o=[];for(let i=0;i<a[1].r;i++){const q=qn(row(Q,Q.r===1?0:i)),v=a[1].d.slice(i*3,i*3+3),r=qmul(qmul(q,[0,...v]),[q[0],-q[1],-q[2],-q[3]]);o.push(r[1],r[2],r[3]);}return M(a[1].r,3,o);};
F.slerp=a=>{if(a.length!==3)throw Error('slerp: usage q = slerp(q1, q2, t) with t in [0, 1]');const A=quats(a[0],'slerp','q1'),B=quats(a[1],'slerp','q2');
  if(A.r!==1||B.r!==1)throw Error('slerp: q1 and q2 must be single quaternions (1-by-4).');if(!num(a[2])||a[2].d.some(x=>!(x>=0&&x<=1)))throw Error('slerp: t must be numbers in [0, 1].');
  const p=qn(row(A,0));let q=qn(row(B,0)),d=p[0]*q[0]+p[1]*q[1]+p[2]*q[2]+p[3]*q[3];if(d<0){q=q.map(x=>-x);d=-d;}
  const o=[];a[2].d.forEach(t=>{let r;if(d>0.9995)r=qn(p.map((x,i)=>x+t*(q[i]-x)));else{const th=Math.acos(d),s=Math.sin(th),w1=Math.sin((1-t)*th)/s,w2=Math.sin(t*th)/s;r=p.map((x,i)=>w1*x+w2*q[i]);}o.push(...r);});
  return M(a[2].d.length,4,o);};
/* makehgtform('translate',[x y z], 'scale',s, 'xrotate',t, 'yrotate',t, 'zrotate',t, 'axisrotate',[x y z],t) – 4-by-4, concatenated left to right */
F.makehgtform=a=>{
  const mm=(A,B)=>{const C=new Array(16).fill(0);for(let i=0;i<4;i++)for(let j=0;j<4;j++)for(let k=0;k<4;k++)C[i*4+j]+=A[i*4+k]*B[k*4+j];return C;};
  let T=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];const emb=R=>[R[0],R[1],R[2],0,R[3],R[4],R[5],0,R[6],R[7],R[8],0,0,0,0,1];
  const nums=(i,k,who)=>{const o=[];while(i<a.length&&num(a[i])&&o.length<k){o.push(...a[i].d);i++;if(o.length>=k)break;}if(o.length!==k)throw Error('makehgtform: \''+who+'\' needs '+k+' number'+(k>1?'s':'')+'.');return{v:o,i:i};};
  for(let i=0;i<a.length;){
    if(!isStr(a[i]))throw Error('makehgtform: usage M = makehgtform(\'translate\',[tx ty tz], \'scale\',s, \'xrotate\',t, \'yrotate\',t, \'zrotate\',t, \'axisrotate\',[ax ay az],t)');
    const k=a[i].str.toLowerCase();i++;let Q;
    if(k==='translate'){const r=nums(i,3,k);i=r.i;Q=[1,0,0,r.v[0],0,1,0,r.v[1],0,0,1,r.v[2],0,0,0,1];}
    else if(k==='scale'){const v=[];while(i<a.length&&num(a[i])){v.push(...a[i].d);i++;}
      if(v.length!==1&&v.length!==3)throw Error('makehgtform: \'scale\' needs 1 or 3 numbers.');const s=v.length===1?[v[0],v[0],v[0]]:v;
      Q=[s[0],0,0,0,0,s[1],0,0,0,0,s[2],0,0,0,0,1];}
    else if(k==='xrotate'||k==='yrotate'||k==='zrotate'){const r=nums(i,1,k);i=r.i;Q=emb(R3(Math.cos(r.v[0]),Math.sin(r.v[0]),k[0]));}
    else if(k==='axisrotate'){const r=nums(i,4,k);i=r.i;if(!(Math.hypot(r.v[0],r.v[1],r.v[2])>0))throw Error('makehgtform: the rotation axis must not be zero.');Q=emb(axang(r.v.slice(0,3),r.v[3]));}
    else throw Error('makehgtform: unknown transformation \''+a[i-1].str+'\'; use translate, scale, xrotate, yrotate, zrotate or axisrotate.');
    if(Q.some(x=>!isFinite(x)))throw Error('makehgtform: all values must be finite.');
    T=mm(T,Q);}
  return M(4,4,T);};
['rotx','roty','rotz','axang2rotm','rotm2axang','eul2rotm','rotm2eul','quatmultiply','quat2rotm','rotm2quat','quatrotate','slerp','makehgtform','quatconj','quatinv','quatnormalize'].forEach(n=>{if(window.__cmdSyntax)window.__cmdSyntax.add(n);});
if(window.nlTest){[
 [`R=rotz(90); v=R*[1;0;0]; disp(round(v'*1000)/1000)`,'1.'],
 [`R=rotz(90); v=R*[1;0;0]; disp(abs(v(2)-1)<1e-12)`,'T'],
 [`R=rotx(30)*roty(20)*rotz(40); disp(abs(det(R)-1)<1e-12); disp(norm(R*R'-eye(3))<1e-12)`,'T'],
 [`R=axang2rotm([0 0 1 %pi/2]); disp(norm(R-rotz(90))<1e-12)`,'T'],
 [`aa=rotm2axang(rotx(60)); disp(norm(aa-[1 0 0 %pi/3])<1e-9)`,'T'],
 [`aa=rotm2axang(rotz(180)); disp(abs(aa(4)-%pi)<1e-9); disp(abs(abs(aa(3))-1)<1e-9)`,'T'],
 [`aa=rotm2axang(eye(3)); disp(aa(4))`,'0'],
 [`e=[0.3 -0.4 0.5]; R=eul2rotm(e); e2=rotm2eul(R); disp(norm(e-e2)<1e-9)`,'T'],
 [`e=[0.3 0.4 0.5]; R=eul2rotm(e,"XYZ"); e2=rotm2eul(R,"XYZ"); disp(norm(e-e2)<1e-9)`,'T'],
 [`e=[0.3 0.9 0.5]; R=eul2rotm(e,"ZYZ"); e2=rotm2eul(R,"ZYZ"); disp(norm(e-e2)<1e-9)`,'T'],
 [`disp(norm(eul2rotm([%pi/2 0 0])-rotz(90))<1e-12)`,'T'],
 [`q=rotm2quat(rotz(90)); disp(norm(q-[cos(%pi/4) 0 0 sin(%pi/4)])<1e-12)`,'T'],
 [`R=rotx(25)*roty(-40)*rotz(70); q=rotm2quat(R); disp(norm(quat2rotm(q)-R)<1e-12)`,'T'],
 [`R=rotx(180); q=rotm2quat(R); disp(norm(quat2rotm(q)-R)<1e-12)`,'T'],
 [`R=roty(180); q=rotm2quat(R); disp(norm(quat2rotm(q)-R)<1e-12)`,'T'],
 [`q1=rotm2quat(rotz(30)); q2=rotm2quat(rotz(50)); q=quatmultiply(q1,q2); disp(norm(quat2rotm(q)-rotz(80))<1e-12)`,'T'],
 [`q=rotm2quat(rotz(90)); v=quatrotate(q,[1 0 0;0 1 0]); disp(norm(v-[0 1 0;-1 0 0])<1e-12)`,'T'],
 [`q=[2 0 0 0]; disp(quatnormalize(q)); disp(quatinv([1 1 1 1]))`,'0.25'],
 [`q=slerp(rotm2quat(eye(3)),rotm2quat(rotz(90)),0.5); disp(norm(quat2rotm(q)-rotz(45))<1e-12)`,'T'],
 [`q=slerp([1 0 0 0],[0 0 0 1],[0 0.5 1]); disp(size(q))`,'3.'],
 [`T=makehgtform("translate",[1 2 3]); disp(T(1,4)); disp(T(3,4))`,'3'],
 [`T=makehgtform("translate",[2 0 0],"zrotate",%pi/2); p=T*[1;0;0;1]; disp(norm(p-[2;1;0;1])<1e-12)`,'T'],
 [`T=makehgtform("scale",2); disp(T(2,2)); T=makehgtform("scale",1,2,3); disp(T(3,3))`,'3'],
 [`T=makehgtform("axisrotate",[0 0 1],%pi/2); disp(norm(T(1:3,1:3)-rotz(90))<1e-12)`,'T'],
 [`T=makehgtform(); disp(norm(T-eye(4)))`,'0'],
 [`try, rotz([1 2]); catch, disp(lasterror()); end`,'finite number'],
 [`try, rotz("a"); catch, disp(lasterror()); end`,'finite number'],
 [`try, rotm2eul(ones(3,3)); catch, disp(lasterror()); end`,'not a rotation'],
 [`try, rotm2eul(eye(3),"XXZ"); catch, disp(lasterror()); end`,'sequence'],
 [`try, eul2rotm([1 2]); catch, disp(lasterror()); end`,'usage'],
 [`try, axang2rotm([0 0 0 1]); catch, disp(lasterror()); end`,'zero vector'],
 [`try, quatmultiply([1 0 0],[1 0 0 0]); catch, disp(lasterror()); end`,'N-by-4'],
 [`try, quatnormalize([0 0 0 0]); catch, disp(lasterror()); end`,'zero quaternion'],
 [`try, slerp([1 0 0 0],[1 0 0 0],2); catch, disp(lasterror()); end`,'[0, 1]'],
 [`try, makehgtform("spin",1); catch, disp(lasterror()); end`,'unknown transformation'],
 [`try, makehgtform("translate",[1 2]); catch, disp(lasterror()); end`,'needs 3'],
 [`try, makehgtform("scale",1,2); catch, disp(lasterror()); end`,'1 or 3'],
 [`try, rotz(1,2); catch, disp(lasterror()); end`,'usage'],
 [`try, quatrotate([1 0 0 0],[1 2]); catch, disp(lasterror()); end`,'N-by-3'],
 ].forEach(r=>nlTest('rot-212',r[0],r[1]));}
addHelp(`cat:3D graphics
rotx|R = rotx(angle) (also roty, rotz)|3-by-3 rotation matrix about the x (y, z) axis; the angle is in degrees.|R = rotz(90); R*[1;0;0]
axang2rotm|R = axang2rotm([ux uy uz angle])|Rotation matrix for a rotation of angle (radians) about the axis (ux,uy,uz).|R = axang2rotm([0 0 1 %pi/2])
rotm2axang|[ux uy uz angle] = rotm2axang(R)|Axis and angle (radians) of a rotation matrix.|rotm2axang(rotx(60))
eul2rotm|R = eul2rotm([a1 a2 a3] [, seq])|Rotation matrix from Euler angles (radians); seq is 'ZYX' (default), 'XYZ' or 'ZYZ'; R = R1(a1)*R2(a2)*R3(a3).|eul2rotm([%pi/2 0 0])
rotm2eul|eul = rotm2eul(R [, seq])|Euler angles of a rotation matrix for the sequence seq.|rotm2eul(rotz(90))
rotm2quat|q = rotm2quat(R)|Unit quaternion [w x y z] of a rotation matrix.|rotm2quat(rotz(90))
quat2rotm|R = quat2rotm(q)|Rotation matrix of the quaternion q = [w x y z].|quat2rotm([1 0 0 0])
quatmultiply|q = quatmultiply(p, q)|Hamilton product of quaternions (rows of N-by-4 matrices; one row is repeated).|quatmultiply([0 1 0 0],[0 0 1 0])
quatconj|qc = quatconj(q)|Conjugate of the quaternions (rows).|quatconj([1 2 3 4])
quatinv|qi = quatinv(q)|Inverse of the quaternions (rows).|quatinv([1 1 1 1])
quatnormalize|qn = quatnormalize(q)|Normalises each quaternion (row) to length 1.|quatnormalize([2 0 0 0])
quatrotate|v2 = quatrotate(q, v)|Rotates the rows of the N-by-3 matrix v with the quaternion q.|quatrotate(rotm2quat(rotz(90)), [1 0 0])
slerp|q = slerp(q1, q2, t)|Spherical linear interpolation between two quaternions for t in [0, 1] (t can be a vector).|slerp([1 0 0 0],[0 0 0 1],0.5)
makehgtform|M = makehgtform('translate',[x y z], 'scale',s, 'xrotate',t, 'yrotate',t, 'zrotate',t, 'axisrotate',[x y z],t)|4-by-4 transformation matrix; the transformations are concatenated from left to right (the last one is applied first). Angles in radians.|T = makehgtform('translate',[1 0 0],'zrotate',%pi/4)
`);
addDemo('demo_step212_rotations.sce',String.raw`// Step 212: rotate a 3-D curve with matrices, Euler angles and quaternions
clf();
t = linspace(0, 2*%pi, 200)';
P = [cos(t), 0.5*sin(t), 0.2*t];            // N-by-3 points
R = eul2rotm([%pi/6 %pi/8 0]);             // ZYX Euler angles
Q = (R * P')';
param3d(P(:,1), P(:,2), P(:,3));
plot3(Q(:,1), Q(:,2), Q(:,3), "r");
// the same rotation with a quaternion
q = rotm2quat(R);
Q2 = quatrotate(q, P);
disp(norm(Q - Q2) < 1e-12);
// interpolate between two orientations
for s = [0 0.25 0.5 0.75 1]
  qs = slerp(rotm2quat(eye(3)), q, s);
  Rs = quat2rotm(qs);
  V = (Rs * [1;0;0]);
  plot3([0 V(1)], [0 V(2)], [0 V(3)], "g");
end
`);
addNews('Step 212 – round X 3/20: rotations and transforms','New rotx/roty/rotz (degrees), axang2rotm/rotm2axang, eul2rotm/rotm2eul, quaternion functions (rotm2quat, quat2rotm, quatmultiply, quatconj, quatinv, quatnormalize, quatrotate, slerp) and makehgtform for 4x4 transforms. See demo_step212_rotations.sce.');
}catch(err){console.error('step212 rotations',err);}
})();


