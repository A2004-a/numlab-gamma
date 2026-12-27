/* ===== Step 157 (plan step 1/20, debugging round): audit fixes – four wrong self-test expectations, `catch err, stmt` one-liners, error object fields err.message / err.number / err.line ===== */
try{(function(){
/* self-tests written for an older display format: the engine output is the Scilab-exact one */
const fix={'disp(size(nchoosek(1:5,3)))':'10.    3.','disp(airy(0,5))':'1.0834D-04','disp(airy(0,-5))':'0.350761','disp(airy(1,-3))':'0.3145838'};
(window.NLTests||[]).forEach(t=>{if(fix[t.c]!==undefined)t.e=fix[t.c];});
/* error object: e.message, e.identifier, e.number, e.line, e.func  (e itself still behaves as the message string) */
const EF=['message','identifier','number','line','func','stack'];
F.__ef=a=>{const v=a[0],f=a[1]&&a[1].str,o=v&&v.eo;if(!o)throw Error('Invalid index: "'+f+'" is not a field (not a struct)');
  const x=o[f];if(x===undefined)throw Error('Unknown field: '+f);
  if(f==='message'||f==='identifier'||f==='func')return STR(x);
  if(f==='stack')return STR(Array.isArray(x)?x.join('\n'):String(x));
  return S(x);};
const ev1=evaluate;evaluate=function(s,c){
  if(typeof s==='string'&&s.indexOf('.')>0){
    s=s.replace(/(^|[^\w.%"'])([A-Za-z_]\w*)\.(message|identifier|number|line|func|stack)\b/g,(m,pre,nm,fl)=>{const v=scope.get(nm);return v&&v.eo?pre+'__ef('+nm+',"'+fl+'")':m;});}
  return ev1(s,c);};
const t=(c,e)=>nlTest('debug157',c,e);
t('try, error("boom"); catch e, disp(e.message); end','boom');
t('try, error("boom",12); catch e; disp(e.number); end','12.');
t('try, x=[1 2 3]; y=x(9); catch err, disp(err); end','Index');
t('try, error("a"); catch ee, disp(ee.line>=0); end','T');
t('try, error("x"); catch, disp("plain"); end','plain');
t('try, error("x"); catch e, z=1; disp(z); end','1.');
addHelp(`cat:Error handling (step 157)\ncatch err|try ... catch err, stmt ... end|err holds the message; err.message, err.number, err.line, err.func give details (one-line form allowed).|try, error("boom",7); catch e, disp(e.message), disp(e.number), end`);
addNews('Step 157 – Audit fixes','Four self-tests corrected (airy, nchoosek display). "catch e, statement" on one line now works and e.message / e.number / e.line / e.func read the error details.');
})();}catch(e){console.error('step 157 failed',e);}



