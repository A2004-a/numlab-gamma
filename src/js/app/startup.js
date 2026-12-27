/* Last file of the bundle: every function is defined before startup.sce runs. */
wr('Startup execution:\n  loading initial environment\n\n', 'info');
wr(innerWidth < 900 ? "Tip: tap Run to run the script, or type 'help'.\n\n" : "Tip: press F5 to run the script in SciNotes, type 'help' for a reference,\n     or double-click a file in the File Browser.\n\n", 'info');
runStartup();
setPrompt('--> ');
cmd.focus();
