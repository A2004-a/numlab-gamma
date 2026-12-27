//@ cat:Graphics III
//@ plotimplicit|plotimplicit(fun [,x, y])|Curve fun(x,y)=0. fun is a function or a text such as "x^2+y^2=1".|clf(); plotimplicit("x^2+y^2=1",-1.5:0.05:1.5,-1.5:0.05:1.5)
//! clf(); plotimplicit("x^2+y^2=1",-1.5:0.1:1.5,-1.5:0.1:1.5); a=gca(); disp(length(a.children)>0) => T
function plotimplicit(f,x,y)
  if argn(2)<2 then x=linspace(-1,1,61); end
  if argn(2)<3 then y=linspace(-1,1,61); end
  Z=zeros(length(y),length(x)); s=type(f)==10; if s then p=strsplit(f,"="); g=p(1); if size(p,"*")>1 then g="("+p(1)+")-("+p(2)+")"; end, deff("z=nl_implicit__(x,y)","z="+g); f=nl_implicit__; end
  for i=1:length(y), for j=1:length(x), Z(i,j)=f(x(j),y(i)); end, end
  contour(x,y,Z,[0 0]);
endfunction
//@ paramfplot2d|paramfplot2d(f, x, theta)|Curves of f(x,t) for each t in theta, drawn together.|function y=pf(x,t),y=sin(x*t),endfunction; clf(); paramfplot2d(pf,0:0.1:6,1:3)
//! function y=pf(x,t), y=sin(x*t), endfunction; clf(); paramfplot2d(pf,0:0.1:6,1:3); a=gca(); disp(length(a.children)) => 3.
function paramfplot2d(f,x,th)
  held__=ishold(); hold("on");
  for t=th, plot(x,f(x,t)); end
  if ~held__ then hold("off"); end
endfunction
//@ name2rgb/rgb2name/color_list|name2rgb("red")|Red, green and blue (0-255) of a color name, the name of a color, and the list of names.|name2rgb("orange")
//! disp(name2rgb("orange")) => 255.   165.
//! disp(rgb2name(0,0,255)) => "blue"
function [n,c]=%nl_colors()
  n=["black";"white";"red";"green";"blue";"yellow";"cyan";"magenta";"gray";"orange";"purple";"brown";"pink";"navy";"gold";"silver";"maroon";"olive";"teal";"violet";"salmon";"coral";"khaki";"indigo";"turquoise"];
  c=[0 0 0;255 255 255;255 0 0;0 255 0;0 0 255;255 255 0;0 255 255;255 0 255;190 190 190;255 165 0;160 32 240;165 42 42;255 192 203;0 0 128;255 215 0;192 192 192;176 48 96;128 128 0;0 128 128;238 130 238;250 128 114;255 127 80;240 230 140;75 0 130;64 224 208];
endfunction
function r=name2rgb(s)
  [n,c]=%nl_colors(); r=[]; for k=1:size(n,"*"), if n(k)==convstr(s) then r=c(k,:); end, end
endfunction
function r=rgb2name(a,b,d)
  if argn(2)==1 then b=a(2); d=a(3); a=a(1); end
  [n,c]=%nl_colors(); r=[]; for k=1:size(n,"*"), if c(k,1)==a & c(k,2)==b & c(k,3)==d then r=n(k); return; end, end
endfunction
function r=color_list()
  r=%nl_colors();
endfunction
//@ milk_drop|z = milk_drop(x, y)|Demonstration surface that looks like a drop falling in milk.|x=-2:0.1:2; clf(); surf(x,x,milk_drop(x,x))
//! disp(size(milk_drop(-1:1,-1:1))) => 3.   3.
function z=milk_drop(x,y)
  z=zeros(length(x),length(y)); for i=1:length(x), for j=1:length(y), q=x(i)^2+y(j)^2; z(i,j)=(q+1)*exp(-q)*cos(4*sqrt(q)); end, end
endfunction
//@ titlepage|titlepage(text)|Shows a text in the middle of an empty figure.|clf(); titlepage("Results")
//! clf(); titlepage("Results"); disp(1) => 1.
function titlepage(s)
  plot2d([0 1],[0 1],0); xstring(0.4,0.5,s);
endfunction
