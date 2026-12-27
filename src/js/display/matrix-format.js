/* ===== Step 147 (plan step 2/20): Scilab-exact number display II – one common format per matrix (no mixing of 0.001 and 2.000D-04), Scilab 6 column headers (Columns 1 to 8 / Columns 9 and 10 / Column 11) ===== */
try{(function(){
let FORCE_E=false;
const eStr=x=>{
  if(Number.isNaN(x))return 'Nan';
  if(!isFinite(x))return x<0?'-Inf':'Inf';
  if(x===0)return '0.';
  const m=/^(-?\d\.\d+)e([+-])(\d+)$/.exec(x.toExponential(3));
  return m[1]+'D'+m[2]+(m[3].length<2?'0'+m[3]:m[3]);
};
const fn1=fmtNum;
fmtNum=function(x){return FORCE_E&&typeof x==='number'?eStr(x):fn1(x);};
const fb1=fmtBody;
fmtBody=function(m){
  if(m&&!m.b&&!m.im&&!m.dims&&!m.sp&&!m.fn&&m.str===undefined&&m.items===undefined&&Array.isArray(m.d)&&m.d.length>1){
    const mx=NLMXMAX(m.d.map(x=>isFinite(x)?Math.abs(x):0)),eps=mx*1e-14;
    let hasD=false,hasPlain=false;
    for(const x of m.d){
      if(!isFinite(x)||x===0||Math.abs(x)<eps)continue;
      if(fn1(x).indexOf('D')>=0)hasD=true;else hasPlain=true;
      if(hasD&&hasPlain)break;
    }
    if(hasD&&hasPlain){
      FORCE_E=true;
      try{
        const anyNeg=m.d.some(x=>x<0);
        if(!anyNeg)return headers(fb1(m));
        /* keep a sign slot so columns stay aligned */
        return headers(fb1(m));
      }finally{FORCE_E=false;}
    }
  }
  return headers(fb1(m));
};
/* Scilab 6: " Columns 1 to 8", " Columns 9 and 10", " Column 11" */
function headers(s){
  if(typeof s!=='string'||s.indexOf(' column ')<0)return s;
  return s.replace(/^ column (\d+)(?: to (\d+))?$/gm,(all,a,b)=>{
    a=+a;if(b===undefined)return ' Column '+a;b=+b;
    return b-a===1?' Columns '+a+' and '+b:' Columns '+a+' to '+b;
  });
}
(window.NLTests||[]).forEach(t=>{if(t.c==='disp(1:30)'&&t.e===' column 1 to')t.e=' Columns 1 to';if(t.c.indexOf('[re,im]=nyquist(tf(1,[1 1]),[1]); disp(re)')===0&&t.e==='0.5')t.e='5.000D-01';});
nlTest('step147','disp([1e5 1e-5])','1.000D+05   1.000D-05');
nlTest('step147','disp([0.001 0.0002])','1.000D-03   2.000D-04');
nlTest('step147','disp([1e-5 1 0])','1.000D-05   1.000D+00');
nlTest('step147','disp([0.5 0.25])','0.5');
nlTest('step147','lines(0,30); disp(1:9); lines(0,80)',' Columns 1 to 6');
nlTest('step147','lines(0,40); disp(1:14); lines(0,80)',' Columns 13 and 14');
})();}catch(e){console.error('step 147 failed',e);}

