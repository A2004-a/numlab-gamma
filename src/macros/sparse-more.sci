//@ cat:Sparse matrices II
//@ sp2adj|[xadj, iadj, v] = sp2adj(A)|Compressed column form of a sparse matrix: column pointers, row numbers and values.|[xadj,iadj,v]=sp2adj(sparse([0 4;1 0]))
//! A=[0 0 4 0 9;0 0 5 0 0;1 3 0 7 0;0 0 6 0 10;2 0 0 8 0]; [x,i,v]=sp2adj(sparse(A)); disp(x'), disp(i'), disp(v') => 1.   3.   4.   7.   9.   11.\n   3.   5.   3.   1.   2.   4.   3.   5.   1.   4. \n   1.   2.   3.   4.   5.   6.   7.   8.   9.   10.
function [xadj,iadj,v]=sp2adj(A)
  F=full(A); [r,c]=find(F<>0); r=r(:); c=c(:); iadj=r; v=zeros(r); for k=1:length(r), v(k)=F(r(k),c(k)); end
  n=size(F,2); xadj=ones(n+1,1); for j=1:n, xadj(j+1)=xadj(j)+sum(c==j); end
endfunction
//@ spset|sp2 = spset(sp, values)|Replace the nonzero values of a sparse matrix, in the order given by spget (row by row).|full(spset(sparse([0 4;1 0]),[7 8]))
//! disp(full(spset(sparse([0 4;1 0]),[7 8]))) => 0.   7.\n   8.   0.
function s=spset(sp,values)
  [ij,v,mn]=spget(sp); if length(values)==1 then values=values*ones(v); end, s=sparse(ij,matrix(values,-1,1),mn);
endfunction
//@ ordmmd|[perm, invp, nofsub] = ordmmd(xadj, iadj, n)|Minimum degree ordering of a symmetric sparse matrix, given by its adjacency structure.|[p,q]=ordmmd([1 3 5 7 9]',[1 4 2 4 3 4 1 4]',4)
//! A=[4 1 1 1;1 4 0 0;1 0 4 0;1 0 0 4]; [x,i]=sp2adj(sparse(A)); [p,q,f]=ordmmd(x,i,4); disp(p(q)'), disp(find(p==1)>=3) => 1.   2.   3.   4.\n  T
function [perm,invp,nofsub]=ordmmd(xadj,iadj,n)
  G=zeros(n,n); for j=1:n, G(iadj(xadj(j):xadj(j+1)-1),j)=1; end
  G=bool2s((G+G')>0); G=G-diag(diag(G)); left=1:n; perm=zeros(n,1); nofsub=0;
  for k=1:n
    d=sum(G(left,left),1); [m,i]=min(d); v=left(i); perm(k)=v; nofsub=nofsub+m; nb=left(find(G(left,v)>0)); G(nb,nb)=1; for q=matrix(nb,1,-1), G(q,q)=0; end
    left(i)=[];
  end
  invp=zeros(n,1); invp(perm)=(1:n)';
endfunction
//@ lufact/luget/ludel|[h, rk] = lufact(A); [P, L, U, Q] = luget(h); x = lusolve(h, b); ludel(h)|Sparse LU factors: P*L*U*Q = A. ludel is accepted for compatibility, memory is freed automatically.|[h,rk]=lufact(sparse([4 1;1 3])); [P,L,U,Q]=luget(h);
//! A=sparse([0 2 1;1 0 3;4 1 0]); [h,rk]=lufact(A); [P,L,U,Q]=luget(h); disp(rk), disp(norm(full(P*L*U*Q-A))<1e-12), ludel(h) => 3.\n  T
function [hand,rk]=lufact(A,prec)
  F=full(A); [m,n]=size(F); [L,U,P]=lu(F); tol=1e-12*max(1,norm(F,1)); if argn(2)>1 then tol=max(prec); end
  rk=rank(F,tol); hand=tlist(["lufact","P","L","U","Q","A"],sparse(P'),sparse(L),sparse(U),sparse(eye(n,n)),A);
endfunction
function [P,L,U,Q]=luget(hand)
  P=hand.P; L=hand.L; U=hand.U; Q=hand.Q;
endfunction
function ludel(hand)
endfunction
//@ umf_lufact/umf_lusolve/umf_luget/umf_luinfo/umf_ludel|h = umf_lufact(A); x = umf_lusolve(h, b [,st, A]); [L, U, p, q, Rd] = umf_luget(h); [OK, nrow, ncol, lnz, unz, udiag, it] = umf_luinfo(h); umf_ludel(h)|Sparse LU factorization that can be reused: L*U = B(p,q), where B is A with row i divided by Rd(i). st = "A''x=b" solves with the transpose.|h=umf_lufact(sparse([4 1;1 3])); umf_lusolve(h,[5;4])
//! h=umf_lufact(sparse([4 1;1 3])); disp(umf_lusolve(h,[5;4])), disp(umf_lusolve(h,[5;4],"A''x=b")) => 1.\n   1.\n   1.\n   1.
//! A=[0 2 1;1 0 3;4 1 0]; h=umf_lufact(sparse(A)); [L,U,p,q,R]=umf_luget(h); B=diag(1 ./R)*A; disp(norm(full(L*U)-B(p,q))<1e-12), [ok,m,n]=umf_luinfo(h); disp(ok), disp([m n]), umf_ludel(h) => T\n  T\n   3.   3.
function h=umf_lufact(A)
  F=full(A); Rd=sum(abs(F),2); Rd(Rd==0)=1; [L,U,P]=lu(diag(1 ./Rd)*F); p=P*(1:size(F,1))';
  h=tlist(["umflu","L","U","p","q","Rd","A"],sparse(L),sparse(U),p,(1:size(F,2))',Rd,A);
endfunction
function x=umf_lusolve(h,b,st,A)
  if argn(2)<3 then st="Ax=b"; end
  L=full(h.L); U=full(h.U); p=h.p; if size(U,1)<>size(U,2) then error("umf_lusolve: the matrix must be square."); end
  if or(st==["A''x=b","A''x=b;"]) | strindex(st,"''")<>[] then y=L'\(U'\b); x=zeros(y); x(p,:)=y; x=x./(h.Rd*ones(1,size(x,2))); else c=b./(h.Rd*ones(1,size(b,2))); x=U\(L\c(p,:)); end
endfunction
function [L,U,p,q,Rd]=umf_luget(h)
  L=h.L; U=h.U; p=h.p; q=h.q; Rd=h.Rd;
endfunction
function [OK,nrow,ncol,lnz,unz,udiag_nz,it]=umf_luinfo(h)
  OK=typeof(h)=="umflu"; nrow=[]; ncol=[]; lnz=[]; unz=[]; udiag_nz=[]; it=[];
  if OK then [nrow,ncol]=size(h.A); lnz=nnz(h.L); unz=nnz(h.U); udiag_nz=sum(diag(full(h.U))<>0); it=bool2s(~isreal(h.A)); end
endfunction
function umf_ludel(h)
endfunction
//@ taucs_chfact/taucs_chsolve/taucs_chget/taucs_chinfo/taucs_chdel|h = taucs_chfact(A); x = taucs_chsolve(h, b [,A]); [Ct, p] = taucs_chget(h); [OK, n, cnz] = taucs_chinfo(h); taucs_chdel(h)|Sparse Cholesky factorization that can be reused: Ct''*Ct = A(p,p).|h=taucs_chfact(sparse([4 1;1 3])); taucs_chsolve(h,[5;4])
//! h=taucs_chfact(sparse([4 1;1 3])); disp(taucs_chsolve(h,[5;4])), [C,p]=taucs_chget(h); disp(full(C'*C)), [ok,n]=taucs_chinfo(h); disp(n), taucs_chdel(h) => 1.\n   1.\n   4.   1.\n   1.   3.\n   2.
function h=taucs_chfact(A)
  F=full(A); if norm(F-F',1)>1e-10*norm(F,1) then error("taucs_chfact: the matrix must be symmetric positive definite."); end
  h=tlist(["taucs","C","p"],sparse(chol(F)),(1:size(F,1))');
endfunction
function x=taucs_chsolve(h,b,A)
  C=full(h.C); x=C\(C'\b); if argn(2)>2 then r=b-A*x; x=x+C\(C'\r); end
endfunction
function [Ct,p]=taucs_chget(h)
  Ct=h.C; p=h.p;
endfunction
function [OK,n,cnz]=taucs_chinfo(h)
  OK=typeof(h)=="taucs"; n=[]; cnz=[]; if OK then n=size(h.C,1); cnz=nnz(h.C); end
endfunction
function taucs_chdel(h)
endfunction
//@ PlotSparse|PlotSparse(A [,style])|Draw a marker at every nonzero element of a sparse matrix.|PlotSparse(sparse([1 0 2;0 3 0;4 0 5]),"bo")
//! PlotSparse(sparse([1 0;0 3])); a=gca(); disp(a.type) => Axes
function PlotSparse(A,style)
  if argn(2)<2 then style="b."; end
  [m,n]=size(A); [i,j]=find(full(A)<>0); plot(j,m+1-i,style); a=gca(); a.data_bounds=[0 0;n+1 m+1];
endfunction
//@ spyCol|spyCol(A, col)|Sparsity pattern with one color per column group.|spyCol(sparse([1 0 2;0 3 0;4 0 5]),[1 2 1])
//! spyCol(sparse([1 0;0 3]),[1 2]); a=gca(); disp(a.type) => Axes
function spyCol(A,col)
  F=full(A)<>0; m=size(F,1); c=["b" "r" "g" "m" "k" "c"]; u=unique(col);
  for k=1:length(u), G=F; G(:,find(col<>u(k)))=%f; [i,j]=find(G); if i<>[] then plot(j,m+1-i,c(modulo(k-1,6)+1)+"s"); end, end
  a=gca(); a.data_bounds=[0 0;size(F,2)+1 m+1];
endfunction
//@ ReadHBSparse|[A, description, ref, mtype] = ReadHBSparse(filename)|Read a sparse matrix from a Harwell-Boeing file (types RUA, RSA, PUA, PSA).|mputl(["Test";"3 1 1 1";"RUA 2 2 3 0";"(8I10)(8I10)(4E20)";"1 3 4";"1 2 2";"1.5 2 3"],"t.rua"); full(ReadHBSparse("t.rua"))
//! mputl(["Test                                                                    KEY";"3 1 1 1";"RUA 2 2 3 0";"(8I10) (8I10) (4E20)";"1 3 4";"1 2 2";"1.5 2 3"],"t.rua"); [A,d,r,t]=ReadHBSparse("t.rua"); disp(full(A)), disp(r), disp(t) => 1.5   0.\n   2.    3.\n  "KEY"\n  "RUA"
function [A,description,ref,mtype]=ReadHBSparse(filename)
  t=mgetl(filename); description=stripblanks(part(t(1),1:72)); ref=stripblanks(part(t(1),73:80));
  c=tokens(stripblanks(t(2))); c=evstr(c); d=tokens(stripblanks(t(3))); mtype=convstr(d(1),"u"); nr=evstr(d(2)); nc=evstr(d(3)); nz=evstr(d(4));
  h=5; if length(c)>4 then if c(5)>0 then h=6; end, end
  L=t(h:size(t,1)); s=strsubst(strcat(L," "),"D","E"); v=[]; w=tokens(stripblanks(s)); v=zeros(size(w,"*"),1); for k=1:length(v), v(k)=strtod(w(k)); end
  xa=v(1:nc+1); ia=v(nc+2:nc+1+nz); if part(mtype,1)=="P" then x=ones(nz,1); else x=v(nc+2+nz:nc+1+2*nz); end
  M=zeros(nr,nc); for j=1:nc, for k=xa(j):xa(j+1)-1, M(ia(k),j)=x(k); end, end
  if part(mtype,2)=="S" then M=M+M'-diag(diag(M)); end
  A=sparse(M);
endfunction
//@ spCompJacobian|jac = spCompJacobian(f, sp); J = jac(x) or spJacobian(jac, x)|Jacobian engine for a known sparsity pattern: columns that share no row are differentiated together, which saves calls to f.|jac=spCompJacobian(sin,sparse(eye(3,3))); disp(max(jac.colors))
//! function y=fj(x), y=x(1:$-1).^2+x(2:$); endfunction; jac=spCompJacobian(fj,sparse([1 1 0;0 1 1])); disp(max(jac.colors)), disp(clean(full(spJacobian(jac,[1;2;3])),1e-6)) => 2.\n   2.   1.   0.\n   0.   4.   1.
function jac=spCompJacobian(f,sp)
  P=full(sp)<>0; c=%nl_color(P); jac=tlist(["spcompj","f","pattern","colors","seed"],f,sp,c,sparse(%nl_seed(c)));
endfunction
//@ spCompHessian|hess = spCompHessian(g, sp); H = spJacobian(hess, x)|Hessian engine for a known sparsity pattern, from the gradient g.|h=spCompHessian(sin,sparse(eye(3,3))); disp(max(h.colors))
//! function g=gg(x), g=[2*x(1)+x(2);x(1)+4*x(2);6*x(3)]; endfunction; h=spCompHessian(gg,sparse([1 1 0;1 1 0;0 0 1])); disp(clean(full(spJacobian(h,[1;2;3])),1e-6)) => 2.   1.   0.\n   1.   4.   0.\n   0.   0.   6.
function hess=spCompHessian(g,sp,FiniteDifferenceType,Vectorized)
  hess=spCompJacobian(g,sp); hess.sym=%t;
endfunction
//@ spJacobian|J = spJacobian(engine, x)|Evaluate an engine made by spCompJacobian or spCompHessian at the point x.|spJacobian(spCompJacobian(sin,sparse(eye(2,2))),[0;1])
//! disp(clean(full(spJacobian(spCompJacobian(sin,sparse(eye(2,2))),[0;1])),1e-6)) => 1.   0.
function J=spJacobian(e,x)
  x=x(:); f=e.f; P=full(e.pattern)<>0; J=zeros(P)*0; J=bool2s(P)*0; S=full(e.seed); h=%eps^(1/3)*max(1,norm(x,"inf"));
  for k=1:size(S,2), d=(f(x+h*S(:,k))-f(x-h*S(:,k)))/(2*h); for j=find(S(:,k)'), r=find(P(:,j)); J(r,j)=d(r); end, end
  if isfield(e,"sym") then J=(J+J')/2; end
  J=sparse(J);
endfunction
function c=%nl_color(P)
  n=size(P,2); c=zeros(1,n); G=(bool2s(P)'*bool2s(P))>0;
  for j=1:n, used=c(find(G(:,j)'&c>0)); k=1; while or(used==k), k=k+1; end, c(j)=k; end
endfunction
function S=%nl_seed(c)
  S=zeros(length(c),max(c)); for j=1:length(c), S(j,c(j))=1; end
endfunction
