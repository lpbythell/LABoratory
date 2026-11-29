// All stand-in meshes live here. Bloom IDs (1–4) connect their geometry to the works.
const {sin,cos,PI,pow}=Math, tau=2*PI;
export const add=(a,b)=>a.map((x,i)=>x+b[i]);
export const sub=(a,b)=>a.map((x,i)=>x-b[i]);
export const mul=(v,k)=>v.map(x=>x*k);
export const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export const unit=v=>mul(v,1/(Math.hypot(...v)||1));
export function specimen(){
 const vertices=[],indices=[],tips=[],blooms=[];
 function surface(cols,rows,shape,kind,id=0){
  const base=vertices.length/12;
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
   const u=i/cols,v=j/rows,[p,origin,birth]=shape(u,v),e=.0003;
   const n=unit(cross(sub(shape(u+e,v)[0],shape(u-e,v)[0]),sub(shape(u,v+e)[0],shape(u,v-e)[0])));
   vertices.push(...p,...n,...origin,birth,kind,id);
   if(j&&i){const d=base+j*(cols+1)+i,a=d-cols-2;indices.push(a,a+1,d,a,d,d-1)}
  }
 }
 // Inner projection surface. The camera orbits inside this sphere.
 surface(64,40,(u,v)=>{
  const lat=(v-.5)*PI;
  return [[36*cos(lat)*cos(u*tau),36*sin(lat),36*cos(lat)*sin(u*tau)],[0,0,0],-2]
 },4);
 // Asymmetric cleft stone, with strata and a broad fractured shoulder.
 surface(112,66,(u,v)=>{
  const lat=(v-.5)*PI, x=cos(lat)*cos(u*tau),y=sin(lat),z=cos(lat)*sin(u*tau);
  const ridge=.12*Math.abs(sin(5*x+2*z+1.6*y))+.07*sin(9*z+4*y)*cos(7*x)+.028*sin(24*y+8*x)*cos(17*z);
  const r=.96+ridge+.18*sin(2*x+2*z)*cos(3*y);
  return [[1.22*x*r+.32*y,.93*y*r+.12*x,.88*z*r],[0,0,0],-2]
 },0);
 for(let k=0;k<4;k++){
  const angle=[.48,2.3,3.82,5.55][k], height=[.75,1.05,-.65,-.55][k];
  function spine(t){
   const a=angle+.71*sin(t*4.3-.7)-.35*t,r=.67+1.43*t;
   return [r*cos(a),height*(.42+1.06*t)+.34*sin(t*5+k)*sin(PI*t),r*sin(a)]
  }
  function frame(t){
   const f=unit(sub(spine(t+.001),spine(t-.001))),s=unit(cross(f,[0,1,0]));
   return [s,unit(cross(f,s)),f]
  }
  surface(16,55,(u,t)=>{
   const p=spine(t),[s,b]=frame(t),a=u*tau;
   const radius=(.045+.21*pow(Math.max(0,1-t),1.5))*(1+.14*sin(a*5+9*t));
   return [add(p,add(mul(s,radius*cos(a)),mul(b,radius*sin(a)))),p,.25+t*3.2+k*.17]
  },1,k+1);
  // Overlapping foliose lobes spiral along the last half of the projection.
  for(let j=0;j<36;j++){
   const t=.48+.52*j/35,root=spine(t),[s,b,f]=frame(t),a=j*2.39996;
   const out=add(mul(s,cos(a)),mul(b,sin(a))),side=unit(cross(f,out)),length=.10+.21*t+.05*sin(j*12);
   surface(8,7,(u,v)=>{
    const w=(2*u-1)*(.03+.12*sin(PI*v*.83)),curl=.075*cos(PI*v)+.045*cos(u*9+j)*v;
    const tip=add(root,add(mul(out,v*length+.04),add(mul(side,w),mul(f,v*.15+curl))));
    return [tip,root,2+t*2.5+k*.17]
   },2+(j%3)*.13,k+1)
  }
  const tip=spine(1);
  tips.push(tip);
  const first=indices.length;
  // Flared apothecium with a raised pale lip and depressed ochre centre.
  surface(52,18,(u,v)=>{
   const a=u*tau,r=.27*sin(v*PI*.98)*(.94+.07*sin(5*a)+.035*cos(9*a));
   // A narrow stalk lifts the cup beyond the overlapping foliose lobes.
   const stalk=Math.min(1,v/.3),cup=Math.max(0,(v-.3)/.7);
   const width=v<.3?.032:r*(.16+.84*Math.sin(cup*PI)**.7);
   const z=.52*stalk+.21*cup+.13*sin(cup*PI)**5;
   return [[width*cos(a),width*sin(a),z],tip,4.55+k*.17]
  },3,k+1);
  blooms.push({first,count:indices.length-first})
 }
 return {tips,blooms,vertices:new Float32Array(vertices),indices:new Uint16Array(indices)}
}
