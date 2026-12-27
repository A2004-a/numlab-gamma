/* ===== Step 132 (plan step 2/20): complex matrix display ===== */
try{(function(){
/* Step 2: complex matrix display – real and imaginary parts aligned on the decimal point, unit imaginary as "i" */
const fbC=fmtBody;
fmtBody=function(m){
  if(!m||!m.im||m.d.length<2||m.str!==undefined||m.sp||!Array.isArray(m.d))return fbC(m);
  const mx=Math.max(nlAbsMax(m.d.filter(isFinite),0),nlAbsMax(m.im.filter(isFinite),0)),eps=mx*1e-14,cl=x=>(x!==0&&Math.abs(x)<eps)?0:x;
  const padR=a=>{const w=NLMXMAX(a.map(x=>x.length));return a.map(x=>x.padStart(w));},re=padR(m.d.map(x=>fmtNum(cl(x)))),ng=m.im.map(y=>cl(y)<0||Object.is(cl(y),-0)&&false),
        im=padR(m.im.map(y=>{const a=Math.abs(cl(y));return a===1?'1.':fmtNum(a);}));
  const lines=[];
  for(let i=0;i<m.r;i++){const row=[];for(let j=0;j<m.c;j++){const k=i*m.c+j;row.push(re[k]+(m.im[k]<0?' - ':' + ')+im[k]+'i');}lines.push('   '+row.join('   '));}
  return lines.join('\n');
};
addNews('Step 2 – complex display','Complex matrices now align real and imaginary parts on the decimal point.');

})();}catch(e){console.error('patch failed',e);}
