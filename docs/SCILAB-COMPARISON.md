# NumLab Gamma compared with Scilab

Scilab was not installed on the computer where this comparison was made. It is based on the [Scilab 2027.0.0 documentation](https://help.scilab.org/docs/2027.0.0/en_US/), not on running the same script in both programs.

**Coverage:** of the 2,174 function and topic pages in that documentation, 1,934 have a working counterpart here (885 before the missing functions were added). Java, Tcl/Tk, MPI, ATOMS, compilers, module builders and running FMU models make up most of the rest.

**Official examples:** of the 2,521 examples in the documentation, 1,970 run here without an error. The other 551 need something that is not available here, need files from a Scilab installation, show an error on purpose, or hit a real gap. Running without an error does not prove that every number is the same. The values that were compared with the documentation are in the built-in tests.

## Changed to match Scilab

| Topic | Now |
| --- | --- |
| Power | `2^3^2` is `2^(3^2)` = 512 ([documentation](https://help.scilab.org/docs/2026.0.1/en_US/m2sci_power.html)) |
| Remainders | `modulo` and `pmodulo` follow the documented formulas, also for negative numbers ([documentation](https://help.scilab.org/docs/6.1.1/en_US/modulo.html)) |
| Sizes | `zeros(A)`, `ones(A)`, `rand(A)`, `eye(A)` take the size of the matrix A; `size("text")` is 1 by 1 |
| Whole-matrix functions | `cumsum`, `cumprod`, and `[m,k]=max(A)` with row and column |
| Strings | shown with quotes; comparing a string with a number gives false instead of an error |
| Functions | `f=sin` stores a function; `f(L(:))` passes the elements of a list; `f(x)(2)` indexes a result; `[a,b]=f(x)` works when `f` is a variable |
| Matrices | `[a (1)]` has two elements |
| Data types | struct arrays `s(3).a=1`, lists that grow, matrices of polynomials with `det`, `inv`, products and indexing |
| Boolean masks | `M(M>2)` and `M(M>2)=0` pick the right elements of a matrix. The original app picked wrong ones without an error |
| `find` | always returns rows |
| Integers | out-of-range values wrap: `uint8(256)` is 0 ([documentation](https://help.scilab.org/int8)). The original stopped at the limit. 64-bit integers still stop at the limit |
| Small syntax | `[a,b]=(b,a)`, `part(s,$)`, `case {1,3}`, `s.a(3).b`, `%io(2)`, `L(1)=sin` |
| Equality | `if k <> [] then` works: `==` and `<>` on different sizes give a single true or false ([documentation](https://help.scilab.org/comparison)), `isequal` compares strings, lists and structs |
| Fourier | `fft` of a matrix is two-dimensional |
| Loops and errors | `for` over a list; `error(n,msg)`; quiet `execstr(...,"errcatch")` |
| Comments | `/* ... */` over several lines |
| Division | `A/B` with a rectangular `B` gives the least-squares solution |
| Assignment | `[x(:,k), s.a, y] = f()` stores results in parts of variables |
| Struct arrays | can have rows and columns |
| `histc` | intervals are `]a,b]`, with all options of the current Scilab |
| `xcorr` | the scaling and the maximum lag are used. They were ignored before |
| `weekday` | reads dates written as text. It gave NaN before |
| Graphics | drawing functions return handles, legends are entities, `bode` and `nyquist` draw several systems, `clf("reset")` restores the colour map |

More than 600 functions are written in the Scilab language in `src/macros/`, each with help and tests.

## Still different

- `zeros(3)`, `ones(3)`, `rand(3)` and `eye(3)` give a 3 by 3 matrix. In Scilab they give one element.
- `1/0` gives Inf. Scilab stops with an error unless `ieee(2)` is set.
- `hold off` stays in effect after `clf()`.
- `nchoosek(vector, k)` lists the combinations.
- `colorbar` returns the axes, because the bar has no handle of its own.
- Lists and structs are displayed in a shorter form.
- Calculations run in JavaScript, so very large matrices are slower than with Scilab's LAPACK libraries.

## Not available

**Not possible in a browser app:** Java, Tcl/Tk, MPI, `call_scilab`, MEX, compiled C or Fortran code, module builders, ATOMS, Windows tools and system commands such as `unix`.

**Possible, but not done:**

- simulating FMU models: `importFMU` and `loadFMU` read the description and the variables, but the model itself is a compiled library
- the `adda` form of `dae`
- `xcos_debug_gui`, `scinotes_assistant`, `scinotes_debugger` and the `.m` to Scilab converter `mfile2sci`

## Xcos

All 219 documented blocks can be placed, edited and saved. Regular, implicit and activation links, super blocks, GOTO/FROM, and the electrical and hydraulic blocks are simulated.

- Blocks with C, Fortran or Modelica code (`CBLOCK`, `c_block`, `fortran_block`, `MBLOCK`, FMU) are drawn and saved but stop the simulation with a message. Write such a block in the Scilab language with `scifunc_block_m`.
- Scopes are drawn when the simulation ends, not while it runs.
- The four example diagrams were rebuilt for NumLab. They are not copies of the files of Scilab.
- Results were compared with exact solutions for circuits, transfer functions, a bouncing ball, saturation and events.

## Files not checked with the original programs

- `.zcos` diagrams and `.sod` files were read back by NumLab only, not by Scilab.
- `.xls` reading was checked with a blank workbook made by Excel and with workbooks written for the test.

## Files checked with other programs

- **HDF5** with h5py 3.14 (HDF5 1.14.6): NumLab reads the 282 test datasets with the same values (all number sizes, chunked, resizable, gzip, lzf, scale-offset, text, links). h5py reads what NumLab writes, and files that NumLab edited keep their other content. Not read: virtual datasets and the szip, nbit, blosc, lz4 and zstd filters. Such a dataset gives an error when you read it; the rest of the file works.
- **Parquet and Arrow** with pyarrow 21: 20 column types in 11 kinds of Parquet file and 4 kinds of Arrow file give the same values, and pyarrow reads what NumLab writes. Not read: brotli compression and nested columns.

## Speed

Measured on this computer.

| Task | Before | Now |
| --- | --- | --- |
| Print 20,000 lines | 11.5 s with the window frozen | 0.05 s |
| One key press in a 3,000-line script | about 120 ms | about 25 ms |
| Load the app | about 130 ms | about 110 ms (single file) |
