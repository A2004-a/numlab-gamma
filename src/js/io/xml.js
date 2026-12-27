/* ===== Step 136 (plan step 6/20): XML ===== */
try{(function(){
/* Step 6: XML – xmlRead/xmlReadStr/xmlDocument/xmlElement/xmlAppend/xmlRemove/xmlWrite/xmlDump/xmlXPath, dot access (doc.root, e.name, e.content, e.attributes.id, e.children(1), xp.size), assignment (e.content = "x") */
const XR=new Map(),XID=new WeakMap();let xn=0;
const isX=v=>!!v&&v.xml!==undefined;
function xobj(kind,node,extra){ /* kind: node | attrs | list */
  if(kind==='node'){let id=XID.get(node);if(!id){id=++xn;XID.set(node,id);XR.set(id,node);}return{xml:'node',id:id,r:1,c:1,d:[NaN]};}
  if(kind==='attrs'){return{xml:'attrs',el:node,r:1,c:1,d:[NaN]};}
  return{xml:'list',items:node,r:1,c:1,d:[NaN]};
}
const xnode=v=>{const n=XR.get(v.id);if(!n)throw Error('XML: invalid object');return n;};
const xdesc=v=>{
  if(v.xml==='list')return'XMLList('+v.items.length+')';
  if(v.xml==='attrs')return'XMLAttr('+v.el.attributes.length+')';
  if(v.xml==='ns')return'XMLNs  '+v.prefix+' = '+v.href;if(v.xml==='valid')return'XMLValid  ('+v.kind+')';
  const n=xnode(v);
  if(n.nodeType===9)return'XMLDoc'+(n.documentElement?'  root: <'+n.documentElement.nodeName+'>':'  (empty)');
  if(n.nodeType===1)return'XMLElem  <'+n.nodeName+'>  attributes: '+n.attributes.length+'  children: '+kids(n).length;
  if(n.nodeType===2)return'XMLAttrNode  '+n.name+'="'+n.value+'"';
  return'XMLText  "'+String(n.textContent).slice(0,40)+'"';
};
const xtype=v=>v.xml==='ns'?'XMLNs':v.xml==='valid'?'XMLValid':v.xml==='list'?'XMLList':v.xml==='attrs'?'XMLAttr':(n=>n.nodeType===9?'XMLDoc':n.nodeType===1?'XMLElem':n.nodeType===2?'XMLAttr':'XMLText')(xnode(v));
const kids=n=>[...n.childNodes].filter(c=>c.nodeType===1||(c.nodeType===3&&c.textContent.trim()!==''));
const needX=(a,i,fn)=>{if(!a[i]||!isX(a[i]))throw Error(fn+': Wrong type for input argument #'+(i+1)+': XML object expected.');return a[i];};
function parseXML(txt,fn){const d=new DOMParser().parseFromString(txt,'application/xml');const pe=d.getElementsByTagName('parsererror')[0];
  if(pe)throw Error(fn+': XML parse error: '+pe.textContent.split('\n')[0].slice(0,120));return d;}
function ser(n,ind){
  const sp='  '.repeat(ind);
  if(n.nodeType===3){const t=n.textContent.trim();return t?sp+esc2(t):'';}
  if(n.nodeType===8)return sp+'<!--'+n.nodeValue+'-->';
  if(n.nodeType!==1)return'';
  let a='';[...n.attributes].forEach(x=>{a+=' '+x.name+'="'+esc2(x.value).replace(/"/g,'&quot;')+'"';});
  const ch=[...n.childNodes].filter(c=>(c.nodeType===3&&c.textContent.trim()!=='')||c.nodeType===1||c.nodeType===8);
  if(!ch.length)return sp+'<'+n.nodeName+a+'/>';
  if(ch.length===1&&ch[0].nodeType===3)return sp+'<'+n.nodeName+a+'>'+esc2(ch[0].textContent.trim())+'</'+n.nodeName+'>';
  return sp+'<'+n.nodeName+a+'>\n'+ch.map(c=>ser(c,ind+1)).filter(Boolean).join('\n')+'\n'+sp+'</'+n.nodeName+'>';
}
const esc2=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const dump=n=>n.nodeType===9?'<?xml version="1.0" encoding="UTF-8"?>\n'+(n.documentElement?ser(n.documentElement,0):'')+'\n':ser(n,0)+'\n';
const xdoc=n=>n.nodeType===9?n:n.ownerDocument;
F.xmlReadStr=a=>{if(!a.length||!isStr(a[0]))throw Error('xmlReadStr: string expected');return xobj('node',parseXML(a[0].str,'xmlReadStr'));};
F.xmlRead=a=>{if(!a.length||!isStr(a[0]))throw Error('xmlRead: file name expected');const t=Hooks.fsGet(a[0].str);
  if(t===null||t===undefined)throw Error('xmlRead: Cannot read file '+a[0].str+' (not found in the NumLab Gamma file browser).');return xobj('node',parseXML(t,'xmlRead'));};
F.xmlDocument=a=>xobj('node',document.implementation.createDocument(null,null,null));
F.xmlElement=a=>{const d=needX(a,0,'xmlElement');if(!a[1]||!isStr(a[1]))throw Error('xmlElement: element name expected');
  const dn=xdoc(xnode(d));let e;try{e=dn.createElement(a[1].str);}catch(err){throw Error('xmlElement: invalid name '+a[1].str);}return xobj('node',e);};
F.xmlAppend=a=>{const p=xnode(needX(a,0,'xmlAppend')),c=xnode(needX(a,1,'xmlAppend'));
  if(p.nodeType===9){if(p.documentElement)throw Error('xmlAppend: the document already has a root element.');p.appendChild(c);}else p.appendChild(c);return a[1];};
F.xmlRemove=a=>{const n=xnode(needX(a,0,'xmlRemove'));if(n.parentNode)n.parentNode.removeChild(n);return null;};
F.xmlDump=a=>STR(dump(xnode(needX(a,0,'xmlDump'))));
F.xmlWrite=a=>{const n=xnode(needX(a,0,'xmlWrite'));if(!a[1]||!isStr(a[1]))throw Error('xmlWrite: file name expected');Hooks.fsPut(a[1].str,dump(n));return STR(a[1].str);};
F.xmlIsValidObject=a=>BOOL(!!(a[0]&&isX(a[0])&&(a[0].xml!=='node'||XR.has(a[0].id))));
F.xmlDelete=a=>null;
F.xmlXPath=a=>{const c=xnode(needX(a,0,'xmlXPath'));if(!a[1]||!isStr(a[1]))throw Error('xmlXPath: XPath string expected');
  let r;try{r=xdoc(c).evaluate(a[1].str,c,null,XPathResult.ANY_TYPE,null);}catch(e){throw Error('xmlXPath: invalid XPath expression: '+a[1].str);}
  if(r.resultType===XPathResult.NUMBER_TYPE)return S(r.numberValue);
  if(r.resultType===XPathResult.STRING_TYPE)return STR(r.stringValue);
  if(r.resultType===XPathResult.BOOLEAN_TYPE)return BOOL(r.booleanValue);
  const out=[];let n;while((n=r.iterateNext()))out.push(xobj('node',n));return xobj('list',out);};
const NODEPROP={
  name:n=>STR(n.nodeType===3?'#text':n.nodeName),
  content:n=>STR(n.textContent),
  type:n=>S(n.nodeType),
  attributes:n=>xobj('attrs',n),
  children:n=>xobj('list',kids(n).map(c=>xobj('node',c))),
  parent:n=>n.parentNode?xobj('node',n.parentNode):M(0,0,[]),
  root:n=>n.nodeType===9&&n.documentElement?xobj('node',n.documentElement):M(0,0,[]),
  url:n=>STR(''),version:n=>STR('1.0'),encoding:n=>STR('UTF-8'),
  doc:n=>xobj('node',xdoc(n))
};
const nlXml=window.nlXml={xobj,xnode,kids,ser,dump,isX,xdoc,XR,PROP:NODEPROP,URL:new WeakMap(),hook:{}};
function xget(o,p){
  const hv=nlXml.hook.get&&nlXml.hook.get(o,p);if(hv)return hv;
  if(o.xml==='list'){if(p==='size')return S(o.items.length);throw Error('XMLList: unknown property '+p);}
  if(o.xml==='attrs'){if(p==='size')return S(o.el.attributes.length);
    if(!o.el.hasAttribute(p))return M(0,0,[]);return STR(o.el.getAttribute(p));}
  const n=xnode(o);if(p in NODEPROP)return NODEPROP[p](n);throw Error(xtype(o)+': unknown property '+p);
}
function xidx(o,i){
  if(o.xml==='list'){if(!i||isStr(i)||!isS(i)||!Number.isInteger(i.d[0])||i.d[0]<1||i.d[0]>o.items.length)throw Error('XMLList: index out of range (1.. '+o.items.length+')');return o.items[i.d[0]-1];}
  if(o.xml==='attrs'){if(isStr(i)){return o.el.hasAttribute(i.str)?STR(o.el.getAttribute(i.str)):M(0,0,[]);}
    const k=i&&isS(i)?i.d[0]:0;const at=o.el.attributes[k-1];if(!at)throw Error('XMLAttr: index out of range');return xobj('node',at);}
  throw Error(xtype(o)+': indexing is only supported on lists and attribute sets');
}
function xset(o,p,v){
  if(nlXml.hook.set&&nlXml.hook.set(o,p,v))return;
  if(o.xml==='attrs'){if(!isStr(v))v=STR(toS(v));o.el.setAttribute(p,v.str);return;}
  if(o.xml==='list')throw Error('XMLList: read-only');
  const n=xnode(o);
  if(p==='content'){n.textContent=isStr(v)?v.str:toS(v);return;}
  if(p==='root'&&n.nodeType===9){if(!isX(v))throw Error('xml: root must be an XMLElem');const e=xnode(v);if(n.documentElement)n.replaceChild(e,n.documentElement);else n.appendChild(e);return;}
  throw Error(xtype(o)+': property '+p+' is read-only or unknown');
}
nlXml.set=xset;
F.__xg=a=>xget(a[0],a[1].str);
F.__xi=a=>{const r=xidx(a[0],a[1]);return r;};
const rewriteX=s=>{
  let o='',i=0,q=null,chg=false;
  while(i<s.length){const ch=s[i];
    if(q){o+=ch;if(ch===q){if(s[i+1]===q){o+=q;i+=2;continue;}q=null;}i++;continue;}
    if(ch==='"'||(ch==="'"&&!(i>0&&/[\w)\]'.]/.test(s[i-1])))){q=ch;o+=ch;i++;continue;}
    if(/[A-Za-z_]/.test(ch)&&!(i>0&&/[\w.%]/.test(s[i-1]))){
      const wd=s.slice(i).match(/^[A-Za-z_]\w*/)[0],v=scope.has(wd)?scope.get(wd):null;
      if(v&&isX(v)){let j=i+wd.length,expr=wd;
        for(;;){
          if(s[j]==='.'){const pm=s.slice(j+1).match(/^[A-Za-z_]\w*/);if(!pm)break;expr='__xg('+expr+',"'+pm[0]+'")';j+=1+pm[0].length;chg=true;continue;}
          if(s[j]==='('){let d=0,k=j,qq=null;for(;k<s.length;k++){const c=s[k];if(qq){if(c===qq)qq=null;continue;}if(c==='"'||c==="'"){qq=c;continue;}if(c==='(')d++;else if(c===')'){d--;if(!d)break;}}
            if(d)break;expr='__xi('+expr+','+s.slice(j+1,k)+')';j=k+1;chg=true;continue;}
          break;}
        o+=expr;i=j;continue;}
      o+=wd;i+=wd.length;continue;}
    o+=ch;i++;}
  return chg?o:s;};
const evX=evaluate;evaluate=function(s,c){if(XR.size&&typeof s==='string'&&(s.indexOf('.')>=0||s.indexOf('(')>=0)){const r=rewriteX(s);return evX(r,c);}return evX(s,c);};
const rsX=runStatement;runStatement=function(s,sup){
  if(XR.size){const t=s.trim();let m;
    if((m=t.match(/^([A-Za-z_]\w*)((?:\.[A-Za-z_]\w*|\([^()]*(?:\([^()]*\)[^()]*)*\))+)\s*=(?!=)\s*([\s\S]+)$/))&&scope.has(m[1])&&isX(scope.get(m[1]))){
      const lhs=m[1]+m[2],m2=lhs.match(/^([\s\S]*)\.([A-Za-z_]\w*)$/);
      if(m2){const rhs=evaluate(m[3]);if(rhs===null)throw Error('Expression has no value');xset(evaluate(m2[1]),m2[2],rhs);return;}}}
  return rsX(s,sup);};
const fvX=fmtVal,dsX=dispStr,vvX=varVal;
fmtVal=function(name,v){return isX(v)?' '+name+'  =\n\n  '+xdesc(v)+'\n':fvX(name,v);};
dispStr=function(v){return isX(v)?xdesc(v):dsX(v);};
varVal=function(v){return isX(v)?xdesc(v):vvX(v);};
const tyX=F.typeof;F.typeof=a=>a[0]&&isX(a[0])?STR(xtype(a[0])):tyX(a);
const szX=F.size;F.size=a=>{if(a[0]&&isX(a[0])&&a[0].xml!=='node'){const n=a[0].xml==='list'?a[0].items.length:a[0].el.attributes.length;return a.length>1?S(a[1].d[0]===1?n:1):M(1,2,[n,1]);}return szX(a);};
const lnX=F.length;F.length=a=>{if(a[0]&&isX(a[0])&&a[0].xml!=='node')return S(a[0].xml==='list'?a[0].items.length:a[0].el.attributes.length);return lnX(a);};
addHelp(`cat:XML
xmlReadStr|xmlReadStr(text)|Parse an XML string into a document object.|doc = xmlReadStr('<a><b id="1">hi</b></a>'); doc.root.name
xmlRead|xmlRead(file)|Read an XML file from the NumLab Gamma file browser.|mputl('<r><b>hi</b></r>','data.xml'); doc = xmlRead('data.xml')
xmlDocument|xmlDocument()|Create an empty XML document; set doc.root = xmlElement(doc,'name').|doc = xmlDocument(); doc.root = xmlElement(doc, 'root'); xmlDump(doc)
xmlElement|xmlElement(doc, name)|Create an element belonging to doc.|doc = xmlReadStr('<r><b id="1">hi</b></r>'); e = xmlElement(doc, 'item')
xmlAppend|xmlAppend(parent, child)|Append child under parent.|doc = xmlReadStr('<r><b id="1">hi</b></r>'); e = xmlElement(doc,'item'); xmlAppend(doc.root, e); disp(xmlDump(doc))
xmlRemove|xmlRemove(node)|Remove a node from its parent.|doc = xmlReadStr('<r><b id="1">hi</b></r>'); e = doc.root.children(1); xmlRemove(e); disp(xmlDump(doc))
xmlXPath|xmlXPath(doc, query)|Evaluate an XPath expression: returns a list (use .size and xp(i)), or a number/string/boolean.|doc = xmlReadStr('<r><b id="1">hi</b></r>'); xp = xmlXPath(doc, '//b'); xp.size
xmlDump|xmlDump(doc)|Pretty-printed XML text.|doc = xmlReadStr('<r><b id="1">hi</b></r>'); disp(xmlDump(doc))
xmlWrite|xmlWrite(doc, file)|Save the document in the NumLab Gamma file browser.|doc = xmlReadStr('<r><b id="1">hi</b></r>'); xmlWrite(doc, 'out.xml'); mgetl('out.xml')
XML properties|node.name node.content node.attributes node.children node.parent node.type doc.root|Dot access: e.attributes.id, e.children(1).content, e.content = "text", e.attributes.id = "5".|doc = xmlReadStr('<r><b id="1">hi</b></r>'); e = doc.root.children(1); e.attributes.id`);
addDemo('demo_xml.sce',`// XML: parse, query, edit and write
doc = xmlReadStr('<library><book id="1"><title>Scilab</title><price>30</price></book><book id="2"><title>NumLab Gamma</title><price>45</price></book></library>');
disp(doc.root.name)
books = xmlXPath(doc, '//book');
for i = 1:books.size
  b = books(i);
  mprintf('%s -> %s (id=%s)\\n', b.children(1).content, b.children(2).content, b.attributes.id);
end
disp(xmlXPath(doc, 'sum(//price)'))
books(1).children(2).content = '35';
doc2 = xmlDocument();
doc2.root = xmlElement(doc2, 'note');
xmlAppend(doc2.root, xmlElement(doc2, 'to'));
doc2.root.attributes.lang = 'en';
disp(xmlDump(doc2))
xmlWrite(doc, 'library.xml');
`);
addNews('Step 6 – XML','xmlRead/xmlReadStr/xmlDocument/xmlElement/xmlAppend/xmlXPath/xmlDump/xmlWrite with dot access (doc.root, e.attributes.id, e.children(1).content). See demo_xml.sce.');

})();}catch(e){console.error('patch failed',e);}
