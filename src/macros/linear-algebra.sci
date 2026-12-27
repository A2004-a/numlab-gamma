//@ cat:Linear algebra II
//@ proj/projspec|P = proj(X1, X2)|Projection onto range(X2) parallel to range(X1).|proj([1;0],[1;1])
//! P=proj([1;0],[1;1]); disp(norm(P*[1;1]-[1;1])+norm(P*[1;0])<1e-12) => T
function P=proj(X1,X2)
  [n,k]=size(X2); T=[X1 X2]; P=[zeros(n,size(X1,2)) X2]*inv(T);
endfunction
//! [S,P]=projspec([0 1;0 -2]); disp(norm(P*P-P)<1e-10) => T
function [S,P,D,i]=projspec(A)
  n=size(A,1); [v,d]=spec(A); e=diag(d); z=bool2s(abs(e)<1e-8*max(1,norm(A))); vi=inv(v);
  P=clean(real(v*diag(z)*vi)); w=zeros(n,1);
  for k=1:n, if z(k)==0 then w(k)=1/e(k); end, end
  S=real(v*diag(w)*vi); D=A*P; i=bool2s(sum(z)>0);
endfunction
//@ chfact/chsolve|x = chsolve(chfact(A), b)|Cholesky factorization of a symmetric positive definite matrix, then the solution of A*x=b.|chsolve(chfact([4 1;1 3]),[1;2])
//! x=chsolve(chfact([4 1;1 3]),[1;2]); disp(norm([4 1;1 3]*x-[1;2])<1e-12) => T
function s=chfact(A)
  s=chol(full(A));
endfunction
function x=chsolve(R,b)
  x=trisolve(R,trisolve(R',b));
endfunction
//@ spchol|[R,P] = spchol(A)|Cholesky factor of a sparse matrix: P*R*R'*P' = A.|full(spchol(sparse([4 0;0 9])))
//! [R,P]=spchol(sparse([4 1;1 9])); disp(norm(full(P*R*R'*P')-[4 1;1 9])<1e-10) => T
function [R,P]=spchol(A)
  R=sparse(chol(full(A))'); P=speye(size(A,1),size(A,1));
endfunction
//@ res_with_prec|[r, n] = res_with_prec(A, x, b)|Residual A*x-b and its norm.|res_with_prec([1 0;0 1],[1;2],[1;2])
//! disp(res_with_prec([2 0;0 1],[1;2],[1;2])) => 1.
function [r,n]=res_with_prec(A,x,b)
  r=A*x-b; n=norm(r);
endfunction
//@ rafiter|xn = rafiter(A, x0, b [,n])|Iterative refinement of a solution of A*x=b.|rafiter([2 1;1 3],[0;0],[1;2])
//! disp(norm([2 1;1 3]*rafiter([2 1;1 3],[0;0],[1;2])-[1;2])<1e-12) => T
function x=rafiter(A,x0,b,n)
  if argn(2)<4 then n=2; end
  x=x0; for k=1:n, x=x+A\(b-A*x); end
endfunction
//@ cond2sp/condestsp|cond2sp(A)|2-norm and 1-norm condition numbers of a sparse matrix.|cond2sp(sparse([2 0;0 1]))
//! A=sparse([4 1;1 3]); disp(abs(condestsp(A)-cond(full(A),1))<1d-9) => T
//! disp(cond2sp(sparse([2 0;0 1]))) => 2.
function c=cond2sp(A)
  c=cond(full(A));
endfunction
function c=condestsp(A)
  B=full(A); c=norm(B,1)*norm(inv(B),1);
endfunction
//@ umfpack|x = umfpack(A, "\", b)|Solve a sparse linear system: "\" gives A\b and "/" gives b/A.|umfpack(sparse([2 0;0 4]),"\",[2;4])
//! disp(umfpack(sparse([2 0;0 4]),"\",[2;4])) => 1.
function x=umfpack(A,op,b)
  if op=="\" then x=full(A)\b; else x=b/full(A); end
endfunction
//@ spanplus/spaninter|[X, dim, dima] = spanplus(A, B)|Orthonormal basis X whose first dim columns span range(A)+range(B) (spanplus) or their intersection (spaninter).|[X,d]=spaninter([1 0;0 1;0 0],[0 0;1 0;0 1])
//! [X,d]=spanplus([1;0;0],[0;1;0]); disp(d) => 2.
//! [X,d]=spaninter([1 0;0 1;0 0],[0 0;1 0;0 1]); disp(d); disp(abs(X(2,1))>0.999) => T
function [X,dim,dima]=spanplus(A,B)
  [X,dim]=rowcomp([A B]); X=X'; dima=rank(A);
endfunction
function [X,dim,dima]=spaninter(A,B)
  Qa=orth(A); Qb=orth(B); dima=size(Qa,2); [U,S,V]=svd(Qa'*Qb); s=svd(Qa'*Qb); dim=sum(s>1-1e-9);
  I=Qa*U(:,1:dim); if dim==0 then X=eye(size(A,1),size(A,1)); return; end
  [X,k]=rowcomp(I); X=X'; X(:,1:dim)=I;
endfunction
//@ sqroot|X = sqroot(Q)|Factor of a symmetric non-negative matrix: Q = X*X'.|sqroot([4 0;0 9])
//! X=sqroot([5 4;4 5]); disp(norm(X*X'-[5 4;4 5])<1e-10) => T
function X=sqroot(Q)
  [U,S,V]=svd((Q+Q')/2); r=sum(diag(S)>1e-12*max(1,S(1,1))); X=U(:,1:r)*sqrt(S(1:r,1:r));
endfunction
//@ sva|[U,s,V] = sva(A [,tol])|Singular value approximation: A is close to U*s*V'.|[U,s,V]=sva([1 2;2 4])
//! [U,s,V]=sva([1 2;2 4]); disp(size(s)); disp(norm(U*s*V'-[1 2;2 4])<1e-10) => T
function [U,s,V]=sva(A,tol)
  [U,s,V]=svd(A); d=svd(A); if argn(2)<2 then tol=max(size(A))*d(1)*%eps*10; end
  if tol<1 | argn(2)<2 then k=sum(d>tol); else k=tol; end
  U=U(:,1:k); s=s(1:k,1:k); V=V(:,1:k);
endfunction
//@ fullrfk|[Bk,Ck] = fullrfk(A, k)|Full rank factorization of A^k.|[B,C]=fullrfk([1 1;1 1],2)
//! [B,C]=fullrfk([1 1;1 1],2); disp(norm(B*C-[2 2;2 2])<1e-10) => T
function [B,C]=fullrfk(A,k)
  [B,C]=fullrf(A^k);
endfunction
//@ classmarkov/eigenmarkov|M = genmarkov(rec, tr)|Random Markov matrix with recurrent classes of the given sizes and tr transient states; the class sizes of a chain; its stationary laws.|genmarkov([2 1],1)
//! rand("seed",0); P=genmarkov([2,1],2); [M,Q]=eigenmarkov(P); disp(norm(P*Q-Q)<1e-9 & norm(M*P-M)<1e-9), disp(norm(Q*M-P^200)<1e-7) => T\n T
function [M,Q]=eigenmarkov(P)
  n=size(P,1); L=eye(n,n); R=P; for k=1:25, R=R*R; R=R./(sum(R,"c")*ones(1,n)); end
  M=[];
  for i=1:n, if R(i,i)>1e-9 then ok=%t; for q=1:size(M,1), if norm(M(q,:)-R(i,:))<1e-7 then ok=%f; end, end, if ok then M=[M;R(i,:)]; end, end, end
  Q=zeros(n,size(M,1)); for q=1:size(M,1), Q(:,q)=sum(R(:,M(q,:)>1e-9),"c"); end
endfunction
function [perm,rec,tr,indsRec,indsT]=classmarkov(P)
  n=size(P,1); R=(eye(n,n)+P)^n>0; rec=[]; indsRec=[]; indsT=[]; seen=zeros(1,n);
  for i=1:n
    if seen(i)==0 then
      c=find(R(i,:)&R(:,i)'); closed=%t; for q=find(R(i,:)), if ~R(q,i) then closed=%f; end, end
      seen(c)=1; if closed then rec=[rec length(c)]; indsRec=[indsRec c]; else indsT=[indsT c]; end
    end
  end
  perm=[indsRec indsT]; tr=length(indsT);
endfunction
//! [p,r,t]=classmarkov([0.5 0.5 0;0.5 0.5 0;0.2 0.3 0.5]); disp([r t]) => 2.   1.
//@ coff|[N, d] = coff(M)|Resolvent by the cofactor method: N/d = inv(%s*eye(M)-M).|[N,d]=coff([1 2;0 3])
//! [N,d]=coff([1 2;0 3]); disp(norm(horner(N,5)/horner(d,5)-inv(5*eye(2,2)-[1 2;0 3]))<1e-10) => T
function [N,d]=coff(M)
  n=size(M,1); P=%s*eye(n,n)-M; d=det(P); N=simp(inv(P)*d);
endfunction
//@ aff2ab|[A, b] = aff2ab(f, dimX, dimY)|Matrix form Y=A*X+b of an affine function.|function y=af(x),y=[1 2;3 4]*x+[5;6],endfunction; [A,b]=aff2ab(af,2,2)
//! function y=af(x), y=[1 2;3 4]*x+[5;6], endfunction; [A,b]=aff2ab(af,2,2); disp(A) => 3.   4.
function [A,b]=aff2ab(f,nx,ny)
  z=zeros(nx,1); b=f(z); A=[]; for k=1:nx, e=z; e(k)=1; A=[A f(e)-b]; end
endfunction
