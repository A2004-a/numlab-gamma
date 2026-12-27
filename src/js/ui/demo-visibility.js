/* ===== Step 109: hide / unhide demo files (File Browser button 👁/🙈, console: hidedemos(), showdemos()) ===== */
F.hidedemos=a=>{if(!store.get('numlab_hide_demos',false))toggleDemos();return null;};
F.showdemos=a=>{if(store.get('numlab_hide_demos',false))toggleDemos();return null;};
['hidedemos','showdemos'].forEach(n=>CPASS.add(n));
addHelp(String.raw`cat:File browser (step 109)
hidedemos|hidedemos()|Hides the demo_*.sce files in the File Browser (they are not deleted; search still finds them). The 👁 button toggles it too.|hidedemos()
showdemos|showdemos()|Shows the demo files again.|showdemos()
`);
nlTest('files109','hidedemos(); disp(1)','1');nlTest('files109','showdemos(); disp(2)','2');
