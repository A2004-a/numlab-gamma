/* ============================ UI ============================ */
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
};

const HELPDOC = String.raw`cat:Elementary math
sin/cos/tan|sin(x)|Sine, cosine and tangent of x (radians), element-wise.|sin(%pi/6)
asin/acos/atan|asin(x)|Inverse sine, cosine and tangent (result in radians).|atan(1)*4
sinh/cosh/tanh|sinh(x)|Hyperbolic functions, element-wise.|tanh([0 1 2])
atan2|atan2(y, x)|Four-quadrant arctangent of y/x.|atan2(1, -1)
exp|exp(x)|e raised to the power x.|exp(1)
log/log10/log2|log(x)|Natural logarithm (log10 and log2 for other bases).|log10(1000)
log1p/expm1|log1p(x)|Accurate log(1+x) and exp(x)-1 for small x.|log1p(1e-10)
sqrt|sqrt(x)|Square root of a non-negative number.|sqrt([4 9 16])
cbrt|cbrt(x)|Cube root.|cbrt(27)
nthroot|nthroot(x, n)|Real n-th root (works for negative x with odd n).|nthroot(-8, 3)
abs|abs(x)|Absolute value, element-wise.|abs([-3 2 -1])
sign|sign(x)|-1, 0 or 1 according to the sign of x.|sign([-5 0 5])
floor/ceil/round/fix|floor(x)|Round toward -inf, +inf, nearest, or zero.|round(2.5)
modulo|modulo(x, y)|Remainder x - y.*int(x./y): it takes the sign of x, as in Scilab.|modulo(-7, 3)
pmodulo|pmodulo(x, y)|Positive remainder x - abs(y).*floor(x./abs(y)).|pmodulo(-7, 3)
mod|mod(x, y)|Remainder with the sign of y (MATLAB name).|mod(-7, 3)
rem|rem(x, y)|Remainder of x/y with the sign of x.|rem(-7, 3)
hypot|hypot(a, b)|sqrt(a^2 + b^2) without overflow.|hypot(3, 4)
factorial|factorial(n)|n! for non-negative integers.|factorial(5)
nchoosek|nchoosek(n, k)|Binomial coefficient.|nchoosek(5, 2)
gcd/lcm|gcd(a, b)|Greatest common divisor and least common multiple.|gcd(12, 18)
isprime|isprime(n)|True where n is a prime number.|isprime(1:10)
primes|primes(n)|All primes up to n.|primes(30)
factor|factor(n)|Prime factors of n.|factor(360)
isnan/isinf|isnan(x)|True where x is Nan (or +-Inf).|isnan([1 %nan 3])
deg2rad/rad2deg|deg2rad(d)|Convert degrees to radians (and back).|deg2rad(180)
cat:Matrices
linspace|linspace(a, b, n)|n evenly spaced points from a to b (default 100).|linspace(0, 1, 5)
zeros/ones|zeros(m, n)|Matrix filled with 0 (or 1).|ones(2, 3)
eye|eye(n)|Identity matrix.|eye(3)
rand|rand(m, n)|Uniform random numbers in [0,1). rand('seed', k) or rng(k) makes the sequence repeatable.|rand(2, 2)
randn|randn(m, n)|Normally distributed random numbers.|randn(1, 3)
diag|diag(v)|Diagonal matrix from a vector, or the diagonal of a matrix.|diag([1 2 3])
size|size(A)|Rows and columns. [r,c] = size(A) also works.|size(ones(2, 5))
length/numel|length(A)|Largest dimension (length) or element count (numel).|numel(ones(3, 4))
isempty|isempty(A)|True for an empty matrix.|isempty([])
reshape|reshape(A, r, c)|Same elements in a new shape (column order).|reshape(1:6, 2, 3)
repmat|repmat(A, m, n)|Tile A m-by-n times.|repmat([1 2], 2, 2)
fliplr/flipud|fliplr(A)|Flip left-right (or up-down).|fliplr(1:4)
circshift|circshift(v, k)|Circularly shift a vector by k places.|circshift(1:5, 2)
triu/tril|triu(A, k)|Upper (or lower) triangular part of A.|triu(ones(3, 3))
unique|unique(v)|Sorted values without duplicates.|unique([3 1 3 2 1])
find|find(cond)|Indices of non-zero elements (column-wise). [i, j] = find(A) gives rows and columns.|find([5 0 7] > 1)
sort|sort(v, 'd')|Sort ascending (or 'd' descending). [s,i] = sort(v) also returns the order.|sort([3 1 2])
cumsum/cumprod|cumsum(v)|Running sum (or product).|cumsum(1:5)
cummax/cummin|cummax(v)|Running maximum (or minimum).|cummax([1 3 2 5 4])
diff|diff(v)|Differences between neighbouring elements.|diff([1 4 9 16])
meshgrid|[X, Y] = meshgrid(x, y)|Coordinate grids for evaluating functions of two variables.|[X, Y] = meshgrid(1:3, 1:2)
isequal|isequal(a, b)|True if both have the same size and values.|isequal([1 2], [1 2])
any/all|any(A, dim)|True if any (or all) elements are non-zero, optionally along a dimension.|all([1 1 0])
cat:Statistics
sum/prod|sum(A, dim)|Sum (or product). dim 1 or 'r' gives column results, 2 or 'c' row results.|sum([1 2; 3 4], 'r')
mean/median|mean(A, dim)|Average (or median), optionally along a dimension.|mean([1 2 3 10])
variance/var|variance(A, dim)|Sample variance.|variance([1 2 3 4])
stdev/std|stdev(A, dim)|Sample standard deviation.|stdev([2 4 4 4 5 5 7 9])
max/min|max(A)|Largest (smallest) element. [m,i] = max(v) also gives the index; max(A,B) works element-wise.|max([3 9 2])
trapz|trapz(x, y)|Trapezoidal integration of sampled data.|trapz(0:0.1:1, (0:0.1:1).^2)
cumtrapz|cumtrapz(x, y)|Cumulative trapezoidal integral.|cumtrapz(1:4)
cat:Statistics (extended)
mode|mode(x)|Most frequent value (smallest on ties). [m, f] = mode(x) also returns the count.|mode([1 3 3 2 2 3])
range|range(x)|Largest minus smallest value.|range([4 9 1])
iqr|iqr(x)|Interquartile range.|iqr(1:10)
quantile/percentile/prctile|quantile(x, p)|Quantiles for probabilities p in [0,1] (percentile and prctile take percent). Interpolates like Octave/Matlab.|quantile(1:10, [0.25 0.5 0.75])
skewness|skewness(x)|Third standardised moment (biased estimate).|skewness([1 2 3 10])
kurtosis|kurtosis(x)|Fourth standardised moment (3 for a normal distribution).|kurtosis([1 2 3 4 10])
rms|rms(x)|Root mean square.|rms([3 4])
zscore|zscore(x)|Standardise to mean 0 and standard deviation 1 (per column for matrices).|zscore([1 2 3 4])
cov|cov(x, y)|Covariance matrix of two vectors, or of the columns of a matrix.|cov([1 2 3 4], [2 4 5 9])
corrcoef/corr|corr(x, y)|Correlation: corr gives one value for two vectors, corrcoef a matrix.|corr([1 2 3 4], [2 4 5 9])
histc|histc(x, edges)|Count the values falling in each bin [e(k), e(k+1)).|histc([1 2 2 3 5], 1:5)
movmean|movmean(x, k)|Moving average over a window of k points.|movmean(1:6, 3)
nanmean/nansum|nanmean(x)|Mean (or sum) that ignores Nan values.|nanmean([1 %nan 3])
summary|summary(x)|Print n, mean, std, quartiles, minimum and maximum.|summary([2 4 4 4 5 5 7 9])
cat:Probability and random
rng|rng(seed)|Seed the generator so results repeat. rng('shuffle') makes it unpredictable again.|rng(1); rand(1, 2)
randi|randi(imax, m, n)|Random integers from 1 to imax, or from [lo hi].|rng(3); randi([5 9], 1, 5)
randperm|randperm(n)|Random permutation of 1..n.|rng(2); randperm(5)
normrnd|normrnd(mu, sigma, m, n)|Normally distributed random numbers.|rng(4); normrnd(10, 2, 1, 3)
normpdf/normcdf/norminv|normcdf(x, mu, sigma)|Normal distribution: density, cumulative probability and inverse (mu = 0, sigma = 1 by default).|normcdf(1.96)
erf/erfc/erfinv|erf(x)|Error function, its complement and its inverse.|erf(1)
gamma/gammaln/beta|gamma(x)|Gamma function, log-gamma and beta function.|gamma(5)
binopdf|binopdf(k, n, p)|Binomial probability of k successes in n trials.|binopdf(3, 10, 0.5)
poisspdf|poisspdf(k, lambda)|Poisson probability of k events.|poisspdf(2, 3)
cat:Linear algebra
det|det(A)|Determinant of a square matrix.|det([1 2; 3 4])
inv|inv(A)|Inverse. To solve A*x = b use x = A \ b (least squares if A is not square).|inv([2 0; 0 4])
transpose|transpose(A)|Transpose (same as A').|transpose([1 2 3])
trace|trace(A)|Sum of the diagonal.|trace(eye(3))
rank|rank(A)|Number of independent rows.|rank([1 2; 2 4])
norm|norm(A, p)|Vector or matrix norm: p = 1, 2, 'inf' or 'fro'.|norm([3 4])
cond|cond(A)|2-norm condition number.|cond([1 2; 3 4])
eig|eig(A)|Eigenvalues (real only). [V, D] = eig(A) also returns unit eigenvectors.|[V, D] = eig([4 1; 2 3])
lu|[L, U, P] = lu(A)|LU factorisation with partial pivoting: P*A = L*U.|[L, U, P] = lu([1 2; 3 4])
qr|[Q, R] = qr(A)|QR factorisation.|[Q, R] = qr([1 2; 3 4])
dot|dot(a, b)|Dot product.|dot([1 2 3], [4 5 6])
cross|cross(a, b)|Cross product of 3-element vectors.|cross([1 0 0], [0 1 0])
kron|kron(A, B)|Kronecker product.|kron(eye(2), [1 2])
svd|svd(A)|Singular values, largest first. [U, S, V] = svd(A) gives the economy-size factorisation A = U*S*V'.|svd([3 0; 0 4])
pinv|pinv(A)|Moore-Penrose pseudo-inverse.|pinv([1 2; 3 4; 5 6])
null|null(A)|Orthonormal basis of the null space.|null([1 1; 1 1])
orth|orth(A)|Orthonormal basis of the column space.|orth([1 2; 2 4])
chol|chol(A)|Upper triangular R with R'*R = A for a symmetric positive definite A.|chol([4 2; 2 3])
expm|expm(A)|Matrix exponential.|expm([0 1; 0 0])
rref|rref(A)|Reduced row echelon form. [R, p] = rref(A) also returns the pivot columns.|rref([1 2 3; 4 5 6; 7 8 10])
linsolve|linsolve(A, b)|Solve A*x = b (same as A \ b; non-square systems are solved in the least-squares sense).|linsolve([2 1; 1 3], [3; 5])
poly|poly(A)|Characteristic polynomial of a square matrix, or the polynomial with the given roots when passed a vector.|poly([1 2; 3 4])
magic|magic(n)|Magic square of order n.|magic(4)
hilb/vander/toeplitz|toeplitz(c, r)|Special matrices: Hilbert, Vandermonde and Toeplitz.|toeplitz([1 2 3])
issymmetric/isdiag|issymmetric(A)|Structure tests.|issymmetric([1 2; 2 1])
cat:Polynomials and interpolation
polyfit|polyfit(x, y, n)|Least-squares polynomial of degree n (highest power first).|polyfit(1:5, [2 4 6 8 10], 1)
polyval|polyval(p, x)|Evaluate a polynomial.|polyval([1 0 -1], 3)
roots|roots(p)|Real roots of a polynomial.|roots([1 -3 2])
conv|conv(a, b)|Polynomial multiplication / convolution.|conv([1 1], [1 -1])
interp1|interp1(x, y, xq, method)|Interpolate: 'linear' (default), 'nearest', 'previous', 'next' or 'spline'.|interp1(1:3, [10 20 15], 2.5)
cat:Calculus and solvers
integral/quad/intg|integral(f, a, b)|Numerical integral of f over [a,b]; limits may be +-%inf.|integral(@(x) x.^2, 0, 3)
fzero|fzero(f, x0)|Root of f near x0 (or inside the bracket [a b]).|fzero(@(x) cos(x) - x, 0.5)
fsolve|fsolve(x0, f)|Solve f(x) = 0 for a scalar or a system of equations.|fsolve([1; 1], @(v) [v(1)^2 + v(2)^2 - 4; v(1) - v(2)])
fminsearch|fminsearch(f, x0)|Minimise f starting at x0 (Nelder-Mead).|fminsearch(@(p) (p(1)-1)^2 + (p(2)-2)^2, [0 0])
fminbnd|fminbnd(f, a, b)|Minimise a scalar function on [a,b].|fminbnd(@(x) (x-2)^2, 0, 5)
ode45|[t, y] = ode45(f, [t0 tf], y0)|Solve y' = f(t,y) with adaptive Runge-Kutta.|[t, y] = ode45(@(t,y) -y, [0 2], 1);
ode|y = ode(y0, t0, t, f)|Solve y' = f(t,y) and return y at the times in t.|ode(1, 0, [1 2], @(t,y) -y)
feval|feval(f, args)|Call a function handle or function name.|feval(@sin, 0)
arrayfun|arrayfun(f, A)|Apply a scalar function to every element.|arrayfun(@(x) x^2, 1:4)
func2str/str2func|func2str(f)|Convert a handle to text and back.|func2str(@(x) x + 1)
cat:Strings and output
disp|disp(x)|Display a value without its name.|disp([1 2 3])
printf/mprintf|printf(fmt, args)|Formatted output. Formats: %d %f %e %g %s %c %x %o with flags - + 0 and width, e.g. %-8s %05d %+.2f.|printf('%05d, %+.2f\n', 42, %pi)
sprintf/msprintf|sprintf(fmt, args)|Formatted text returned as a string.|sprintf('%d items', 3)
string|string(x)|Convert a number to text.|string(3.5)
upper/lower|upper(s)|Change case of a string.|upper('abc')
strcat|strcat(a, b)|Join strings.|strcat('ab', 'cd')
strlen|strlen(s)|Number of characters.|strlen('hello')
typeof|typeof(x)|Type name: constant, boolean, string or function.|typeof(1 == 1)
format|format('long')|Number display: 'short' (5 digits), 'long' (15) or a digit count.|format('long'); %pi
cat:Text processing
strrep|strrep(s, old, new)|Replace every occurrence of old in s.|strrep('hello world', 'o', '0')
strtrim|strtrim(s)|Remove leading and trailing blanks.|strtrim('  hi  ')
strfind/strindex|strfind(s, pat)|Positions where pat occurs in s.|strfind('abcabc', 'bc')
strcmp/strcmpi|strcmp(a, b)|Compare two strings (strcmpi ignores case).|strcmpi('ABC', 'abc')
strncmp/strncmpi|strncmp(a, b, n)|Compare the first n characters.|strncmp('hello', 'help', 3)
startsWith/endsWith/contains|startsWith(s, p)|Test the beginning, the end or any part of a string.|contains('numerical', 'meri')
strrev/flipstr|strrev(s)|Reverse a string.|strrev('abc')
substr/part|part(s, idx)|Characters of s at the given positions. s(2:4) and s(end) work too.|part('numlab', 1:3)
blanks|blanks(n)|A string of n spaces.|['[' blanks(3) ']']
toupper/tolower|toupper(s)|Same as upper / lower.|tolower('ABC')
double/ascii|double(s)|Character codes of a string.|double('AB')
char|char(codes)|Build a string from character codes.|char([72 105])
num2str|num2str(x, fmt)|Number to text. The optional second argument is a digit count or a printf format.|num2str(pi, 8)
int2str|int2str(x)|Round a number and convert it to text.|int2str(2.7)
mat2str|mat2str(A)|Matrix as text that can be evaluated again.|mat2str([1 2; 3 4])
str2double|str2double(s)|Text to number (Nan when invalid).|str2double('3.5e2')
str2num|str2num(s)|Evaluate text as an expression or matrix.|str2num('[1 2 3] * 2')
dec2bin/dec2hex|dec2bin(n, len)|Convert a number to a binary or hexadecimal string.|dec2bin(10, 8)
bin2dec/hex2dec|bin2dec(s)|Convert a binary or hexadecimal string to a number.|hex2dec('FF')
regexprep|regexprep(s, pat, rep)|Replace regular-expression matches; $1 refers to a group.|regexprep('a1b22', '[0-9]+', '#')
regexp|regexp(s, pat, opt)|Regular-expression search. opt: 'start' (default), 'end', 'match' (first match), 'tokens' (first group), 'count'.|regexp('ab12cd345', '[0-9]+', 'match')
strtok|[tok, rest] = strtok(s, delim)|Split off the first token (default delimiters are white space).|[t, r] = strtok('alpha beta gamma')
ischar/isnumeric/islogical|ischar(x)|Type tests.|isnumeric(5)
isspace/isdigit/isletter/isupper/islower|isdigit(s)|Per-character tests.|isdigit('a1b2')
date/clock/time|clock()|Current date as text, [y m d h m s], or seconds since 1970.|clock()
cat:Indexing and sets
end|x(end)|Inside an index, end is the last row, column or element: x(end), x(2:end), A(end, 1). Linear indices count down the columns.|x = 10:10:50; x(end-1)
x(mask)|x(x > 2)|Logical indexing: a true/false array picks matching elements; on the left of = it replaces them.|x = [5 1 8 3]; x(x > 2)
x(i)=[]|x(2) = []|Delete elements, rows or columns by assigning the empty matrix: A(2,:) = [] removes row 2, A(:,1) = [] removes column 1.|A = [1 2 3; 4 5 6; 7 8 9]; A(2,:) = []
ismember|ismember(a, s)|True where elements of a occur in the set s.|ismember([1 5 3], [3 4 5])
union/intersect/setdiff|union(a, b)|Sorted union, intersection or difference of two vectors.|setdiff([1 2 3 4], [2 4])
nnz|nnz(A)|Number of non-zero elements.|nnz([1 0 2 0])
sub2ind/ind2sub|sub2ind([r c], i, j)|Convert between row/column pairs and column-wise linear indices.|sub2ind([3 4], 2, 3)
isrow/iscolumn/isvector/isscalar|isrow(A)|Shape tests.|isvector([1 2 3])
horzcat/vertcat|horzcat(a, b)|Concatenate side by side (or on top of each other).|vertcat([1 2], [3 4])
colon|colon(a, b)|Same as a:b; colon(a, s, b) is a:s:b.|colon(1, 2, 9)
ndims|ndims(A)|Number of dimensions (always 2).|ndims(ones(2, 2))
cat:Control flow and errors
select/switch|select expr, case v then ..., else ..., end|Choose a branch by value. A case may list several values like [2 3]; strings match by text. switch is an alias.|x = 2; select x, case 1, disp('one'), case [2 3], disp('two or three'), else, disp('other'), end
try/catch|try ... catch err ... end|Run code and recover from errors; err receives the message.|try, error('boom'), catch e, disp(e), end
lasterr|lasterr()|Message of the most recent error caught by try/catch.|try, error('oops'), catch, end; lasterr()
error|error(fmt, args)|Raise an error; formats like sprintf when extra arguments are given.|try, error('bad value %d', 7), catch e, disp(e), end
warning|warning(fmt, args)|Print a warning message and continue.|warning('check %s', 'input')
assert|assert(cond, msg)|Stop with an error when cond is false; assert(a, b, tol) compares values.|assert(1 + 1 == 2)
nargin/nargout|nargin|Inside a function: number of arguments passed in and outputs requested.|function y = f(a, b), if nargin < 2 then b = 10, end, y = a + b, endfunction, f(1)
cat:Graphics
plot/plot2d|plot(x, y, 'r--')|Line plot. Styles: colors rgbkmcy, lines - -- -. :, markers o + x * . Matrix y plots one line per column.|plot(0:0.1:6, sin(0:0.1:6), 'r')
clf/figure|clf()|Clear the figure (or open the graphic window).|clf()
title/xlabel/ylabel|title('text')|Axis texts.|title('My plot')
legend|legend('a', 'b')|Legend entries in plotting order.|legend('signal')
xgrid/grid|xgrid()|Toggle the grid of the current axes.|xgrid()
semilogx/semilogy/loglog|semilogy(x, y)|Plot with logarithmic axes.|semilogy(1:10, exp(1:10))
scatter|scatter(x, y, 'r')|Markers only.|scatter(rand(1, 20), rand(1, 20))
bar|bar(x, y)|Bar chart.|bar([3 5 2])
hist|hist(data, nbins)|Histogram plot. [n, c] = hist(data, nbins) returns the counts and bin centres without plotting.|hist(randn(1, 300), 12)
imagesc|imagesc(A)|Heat-map of a matrix.|imagesc(rand(8, 8))
axis|axis([x0 x1 y0 y1])|Set limits; axis('equal') keeps equal scales; axis('tight') resets.|axis('equal')
xlim/ylim|xlim([a b])|Set the limits of one axis.|xlim([0 5])
text|text(x, y, 'label')|Write a label at data coordinates.|text(1, 1, 'peak')
subplot|subplot(m, n, k)|Select panel k of an m-by-n grid.|subplot(2, 1, 1)
fplot|fplot(f, [a b])|Plot a function handle over an interval.|fplot(@(x) sin(x)./x, [-20 20])
cat:Files and workspace
ls/dir|ls()|List files in the workspace.|ls()
pwd|pwd()|Current directory.|pwd()
exec|exec('file.sce')|Run a script file.|exec('demo_loops.sce')
csvRead|csvRead('f.csv')|Read numbers from a CSV file (a text header line is skipped).|csvWrite([1 2;3 4],'data.csv'); csvRead('data.csv')
csvWrite|csvWrite(A, 'f.csv')|Write a matrix to a CSV file.|csvWrite([1 2; 3 4], 'm.csv')
fileread|fileread('f')|Contents of a file as one string.|mputl('hello','m.txt'); fileread('m.txt')
mputl|mputl(text, 'f')|Write a string to a file.|mputl('hello', 'note.txt')
isfile/deletefile|isfile('f')|Test for (or delete) a file.|isfile('m.csv')
save/load|save('f.json', 'x', 'y')|Save variables to a file and load them again.|x = 5; save('x.json', 'x')
who/whos|whos()|List variables (whos adds sizes and types).|whos()
clear|clear x y|Remove variables (all when called without names).|clear
exists/isdef|exists('x')|1 for a variable, 2 for a function, 0 otherwise.|exists('sin')
clc|clc()|Clear the console.|clc()
tic/toc|tic(); toc()|Stopwatch: seconds since tic.|tic(); toc()
help/apropos|help('sin')|Show help for a function, or search all help texts.|apropos('root')
ver|ver()|NumLab Gamma version.|ver()
`;
const DOC = {}, DOC_CATS = [];
/* names|signature|description|example. A | inside brackets or quotes of the signature, a || operator, a | written \\|, and any | in the example are text. */
function splitHelp(l0) {
  const l = l0.replace(/\\\|/g, '\x01'), back = p => p.map(t => t.replace(/\x01/g, '|'));
  const end = (from, nested) => {
    let depth = 0, q = false;
    for (let i = from; i < l.length; i++) {
      const c = l[i];
      if (nested && c === '"') q = !q;
      else if (q) continue;
      else if (nested && '([{'.includes(c)) depth++;
      else if (nested && ')]}'.includes(c)) depth--;
      else if (c === '|') { if (l[i + 1] === '|') { i++; continue; } if (depth <= 0) return i; }
    }
    return -1;
  };
  const a = l.indexOf('|'); if (a < 0) return back([l]);
  let b = end(a + 1, true); if (b < 0) b = end(a + 1, false); if (b < 0) return back([l.slice(0, a), l.slice(a + 1)]);
  const c = end(b + 1, false);
  return back(c < 0 ? [l.slice(0, a), l.slice(a + 1, b), l.slice(b + 1)] : [l.slice(0, a), l.slice(a + 1, b), l.slice(b + 1, c), l.slice(c + 1)]);
}
(() => {
  let cat = '';
  HELPDOC.split('\n').forEach(l => {
    l = l.trim(); if (!l) return;
    if (l.startsWith('cat:')) { cat = l.slice(4); DOC_CATS.push(cat); return; }
    const p = splitHelp(l); if (p.length < 3) return;
    p[0].split('/').forEach(n => { DOC[n.trim()] = { name: n.trim(), cat: cat, sig: p[1].trim(), desc: p[2].trim(), ex: (p[3] || '').trim() }; });
  });
})();
const SNIPPETS = [
  ['for loop', 'for k = 1:10\n    // body\nend\n'],
  ['while loop', 'while cond\n    // body\nend\n'],
  ['if / else', 'if x > 0 then\n    // positive\nelse\n    // not positive\nend\n'],
  ['function', 'function y = name(x)\n    y = x;\nendfunction\n'],
  ['plot a function', 'x = linspace(0, 10, 200);\ny = sin(x);\nclf();\nplot(x, y, \'b\');\nxgrid();\ntitle(\'y = sin(x)\');\n'],
  ['solve linear system', 'A = [4 1; 2 3];\nb = [1; 2];\nx = A \\ b\n'],
  ['polynomial fit', 'x = 0:0.5:5;\ny = 2*x.^2 - x + 1 + 0.2*randn(1, length(x));\np = polyfit(x, y, 2)\nclf(); plot(x, y, \'o\'); plot(x, polyval(p, x), \'r\');\n'],
  ['ODE solve', 'f = @(t, y) -0.5*y;\n[t, y] = ode45(f, [0 10], 1);\nclf(); plot(t, y); xgrid();\n'],
  ['root finding', 'f = @(x) x.^3 - 2*x - 5;\nr = fzero(f, 2)\n'],
  ['Monte-Carlo pi', 'n = 20000;\nx = rand(1, n); y = rand(1, n);\npi_est = 4 * sum(x.^2 + y.^2 < 1) / n\n'],
  ['newton iteration', 'x = 1;\nfor k = 1:8\n    x = x - (x^2 - 2) / (2*x);\nend\nprintf(\'%.12f\\n\', x);\n']
];
function insertSnippet(code) {
  if (act < 0) newDoc();
  let a = ta.selectionStart; const b = ta.selectionEnd, v = ta.value;
  if (a === b && v.slice(v.lastIndexOf('\n', a - 1) + 1, a).trim()) { a = v.indexOf('\n', a); if (a < 0) a = v.length; ins('\n' + code.replace(/\n$/, ''), a, a); return; } // never into the middle of a line
  ins(code, a, b);
}
const SNIP_MENU = SNIPPETS.map(sn => [sn[0], '', () => insertSnippet(sn[1])]);
Hooks.helpTopic = n => {
  const d = DOC[n];
  if (!d) { Hooks.emit(" No help for '" + n + "'. Try: apropos('" + n + "')\n", 'info'); return; }
  Hooks.emit(' ' + d.sig + '\n   ' + d.desc + (d.ex ? '\n   Example: ' + d.ex : '') + '\n');
};
Hooks.apropos = q => {
  q = q.toLowerCase(); const m = Object.values(DOC).filter(d => d.name.includes(q) || d.desc.toLowerCase().includes(q));
  Hooks.emit(m.length ? m.map(d => '  ' + d.name.padEnd(12) + d.desc).join('\n') + '\n' : " Nothing found for '" + q + "'.\n");
};
let helpView = null;
function renderHelp() {} /* both are defined in help/help-search.js, once the search index exists */
function openHelp() {}
function wordAtCaret() {
  const el = document.activeElement === ta ? ta : document.activeElement === cmd ? cmd : null; if (!el) return null;
  const v = el.value, p = el.selectionStart, l = v.slice(0, p).match(/[A-Za-z_]\w*$/), r = v.slice(p).match(/^\w*/);
  return ((l ? l[0] : '') + (r ? r[0] : '')) || null;
}
$('#hq').addEventListener('input', () => { helpView = null; renderHelp(); });
$('#helpBody').addEventListener('click', e => {
  const hn = e.target.closest('[data-hn]'); if (hn) { helpView = hn.dataset.hn; renderHelp(); $('#helpBody').scrollTop = 0; return; }
  if (e.target.closest('[data-hb]')) { helpView = null; renderHelp(); return; }
  const run = e.target.closest('[data-run]'); if (run) { submit(DOC[run.dataset.run].ex); return; }
  const ins2 = e.target.closest('[data-insert]'); if (ins2) { insertSnippet(DOC[ins2.dataset.insert].ex + '\n'); }
});
function updateHint() {
  const el = $('#edhint'); if (!el) return;
  const p = ta.selectionStart, v = ta.value; let d = 0, i = p - 1;
  for (; i >= 0 && p - i < 400; i--) { const c = v[i]; if (c === '\n') { i = -1; break; } if (c === ')' || c === ']') d++; else if (c === '(' || c === '[') { if (d === 0) break; d--; } }
  let name = '';
  if (i > 0 && v[i] === '(') { const m = v.slice(Math.max(0, i - 40), i).match(/([A-Za-z_]\w*)$/); if (m) name = m[1]; }
  if (!name) { const m = v.slice(0, p).match(/([A-Za-z_]\w*)$/); if (m && DOC[m[1]]) name = m[1]; }
  let txt = '';
  if (name && DOC[name]) txt = DOC[name].sig;
  else if (name && funcs.has(name)) { const f = funcs.get(name); txt = (f.outs.length ? '[' + f.outs.join(', ') + '] = ' : '') + name + '(' + f.params.join(', ') + ')'; }
  el.textContent = txt;
}
function shortcuts() {
  const rows = [['F5', 'Run the script'], ['F6', 'Run the selection'], ['Ctrl+Enter', 'Run the script (in the editor)'], ['F2 / Ctrl+L', 'Clear the console'], ['F1', 'Help for the word at the cursor'], ['Ctrl+S', 'Save'], ['Ctrl+F / Ctrl+H', 'Find / replace'], ['Ctrl+G', 'Go to line'], ['Ctrl+/', 'Comment or uncomment lines'], ['Tab / Shift+Tab', 'Indent / outdent'], ['Ctrl+Space', 'Autocomplete'], ['Up / Down', 'Console history (matches what you typed)'], ['Tab (console)', 'Complete a name'], ['Wheel / drag', 'Zoom and pan a figure']];
  modal('Keyboard shortcuts', '<table class="keys">' + rows.concat(EXTRA_KEYS).map(r => '<tr><td>' + r[0] + '</td><td>' + r[1] + '</td></tr>').join('') + '</table>', [['Close']]);
}

