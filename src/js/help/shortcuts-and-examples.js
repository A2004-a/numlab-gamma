/* ---- Step 45 ---- */
const EXTRA_KEYS=[['Ctrl+Shift+P','Command palette'],['Ctrl+Shift+Enter','Run the current cell (//%% marks cells)'],['F7 / Shift+F7','Run current line and advance / run to caret'],['Ctrl+I','Reformat (auto-indent) code'],['Ctrl+D','Duplicate line'],['Ctrl+Shift+K','Delete line'],['Alt+↑ / Alt+↓','Move line up / down'],['Ctrl+B · F4 · Shift+F4','Toggle bookmark · next · previous'],['Ctrl+R (console)','Reverse search through command history'],['Right-click variable','Plot the vector or matrix'],['Double-click variable','Edit its values'],['F9','Set or clear a breakpoint'],['Ctrl+F5','Debug: record the run, then step through it'],['F10 / F11 / Shift+F11','Debugger: step over / into / out'],['F8','Debugger: continue to the next breakpoint']];
EXAMPLES.push(
['Polynomials','Derivative, integral and roots of a polynomial.',String.raw`p = [1 -6 11 -6];      // x^3 - 6x^2 + 11x - 6
disp(roots(p));
disp(polyder(p));
disp(polyint(p));
[q, r] = deconv(p, [1 -1])
`],
['Contour and mesh','Level curves and a wireframe surface of a saddle.',String.raw`[X, Y] = meshgrid(-2:0.2:2);
Z = X.^2 - Y.^2;
subplot(1, 2, 1); contour(X, Y, Z, 8); title('contour');
subplot(1, 2, 2); mesh(X, Y, Z); title('mesh');
`],
['Cubic spline','Interpolate scattered points with spline().',String.raw`x = 0:5;
y = [0 2 1 3 0 2];
xq = linspace(0, 5, 100);
clf(); plot(xq, spline(x, y, xq), 'b-', x, y, 'ro');
title('Natural cubic spline'); legend('spline', 'data');
`],
['Cells demo','Use //%% to split a script into runnable cells.',String.raw`//%% Cell 1: data
x = linspace(0, 2*%pi, 100);
y = sin(x);
//%% Cell 2: plot
clf(); plot(x, y); xtitle('sin(x)', 'x', 'y');
//%% Cell 3: statistics
printf('max = %.3f, mean = %.3f\n', max(y), mean(y));
`],
['Colormaps','Show a matrix with different colormaps.',String.raw`[X, Y] = meshgrid(-3:0.1:3);
Z = sin(X) .* cos(Y);
colormap('jet');
clf(); imagesc(Z); title('jet colormap');
`],
['deff and evstr','Create functions and evaluate expressions from strings.',String.raw`deff('y=cube(x)', 'y=x.^3');
disp(cube(1:4));
n = evstr('3*7 + 1');
printf('n = %d\n', n);
execstr('m = magic(3)');
disp(m);
`]);
