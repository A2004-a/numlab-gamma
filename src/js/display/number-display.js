/* ===== Step 119 (plan step 2/20): Scilab-exact number display – D-notation exponents, wide matrices wrap in column blocks, lines(0,w) ===== */
(function(){
let LINEW=80;
const fn0=fmtNum;
fmtNum=function(x){
  const s=fn0(x);
  const m=/^(-?\d)(?:\.(\d+))?e([+-])(\d+)$/.exec(s);
  if(!m)return s;
  let dec=(m[2]||'').replace(/0+$/,'');while(dec.length<3)dec+='0';
  return m[1]+'.'+dec+'D'+m[3]+(m[4].length<2?'0'+m[4]:m[4]);
};
const fb0=fmtBody;
fmtBody=function(m){
  const s=fb0(m);
  if(!m||m.c<2||m.dims||m.im||m.str!==undefined||m.items!==undefined||m.sp||m.fn||!Array.isArray(m.d))return s;
  const lines=s.split('\n');
  if(lines.length!==m.r)return s;
  const L=lines[0].length;
  if(L<=LINEW||lines.some(l=>l.length!==L))return s;
  const cw=L/m.c;if(!Number.isInteger(cw))return s;
  const per=Math.max(1,Math.floor(LINEW/cw)),out=[];
  for(let a=0;a<m.c;a+=per){
    const b=Math.min(m.c,a+per);
    const head=' column '+(a+1)+(b-a>1?' to '+b:'');
    out.push(head+'\n\n'+lines.map(l=>l.slice(a*cw,b*cw)).join('\n'));
  }
  return out.join('\n\n');
};
F.lines=a=>{if(!a.length)return M(1,2,[0,LINEW]);if(a.length>=2&&!isStr(a[1])&&a[1].d.length)LINEW=Math.max(20,Math.round(a[1].d[0]));return null;};
addNews('Step 119 – Scilab-exact display','Small/huge numbers print as 1.000D-05 and 1.000D+10; matrices wider than 80 characters are split into  column 1 to 12  blocks; lines(0,w) changes the width.');
nlTest('step119','disp(1e-5)','1.000D-05');
nlTest('step119','disp(1e10)','1.000D+10');
nlTest('step119','disp(1:30)',' column 1 to');
nlTest('step119','lines(0,200); disp(1:30); lines(0,80)','29.   30.');
})();


