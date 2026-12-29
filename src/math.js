export const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
// One seed defines both the visual meshes and the collision course.
export function mixSeed(seed,n){
 let k=(seed^Math.imul(n,0x9e3779b1))>>>0
 k=Math.imul(k^(k>>>16),0x7feb352d)
 k=Math.imul(k^(k>>>15),0x846ca68b)
 return (k^(k>>>16))>>>0
}
export function smoothTour(x){
 const t=clamp(x,0,1)
 return t*t*(3-2*t)
}
