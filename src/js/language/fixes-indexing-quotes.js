/* ---- Step 58: bug-fix release ($ index, global, quotes, number format, and/or/cat) ---- */
Object.assign(F,{
  and:a=>F.all(a), or:a=>F.any(a),
  cat:a=>{if(a.length<2)throw Error('cat: cat(dim, A, B, ...)');const d=num(a[0],'cat'),L=a.slice(1);if(d===1)return vcat(L);if(d===2)return hcat(L);throw Error('cat: only dim 1 and 2 are supported');},
  isglobal:a=>BOOL(isStr(a[0])&&!!scope.__g&&scope.__g.has(a[0].str)),
  clearglobal:a=>{if(!a.length)GLOBALS.clear();else a.forEach(x=>{if(isStr(x))GLOBALS.delete(x.str);});return null;}
});
addHelp(`cat:Programming
global|global a b|Declare variables shared between the workspace and functions. A global variable keeps one value everywhere it is declared.|global counter; counter = 0
isglobal|isglobal("a")|True when a is declared global in the current scope.|isglobal("counter")
clearglobal|clearglobal() / clearglobal("a")|Remove all global variables or the named ones.|clearglobal("counter")
and|and(A) / and(A,"r")|Logical AND of all elements, or along rows/columns.|and([1 1 0])
or|or(A) / or(A,"c")|Logical OR of all elements, or along rows/columns.|or([0 0 1])
cat|cat(dim, A, B, ...)|Concatenate matrices along dimension 1 (rows) or 2 (columns).|cat(1,[1 2],[3 4])
`);
addDemo('demo_step58.sce',String.raw`// Step 58: bug fixes
a = 1:3; a($+1) = 4; disp(a)            // $ is the last index
disp(a($))
global counter; counter = 0;
function bump()
  global counter
  counter = counter + 1;
endfunction
bump(); bump(); bump();
disp(counter)                           // 3
disp("it''s fine")                      // doubled quotes in either string type
disp(123456.789)                        // 123456.79
disp(cat(1,[1 2],[3 4]))
disp(and([1 1 0]), or([1 1 0]))
`);
addNews('Step 58 – Bug-fix release','a($+1)=x works, global variables, doubled quotes in strings, readable large numbers, evstr/eval no longer echo, and/or/cat added. See demo_step58.sce.');


