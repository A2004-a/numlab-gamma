//@ cat:Strings and files II
//@ strchr/strrchr/strstr|strstr(s, sub)|The end of s starting at the first (strchr, strstr) or last (strrchr) occurrence.|strrchr("a/b/c","/")
//! disp(strrchr("a/b/c","/")) => "/c"
//! disp(strstr("hello","ll")) => "llo"
function r=strstr(s,t)
  k=strindex(s,t); r=""; if length(k)>0 then r=part(s,k(1):length(s)); end
endfunction
function r=strchr(s,c)
  r=strstr(s,part(c,1));
endfunction
function r=strrchr(s,c)
  k=strindex(s,part(c,1)); r=""; if length(k)>0 then r=part(s,k($):length(s)); end
endfunction
//@ strspn/strcspn|strspn(s, set)|Length of the start of s made only of characters in set (strspn) or outside it (strcspn).|strspn("aab1","ab")
//! disp([strspn("aab1","ab") strcspn("xyz1","0123")]) => 3.   3.
function n=strspn(s,t)
  n=0; for k=1:length(s), if length(strindex(t,part(s,k)))==0 then return; end, n=k; end
endfunction
function n=strcspn(s,t)
  n=0; for k=1:length(s), if length(strindex(t,part(s,k)))>0 then return; end, n=k; end
endfunction
//@ strncpy|strncpy(s, n)|The first n characters.|strncpy("hello",2)
//! disp(strncpy("hello",2)) => "he"
function r=strncpy(s,n)
  r=part(s,1:min(n,length(s)));
endfunction
//@ isascii|isascii(s)|%t for each character with a code below 128.|isascii("ab")
//! disp(isascii("ab")) => T  T
function r=isascii(s)
  if type(s)==10 then s=ascii(s); end
  r=s<128;
endfunction
//@ tokenpos|tokenpos(s [,sep])|First and last position of each token.|tokenpos("ab cd")
//! disp(tokenpos("ab cd")) => 4.   5.
function p=tokenpos(s,sep)
  if argn(2)<2 then sep=" "; end
  p=[]; a=0; n=length(s);
  for k=1:n, if part(s,k)==sep then if a>0 then p=[p;a k-1]; a=0; end, elseif a==0 then a=k; end, end
  if a>0 then p=[p;a n]; end
endfunction
//@ validatestring|validatestring(s, choices)|The one element of choices that starts with s, ignoring case; an error if there is none or more than one.|validatestring("li",["linear" "cubic"])
//! disp(validatestring("li",["linear" "cubic"])) => "linear"
function r=validatestring(s,c)
  r=""; n=0; for k=1:size(c,"*"), if convstr(c(k))==convstr(s) then r=c(k); return; end, if convstr(part(c(k),1:length(s)))==convstr(s) then r=c(k); n=n+1; end, end
  if n<>1 then error("validatestring: """+s+""" does not match one of the choices."); end
endfunction
//@ is_absolute_path/fullpath/getrelativefilename|fullpath(p)|Path tests and conversions inside the NumLab Gamma file system.|fullpath("a.sce")
//! disp(is_absolute_path("/tmp/a")) => T
//! disp(getrelativefilename("/a/b","/a/c/d.sce")) => "../c/d.sce"
function r=is_absolute_path(p)
  r=part(p,1)=="/" | part(p,1)=="~";
endfunction
function r=fullpath(p)
  if is_absolute_path(p) then r=p; else r=pwd()+"/"+p; end
endfunction
function r=getrelativefilename(d,f)
  a=strsplit(d,"/"); b=strsplit(f,"/"); n=1; while n<=size(a,"*") & n<size(b,"*"), if a(n)<>b(n) then break; end, n=n+1; end
  r=""; for k=n:size(a,"*"), if a(k)<>"" then r=r+"../"; end, end, for k=n:size(b,"*"), r=r+b(k); if k<size(b,"*") then r=r+"/"; end, end
endfunction
//@ pathsep/tempname|tempname()|A new temporary file name; pathsep() is the separator between paths.|tempname()
//! disp(pathsep()) => ":"
function r=pathsep()
  r=":";
endfunction
function r=tempname(p)
  if argn(2)<1 then p="SCI"; end
  r=TMPDIR+"/"+p+string(int(rand(1,1)*1e8));
endfunction
//@ getscilabmode|getscilabmode()|Always "STD": the program runs with its full window.|getscilabmode()
function r=getscilabmode()
  r="STD";
endfunction
//@ datevec|datevec(n)|Year, month, day, hour, minute and second of a serial date.|datevec(730736)
//! disp(datevec(datenum(2024,2,29,12,30,0))) => 12.     30.
function v=datevec(n)
  n=n(:); v=[]; for q=1:length(n), d=floor(n(q)); f=n(q)-d; y=int(d/365.2425);
    while datenum(y+1,1,1)<=d, y=y+1; end, while datenum(y,1,1)>d, y=y-1; end
    m=1; while m<12, if datenum(y,m+1,1)>d then break; end, m=m+1; end
    s=round(f*86400*1000)/1000; h=int(s/3600); mi=int((s-3600*h)/60); v=[v; y m d-datenum(y,m,1)+1 h mi s-3600*h-60*mi]; end
endfunction
//@ assert_computedigits/assert_cond2reltol/assert_cond2reqdigits|assert_computedigits(computed, expected)|Number of correct decimal digits, and tolerances that suit a condition number.|assert_computedigits(3.14,%pi)
//! disp(assert_computedigits(1,1)) => 15.
function d=assert_computedigits(c,e,b)
  if argn(2)<3 then b=10; end
  m=-log(%eps/2)/log(b); d=zeros(e); for k=1:length(e), if c(k)==e(k) then d(k)=m; elseif e(k)==0 then d(k)=0; else d(k)=max(0,min(m,-log(2*abs(c(k)-e(k))/abs(e(k)))/log(b))); end, end
endfunction
function r=assert_cond2reltol(c,o,b)
  r=max(%eps,min(1,c*%eps));
endfunction
function d=assert_cond2reqdigits(c,o,b)
  d=max(0,-log10(assert_cond2reltol(c)));
endfunction
//@ assert_checkfilesequal|assert_checkfilesequal(a, b)|Error unless two files have the same content.|
//! mputl("x","p1.txt"); mputl("x","p2.txt"); assert_checkfilesequal("p1.txt","p2.txt"); mdelete("p1.txt"); mdelete("p2.txt"); disp("same") => same
function assert_checkfilesequal(a,b)
  if ~isequal(mgetl(a),mgetl(b)) then error("assert_checkfilesequal: the files differ: "+a+" and "+b); end
endfunction
//@ parallel_run|parallel_run(args, f)|Applies f to every element of args, one after the other.|parallel_run(1:3,sqrt)
//! function y=sq2(x), y=x^2, endfunction; disp(parallel_run(1:3,sq2)) => 1.   4.   9.
function r=parallel_run(a,f)
  r=[]; for k=1:length(a), r=[r f(a(k))]; end
endfunction
//@ bench_time|[t, y] = bench_time(code [,n])|Time in seconds for n runs of a piece of code.|bench_time("x=rand(50,50);",10)
//! disp(bench_time("x=1;",3)>=0) => T
function t=bench_time(code,n)
  if argn(2)<2 then n=1; end
  tic(); for k=1:n, execstr(code); end, t=toc();
endfunction
