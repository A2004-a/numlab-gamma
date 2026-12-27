(function(){
  var chip=document.getElementById('stDev');if(!chip)return;
  var standalone=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
  var persisted=null,usage=null,quota=null;
  if(standalone)document.documentElement.classList.add('is-app');
  function mb(n){return n==null?'?':(n/1048576).toFixed(n<10485760?1:0)+' MB';}
  function refresh(){
    var on=navigator.onLine;
    chip.innerHTML=(on?'● Online':'○ Offline')+(standalone||window.__nlInstalled?' · App':'')+(persisted?' · 🔒 Saved':'');
    chip.style.color=on?'':'#b45309';
  }
  window.__nlRefresh=refresh;
  function probe(){
    var p=[];
    if(navigator.storage&&navigator.storage.persist){
      p.push(navigator.storage.persisted().then(function(v){return v?v:navigator.storage.persist();}).then(function(v){persisted=!!v;}).catch(function(){}));
    }
    if(navigator.storage&&navigator.storage.estimate){
      p.push(navigator.storage.estimate().then(function(e){usage=e.usage;quota=e.quota;}).catch(function(){}));
    }
    return Promise.all(p).then(refresh);
  }
  addEventListener('online',refresh);addEventListener('offline',refresh);
  refresh();probe();
  chip.addEventListener('click',function(){
    probe().then(function(){
      var rows=[
        ['Connection',navigator.onLine?'Online':'Offline (everything still works)'],
        ['Running as',(standalone||window.__nlInstalled)?'Installed app':'Browser tab'],
        ['Workspace storage',persisted===null?'Not supported':persisted?'Protected (browser will not clear it)':'Not protected – back up often'],
        ['Used',usage==null?'Unknown':mb(usage)+(quota?' of '+mb(quota):'')]
      ];
      var h='<table style="border-collapse:collapse;font-size:13px;width:100%">'+rows.map(function(r){return '<tr><td style="padding:4px 10px 4px 0;color:var(--muted)">'+r[0]+'</td><td style="padding:4px 0"><b>'+r[1]+'</b></td></tr>';}).join('')+'</table>'+
        '<p style="font-size:12px;color:var(--muted);margin:10px 0 0">Scripts and files live on this device only. Use <b>Back up</b> to save a copy you can restore anywhere.</p>';
      var btns=[['Close']];
      if(window.__nlDP)btns.unshift(['Install','pri']);
      btns.unshift(['Back up']);
      modal('Device & storage',h,btns,function(b){
        if(b==='Back up'&&typeof fileExport==='function')fileExport();
        if(b==='Install'&&window.__nlDP){window.__nlDP.prompt();}
      });
    });
  });
})();
