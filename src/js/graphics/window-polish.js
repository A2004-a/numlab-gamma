/* ===== Step 167: graphics polish – maximize, pinch-zoom, zlabel, 3D reset, smoother 3D drag ===== */
(function(){
  try{
    const head=document.getElementById('gfxHead'),close=document.getElementById('gfxClose'),gfx=document.getElementById('gfx'),cv=document.getElementById('cv');
    if(!head||!gfx||!cv)return;
    /* maximize / restore */
    const mb=document.createElement('button');mb.id='gfxMax';mb.textContent='⛶';mb.title='Maximize / restore';
    head.insertBefore(mb,close);
    mb.addEventListener('click',e=>{e.stopPropagation();gfx.classList.toggle('gmax');mb.textContent=gfx.classList.contains('gmax')?'❐':'⛶';setTimeout(()=>{try{drawFig();}catch(_){}} ,30);});
    mb.addEventListener('pointerdown',e=>e.stopPropagation());
    /* 3D reset also restores the default camera */
    const rs=document.getElementById('gfxReset');
    if(rs)rs.addEventListener('click',()=>{fig.axs.forEach(a=>{if(a){a.az=null;a.el=null;a.z3=1;}});drawSoon();});
    /* low-detail 3D while a finger/mouse is dragging */
    cv.addEventListener('pointerdown',()=>{window.__fast3=true;},true);
    const done=()=>{if(window.__fast3){window.__fast3=false;drawSoon();}};
    cv.addEventListener('pointerup',done,true);cv.addEventListener('pointercancel',done,true);
    /* two-finger pinch -> synthetic wheel events (works for 2-D zoom and 3-D zoom) */
    let pinch=null;const dist=t=>Math.hypot(t[0].clientX-t[1].clientX,t[0].clientY-t[1].clientY);
    cv.addEventListener('touchstart',e=>{if(e.touches.length===2){pinch={d:dist(e.touches),acc:0};}},{passive:true});
    cv.addEventListener('touchmove',e=>{
      if(!pinch||e.touches.length!==2)return;e.preventDefault();
      const d=dist(e.touches);pinch.acc+=Math.log(d/pinch.d);pinch.d=d;
      const cx=(e.touches[0].clientX+e.touches[1].clientX)/2,cy=(e.touches[0].clientY+e.touches[1].clientY)/2;
      while(Math.abs(pinch.acc)>0.15){const up=pinch.acc>0;pinch.acc+=up?-0.15:0.15;
        cv.dispatchEvent(new WheelEvent('wheel',{deltaY:up?-100:100,clientX:cx,clientY:cy,cancelable:true,bubbles:true}));}
    },{passive:false});
    cv.addEventListener('touchend',e=>{if(e.touches.length<2)pinch=null;},{passive:true});
    cv.addEventListener('pointermove',e=>{if(pinch)e.stopImmediatePropagation();},true);
    /* Scilab compatibility: drawlater is a no-op (drawing is already batched), plot3d1/fplot3d1 map to the surface plots */
    if(!F.drawlater)F.drawlater=()=>null;
    if(!F.plot3d1&&F.plot3d)F.plot3d1=F.plot3d;
    if(typeof FNARG!=='undefined')['fplot2d','fplot3d','fplot3d1'].forEach(n=>FNARG.add(n)); // a bare function name is passed, not called
    /* colormap(jetcolormap(32)) / colormap(N-by-3 matrix); shading / errbar compatibility */
    if(typeof CMAPS!=='undefined'&&typeof setCmap==='function'){
      const cm0=F.colormap;
      F.colormap=a=>{const v=a[0];
        if(a.length&&(v==null||(v.ct==null&&!isStr(v)&&v.d&&v.c!==3)))return null; // jetcolormap() already applied
        if(a.length&&!isStr(v)&&v&&v.d&&v.c===3&&v.r>=2){const r=v.r,mx=NLMXMAX(v.d)>1?1:255,st=[];
          for(let k=0;k<5;k++){const i=Math.round(k*(r-1)/4);st.push([0,1,2].map(j=>Math.round(v.d[i*3+j]*mx)));}
          CMAPS.custom=st;setCmap('custom');return null;}
        return cm0(a);};
    }
    if(!F.shading)F.shading=()=>null;
    if(window.__cmdSyntax)['shading','colormap'].forEach(x=>window.__cmdSyntax.add(x)); // allow: shading interp / colormap jet
    if(!F.errbar&&F.errorbar)F.errbar=a=>{const x=a[0],y=a[1],em=a[2],ep=a[3]||a[2];const e=M(x.r,x.c,x.d.map((_,i)=>(em.d[i%em.d.length]+ep.d[i%ep.d.length])/2));return F.errorbar([x,y,e]);};
    /* fplot3d(xr, yr, f): Scilab calls f one point at a time, so f may use plain * and ^ */
    if(typeof callFn==='function'&&typeof S==='function'&&typeof M==='function'){
      F.fplot3d=a=>{const x=a[0],y=a[1],f=a[2];
        if(!x||!y||!f||isStr(f)&&false)throw Error('fplot3d: usage fplot3d(xr, yr, f)');
        const nx=x.d.length,ny=y.d.length,d=new Array(nx*ny);
        for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){const r=callFn(f,[S(x.d[i]),S(y.d[j])]);if(!r||!r.d||!r.d.length)throw Error('fplot3d: function must return a number');d[i*ny+j]=r.d[0];}
        return F.plot3d([x,y,M(nx,ny,d)]);};
      F.fplot3d1=F.fplot3d;
    }
    /* xtitle(title, xlabel, ylabel, zlabel) */
    const xt=F.xtitle;
    F.xtitle=a=>{const r=xt(a);if(a[3]){AX().zlabel=toS(a[3]);Hooks.fig();}return r;};
  }catch(err){console.error('step167 patch',err);}
})();

