/* ---- Step 40 ---- */
let diaryName=null,diaryBuf='';
const _wr40=wr;wr=function(t,c){_wr40(t,c);if(diaryName&&t)diaryBuf+=t;};
function diaryStop(){if(!diaryName){$('#stState').textContent="No diary is running: diary('log.txt') starts one";return;}files[diaryName]=diaryBuf;saveFS();renderFiles();const n=diaryName;diaryName=null;diaryBuf='';Hooks.emit('diary: log saved to '+n,'info');}
Object.assign(F,{
 diary:a=>{if(!a.length)throw Error("diary: diary('file.txt') starts logging, diary(0) stops");
  if(!isStr(a[0])){diaryStop();return null;}const n=a[0].str;if(diaryName)diaryStop();diaryName=n;diaryBuf='';Hooks.emit('diary: logging to '+n+' (stop with diary(0))','info');return null;},
 tohome:()=>{Hooks.clc();return null;},
 lines:()=>null,
 halt:()=>null,
 mode:()=>S(0),
 beep:()=>null,
 clearglobal:()=>null
});
MENUS.Edit.push('-',['Stop diary (save log)','',diaryStop]);
