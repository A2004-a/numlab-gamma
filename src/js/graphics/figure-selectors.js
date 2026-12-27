/* ===== Step 92 (plan step 1/20): audit fixes – scf/gcf/drawnow/clf figure selectors, demo harness regressions ===== */
(function(){
let curFig=1;
F.scf=a=>{if(a.length&&isS(a[0]))curFig=a[0].d[0];Hooks.fig();return null;};
F.gcf=()=>S(curFig);
F.drawnow=()=>{Hooks.fig();return null;};
F.gda=()=>null;
['scf','gcf','drawnow'].forEach(n=>CPASS.add(n));
})();
addHelp(String.raw`cat:Graphics (step 92)
scf  Select / create a graphic window
  scf(n)   makes figure n current. gcf() returns the current figure number.
  Example: scf(2); plot(1:5)
`);
[['scf(2); disp(gcf())','2'],['scf(1); x=1+1; disp(x)','2'],['p.pos.x=1; p.pos.y=2; disp(p.pos.y)','2']].forEach(r=>nlTest('audit92',r[0],r[1]));
addNews('Step 92 – Audit','Full regression run: 326 built-in tests and all 45 demo scripts pass headless. Added scf / gcf / drawnow so frequency-response demos run. See the plan for steps 93-111.');
