// Movement-6 arithmetic contract. No state/hash quantisation and no global Math changes.
// Explicit operation ordering avoids implementation-dependent libm hypot/sin/cos.
// Range reduction uses split pi/2; game view is bounded by replay to |yaw|<=1e9.
// Taylor kernels run on [-pi/4,pi/4]; same IEEE operations in every runtime.
const HI=1.5707963267341256,LO=6.077100506506192e-11;
function components(x){
 const n=Math.round(x/(Math.PI/2));
 const r=(x-n*HI)-n*LO,t=r*r;
 const s=r+r*t*(-1/6+t*(1/120+t*(-1/5040+t*(1/362880+t*(-1/39916800+t*(1/6227020800-t/1307674368000))))));
 const c=1+t*(-1/2+t*(1/24+t*(-1/720+t*(1/40320+t*(-1/3628800+t*(1/479001600-t/87178291200))))));
 switch((n%4+4)%4){case 0:return [s,c];case 1:return [c,-s];case 2:return [-s,-c];default:return [-c,s];}
}
export const TEKKSHOT_NUMERICS=Object.freeze({
 sin:x=>components(x)[0],cos:x=>components(x)[1],
 hypot:(...values)=>{
  // Scaled sum keeps overflow and underflow away for finite authored vectors.
  const max=Math.max(...values.map(Math.abs));
  if(max===0||!Number.isFinite(max))return max;
  let sum=0;for(const x of values){const q=x/max;sum+=q*q;}
  return max*Math.sqrt(sum);
 }
});
export const TEKKSHOT_NUMERICS_ID='ordered-ieee754-split-pi2-v1';
