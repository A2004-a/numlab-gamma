/* ===== Step 118 (plan step 1/20): core language fixes – [] concatenation, A.' , ** , one-line if/for/while, functions read caller variables ===== */
(function(){
/* 1. empty 0x0 operands vanish in [ ] (a=[]; a=[a x]) */
const emp=x=>!!x&&typeof x==='object'&&x.str===undefined&&!x.fn&&x.items===undefined&&!x.dims&&!x.sp&&Array.isArray(x.d)&&x.r===0&&x.c===0&&x.d.length===0;
const hcA=hcat,vcA=vcat;
hcat=function(l){if(l.length>1&&l.some(emp)){const k=l.filter(x=>!emp(x));if(!k.length)return l[0];return k.length===1?k[0]:hcA(k);}return hcA(l);};
vcat=function(l){if(l.length>1&&l.some(emp)){const k=l.filter(x=>!emp(x));if(!k.length)return l[0];return k.length===1?k[0]:vcA(k);}return vcA(l);};
/* 2. one-line control flow:  for i=1:3 disp(i); end   while k<3 k=k+1; end   if a>1 disp(a), end */
const KW=/^(if|while|for|elseif)(?![A-Za-z_0-9])/;
const idAt=(s,j)=>/^[A-Za-z_%][A-Za-z_0-9]*/.exec(s.slice(j));
function splitHead(s,kw){
  let i=kw.length,depth=0,prev=false;const n=s.length;
  while(i<n){const ch=s[i];
    if(ch==='"'||(ch==="'"&&!prev)){let j=i+1;for(;;){if(j>=n)return -1;if(s[j]===ch){if(s[j+1]===ch){j+=2;continue;}break;}j++;}i=j+1;prev=true;continue;}
    if(ch==='('||ch==='['||ch==='{'){depth++;i++;prev=false;continue;}
    if(ch===')'||ch===']'||ch==='}'){depth--;i++;prev=true;continue;}
    if(/\s/.test(ch)){let j=i;while(j<n&&/\s/.test(s[j]))j++;
      if(depth===0&&prev&&j<n){const m=idAt(s,j);if(m){if(m[0]==='then'||m[0]==='do')return -1;return j;}}
      i=j;continue;}
    if(/[A-Za-z_%]/.test(ch)){i+=idAt(s,i)[0].length;prev=true;continue;}
    if(/[0-9]/.test(ch)||(ch==='.'&&/[0-9]/.test(s[i+1]||''))){const m=/^(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?/.exec(s.slice(i));i+=m[0].length;prev=true;continue;}
    if(ch==="'"){i++;prev=true;continue;}
    i++;prev=false;}
  return -1;
}
const pp0=preprocess;
preprocess=function(text){
  const st=pp0(text);const out=[];
  for(const q of st){
    let cur=q;
    for(let g=0;g<6;g++){
      const m=KW.exec(cur.text);if(!m)break;
      const j=splitHead(cur.text,m[1]);if(j<0)break;
      out.push({text:cur.text.slice(0,j).trim(),sup:false,ln:cur.ln});
      cur={text:cur.text.slice(j).trim(),sup:cur.sup,ln:cur.ln};
    }
    out.push(cur);
  }
  return out;
};
addNews('Step 118 – Core language fixes','a=[]; a=[a x] now works; A.\' (plain transpose) and ** (power) are accepted; one-line  for i=1:3 disp(i); end  /  while ... end  /  if c disp(1), end  work; functions can read variables of the caller like in Scilab.');
nlTest('step118','a=[]; for i=1:3, a=[a i]; end; disp(a)','1.   2.   3.');
nlTest('step118','b=[]; b=[b;1]; b=[b;2]; disp(b\')','1.   2.');
nlTest('step118','A=[1 2;3 4]; disp(A.\')','1.   3.');
nlTest('step118','disp(2**3)','8');
nlTest('step118','for i=1:3 disp(i); end','3.');
nlTest('step118','k=0; while k<3 k=k+1; end; disp(k)','3.');
nlTest('step118','if 1==1 disp("yes"), end','yes');
nlTest('step118','clear q118; q118=10; function r=h118(), r=q118+1; endfunction; disp(h118())','11.');
nlTest('step118','q119=5; function r=h119(), q119=q119+1; r=q119; endfunction; y119=h119(); disp(q119)','5.');
})();


