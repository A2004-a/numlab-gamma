/* ---- Step 21 ---- */
const EXAMPLES=[
['Newton’s method','Find sqrt(2) by iterating x = x - f(x)/f’(x).',String.raw`// Newton's method for f(x) = x^2 - 2
x = 1;
for k = 1:8
    x = x - (x^2 - 2) / (2*x);
    printf('iter %d: x = %.12f\n', k, x);
end
printf('error = %e\n', abs(x - sqrt(2)));
`],
['Trapezoid vs integral()','Compare a hand-written quadrature with the built-in.',String.raw`f = @(x) exp(-x.^2);
x = linspace(0, 2, 201);
T = trapz(x, f(x));
Q = integral(f, 0, 2);
printf('trapz    = %.10f\n', T);
printf('integral = %.10f\n', Q);
printf('difference = %e\n', abs(T - Q));
`],
['Linear system A\\b','Solve a 3x3 system and check the residual.',String.raw`A = [4 -2 1; -2 4 -2; 1 -2 4];
b = [11; -16; 17];
x = A \ b
r = norm(A*x - b)
printf('condition number = %.3f\n', cond(A));
`],
['ODE: decaying oscillator','Integrate y” + 0.3y’ + 4y = 0 with ode45 and plot it.',String.raw`f = @(t, y) [y(2); -0.3*y(2) - 4*y(1)];
[t, y] = ode45(f, [0 15], [1 0]);
clf();
plot(t, y(:,1), 'b-');
title('Damped oscillator');
xlabel('t'); ylabel('y(t)');
xgrid();
`],
['Monte Carlo estimate of pi','Random points in the unit square.',String.raw`rng(1);
N = 20000;
x = rand(1, N); y = rand(1, N);
inside = sum(x.^2 + y.^2 <= 1);
printf('pi is approximately %.4f (N = %d)\n', 4*inside/N, N);
`],
['Root finding with fzero','Locate the intersection of cos(x) and x.',String.raw`g = @(x) cos(x) - x;
r = fzero(g, 0.5);
printf('root = %.10f\n', r);
printf('g(root) = %e\n', g(r));
`]];
/* a free file name made of the title: "Newton's method" -> newtons_method.sce */
function exampleName(t){const b=t.toLowerCase().replace(/[’']/g,'').replace(/[^a-z0-9]+/g,'_').replace(/^_+|_+$/g,'')||'example',used=n=>n in files||docs.some(d=>d.name===n);let n=b+'.sce',i=2;while(used(n))n=b+'_'+(i++)+'.sce';return n;}
function openExamples(){modal('Example programs',EXAMPLES.map((e,i)=>'<div class="hr" data-ex="'+i+'"><b>'+esc(e[0])+'</b><br><small>'+esc(e[1])+'</small></div>').join('')+'<p class="empty-msg">Click an example to open it in SciNotes.</p>',[['Close']]);
 $('#mbody').onclick=ev=>{const d=ev.target.closest('[data-ex]');if(!d)return;const e=EXAMPLES[+d.dataset.ex];$('#mask').classList.remove('on');openDoc(exampleName(e[0]),e[2]);docs[act].dirty=true;renderTabs();$('#stState').textContent='Opened example: '+e[0]+' — press F5 to run';};}
MENUS['?'].splice(1,0,['Example programs…','',openExamples]);
