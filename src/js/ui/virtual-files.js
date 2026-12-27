/* ---- virtual file system ---- */
const DEFAULT_FILES = {
  'demo_plot.sce': String.raw`// Damped oscillation with its envelope
clf();
t = linspace(0, 10, 400);
y = exp(-t/4) .* sin(3*t);
plot(t, y, 'b');
plot(t, exp(-t/4), 'r--');
plot(t, -exp(-t/4), 'r--');
xgrid();
title('Damped oscillation');
xlabel('time (s)');
ylabel('amplitude');
legend('signal', 'envelope');
`,
  'demo_linear.sce': String.raw`// Solve the linear system A*x = b
A = [4 1 2; 1 5 3; 2 3 6];
b = [1; 2; 3];
x = A \ b
residual = A*x - b
d = det(A)
Ai = inv(A)
A(2,3) = 10;
A
`,
  'demo_loops.sce': String.raw`// Loops and conditions
total = 0;
for k = 1:10
    if modulo(k, 2) == 0 then
        total = total + k;
    end
end
printf('Sum of even numbers up to 10 = %d\n', total);

n = 0;
while 2^n < 1000
    n = n + 1;
end
printf('Smallest n with 2^n >= 1000 : %d\n', n);

squares = [];
for i = 1:6
    squares(i) = i^2;
end
disp(squares);
`,
  'demo_function.sce': String.raw`// User-defined functions
function y = fact(n)
    if n <= 1 then
        y = 1;
    else
        y = n * fact(n - 1);
    end
endfunction

function [s, p] = sumprod(a, b)
    s = a + b;
    p = a * b;
endfunction

disp(fact(6));
[s, p] = sumprod(3, 4)
printf('10! = %d\n', fact(10));
`,
  'demo_numerics.sce': String.raw`// Function handles and numerical methods
f = @(x) x.^2 - 2;
r = fzero(f, 1)
q = integral(@(x) exp(-x.^2), -%inf, %inf)
printf('sqrt(pi) = %.10f\n', sqrt(%pi));
xm = fminsearch(@(p) (p(1)-1)^2 + (p(2)+2)^2, [0 0])
// Harmonic oscillator y'' = -y written as a first-order system
rhs = @(t, y) [y(2); -y(1)];
[t, y] = ode45(rhs, [0 10], [1; 0]);
clf();
plot(t, y(:,1), 'b');
plot(t, y(:,2), 'r--');
title('Harmonic oscillator via ode45');
legend('position', 'velocity');
xgrid();
`,
  'demo_graphics.sce': String.raw`// Subplots, bars, histograms, scatter, log axes and a heat-map
clf();
subplot(2, 3, 1);
x = linspace(0, 2*%pi, 100);
plot(x, [sin(x)', cos(x)']);
title('sin and cos'); xgrid();
subplot(2, 3, 2);
bar(1:6, [3 5 2 8 6 4], 'g');
title('bar');
subplot(2, 3, 3);
hist(randn(1, 500), 15);
title('hist of randn');
subplot(2, 3, 4);
scatter(rand(1, 40), rand(1, 40), 'r');
title('scatter');
subplot(2, 3, 5);
semilogy(1:20, exp(1:20)/1e3, 'b-o');
title('semilogy'); xgrid();
subplot(2, 3, 6);
[X, Y] = meshgrid(linspace(-3, 3, 30), linspace(-3, 3, 30));
imagesc(exp(-(X.^2 + Y.^2)));
title('heat-map');
`,
  'demo_workspace.sce': String.raw`// Number format, workspace listing and save / load
format('long'); x = 1/3
format('short'); x
A = rand(3, 3); b = [1; 2; 3];
whos
save('session.json', 'A', 'b');
clear A b
exists('A')
load('session.json');
exists('A')
`,
  'demo_files.sce': String.raw`// Virtual files: write a CSV, read it back, fit a line
t = (0:9)';
y = 2*t + 1 + 0.3*sin(5*t);
csvWrite([t y], 'data.csv');
D = csvRead('data.csv');
p = polyfit(D(:,1)', D(:,2)', 1)
printf('slope = %.3f, intercept = %.3f\n', p(1), p(2));
isfile('data.csv')
`,
  'demo_control.sce': String.raw`// select/case, try/catch, nargin, warning and assert
function r = describe(x)
    select x
    case 1 then
        r = 'one';
    case [2 3] then
        r = 'two or three';
    else
        r = 'many';
    end
endfunction

for k = 1:4
    printf('%d -> %s\n', k, describe(k));
end

name = 'beta';
select name
case 'alpha' then
    disp('first letter');
case 'beta' then
    disp('second letter');
end

function y = addten(a, b)
    if nargin < 2 then
        b = 10;
    end
    y = a + b;
endfunction
disp(addten(5));
disp(addten(5, 1));

try
    x = [1 2 3];
    y = x(7);
catch err
    printf('caught: %s\n', err);
end

try
    error('value %d is out of range', 42);
catch
    disp(lasterr());
end

warning('this is only a warning');
assert(addten(1) == 11);
disp('assert passed');
`,
  'demo_indexing.sce': String.raw`// end, logical indexing, deletion and sets
x = 10:10:100;
last = x(end)
tail = x(end-2:end)
x(end+1) = 110;
disp(x);
mask = x > 50 & modulo(x, 20) == 0;
big = x(mask)
x(x > 90) = 0;
disp(x);
x([1 3]) = [];
disp(x);

A = [1 2 3; 4 5 6; 7 8 9];
A(2, :) = [];
disp(A);
A(:, end) = [];
disp(A);
B = [1 2; 3 4];
printf('B(2) = %d (column-wise), B(end) = %d\n', B(2), B(end));
v = B(:)'
[i, j] = find(B > 1)
printf('%d\n', ismember(3, [1 2 3]));
disp(union([3 1], [2 1]));
disp(setdiff(1:6, [2 4]));
`,
  'demo_strings.sce': String.raw`// Text processing
s = '  Numerical Computing in NumLab Gamma  ';
t = strtrim(s)
printf('length = %d\n', length(t));
disp(upper(t));
disp(strrep(t, 'NumLab Gamma', 'the browser'));
disp(strfind(t, 'u'));
first = part(t, 1:9)
last3 = part(t, $-2:$)
printf('%s\n', strrev(first));
words = t; n = 0;
while length(words) > 0
    [tok, words] = strtok(words);
    n = n + 1;
    printf('%d: %s (%d letters)\n', n, tok, length(tok));
end
x = str2double('2.5e3') + str2num('[1 2 3] * 2')
disp(num2str(pi, 8));
disp('pi is about ' + num2str(pi));
disp(mat2str([1 2; 3 4.5]));
printf('[%05d] [%-6s] [%+.2f] [%c]\n', 42, 'ab', 3.14159, 65);
disp(dec2bin(37));
disp(regexprep('a1b22c333', '[0-9]+', '#'));
codes = double('NumLab Gamma')
disp(char(codes + 1));
name = 'abc'; name(1) = 'X'; disp(name);
`,
  'demo_statistics.sce': String.raw`// Descriptive statistics and random numbers
rng(7);
x = normrnd(50, 10, 1, 200);
summary(x);
printf('mean = %.2f, std = %.2f, median = %.2f\n', mean(x), stdev(x), median(x));
q = quantile(x, [0.05 0.5 0.95])
z = zscore(x);
printf('zscore mean = %.1e, std = %.3f\n', mean(z), stdev(z));
edges = 20:10:80;
counts = histc(x, edges)
clf();
subplot(1, 2, 1);
hist(x, 15);
title('Samples');
subplot(1, 2, 2);
t = linspace(20, 80, 200);
plot(t, normpdf(t, 50, 10), 'r');
title('Normal density');
xgrid();
// correlation of noisy data
u = 1:50;
v = 2*u + 5*randn(1, 50);
r = corr(u, v)
C = cov(u, v)
// Monte-Carlo estimate with a repeatable seed
rng(1);
hits = sum(rand(1, 5000).^2 + rand(1, 5000).^2 < 1);
printf('pi ~ %.3f\n', 4*hits/5000);
`,
  'demo_linalg.sce': String.raw`// Advanced linear algebra
A = [4 -2 1; -2 4 -2; 1 -2 4];
R = chol(A)
check = norm(R'*R - A)
[U, S, V] = svd([1 2; 3 4; 5 6])
s = svd([1 2; 3 4; 5 6])'
printf('cond = %.4f, rank = %d\n', cond(A), rank(A));
B = [1 2 3; 4 5 6; 7 8 9];
printf('rank(B) = %d\n', rank(B));
N = null(B)
disp(norm(B*N));
P = pinv([1 2; 3 4; 5 6])
// least squares through backslash: fit y = c1*t + c2
t = (0:5)';
y = [1.1; 2.9; 5.2; 6.8; 9.1; 11.0];
c = [t ones(6,1)] \ y
// eigen decomposition of a non-symmetric matrix
[V2, D2] = eig([4 1; 2 3])
disp(norm([4 1; 2 3]*V2 - V2*D2));
E = expm([0 1; 0 0])
magic(4)
rref([1 2 3; 4 5 6; 7 8 10])
poly([1 2; 3 4])
`,
  'demo_spiral.sce': String.raw`// Archimedean spiral
clf();
t = 0:0.05:25;
plot(t.*cos(t), t.*sin(t), 'g');
title('Spiral');
xgrid();
`
};
let files = store.get('numlab_fs_v2', null);
/* no prototype: a file may be called "constructor" */
files = Object.assign(Object.create(null), files && typeof files === 'object' ? files : DEFAULT_FILES);
let fsWarned = false;
/* false when the browser could not keep the files (storage full or blocked); says so once */
const saveFS = () => {
  const ok = store.set('numlab_fs_v2', files); if (ok || window.nlHeadless) { fsWarned = false; return true; }
  if (!fsWarned) { fsWarned = true; setTimeout(() => modal('Files are not saved', 'The browser storage is full or blocked, so the files are kept only while this window is open.\n\nExport all files now, then delete files you no longer need.', [['Close'], ['Export all files', 'pri']], b => { if (b === 'Export all files') fileExport(); }), 0); }
  return false;
};
{ const seen = store.get('numlab_demos_seen', []); let ch = false; Object.keys(DEFAULT_FILES).forEach(k => { if (!seen.includes(k)) { if (!(k in files)) files[k] = DEFAULT_FILES[k]; seen.push(k); ch = true; } }); if (ch) { store.set('numlab_demos_seen', seen); saveFS(); } }
Hooks.fsGet = n => (n in files ? files[n] : (n + '.sce' in files ? files[n + '.sce'] : null));
Hooks.fsList = () => Object.keys(files).sort();
Hooks.fsPut = (n, t) => { files[n] = t; saveFS(); renderFiles(); syncDoc(n); };

