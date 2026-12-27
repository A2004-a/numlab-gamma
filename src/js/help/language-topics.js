/* Help pages on the language itself: operators, keywords, types, conversions, and topics that are not functions */
addHelp(`cat:Language topics
backslash|x = A \\ b ; x = A .\\ B|Left division: solution of A*x = b (least squares when A is not square). .\\ divides element by element: B./A.|[2 0;0 4]\\[2;4]
comma|[a, b] ; f(x, y) ; x = 1, y = 2|Separates columns, arguments, indices and instructions. After an instruction it lets the result be shown; a semicolon hides it.|x = 1, y = 2
semicolon|[a; b] ; x = 1;|Separates rows of a matrix; at the end of an instruction it hides the result.|A = [1 2; 3 4]
comments|// text ; /* text */|Text that is not run: to the end of the line, or between /* and */ on one or more lines.|x = 3 // three
comparison/equal/less|a == b ; a <> b ; a ~= b ; a < b ; a <= b ; a > b ; a >= b|Element-by-element comparison; the result is boolean. A single = assigns.|1:3 == [1 5 3]
dollar|x($) ; x($-1) ; x($+1) = v|Last index of a dimension. x($+1) adds an element.|x = 1:5; x($-1)
hat|a ^ b ; a .^ b ; a ** b|Power. A square matrix with an integer exponent is multiplied by itself; .^ works element by element.|[1 2;3 4]^2
star/slash|a * b ; a .* b ; a / b ; a ./ b ; a .*. b|Product and right division of matrices; with a point, element by element. .*. is the Kronecker product.|[1 2] .* [3 4]
tilde|~x ; [~, k] = f(x)|Logical not. In a list of outputs it skips one.|~[%t %f]
quote|A' ; A.' ; "text" ; 'text'|After a matrix: conjugate transpose, and .' without conjugation. Around text: a string; a quote inside is doubled.|"say ""hi"""
percent|%pi %e %i %eps %inf %nan %t %f %s %z|First character of the predefined constants and of the names of overloading functions.|%pi
parentheses|x(i, j) ; f(x) ; (a + b) * c|Indices, arguments of functions and order of the operations.|x = [4 5 6]; x(2)
operator_expand|x += 1 ; x -= 1 ; x *= 2 ; x /= 2 ; x ^= 2 ; x++ ; x--|Short forms that change a variable.|x = 1; x += 2; x
symbols|+ - * / \\ ^ ' . , ; : $ ~ & \\| == <> < > ( ) [ ] { } // " %|The symbols of the language: see plus, star, slash, backslash, hat, quote, comma, semicolon, colon, dollar, tilde, comparison, parentheses, brackets, comments and percent.|
arguments|arguments ... end|Block after the first line of a function that checks its inputs: size, type, validation functions and default values.|
do/then|for k = 1:3 do ... end ; while c do ... end ; if c then ... end|Optional words after for, while, if, elseif and case. A comma, a semicolon or a new line does the same.|for k = 1:2 do disp(k), end
global|global a b|Variables shared by the workspace and by all the functions that declare them.|global G; G = 7; function r=f(), global G; r=G; endfunction; f()
ans|ans|Result of the last expression that was not assigned.|2+3; ans*2
boolean|%t ; %f ; x > 0|True and false. & (and), \\| (or), ~ (not), and(), or(), find(). In a sum they count as 1 and 0.|x = [1 -2 3] > 0; sum(x)
matrices|[1 2;3 4] ; zeros(m,n) ; ones(m,n) ; eye(m,n) ; rand(m,n)|The basic type: numbers, complex numbers, booleans, strings, integers or polynomials in rows and columns. zeros(3) and eye(3) are 3x3 here (1x1 in Scilab).|A = [1 2;3 4]; size(A)
hypermatrices|x = zeros(2,3,4) ; x(i,j,k)|Arrays with more than two dimensions. matrix() changes the dimensions, permute() their order.|x = matrix(1:8,2,2,2); x(:,:,2)
strings|"abc" ; ["a" "b"] ; s + t|Text and matrices of text. + joins; length() counts characters, size() the elements.|["a";"b"] + "1"
rational|p / q ; r.num ; r.den|Ratio of polynomials, simplified after every operation.|s = poly(0,"s"); r = 1/(s+1); r.den
functions|function [y1, y2] = f(x1, x2) ... endfunction|User functions are values: they can be passed as arguments. varargin, varargout, argn and default values give a free number of arguments.|function y=twice(f,x), y=f(f(x)); endfunction; twice(sqrt,16)
library/macro|lib(dir) ; genlib(name, dir)|Sets of functions kept in files. A macro is a function written in the Scilab language.|
names|a, x1, my_var, %z, #n|Names of variables start with a letter, _, %, # or ! and are case-sensitive.|my_var = 1; My_var = 2; my_var
varargin/varargout|function varargout = f(varargin)|Lists that hold any number of inputs or outputs.|function n=f(varargin), n=length(varargin); endfunction; f(1,"a",%t)
extraction|x(i) ; x(i,j) ; x(:,j) ; x(%b) ; l(i) ; s.f|Reads elements by number, by boolean mask, by name, with : for all and $ for the last. A vector of indices repeats and orders the elements.|A = [1 2;3 4]; A(:,2)
insertion|x(i,j) = v ; x(:,j) = [] ; s.f = v ; l(i) = v|Changes elements; the matrix grows when necessary, and [] deletes rows, columns or elements.|A = [1 2;3 4]; A(:,1) = []
overloading|function r = %a_op_b(x, y) ; %a_fun(x) ; %a_p(x) ; %a_e(i, x) ; %b_i_a(i, v, x)|Gives operators, display, indices and functions a meaning for your own types (mlist and tlist). Codes: a add, s subtract, m multiply, r divide, x .*, d ./, p power, o ==, n <>, c [a b], f [a;b], t transpose.|M = mlist(["mt","v"],5); function r=%mt_a_s(m,x), r=m.v+x; endfunction; M + 2
external|f ; "f" ; list(f, a, b)|A function given to another one (fsolve, ode, intg, optim ...), with its extra parameters in a list.|function y=g(x,a), y=x^2-a; endfunction; fsolve(1,list(g,4))
printf_conversion|%d %i %u %o %x %X %f %e %g %s %c %% ; %5.2f %-8s %+d %05d|Conversions of the printf functions: flags (- + 0 space), width, precision and type. Every row of matrix arguments uses the format again.|msprintf("%05.1f\\|%-4s\\|",%pi,"ab")
error_table|"%s: Wrong type for input argument #%d: A string expected."|Standard error messages: number, type, size and value of the arguments. Fill them with msprintf and give them to error().|msprintf("%s: Wrong number of input arguments: %d expected.","f",2)
startup|startup file|Instructions run when NumLab Gamma opens: see Preferences.|
scilab|Scilab and NumLab Gamma|NumLab Gamma is an independent program that runs the Scilab language in a browser. It is not made by the Scilab team. Differences are listed in docs/SCILAB-COMPARISON.md.|getversion()
console|Console|Commands are typed after -->. Up and Down recall earlier commands, Tab completes, clc clears.|
cat:Graphics
LineSpec|"r--o" ; "bo" ; "g:"|Colour (r g b c m y k w), line (- -- : -.) and mark (+ o * . x s d ^ v > < p) of plot, in any order.|plot(1:5,"r--o")
GlobalProperty|plot(x, y, "LineWidth", 2, "Color", "red", ...)|Name and value pairs after the data: Color, LineStyle, LineWidth, Marker, MarkerSize, MarkerEdgeColor, MarkerFaceColor.|plot(1:5,"LineWidth",3); e=gce();
anti_aliasing/pixel_drawing_mode|f.anti_aliasing = "off" ; f.pixel_drawing_mode = "copy"|Properties of the figure, kept for programs that set them. The browser always smooths and always draws in copy mode.|f=gcf(); f.anti_aliasing="off"; f.anti_aliasing
cat:Differential equations
Callback/Events/Jacobian|cvode(f, tspan, y0, callback=fun) ; events=fun ; jacobian=fun|Options of the SUNDIALS solvers (cvode, arkode, ida): function called at every step, function whose zeros are looked for, and derivative of the right-hand side.|
ode_root/dae_root|[y, rd] = ode("root", y0, t0, t, f, ng, g) ; [y, nn] = dae("root", x0, t0, t, res, ng, surface)|Integration that stops where a function of the state crosses zero.|function yd=f(t,y), yd=1; endfunction; function z=g(t,y), z=y-2; endfunction; [y,rd]=ode("root",0,0,5,f,1,g); rd(1)
ode_optional_output|[y, w, iw] = ode(...)|Work arrays of the solver, which allow a new call to go on from the last point.|
cat:Control systems
arma|ar = armac(a, b, d, ny, nu, sig)|Models A(z^-1) y = B(z^-1) u + D(z^-1) sig e. armac builds one, armap displays it, armax and armax1 identify it, arsimul simulates it and armap2p gives its polynomials.|ar=armac([1,2],[3,4],1,1,1,1); ar("a")
cat:Optimization
overview|neldermead ; optimsimplex ; fminsearch|Direct search without derivatives: fminsearch is the short way; neldermead_new gives every setting; optimsimplex works on the simplex itself.|function y=f(x), y=sum((x-1).^2); endfunction; norm(fminsearch(f,[0 0])-[1 1])<1e-3`);
