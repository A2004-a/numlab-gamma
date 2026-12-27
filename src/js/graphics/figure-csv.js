/* ---- Step 42 ---- */
function figCSV(){const out=[];fig.axs.forEach((ax,ai)=>{if(!ax)return;ax.series.forEach((s,si)=>{out.push('# axes '+(ai+1)+', series '+(si+1)+' ('+s.kind+')');out.push('x,y');s.x.forEach((x,i)=>out.push(x+','+s.y[i]));out.push('');});});return out.join('\n');}
function exportFigData(){const t=figCSV();if(!t.trim()){$('#stState').textContent='Nothing to export: the figure is empty';return;}dl('figure_data.csv',t,'text/csv');}
(()=>{const b=document.createElement('button');b.id='gfxCsv';b.textContent='Data → CSV';b.title='Download the plotted x,y data';b.onclick=exportFigData;$('#gfxPng').after(b);})();
F.xsave=a=>{const t=figCSV();if(!t.trim())throw Error('xsave: the figure is empty');if(a[0]&&isStr(a[0])){files[a[0].str]=t;saveFS();renderFiles();}else exportFigData();return null;};
MENUS.Control.push('-',['Export figure data (CSV)','',exportFigData]);
