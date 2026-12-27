/* ---- Step 30 ---- */
const p2=n=>String(n).padStart(2,'0');
Object.assign(F,{
 getdate:a=>{const d=new Date();const doy=Math.floor((d-new Date(d.getFullYear(),0,0))/864e5);return M(1,10,[d.getFullYear(),d.getMonth()+1,Math.ceil(doy/7),doy,d.getDay()+1,d.getDate(),d.getHours(),d.getMinutes(),d.getSeconds(),d.getMilliseconds()]);},
 clock:()=>{const d=new Date();return M(1,6,[d.getFullYear(),d.getMonth()+1,d.getDate(),d.getHours(),d.getMinutes(),d.getSeconds()+d.getMilliseconds()/1000]);},
 date:()=>{const d=new Date();return STR(d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate()));},
 datestr:()=>{const d=new Date();return STR(d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate())+' '+p2(d.getHours())+':'+p2(d.getMinutes())+':'+p2(d.getSeconds()));},
 now:()=>S(Date.now()/864e5+719529),
 timer:()=>S(performance.now()/1000),
 sleep:a=>{const t=Date.now()+Math.min(num(a[0],'sleep'),2000);while(Date.now()<t){}return null;},
 getos:()=>STR(/Win/.test(navigator.platform)?'Windows':/Mac/.test(navigator.platform)?'Darwin':'Linux'),
 getversion:()=>STR('NumLab Gamma '+VERSION)
});
F.cputime=F.timer;F.version=F.getversion;
