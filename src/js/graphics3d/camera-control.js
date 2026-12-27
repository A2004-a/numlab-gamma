/* ===== Step 178 (plan step 11/20, 3D round): camera control – pan (shift/right/middle drag, two-finger drag), pinch zoom, rotation inertia, camorbit / camzoom / campan / camreset ===== */
(function(){
try{
const num=v=>!!v&&!isStr(v)&&!v.fn&&!v.ct&&!!v.d;
const need=(nm)=>{const ax=AX();if(!ax.is3d)throw Error(nm+': the current axes are not 3D. Draw a 3D plot first (surf, plot3d, ...).');return ax;};
const cl=(z)=>Math.max(0.3,Math.min(8,z));
/* camorbit(dtheta, dphi): rotate the camera around the plot (degrees) */
F.camorbit=a=>{const ax=need('camorbit');if(a.length<2||!num(a[0])||!num(a[1]))throw Error('camorbit: usage camorbit(dtheta, dphi)');
  ax.az=(ax.az==null?-37.5:ax.az)+a[0].d[0];ax.el=Math.max(-90,Math.min(90,(ax.el==null?30:ax.el)+a[1].d[0]));Hooks.fig();return null;};
/* camzoom(f): zoom by the factor f (>1 = closer) */
F.camzoom=a=>{const ax=need('camzoom');if(!a.length||!num(a[0])||!(a[0].d[0]>0))throw Error('camzoom: the zoom factor must be a positive number');
  ax.z3=cl((ax.z3||1)*a[0].d[0]);Hooks.fig();return null;};
/* campan(dx, dy): move the plot on the screen by dx, dy pixels */
F.campan=a=>{const ax=need('campan');if(a.length<2||!num(a[0])||!num(a[1]))throw Error('campan: usage campan(dx, dy) in pixels');
  const p=ax.pan3||[0,0];ax.pan3=[p[0]+a[0].d[0],p[1]+a[1].d[0]];Hooks.fig();return null;};
/* camreset(): default view, no zoom, no pan */
F.camreset=a=>{const ax=need('camreset');ax.az=-37.5;ax.el=30;ax.z3=1;ax.pan3=null;Hooks.fig();return null;};
if(window.nlTest){[
 ['t=linspace(-1,1,9); clf(); surf(t,t,t\'*t); a=gca(); a.rotation_angles=[60 120]; camorbit(0,10); r=a.rotation_angles; disp(r(1))','50'],
 ['t=linspace(-1,1,9); clf(); surf(t,t,t\'*t); camzoom(2); campan(10,-5); camreset(); disp(1)','1'],
 ['clf(); plot(1:3); try, camzoom(2); catch, disp(lasterror()); end','not 3D'],
 ['t=linspace(-1,1,9); clf(); surf(t,t,t\'*t); try, camzoom(-1); catch, disp(lasterror()); end','positive'],
].forEach(r=>nlTest('3d-camera',r[0],r[1]));}
addHelp(`cat:3D graphics
camorbit|camorbit(dtheta, dphi)|Rotates the camera around the 3D plot by dtheta (horizontal) and dphi (vertical) degrees.|clf(); surf(peaks(30)); camorbit(30, 10)
camzoom|camzoom(factor)|Zooms the 3D view; factors above 1 move closer.|clf(); surf(peaks(30)); camzoom(1.5)
campan|campan(dx, dy)|Moves the 3D plot on the screen by dx, dy pixels.|clf(); surf(peaks(30)); campan(40, 0)
camreset|camreset()|Back to the default view: no zoom, no pan.|surf(peaks()); camreset()
mouse (3D)|drag / shift-drag / wheel / pinch|Drag rotates (with a short spin when released), shift-drag, right-drag or middle-drag moves the plot, wheel or two-finger pinch zooms, two-finger drag moves, double-click resets the view.|clf(); surf(peaks(40))`);
addNews('Step 178 – 3D round 11/20: camera control','3D plots can now be moved: shift-drag, right-drag or middle-drag pans; on touch screens a two-finger pinch zooms and two-finger drag pans; rotation keeps spinning briefly after you release; double-click resets. New commands camorbit, camzoom, campan, camreset.');
}catch(err){console.error('step178 patch',err);}
})();


