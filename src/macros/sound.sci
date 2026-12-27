//@ cat:Sound
//@ analyze|analyze(w [, fmin [, fmax [, rate [, points]]]])|Plots the spectrum of a sound between fmin and fmax (default 100 to 1500 Hz).|analyze(sin(2*%pi*440*(0:1/22050:0.5)))
function analyze(w, fmin, fmax, rate, points)
  if argn(2) < 2 then fmin = 100, end
  if argn(2) < 3 then fmax = 1500, end
  if argn(2) < 4 then rate = 22050, end
  if argn(2) < 5 then points = 8192, end
  if size(w, "*") < points then error("analyze: the signal must have at least " + string(points) + " samples."), end
  a = abs(fft(w(1:points), -1)) / points;
  f = (0:points-1) * rate / points;
  k = find(f >= fmin & f <= fmax);
  plot2d(f(k), a(k));
  xtitle("Spectrum", "Frequency (Hz)", "Amplitude");
endfunction
//@ mapsound|data = mapsound(y [, Dt [, freqRange [, rate [, colormap]]]])|Draws the time-frequency map of a sound; data has the fields times, frequencies and amplitudes.|t=(0:4409)/22050; mapsound([sin(2*%pi*800*t) sin(2*%pi*1500*t)],0.02,3000);
//! t=(0:22049)/22050; d=mapsound(1.5*sin(2*%pi*800*t),0.05,1500); [m,k]=max(d.amplitudes(:,1)); disp(round(d.frequencies(k)/20)*20), disp(round(m*100)/100), disp(size(d.amplitudes)==[length(d.frequencies) length(d.times)]) => 800.\n 1.5\n T T
//! w=sin(2*%pi*440*(0:1/22050:0.5)); clf(); analyze(w); e=gce(); disp(e.type) => "Polyline"
function data = mapsound(y, Dt, fr, rate, cm)
  if ~exists("rate", "local") then rate = 22050, elseif isempty(rate) then rate = 22050, end
  if size(y, 1) > size(y, 2) then y = y', end
  y = y(1, :); n = size(y, "*");
  if ~exists("fr", "local") then fr = [0 -0.2], elseif isempty(fr) then fr = [0 -0.2], end
  if size(fr, "*") == 1 then fr = [0 fr], end
  k = find(fr < 0); if k <> [] then fr(k) = -fr(k) * rate, end
  if ~exists("Dt", "local") then Dt = [], end
  if isempty(Dt) then Dt = sqrt(n / rate / (fr(2) - fr(1))), end
  m = max(2, round(Dt * rate)); c = floor(n / m);
  if c < 1 then error("mapsound: Dt is longer than the signal."), end
  f = (0:m-1) * rate / m; k = find(f >= fr(1) & f <= min(fr(2), rate / 2));
  A = zeros(length(k), c);
  for i = 1:c
    s = abs(fft(y((i-1)*m+1:i*m), -1)) / m * 2; s(1) = s(1) / 2;
    A(:, i) = matrix(s(k), -1, 1);
  end
  data = struct("times", (0:c-1) * m / rate, "frequencies", f(k), "amplitudes", A);
  h = gcf();
  if exists("cm", "local") then h.color_map = cm(64), else h.color_map = jetcolormap(64), end
  Matplot(1 + round(63 * A($:-1:1, :) / max(max(A), %eps)), "081");
  xtitle("", "Time step (" + string(m / rate) + " s)", "Frequency bin (" + string(rate / m) + " Hz)");
endfunction
