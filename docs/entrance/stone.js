// Sample surface detail once in mesh coordinates so colonies stay on the scanned stone.
function stoneNoise(x,y,z) {
  return Math.sin(11*x+4*Math.sin(5*z))+Math.sin(13*y-6*z)+.55*Math.cos(22*z+9*x);
}
const stoneSurface = rockFaces.map(([i,j,k],index)=>{
  const a=rockVertices[i], b=rockVertices[j], c=rockVertices[k];
  const u=b.map((n,d)=>n-a[d]), v=c.map((n,d)=>n-a[d]);
  const cross=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
  const area=Math.hypot(...cross);
  let seed=index+113;
  function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  const flecks=[];
  for(let n=0;n<Math.min(100,Math.ceil(area*2100));n++){
    const r=Math.sqrt(random()), s=random(), w=r*(1-s), h=r*s;
    const [x,y,z]=a.map((value,d)=>value+u[d]*w+v[d]*h);
    const colony=stoneNoise(x,y,z)>.91+.29*random();
    flecks.push([w,h,colony,(colony?.006:.0025)*(.45+random()),random()]);
  }
  return {i,j,k,normal:cross.map(n=>n/(area||1)),flecks,grain:random()};
});
function drawStone(g,project,time) {
  const pts=rockVertices.map(project);
  const faces=stoneSurface.map(face=>({face,z:pts[face.i][2]+pts[face.j][2]+pts[face.k][2]})).sort((a,b)=>a.z-b.z);
  for(const {face} of faces){
    const a=pts[face.i],b=pts[face.j],c=pts[face.k],n=project(face.normal);
    if(n[2]<=0)continue;
    const light=Math.max(0,-.42*n[0]-.65*n[1]+.56*n[2]);
    const tone=Math.round(56+65*light+5*face.grain);
    g.fillStyle=g.strokeStyle='rgb('+[tone+6,tone+4,tone+1].join(',')+')';
    g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.lineTo(c[0],c[1]);g.closePath();g.fill();g.lineWidth=.002;g.stroke();
    for(const [w,h,colony,size,tint] of face.flecks){
      const x=a[0]+w*(b[0]-a[0])+h*(c[0]-a[0]),y=a[1]+w*(b[1]-a[1])+h*(c[1]-a[1]);
      g.fillStyle=colony?'hsl('+(55+23*tint)+' 23% '+(42+22*light+9*tint)+'%)':(tint>.5?'#b2aa9677':'#322f2e77');
      const swell=colony?1+.15*Math.sin(time*.38+face.i*.007):1;
      g.beginPath();g.ellipse(x,y,size*swell,size*swell*Math.max(.18,n[2]),Math.atan2(n[1],n[0])+Math.PI/2,0,2*Math.PI);g.fill();
    }
  }
}
