/* ===== Step 148 (plan step 3/20): missing math functions – rowcomp, colcomp, fullrf, franck, house, secd/cscd/cotd ===== */
try{(function(){
const src=`
function [W,rk]=rowcomp(A,tol)
  [U,S,V]=svd(A); s=svd(A); if nargin<2 then tol=max(size(A))*max([s;0])*%eps; end
  rk=sum(s>tol); if size(U,2)<size(A,1) then U=[U, null(A')]; end; W=U';
endfunction
function [W,rk]=colcomp(A,tol)
  [U,S,V]=svd(A); s=svd(A); if nargin<2 then tol=max(size(A))*max([s;0])*%eps; end
  rk=sum(s>tol); if size(V,2)<size(A,2) then V=[V, null(A)]; end; W=V;
endfunction
function [Q,M]=fullrf(A,tol)
  [U,S,V]=svd(A); s=svd(A); if nargin<2 then tol=max(size(A))*max([s;0])*%eps; end
  rk=sum(s>tol);
  if rk==0 then Q=[]; M=[]; return; end
  Q=U(:,1:rk); M=S(1:rk,1:rk)*V(:,1:rk)';
endfunction
function F=franck(n)
  F=zeros(n,n);
  for i=1:n
    for j=1:n
      if j>=i-1 then
        F(i,j)=n+1-max(i,j);
      end
    end
  end
endfunction
function [v,beta]=house(x)
  x=x(:); n=size(x,1); s=norm(x(2:$)); v=x;
  if s==0 then beta=0; v(1)=1; return; end
  mu=sqrt(x(1)^2+s^2);
  if x(1)<=0 then v(1)=x(1)-mu; else v(1)=-s^2/(x(1)+mu); end
  beta=2*v(1)^2/(s^2+v(1)^2); v=v/v(1);
endfunction
function y=secd(x), y=1 ./cosd(x); endfunction
function y=cscd(x), y=1 ./sind(x); endfunction
function y=cotd(x), y=cosd(x) ./sind(x); endfunction
`;
/* max(a,b,...) / min(a,b,...) of numeric arguments is element-wise (it returned the first argument) */
const mm=(n,f)=>{const o=F[n];if(typeof o!=='function')return;F[n]=a=>{
  if(a.length>=2&&a.every(x=>x&&!isStr(x)&&x.d&&!x.fn&&!x.dims&&!x.it&&!x.im&&x.d.length)){let r=a[0];for(let k=1;k<a.length;k++)r=elem(r,a[k],f);return r;}
  return o(a);};};
mm('max',Math.max);mm('min',Math.min);
const saved=scope;
try{execText(src);}finally{scope=saved;}
nlTest('step148','A=[1 2;2 4]; [W,rk]=rowcomp(A); disp(rk)','1.');
nlTest('step148','A=[1 2;2 4]; [Q,M]=fullrf(A); disp(norm(Q*M-A)<1e-12)','T');
nlTest('step148','A=[1 2 3;2 4 6]; [W,rk]=colcomp(A); B=A*W; disp(norm(B(:,2:3))<1e-12)','T');
nlTest('step148','disp(franck(3))','3.   2.   1.');
nlTest('step148',`[v,b]=house([3;4]); H=eye(2,2)-b*v*v'; y=H*[3;4]; disp(abs(y(2))<1e-12)`,'T');
nlTest('step148','disp(secd(60))','2.');
nlTest('step148','disp(max(1,3))','3.');
nlTest('step148','disp(min([4 1],[2 3]))','2.   1.');
nlTest('step148','disp(max(1,5,3))','5.');
nlTest('step148','disp(max([1 5 2]))','5.');
})();}catch(e){console.error('step 148 failed',e);}

