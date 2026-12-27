import {spawn} from 'node:child_process';
import fs from 'node:fs';import os from 'node:os';import path from 'node:path';
// Drives an installed Chromium browser (Chrome, Brave, Edge or Chromium) without a window, for the browser tests.
const NAMES = ['Google Chrome', 'Brave Browser', 'Microsoft Edge', 'Chromium'];
export const BROWSER = process.env.NUMLAB_BROWSER || [...NAMES.map(n => `/Applications/${n}.app/Contents/MacOS/${n}`), '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/microsoft-edge'].find(f => fs.existsSync(f));
export async function launch(url,{w=1400,h=900}={}){
  if(!BROWSER)throw Error('No Chromium browser found. Set NUMLAB_BROWSER to its path.');
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'nlg-'));
  const p=spawn(BROWSER,['--headless=new','--mute-audio','--remote-debugging-port=0','--user-data-dir='+dir,'--no-first-run','--no-default-browser-check',`--window-size=${w},${h}`,'about:blank'],{stdio:['ignore','ignore','pipe']});
  const ws=await new Promise((res,rej)=>{let b='';p.stderr.on('data',d=>{b+=d;const m=b.match(/ws:\/\/\S+/);if(m)res(m[0]);});setTimeout(()=>rej(Error('no devtools '+b)),20000);});
  const port=new URL(ws).port;
let t;for(let k=0;k<50&&!t;k++){t=(await(await fetch(`http://127.0.0.1:${port}/json`)).json()).find(x=>x.type==='page');if(!t)await new Promise(r=>setTimeout(r,100));}
  const s=new WebSocket(t.webSocketDebuggerUrl);await new Promise(r=>s.onopen=r);
  const api={pick:[]}; // pick: files given to the next file dialog, after files() has been called
  /** Real file dialogs are answered with api.pick, and downloads land in the folder. */
  api.files=async folder=>{await send('Page.setInterceptFileChooserDialog',{enabled:true});await send('Browser.setDownloadBehavior',{behavior:'allow',downloadPath:folder});};
  let id=0;const pend=new Map(),logs=[];
  s.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){pend.get(m.id)?.(m);pend.delete(m.id);}
    else if(m.method==='Runtime.consoleAPICalled')logs.push(m.params.type+': '+m.params.args.map(a=>a.value??a.description).join(' '));
    else if(m.method==='Runtime.exceptionThrown')logs.push('EXC: '+(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text));
    else if(m.method==='Page.fileChooserOpened')send('DOM.setFileInputFiles',{files:api.pick,backendNodeId:m.params.backendNodeId});
    else if(m.method==='Page.javascriptDialogOpening')send('Page.handleJavaScriptDialog',{accept:true});};
  const send=(method,params={})=>new Promise(r=>{const i=++id;pend.set(i,r);s.send(JSON.stringify({id:i,method,params}));});
  await send('Runtime.enable');await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:1,mobile:false});
  const go=async u=>{const l=new Promise(r=>{const f=s.onmessage;s.onmessage=e=>{f(e);if(JSON.parse(e.data).method==='Page.loadEventFired'){s.onmessage=f;r();}};});await send('Page.navigate',{url:u});await l;};
  if(url)await go(url);
  Object.assign(api,{send,logs,go,ev:async x=>{const r=await send('Runtime.evaluate',{expression:x,awaitPromise:true,returnByValue:true});if(r.result?.exceptionDetails)throw Error(r.result.exceptionDetails.exception?.description||'eval');return r.result?.result?.value;},
   shot:async f=>{const r=await send('Page.captureScreenshot',{format:'png'});fs.writeFileSync(f,Buffer.from(r.result.data,'base64'));},
   close:()=>{try{s.close();}catch{}p.kill();setTimeout(()=>fs.rmSync(dir,{recursive:true,force:true}),300);}});
  return api;
}
