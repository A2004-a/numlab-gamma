/* ---- Step 32 ---- */
function openVarEditor(){return false;} /* defined in ui/variable-editor.js */
$('#varList').addEventListener('dblclick',e=>{const tr=e.target.closest('tr[data-v]');if(tr&&openVarEditor(tr.dataset.v))e.stopImmediatePropagation();},true);
