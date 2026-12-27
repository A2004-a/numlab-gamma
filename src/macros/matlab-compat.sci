//@ cat:Matlab compatible functions
//@ asciimat|c = asciimat(text) ; text = asciimat(c)|Character codes of texts (columns joined), and back.|asciimat("abc")
//! disp(asciimat("ab")), disp(asciimat([97 98;99 100])), disp(asciimat(["ab" "c";"d" "ef"])) => 97.   98.\n "ab"\n "cd"\n 97.   98.    99.\n 100.  101.  102.
function r=asciimat(t)
  if t==[] then r=[]; return; end, if type(t)==10 then r=[]; for i=1:size(t,1), r=[r;ascii(strcat(t(i,:)))]; end, else r=[]; for i=1:size(t,1), r=[r;ascii(t(i,:))]; end, end
endfunction
//@ mstr2sci|c = mstr2sci(txt)|Splits a text into a row of characters.|mstr2sci("abc")
//! disp(mstr2sci("abc")) => "a"  "b"  "c"
function a=mstr2sci(t)
  a=[]; for i=1:size(t,1), a=[a;strsplit(t(i))']; end
endfunction
//@ firstnonsingleton|dim = firstnonsingleton(A [, "num"|"str"])|First dimension of A that is not 1.|firstnonsingleton([1 2 3])
//! disp(firstnonsingleton([1 2 3])), disp(firstnonsingleton([1;2],"str")) => 2.\n "r"
function d=firstnonsingleton(A,o)
  s=size(A); d=find(s<>1); if d==[] then d=1; else d=d(1); end, if argn(2)>1 then if o=="str" then if d==1 then d="r"; elseif d==2 then d="c"; end, end, end
endfunction
function c=%nl_chr(A)
  // Matlab sees a text as a row of codes, and booleans as numbers
  if type(A)==10 then c=asciimat(A); elseif type(A)==4 then c=bool2s(A); else c=A; end
endfunction
//@ mtlb_0/mtlb_t|mtlb_t(A) = A' and mtlb_0(A) = A.' with the Matlab meaning (characters are transposed one by one)|Matlab transposition.|mtlb_t([1 2])
//! disp(mtlb_0([1 2;3 4])), disp(mtlb_t("ab")) => 1.   3.\n 2.   4.\n "a"\n "b"
function r=mtlb_0(A)
  if type(A)==10 then r=asciimat(asciimat(A)'); else r=A.'; end
endfunction
function r=mtlb_t(A)
  if type(A)==10 then r=asciimat(asciimat(A)'); else r=A'; end
endfunction
//@ mtlb_a/mtlb_s|mtlb_a(A, B) = A+B and mtlb_s(A, B) = A-B as in Matlab|Addition and subtraction where texts are character codes and an empty matrix gives an empty result.|mtlb_a("a",1)
//! disp(mtlb_a("a",1)), disp(mtlb_a([],1)), disp(mtlb_s("c","a")) => 98.\n []\n 2.
function r=mtlb_a(A,B)
  A=%nl_chr(A); B=%nl_chr(B); if A==[]|B==[] then r=[]; else r=A+B; end
endfunction
function r=mtlb_s(A,B)
  A=%nl_chr(A); B=%nl_chr(B); if A==[]|B==[] then r=[]; else r=A-B; end
endfunction
//@ mtlb_all/mtlb_any|mtlb_all(A [, dim])|Matlab all and any: along the first dimension that is not 1.|mtlb_all([1 0;1 1])
//! disp(mtlb_all([1 0;1 1])), disp(mtlb_any([0 0;1 0],2)), disp(mtlb_all([1 1 1])), disp(mtlb_any([])) => T F\n F\n T\n T\n F
function r=mtlb_all(A,d)
  A=%nl_chr(A); if argn(2)<2 then d=firstnonsingleton(A); end, if A==[] then r=%t; elseif d>2 then r=A<>0; else r=and(A<>0,d); end
endfunction
function r=mtlb_any(A,d)
  A=%nl_chr(A); if argn(2)<2 then d=firstnonsingleton(A); end, if A==[] then r=%f; elseif d>2 then r=A<>0; else r=or(A<>0,d); end
endfunction
//@ mtlb_cumprod/mtlb_diff/mtlb_var|mtlb_cumprod(A [, dim]) ; mtlb_diff(A [, n [, dim]]) ; mtlb_var(A [, w [, dim]])|Matlab functions that work along the first dimension that is not 1.|mtlb_diff([1 4 9])
//! disp(mtlb_cumprod([1 2;3 4])), disp(mtlb_diff([1 2;4 8])), disp(mtlb_var([1 2 3 4])), disp(mtlb_var([1 2;3 6])) => 1.   2.\n 3.   8.\n 3.   6.\n 1.6666667\n 2.   8.
function r=mtlb_cumprod(A,d)
  if argn(2)<2 then d=firstnonsingleton(A); end, if d>2 then r=A; else r=cumprod(A,d); end
endfunction
function A=mtlb_diff(A,n,d)
  A=%nl_chr(A); if argn(2)<2 then n=1; end, if n==[] then n=1; end, f=argn(2)<3; for k=1:n, if A==[] then return; end, if f then d=firstnonsingleton(A); end, if size(A,d)<2 then A=[]; return; end, A=diff(A,1,d); end
endfunction
function r=mtlb_var(A,w,d)
  if argn(2)<2 then w=0; end, if w==[] then w=0; end, if argn(2)<3 then d=firstnonsingleton(A); end
  n=size(A,d); if length(w)==1 then if w==0 & n>1 then w=ones(1,n)/(n-1); q=n-1; else w=ones(1,n)/n; q=n; end, u=ones(1,n)/n; else u=matrix(w,1,-1)/sum(w); w=u; end
  if d==2 then A=A.'; end, m=u*A; r=w*abs(A-ones(n,1)*m).^2; if d==2 then r=r.'; end
endfunction
//@ mtlb_double/mtlb_int8/mtlb_int16/mtlb_int32/mtlb_int64/mtlb_uint8/mtlb_uint16/mtlb_uint32/mtlb_uint64/mtlb_logical|mtlb_double(A) ; mtlb_int8(A) ...|Matlab conversions, which also accept texts and booleans.|mtlb_double("ab")
//! disp(mtlb_double("ab")), disp(mtlb_double(%t)), disp(mtlb_int8("a")), disp(typeof(mtlb_uint16(%t))), disp(mtlb_logical([0 2])), disp([double(mtlb_int16(3)) double(mtlb_int32(3))]), disp(typeof(mtlb_int64(3))), disp(typeof(mtlb_uint8(3))), disp(typeof(mtlb_uint32(3))), disp(typeof(mtlb_uint64(3))) => 97.   98.\n 1.\n 97\n "uint16"\n F T\n 3.   3.\n "int64"\n "uint8"\n "uint32"\n "uint64"
function r=mtlb_double(A)
  r=double(%nl_chr(A));
endfunction
function r=mtlb_int8(A)
  r=int8(%nl_chr(A));
endfunction
function r=mtlb_int16(A)
  r=int16(%nl_chr(A));
endfunction
function r=mtlb_int32(A)
  r=int32(%nl_chr(A));
endfunction
function r=mtlb_int64(A)
  r=int64(%nl_chr(A));
endfunction
function r=mtlb_uint8(A)
  r=uint8(%nl_chr(A));
endfunction
function r=mtlb_uint16(A)
  r=uint16(%nl_chr(A));
endfunction
function r=mtlb_uint32(A)
  r=uint32(%nl_chr(A));
endfunction
function r=mtlb_uint64(A)
  r=uint64(%nl_chr(A));
endfunction
function r=mtlb_logical(A)
  r=%nl_chr(A)<>0;
endfunction
//@ mtlb_eye/mtlb_ones/mtlb_zeros/mtlb_rand/mtlb_randn/mtlb_true/mtlb_false/mtlb_toeplitz|mtlb_eye(n) ; mtlb_ones(m, n) ...|Matlab constructors: one number n gives an n x n matrix, and a vector gives the sizes.|mtlb_ones(2)
//! disp(size(mtlb_eye(3))), disp(size(mtlb_ones([2 3]))), disp(size(mtlb_zeros(2,4))), disp(size(mtlb_rand(2))), disp(size(mtlb_randn(2,1))), disp(mtlb_true(2)), disp(mtlb_false(1,2)), disp(mtlb_toeplitz([1 2])) => 3.   3.\n 2.   3.\n 2.   4.\n 2.   2.\n 2.   1.\n T T\n T T\n F F\n 1.   2.\n 2.   1.
function d=%nl_md(L)
  if length(L)==0 then d=[1 1]; elseif length(L)==1 then d=matrix(L(1),1,-1); if length(d)==1 then d=[d d]; end, else d=[]; for k=1:length(L), if type(L(k))==1 then d=[d L(k)]; end, end, end
endfunction
function r=mtlb_eye(varargin)
  d=%nl_md(varargin); r=eye(d(1),d(2));
endfunction
function r=mtlb_ones(varargin)
  d=%nl_md(varargin); r=matrix(ones(1,prod(d)),d);
endfunction
function r=mtlb_zeros(varargin)
  d=%nl_md(varargin); r=matrix(zeros(1,prod(d)),d);
endfunction
function r=mtlb_rand(varargin)
  if length(varargin)>0 then if type(varargin(1))==10 then r=[]; if length(varargin)>1 then rand("seed",varargin(2)); end, return; end, end, d=%nl_md(varargin); r=matrix(rand(1,prod(d),"uniform"),d);
endfunction
function r=mtlb_randn(varargin)
  if length(varargin)>0 then if type(varargin(1))==10 then r=[]; if length(varargin)>1 then rand("seed",varargin(2)); end, return; end, end, d=%nl_md(varargin); r=matrix(rand(1,prod(d),"normal"),d);
endfunction
function r=mtlb_true(varargin)
  d=%nl_md(varargin); r=matrix(ones(1,prod(d)),d)==1;
endfunction
function r=mtlb_false(varargin)
  d=%nl_md(varargin); r=matrix(ones(1,prod(d)),d)==0;
endfunction
function r=mtlb_toeplitz(c,r0)
  if argn(2)<2 then c=matrix(c,1,-1); r=toeplitz(conj(c),c); if c(1)<>conj(c(1)) then r=r-diag(diag(r))+c(1)*eye(r); end, else r=toeplitz(c,r0); end
endfunction
//@ mtlb_diag/mtlb_tril/mtlb_triu/mtlb_full|mtlb_diag(x [, k]) ...|Matlab forms that see a text as a row of characters.|mtlb_diag([1 2])
//! disp(mtlb_diag([1 2])), disp(mtlb_tril([1 2;3 4])), disp(mtlb_triu([1 2;3 4],1)), disp(mtlb_full(sparse([1 0]))) => 1.   0.\n 0.   2.\n 1.   0.\n 3.   4.\n 0.   2.\n 0.   0.\n 1.   0.
function r=mtlb_diag(x,k)
  if argn(2)<2 then k=0; end, x=%nl_chr(x); if x==[] then r=[]; elseif size(x,1)==1 | size(x,2)==1 then n=length(x); r=zeros(n+abs(k),n+abs(k)); for i=1:n, r(i+max(-k,0),i+max(k,0))=x(i); end, else r=diag(x,k); end
endfunction
function r=mtlb_tril(x,k)
  if argn(2)<2 then k=0; end, r=tril(%nl_chr(x),k);
endfunction
function r=mtlb_triu(x,k)
  if argn(2)<2 then k=0; end, r=triu(%nl_chr(x),k);
endfunction
function r=mtlb_full(x)
  if issparse(x) then r=full(x); else r=x; end
endfunction
//@ mtlb_e/mtlb_i/mtlb_imp/mtlb_l/mtlb_is|mtlb_e(B, k) ; a = mtlb_i(a, k, B) ; mtlb_imp(a, b [, c]) ; mtlb_l(A) ; to = mtlb_is(to, i, j, from)|Matlab extraction B(k), insertion a(k)=B, implicit vector a:b:c, negation ~A and insertion of a text.|mtlb_e([1 2 3],[1 3])
//! disp(mtlb_e([1 2 3],[1 3])), disp(mtlb_e("hello",[1 5])), disp(mtlb_i([1 2 3],2,9)), disp(mtlb_imp(1,2,5)), disp(mtlb_l([0 1])), disp(mtlb_is("abc",1,2,"X")) => 1.   3.\n "ho"\n 1.   9.   3.\n 1.   3.   5.\n T F\n "aXc"
function r=mtlb_e(B,k)
  if type(B)==10 then if size(B,"*")==1 then r=part(B,k); else c=asciimat(B); r=ascii(c(k)); end, else r=B(k); if size(B,1)==1 then r=matrix(r,1,-1); end, end
endfunction
function a=mtlb_i(a,k,B)
  if B==[] then a(k)=[]; else r=size(a,1)<=1; a(k)=B; if r then a=matrix(a,1,-1); end, end
endfunction
function r=mtlb_imp(a,b,c)
  if argn(2)<3 then if a==[]|b==[] then r=[]; else r=a(1):b(1); end, else if a==[]|b==[]|c==[] then r=[]; else r=a(1):b(1):c(1); end, end
endfunction
function r=mtlb_l(A)
  r=%nl_chr(A)==0;
endfunction
function to=mtlb_is(to,i,j,from)
  if argn(2)==3 then from=j; j=i; i=1; end, if size(to,"*")==1 & i==1 then s=ascii(to); s(j)=ascii(from); s(s==0)=32; to=ascii(s); else c=asciimat(to); c(i,j)=ascii(from); c(c==0)=32; to=asciimat(c); end
endfunction
//@ mtlb_exist/mtlb_isa/mtlb_isfield/mtlb_isletter/mtlb_isspace|mtlb_exist(name [, type]) ; mtlb_isa(A, class) ...|Matlab tests: 1 variable, 2 file, 5 built-in or library function, 7 directory.|mtlb_exist("sin")
//! x=1; disp(mtlb_exist("x")), disp(mtlb_exist("sin")), disp(mtlb_exist("nothing_here")), disp(mtlb_isa(1,"numeric")), disp(mtlb_isa("a","char")), disp(mtlb_isfield(struct("a",1),"a")), disp(mtlb_isletter("a1")), disp(mtlb_isspace("a b")) => 1.\n 5.\n 0.\n T\n T\n T\n T F\n F T F
function r=mtlb_exist(nam,tp)
  e=exists(nam); if e==0 then if isdir(nam) then r=7; elseif isfile(nam) then r=2; else r=0; end, elseif e==5 | e==13 | type(evstr(nam))==13 | type(evstr(nam))==130 then r=5; else r=1; end
  if argn(2)>1 then if tp=="var" & r<>1 | tp=="builtin" & r<>5 | tp=="file" & and(r<>[2 7]) | tp=="dir" & r<>7 then r=0; end, end
endfunction
function r=mtlb_isa(A,c)
  t=typeof(A); select c, case "numeric" then r=type(A)==1 | type(A)==8 | type(A)==5; case "double" then r=type(A)==1 | type(A)==5; case "char" then r=type(A)==10; case "logical" then r=type(A)==4 | type(A)==6; case "function_handle" then r=type(A)==13 | type(A)==130; case "float" then r=type(A)==1; case "integer" then r=type(A)==8; case "cell" then r=typeof(A)=="ce"; case "struct" then r=typeof(A)=="st"; else r=t==c; end
endfunction
function r=mtlb_isfield(s,f)
  if typeof(s)=="st" | type(s)==17 then r=isfield(s,f); else r=%f; end
endfunction
function r=mtlb_isletter(t)
  if type(t)==10 then c=asciimat(t); r=(c>=65&c<=90)|(c>=97&c<=122); else r=%nl_chr(t)<>%nl_chr(t); end
endfunction
function r=mtlb_isspace(t)
  if type(t)==10 then c=asciimat(t); r=c==32|(c>=9&c<=13); else r=%nl_chr(t)<>%nl_chr(t); end
endfunction
//@ mtlb_lower/mtlb_upper/mtlb_setstr/mtlb_num2str/mtlb_dec2hex/mtlb_findstr/mtlb_strfind/mtlb_strcmp/mtlb_strcmpi|mtlb_lower(s) ; mtlb_num2str(x [, format]) ; mtlb_strcmp(a, b) ...|Matlab text functions.|mtlb_strfind("abcabc","bc")
//! disp(mtlb_lower("AbC")), disp(mtlb_upper("abc")), disp(mtlb_setstr([72 105])), disp(mtlb_num2str(%pi)), disp(mtlb_num2str(3,"%5.2f")), disp(mtlb_dec2hex(255)), disp(mtlb_findstr("bc","abcabc")), disp(mtlb_strfind("abcabc","bc")), disp(mtlb_strcmp("a","a")), disp(mtlb_strcmpi("a","A")), disp(mtlb_strcmp("a",1)) => "abc"\n "ABC"\n "Hi"\n "3.1416"\n " 3.00"\n "FF"\n 2.   5.\n 2.   5.\n T\n T\n F
function r=mtlb_lower(s)
  if type(s)==10 then r=convstr(s,"l"); else r=s; end
endfunction
function r=mtlb_upper(s)
  if type(s)==10 then r=convstr(s,"u"); else r=s; end
endfunction
function r=mtlb_setstr(s)
  if type(s)==10 then r=s; else r=asciimat(s); end
endfunction
function r=mtlb_num2str(x,f)
  if type(x)==10 then r=x; return; end, if argn(2)<2 then if and(x==int(x)) then f="%d"; else f="%.5g"; end, end, if type(f)==1 then f="%."+string(f)+"g"; end
  r=[]; for i=1:size(x,1), t=""; for j=1:size(x,2), if j>1 & argn(2)<2 then t=t+"  "; end, t=t+msprintf(f,x(i,j)); end, r=[r;t]; end
endfunction
function r=mtlb_dec2hex(d,n)
  if d==[] then r=""; return; end, r=matrix(dec2hex(real(d)),-1,1); if argn(2)<2 then n=max(length(r)); end, for k=1:size(r,1), while length(r(k))<n, r(k)="0"+r(k); end, end
endfunction
function r=mtlb_findstr(a,b)
  if length(a)<length(b) then t=a; a=b; b=t; end, r=strindex(a,b);
endfunction
function r=mtlb_strfind(s,p)
  r=strindex(s,p);
endfunction
function r=mtlb_strcmp(a,b)
  if type(a)==10 & type(b)==10 then if size(a,"*")==1 | size(b,"*")==1 then r=a==b; elseif or(size(a)<>size(b)) then r=%f; else r=and(a==b); end, else r=%f; end
endfunction
function r=mtlb_strcmpi(a,b)
  if type(a)==10 & type(b)==10 then r=mtlb_strcmp(convstr(a),convstr(b)); else r=%f; end
endfunction
//@ mtlb_fft/mtlb_ifft/mtlb_fftshift/mtlb_linspace/mtlb_logic/mtlb_beta/mtlb_legendre/mtlb_size/mtlb_realmax/mtlb_realmin|mtlb_fft(X [, n [, dim]]) ; mtlb_logic(A, op, B) ; mtlb_size(X [, dim]) ...|Matlab numerical functions: fft along the columns, comparisons as numbers, sizes.|mtlb_fft([1 2;3 4])
//! disp(clean(mtlb_fft([1 2;3 4]))), disp(clean(mtlb_ifft(mtlb_fft([1 2 3])))), disp(size(mtlb_fft([1 2 3],5))), disp(mtlb_fftshift([1 2 3 4])), disp(mtlb_logic([1 2],">",1)), disp(mtlb_linspace(0,1,3)) => 4.   6.\n -2.  -2.\n 1.   2.   3.\n 1.   5.\n 3.   4.   1.   2.\n F T\n 0.   0.5   1.
//! disp(abs(mtlb_beta(2,[1 2])-[0.5 1/6])<1e-12), disp(mtlb_legendre(1,0.5)'), [r,c]=mtlb_size([1 2 3]); disp([r c]), disp(mtlb_size(ones(2,3),2)), disp(mtlb_realmax()>1e308 & mtlb_realmin()<1e-307) => T T\n 0.5  -0.8660254\n 1.   3.\n 3.\n T
function y=mtlb_fft(x,varargin)
  y=%nl_mfft(x,-1,varargin);
endfunction
function y=mtlb_ifft(x,varargin)
  y=%nl_mfft(x,1,varargin);
endfunction
function y=%nl_mfft(x,s,L)
  n=[]; if length(L)>0 then n=L(1); end, if length(L)>1 then d=L(2); else d=firstnonsingleton(x); end
  if n<>[] then m=size(x,d); if n<m then if d==1 then x=x(1:n,:); else x=x(:,1:n); end, elseif n>m then if d==1 then x(n,size(x,2))=0; else x(size(x,1),n)=0; end, end, end, y=fft(x,s,d);
endfunction
function r=mtlb_fftshift(A,d)
  if argn(2)<2 then r=fftshift(A); elseif d>2 then r=A; elseif d==1 then n=size(A,1); r=A([ceil(n/2)+1:n 1:ceil(n/2)],:); else n=size(A,2); r=A(:,[ceil(n/2)+1:n 1:ceil(n/2)]); end
endfunction
function r=mtlb_linspace(a,b,n)
  if argn(2)<3 then n=100; end, r=linspace(a,b,n);
endfunction
function r=mtlb_logic(A,o,B)
  A=%nl_chr(A); B=%nl_chr(B); if A==[]|B==[] then r=[]; return; end, select o, case "<" then r=A<B; case "<=" then r=A<=B; case ">" then r=A>B; case ">=" then r=A>=B; case "==" then r=A==B; case "~=" then r=A<>B; case "<>" then r=A<>B; case "&" then r=(A<>0)&(B<>0); case "|" then r=(A<>0)|(B<>0); else error("mtlb_logic: unknown operator "+o); end
endfunction
function r=mtlb_beta(a,b)
  if length(a)==1 then a=a*ones(b); end, if length(b)==1 then b=b*ones(a); end, r=beta(a,b);
endfunction
function r=mtlb_legendre(n,x,nrm)
  r=legendre(n,0:n,x); if argn(2)>2 then if nrm=="sch" then for m=1:n, r(m+1,:)=(-1)^m*sqrt(2*gamma(n-m+1)/gamma(n+m+1))*r(m+1,:); end, elseif nrm=="norm" then for m=0:n, r(m+1,:)=(-1)^m*sqrt((n+0.5)*gamma(n-m+1)/gamma(n+m+1))*r(m+1,:); end, end, end
endfunction
function varargout=mtlb_size(X,d)
  if type(X)==10 then s=size(asciimat(X)); else s=size(X); end, if argn(2)>1 then if d>length(s) then varargout=list(1); else varargout=list(s(d)); end, return; end
  n=argn(1); if n<2 then varargout=list(s); else varargout=list(); for k=1:n, if k<n then if k<=length(s) then varargout(k)=s(k); else varargout(k)=1; end, else if k<=length(s) then varargout(k)=prod(s(k:$)); else varargout(k)=1; end, end, end, end
endfunction
function r=mtlb_realmax(varargin)
  r=number_properties("huge");
endfunction
function r=mtlb_realmin(varargin)
  r=number_properties("tiny");
endfunction
//@ mtlb_eval/mtlb_echo/mtlb_format/mtlb_more/mtlb_dir/mtlb_delete|mtlb_eval(str1 [, str2]) ; mtlb_format("long") ...|Matlab commands for evaluation, display and files.|mtlb_eval("x=1","x=2")
//! mtlb_eval("x=1;"); disp(x), mtlb_eval("zz=undefined_thing;","x=2;"); disp(x), mtlb_format("long"); mtlb_format("short"); mtlb_more("on"); d=mtlb_dir("."); disp(typeof(d)) => 1.\n 2.\n "st"
function varargout=mtlb_eval(a,b)
  varargout=list(); if argn(1)>0 & argn(2)<2 then e=execstr("%nl_r="+a,"errcatch"); if e==0 then varargout(1)=%nl_r; return; end, end
  s=a; if execstr(s,"errcatch")<>0 then if argn(2)<2 then error(lasterror()); end, s=b; execstr(s); end
  // the variables that the text assigns go back to the caller
  [i,f,t]=regexp(s,"/[A-Za-z_]\w*\s*(?==[^=])/"); for k=1:size(t,"*"), v=stripblanks(t(k)); if exists(v,"local") then execstr(v+"=return("+v+")"); end, end
endfunction
function mtlb_echo(varargin)
  if length(varargin)==0 then mode(abs(mode()-1)); elseif varargin(1)=="on" then mode(1); elseif varargin(1)=="off" then mode(0); end
endfunction
function mtlb_format(t,p)
  if argn(2)<1 then t="short"; end, if argn(2)>1 then t=t+p; end, select convstr(t), case "long" then format(16); case "longe" then format("e",16); case "longg" then format("v",16); case "shorte" then format("e",10); else format("v",10); end
endfunction
function mtlb_more(s)
endfunction
function r=mtlb_dir(p)
  if argn(2)<1 then p="."; end, d=dir(p); n=d.name; r=struct("name",n,"date",d.date,"bytes",d.bytes,"isdir",d.isdir);
endfunction
function mtlb_delete(A)
  if type(A)==10 then mdelete(A); else delete(A); end
endfunction
//! mtlb_echo("off"); mputl("a","mt3.txt"); mtlb_delete("mt3.txt"); disp(isfile("mt3.txt")) => F
//@ mtlb_fopen/mtlb_fprintf/mtlb_fscanf/mtlb_fread/mtlb_fwrite|fid = mtlb_fopen(name [, permission]) ; mtlb_fprintf(fid, format, ...) ...|Matlab file functions; mtlb_fopen returns -1 when it fails.|mtlb_fprintf("%d\n",5)
//! f=mtlb_fopen("mt1.txt","w"); mtlb_fprintf(f,"%d %d\n",[1 2 3 4]); mclose(f); f=mtlb_fopen("mt1.txt","r"); a=mtlb_fscanf(f,"%d"); mclose(f); disp(a'), disp(mtlb_fopen("no_such_file.zz","r")), mdelete("mt1.txt"); mtlb_fprintf("%s-%d\n","a",5); => 1.   2.   3.   4.\n -1.\n a-5
//! f=mtlb_fopen("mt2.bin","wb"); disp(mtlb_fwrite(f,[1 2 300],"int16")); mclose(f); f=mtlb_fopen("mt2.bin","rb"); a=mtlb_fread(f,3,"int16"); mclose(f); disp(a'), mdelete("mt2.bin"); => 3.\n 1.   2.   300.
function [f,msg]=mtlb_fopen(name,p)
  if argn(2)<2 then p="r"; end, msg=""; [f,e]=mopen(name,strsubst(p,"W","w")); if e<>0 then f=-1; msg="Cannot open file."; end
endfunction
function mtlb_fprintf(varargin)
  a=varargin; if type(a(1))==10 then f=-1; k=1; else f=a(1); k=2; end, if f==1 | f==2 then f=-1; end, t=a(k); v=list(); num=%t; for j=k+1:length(a), x=a(j); if type(x)==10 then num=%f; v($+1)=x; else x=%nl_chr(x); for q=1:length(x), v($+1)=x(q); end, end, end
  [i,g,m]=regexp(strsubst(t,"%%",""),"/%[-+ #0-9.]*[a-zA-Z]/"); n=size(m,"*"); if i==[] then n=0; end, s=""; if n==0 then s=msprintf(t); else j=1; while j<=length(v) | j==1, w=list(); for q=j:min(j+n-1,length(v)), w($+1)=v(q); end, if length(w)<n then break; end, s=s+%nl_sj(msprintf(t,w(:))); j=j+n; end, end
  if f==-1 then mprintf("%s",%nl_sj(s)); else mputstr(%nl_sj(s),f); end
endfunction
function r=%nl_sj(s)
  r=s(1); for k=2:size(s,"*"), r=r+ascii(10)+s(k); end
endfunction
function [r,n]=mtlb_fscanf(f,fmt,sz)
  t=mgetl(f); t=strcat(matrix(t,1,-1)," "); k=strsplit(fmt,"%"); r=[]; if strindex(fmt,"s")<>[] | strindex(fmt,"c")<>[] then r=t; n=length(t); return; end
  t=strsubst(strsubst(t,ascii(9)," "),","," "); w=tokens(t," "); for j=1:size(w,"*"), r=[r;strtod(w(j))]; end, n=length(r); if argn(2)>2 then if length(sz)==1 then r=r(1:min(n,sz)); else if sz(2)==%inf then sz(2)=ceil(n/sz(1)); end, m=min(n,prod(sz)); r=matrix([r(1:m);zeros(prod(sz)-m,1)],sz(1),sz(2)); end, end
endfunction
function c=%nl_mty(p)
  select p, case "uchar" then c="uc"; case "uint8" then c="uc"; case "schar" then c="c"; case "int8" then c="c"; case "char" then c="c"; case "int16" then c="s"; case "short" then c="s"; case "uint16" then c="us"; case "int32" then c="i"; case "int" then c="i"; case "uint32" then c="ui"; case "int64" then c="l"; case "float32" then c="f"; case "single" then c="f"; case "float64" then c="d"; case "double" then c="d"; else error("mtlb_fread/mtlb_fwrite: unknown precision "+p); end
endfunction
function [r,n]=mtlb_fread(f,sz,p)
  if argn(2)<3 then p="uchar"; end, if argn(2)<2 then sz=%inf; end, m=prod(sz); if isinf(m) then m=1e6; end, r=mget(m,%nl_mty(p),f); r=double(r(:)); n=length(r); if length(sz)>1 then if isinf(sz(2)) then sz(2)=ceil(n/sz(1)); end, r=matrix(r,sz(1),sz(2)); end
endfunction
function n=mtlb_fwrite(f,A,p)
  if argn(2)<3 then p="uchar"; end, mput(matrix(%nl_chr(A),1,-1),%nl_mty(p),f); n=size(A,"*");
endfunction
//@ mtlb_plot/mtlb_axis/mtlb_grid/mtlb_hold/mtlb_box/mtlb_close/mtlb_colordef|mtlb_plot(x, y, ...) ; mtlb_axis([xmin xmax ymin ymax]) ; mtlb_hold("on") ...|Matlab graphics commands.|mtlb_plot(1:3,[1 4 9])
//! clf(); mtlb_plot(1:3,[1 4 9]); mtlb_axis([0 4 0 10]); mtlb_grid("on"); mtlb_hold("on"); mtlb_box("on"); a=gca(); disp(a.data_bounds), f=mtlb_colordef("white"); disp(typeof(f)), mtlb_close(); => 0.   0.\n 4.   10.\n "handle"
function mtlb_plot(varargin)
  plot(varargin(:));
endfunction
function varargout=mtlb_axis(varargin)
  varargout=list(); a=gca(); X=varargin(1); if type(X)==9 then a=X; X=varargin(2); end
  if type(X)==1 then a.data_bounds=[X(1) X(3);X(2) X(4)]; a.tight_limits="on"; return; end
  select X, case "auto" then a.auto_scale="on"; case "manual" then a.auto_scale="off"; case "tight" then a.tight_limits="on"; case "equal" then a.isoview="on"; case "square" then a.cube_scaling="on"; case "off" then a.axes_visible="off"; case "on" then a.axes_visible="on"; case "ij" then a.axes_reverse=["off","on","off"]; case "xy" then a.axes_reverse=["off","off","off"]; case "state" then if a.auto_scale=="on" then m="auto"; else m="manual"; end, varargout=list(m,"on","xy"); else error("mtlb_axis: unknown option "+X); end
endfunction
function mtlb_grid(f)
  a=gca(); if argn(2)<1 then if a.grid(1)<0 then f="on"; else f="off"; end, end, if f=="on" then a.grid=[1 1]; else a.grid=[-1 -1]; end
endfunction
function mtlb_hold(f)
  a=gca(); if argn(2)<1 then if a.auto_clear=="on" then f="on"; else f="off"; end, end, if f=="on" then a.auto_clear="off"; else a.auto_clear="on"; end
endfunction
function mtlb_box(a,v)
  n=argn(2); if n<1 then a=gca(); v=[]; elseif type(a)==10 then v=a; a=gca(); elseif n<2 then v=[]; end, if v==[] then if a.box=="on" then v="off"; else v="on"; end, end, a.box=v;
endfunction
function mtlb_close(h)
  if argn(2)<1 then close(); else close(h); end
endfunction
function r=mtlb_colordef(f,c)
  if argn(2)<2 then c=f; f=gcf(); end, if c=="black" then f.background=color("black"); a=gca(); a.background=color("black"); a.foreground=color("white"); a.font_color=color("white"); else f.background=color("white"); a=gca(); a.background=color("white"); a.foreground=color("black"); a.font_color=color("black"); end, r=f;
endfunction
