/* ---- Step 41 ---- */
const CMAPS={
 viridis:[[68,1,84],[59,82,139],[33,145,140],[94,201,98],[253,231,37]],
 jet:[[0,0,143],[0,128,255],[128,255,128],[255,170,0],[128,0,0]],
 hot:[[10,0,0],[190,0,0],[255,140,0],[255,235,60],[255,255,255]],
 gray:[[0,0,0],[64,64,64],[128,128,128],[192,192,192],[255,255,255]],
 cool:[[0,255,255],[64,191,255],[128,128,255],[191,64,255],[255,0,255]],
 bone:[[0,0,0],[50,60,75],[110,125,135],[190,200,205],[255,255,255]],
 spring:[[255,0,255],[255,64,191],[255,128,128],[255,191,64],[255,255,0]]};
let cmapName=store.get('numlab_cmap','viridis');
cmap=function(t){const C=CMAPS[cmapName]||CMAPS.viridis;t=Math.max(0,Math.min(1,isFinite(t)?t:0))*4;const i=Math.min(3,Math.floor(t)),f=t-i;return 'rgb('+C[i].map((c,k)=>Math.round(c+(C[i+1][k]-c)*f)).join(',')+')';};
function setCmap(n){if(!CMAPS[n])throw Error('colormap: unknown map "'+n+'". Available: '+Object.keys(CMAPS).join(', '));cmapName=n;store.set('numlab_cmap',n);Hooks.fig();}
Object.assign(F,{colormap:a=>{if(!a.length)return STR(cmapName);if(!isStr(a[0]))throw Error('colormap: name expected, e.g. colormap("jet")');setCmap(a[0].str);return null;}});
F.jetcolormap=()=>{setCmap('jet');return null;};F.hotcolormap=()=>{setCmap('hot');return null;};F.graycolormap=()=>{setCmap('gray');return null;};
Object.keys(CMAPS).forEach(n=>MENUS.Preferences.push(['Colormap: '+n,'',()=>{setCmap(n);openGfx();drawFig();}]));
