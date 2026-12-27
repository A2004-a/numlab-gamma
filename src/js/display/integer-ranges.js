/* ===== Step 153 (plan step 2/20): Scilab-exact display III – integer ranges keep their type (int8(1):int8(3), for k=int8(1):int8(3)), wide complex and string matrices wrap into " Columns a to b" blocks ===== */
try{(function(){
const LW=()=>F.lines([]).d[1];
const hdr=(a,b)=>b-a===1?' Columns '+a+' and '+b:b===a?' Column '+a:' Columns '+a+' to '+b;
function wrapLines(lines,starts,n){
  /* lines: row strings; starts: character offset of each column (length n+1) */
  const total=starts[n],out=[];
  let a=0;
  while(a<n){
    let b=a+1;
    while(b<n&&starts[b+1]-starts[a]<=LW())b++;
    out.push(hdr(a+1,b)+'\n\n'+lines.map(l=>l.slice(starts[a],starts[b])).join('\n'));
    a=b;
  }
  return out.join('\n\n');
}
const fb2=fmtBody;
fmtBody=function(m){
  const s=fb2(m);
  if(!m||!m.im||m.c<2||m.dims||typeof s!=='string'||s.indexOf(' Column')>=0)return s;
  const lines=s.split('\n');
  if(lines.length!==m.r)return s;
  const L=lines[0].length;
  if(L<=LW()||lines.some(l=>l.length!==L))return s;
  const cw=L/m.c;if(!Number.isInteger(cw))return s;
  const starts=[];for(let j=0;j<=m.c;j++)starts.push(j*cw);
  return wrapLines(lines,starts,m.c);
};
const isSM=v=>v&&v.ct==='cell'&&v.sm&&v.c>=2&&Array.isArray(v.items);
function smStarts(v){
  const w=[];
  for(let j=0;j<v.c;j++){let mx=0;for(let i=0;i<v.r;i++){const it=v.items[i*v.c+j];mx=Math.max(mx,(it&&it.str!==undefined?it.str.length:0)+2);}w.push(mx);}
  const st=[0];for(let j=0;j<v.c;j++)st.push(st[j]+2+w[j]);
  return st;
}
function wrapSM(body,v){
  const lines=body.split('\n');while(lines.length&&lines[lines.length-1]==='')lines.pop();
  if(lines.length!==v.r||!lines.some(l=>l.length>LW()))return body;
  const st=smStarts(v);
  return wrapLines(lines,st,v.c);
}
const fv2=fmtVal,ds2=dispStr;
fmtVal=function(name,v){
  const s=fv2(name,v);
  if(!isSM(v))return s;
  const k=s.indexOf('\n\n');if(k<0)return s;
  const tail=s.endsWith('\n')?'\n':'';
  return s.slice(0,k+2)+wrapSM(s.slice(k+2,s.length-tail.length),v)+tail;
};
dispStr=function(v){
  const s=ds2(v);
  return isSM(v)&&typeof s==='string'?wrapSM(s,v):s;
};
const t=(c,x)=>nlTest('step153',c,x);
t('x=int8(1):int8(3); disp(typeof(x))','int8');
t('x=uint8(250):uint8(255); disp(x(6))','255');
t('x=int32(1):2:int32(7); disp(typeof(x))','int32');
t('for k=int8(1):int8(2), s=typeof(k); end; disp(s)','int8');
t('x=int16(5):-2:int16(-5); disp(x(6))','-5');
t('x=1:3; disp(typeof(x))','constant');
t('disp((1:15)*(1+%i))',' Columns 1 to');
t('x=string(1:40); disp(x)',' Columns 1 to');
t('x=string(1:5); disp(x)','"5"');
t('disp((1:3)*(1+%i))','3. + 3.i');
addNews('Step 153 – Display III','int8(1):int8(3) and for-loops over integer ranges keep the integer type; complex and string matrices wider than the console now wrap into  Columns 1 to n  blocks like real matrices.');
})();}catch(e){console.error('step 153 failed',e);}

