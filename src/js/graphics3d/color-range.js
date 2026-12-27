/* ===== Step 177 (plan step 10/20, 3D round): colour range – caxis/clim, 3D axis modes (axis equal/tight/limits), zlim auto ===== */
(function(){
try{
const num=v=>!!v&&!isStr(v)&&!v.fn&&!v.ct&&!!v.d;
/* caxis([lo hi]) fixes the colour range used for surface colours and the colorbar; caxis("auto") releases it; caxis() returns it */
F.caxis=a=>{const ax=AX();
  if(!a.length){const r=ax.cfix||ax.crange;if(!r)throw Error('caxis: there is no coloured plot in these axes yet.');return M(1,2,[r[0],r[1]]);}
  const v=a[0];
  if(isStr(v)){const m=v.str.toLowerCase();
    if(m==='auto'){ax.cfix=null;Hooks.fig();return null;}
    if(m==='manual'){const r=ax.crange;if(r)ax.cfix=[r[0],r[1]];Hooks.fig();return null;}
    throw Error('caxis: use caxis([lo hi]), caxis("auto") or caxis("manual").');}
  if(!num(v)||v.d.length!==2)throw Error('caxis: the colour range must be a vector [lo hi].');
  if(!(v.d[0]<v.d[1])||!isFinite(v.d[0]+v.d[1]))throw Error('caxis: lo must be smaller than hi.');
  ax.cfix=[v.d[0],v.d[1]];Hooks.fig();return null;};
F.clim=F.caxis;
/* zlim: also zlim("auto") and zlim() (returns the limits) */
const ozl=F.zlim;
F.zlim=a=>{const ax=AX();
  if(!a.length){const z=ax.zl||(window.NL3H&&ax.is3d?[NL3H.bounds(ax)[4],NL3H.bounds(ax)[5]]:null);if(!z)throw Error('zlim: there is no 3D plot in these axes.');return M(1,2,[z[0],z[1]]);}
  if(isStr(a[0])&&a[0].str.toLowerCase()==='auto'){ax.zl=null;Hooks.fig();return null;}
  if(num(a[0])&&a[0].d.length===2&&!(a[0].d[0]<a[0].d[1]))throw Error('zlim: the lower limit must be smaller than the upper limit.');
  return ozl(a);};
/* axis(...) in 3D axes: equal / square / image / vis3d, normal / auto, tight, [xmin xmax ymin ymax zmin zmax] */
const oax=F.axis;
F.axis=a=>{const ax=AX();
  if(!ax.is3d||!a.length)return oax(a);
  const v=a[0];
  if(isStr(v)){const m=v.str.toLowerCase();
    if(['equal','square','image','vis3d'].includes(m)){ax.equal3=true;Hooks.fig();return null;}
    if(m==='normal'||m==='auto'){ax.equal3=false;ax.xl=ax.yl=ax.zl=null;Hooks.fig();return null;}
    if(m==='tight'){if(!window.NL3H)return oax(a);ax.xl=ax.yl=ax.zl=null;const b=NL3H.bounds(ax);ax.xl=[b[0],b[1]];ax.yl=[b[2],b[3]];ax.zl=[b[4],b[5]];Hooks.fig();return null;}
    if(m==='off'){ax.box3=false;Hooks.fig();return null;}
    if(m==='on'){ax.box3=true;Hooks.fig();return null;}
    return oax(a);}
  if(num(v)&&(v.d.length===6||v.d.length===4)){const d=v.d;
    if(!(d[0]<d[1])||!(d[2]<d[3]))throw Error('axis: each minimum must be smaller than its maximum.');
    ax.xl=[d[0],d[1]];ax.yl=[d[2],d[3]];
    if(d.length===6){if(!(d[4]<d[5]))throw Error('axis: each minimum must be smaller than its maximum.');ax.zl=[d[4],d[5]];}
    Hooks.fig();return null;}
  return oax(a);};
if(window.nlTest){[
 ['t=linspace(-2,2,15); clf(); surf(t,t,t\'*t); caxis([-10 10]); disp(caxis())','10'],
 ['t=linspace(-2,2,15); clf(); surf(t,t,t\'*t); caxis([0 1]); caxis("auto"); r=caxis(); disp(r(2))','4'],
 ['try, caxis([5 1]); catch, disp(lasterror()); end','smaller'],
 ['t=linspace(-2,2,15); clf(); surf(t,t,t\'*t); colorbar(); axis("tight"); disp(zlim())','4'],
 ['t=linspace(-2,2,15); clf(); surf(t,t,t\'*t); axis([-1 1 -1 1 0 2]); disp(zlim())','2'],
 ['t=linspace(-2,2,15); clf(); surf(t,t,t\'*t); axis("equal"); zlim([0 3]); zlim("auto"); disp(1)','1'],
 ['clf(); plot(1:3); r=1; axis([0 5 0 5]); disp(r)','1'],
].forEach(r=>nlTest('3d-caxis',r[0],r[1]));}
addHelp(`cat:3D graphics
caxis|caxis([lo hi]) / caxis("auto") / r = caxis()|Fixes the data range mapped to the colormap (surface colours and the colorbar). "auto" releases it. Also available as clim.|t=linspace(-3,3,40); clf(); surf(t,t,t'*t); colorbar(); caxis([-2 2])
zlim|zlim([lo hi]) / zlim("auto") / zlim()|Sets, resets or returns the z limits of the 3D axes.|clf(); surf(peaks(30)); zlim([-4 4])
axis (3D)|axis("equal"|"tight"|"normal"|"off"|"on"|[xmin xmax ymin ymax zmin zmax])|In 3D axes: equal scaling, tight limits, automatic limits, hide/show the box, or explicit limits.|clf(); surf(peaks(30)); axis("tight")`);
addDemo('demo_step177_colorrange.sce',String.raw`// Step 177: colour range and axis modes in 3D
clf();
t = linspace(-3,3,40); Z = t'*t/4;
subplot(2,2,1); surf(t,t,Z); colorbar(); title("auto colour range");
subplot(2,2,2); surf(t,t,Z); colorbar(); caxis([-1 1]); title("caxis([-1 1])");
subplot(2,2,3); surf(t,t,Z); axis("tight"); zlim([0 2]); title("tight + zlim([0 2])");
subplot(2,2,4); surf(t,t,Z); axis([-2 2 -2 2 -3 3]); axis("equal"); title("limits + equal");
`);
addNews('Step 177 – 3D round 10/20: caxis, zlim and 3D axis modes','caxis([lo hi]) / clim fix the colour range of surfaces and the colorbar (caxis("auto") releases it), zlim("auto"), and axis("equal"|"tight"|"normal"|[xmin xmax ymin ymax zmin zmax]) work in 3D axes. caxis recolours surface-type plots; bar/triangle plots keep the colours they were created with. See demo_step177_colorrange.sce.');
}catch(err){console.error('step177 patch',err);}
})();

