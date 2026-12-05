// Projected specimen and swarm, in the landing page's normalised 3D coordinates.
const drawHoverflyHead = (() => {
  const tau = 2 * Math.PI;
  const {sin, cos} = Math;
  const mix = (a, b, k) => a + (b - a) * k;
  const smooth = x => { x = Math.max(0, Math.min(1, x)); return x*x*(3-2*x); };
  const grey = n => 'rgb('+n+' '+n+' '+n+')';

  const parts = [];
  const offsets = [[0,-2/3],[.5,-1/3],[.5,1/3],[0,2/3],[-.5,1/3],[-.5,-1/3]];
  // Keep the original fragment anchors so each group follows its established flight path.
  function makeSurface(map, rows, columns, material, detail) {
    const anchors = [];
    const origin=map(0,0,0);
    const step = Math.PI / rows;
    const eye = material === 'eye';
    function vertex(row, col) {
      const lat = Math.max(-Math.PI/2, Math.min(Math.PI/2, -Math.PI/2 + row*step));
      const lon = col*tau/columns;
      return map(cos(lat)*cos(lon), sin(lat), cos(lat)*sin(lon));
    }
    for (let row=0; row<rows; row++) {
      for (let col=0; col<columns; col++) {
        const anchor={center:vertex(row+.5,col+(row%2)*.5),cells:[],eye,origin,material};
        anchors.push(anchor);
        parts.push(anchor);
      }
    }
    for(let r=0;r<rows*detail;r++) {
      for(let c=0;c<columns*detail;c++) {
        const v=(r+.5)/detail, u=(c+(r%2)*.5)/detail;
        const row=Math.floor(v);
        const col=(Math.round(u-(row%2)*.5)+columns)%columns;
        const center=vertex(v,u);
        const corners=offsets.map(([du,dv])=>vertex(v+dv/detail,u+du/detail));
        const [a,,b,,d]=corners;
        const ux=b[0]-a[0], uy=b[1]-a[1], uz=b[2]-a[2];
        const vx=d[0]-a[0], vy=d[1]-a[1], vz=d[2]-a[2];
        const normal=[uz*vy-uy*vz,ux*vz-uz*vx,uy*vx-ux*vy];
        const len=Math.hypot(...normal)||1;
        anchors[row*columns+col].cells.push({center,corners,normal:normal.map(n=>n/len),material,
          grain:eye?Math.sin(c*37.1+r*71.9)*3:0});
      }
    }
  }
  // A pale, tapered facial plate with a rounded median prominence below the antennae.
  makeSurface((x,y,z)=>[.48*x*(1+.27*y),-.10+.66*y,
    .43*z+.14-.12*y+.13*Math.max(0,z)**3*Math.exp(-18*(y+.35)**2)],7,12,'face',4);
  for (const side of [-1,1]) {
    makeSurface((x,y,z)=>[side*(.47-.22*y)+.51*x,.12+.69*y,.49*z+.08*y],10,19,'eye',3);
    makeSurface((x,y,z)=>[.085*x+side*.095,-.005+.065*y,.59+.077*z],3,7,'socket',4);
    makeSurface((x,y,z)=>[.094*x+side*(.165+.036*y),.057+.09*y,.66+.07*z],4,8,'antenna',4);
  }
  let seed=875;
  function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
  parts.forEach((p,i)=>{
    p.u=random()*tau; p.v=random()*tau; p.group=i%5;
    p.delay=.45*(.85-p.center[1])/1.7+.22*random();
    p.noise=random(); p.fly=i%4===0;
  });
  return function draw(g,project,t) {
    const cycle=t%14;
    const release=cycle<8?smooth((cycle-3.2)/3.2):1-smooth((cycle-9.3)/3.6);
    const queue=[];
    for(const p of parts){
      const k=smooth((release-p.delay*.43)/.69);
      if(k===1 && !p.fly)continue;
      const phase=t*.5+p.group*tau/5, rr=.29+.15*sin(phase+p.u);
      const target=[.67*cos(phase)+rr*cos(p.u+t*.6),.55*sin(phase*1.1+p.group)+rr*sin(p.v+t*.7),.61*sin(phase)+rr*sin(p.u+t*.6)];
      const rest=project(p.center), dest=project(target);
      const arc=sin(k*Math.PI)*.12;
      const x=mix(rest[0],dest[0],k)+arc*cos(p.u), y=mix(rest[1],dest[1],k)+arc*sin(p.v);
      const z=mix(rest[2],dest[2],k);
      if(k<.98){
        const scale=1-k;
        let enamel;
        if(!p.eye){
          const axis=project(p.origin);
          const cx=x+(axis[0]-rest[0])*scale, cy=y+(axis[1]-rest[1])*scale;
          const face=p.material==='face';
          const radius=(face?.83:p.material==='socket'?.098:.13)*scale;
          enamel=g.createRadialGradient(cx-radius*.32,cy-radius*.48,0,cx,cy,radius);
          const tones=face?[236,211,157,91]:[137,99,57,27];
          [0,.33,.7,1].forEach((stop,i)=>enamel.addColorStop(stop,grey(tones[i])));
        }
        for(const cell of p.cells){
          const [nx,ny,nz]=project(cell.normal);
          if(nz<=0)continue;
          let fill=enamel, edge=enamel;
          if(p.eye){
            const diffuse=Math.max(0,-.42*nx-.64*ny+.65*nz);
            const gloss=Math.max(0,-.30*nx-.47*ny+.83*nz);
            const tone=Math.round(31+78*diffuse+92*gloss**17+cell.grain);
            fill=grey(tone);edge=grey(Math.max(18,tone-18));
          }
          const cellDepth=project(cell.center)[2];
          queue.push({z:z+(cellDepth-rest[2])*scale,paint(){
            g.beginPath();
            cell.corners.forEach((v,i)=>{
              const q=project(v),px=x+(q[0]-rest[0])*scale,py=y+(q[1]-rest[1])*scale;
              i?g.lineTo(px,py):g.moveTo(px,py);
            });
            g.closePath();g.fillStyle=fill;g.fill();
            g.strokeStyle=edge;
            g.lineWidth=(p.eye?.0026:.012)*scale;g.stroke();
          }});
        }
      }
      if(p.fly && k>.05)queue.push({z,paint(){
        g.save();g.translate(x,y);g.rotate(p.u+t*.34);const size=k*(.82+.23*z);g.scale(size,size);
        g.fillStyle='rgba(115,115,115,.65)';
        for(const side of [-1,1]){
          g.beginPath();g.ellipse(side*.022,-.01,.014,.034,side*(.67+.18*sin(18*t+p.v)),0,tau);g.fill();
        }
        g.fillStyle='#272727';g.beginPath();g.ellipse(0,.003,.012,.029,0,0,tau);g.fill();g.restore();
      }});
    }
    for(const side of [-1,1]){
      const root=[.19*side,.12,.70], bend=[.26*side,.33,.79], tip=[.49*side,.50,.77];
      const k=smooth(release/.47);
      if(k<1){
        const points=[root,bend,tip].map(v=>project(v.map((c,i)=>mix(c,root[i],k))));
        queue.push({z:points[0][2],paint(){
          g.beginPath();g.moveTo(...points[0].slice(0,2));g.quadraticCurveTo(...points[1].slice(0,2),...points[2].slice(0,2));
          g.lineWidth=.012*(1-k);g.strokeStyle='#363636';g.stroke();
          const [base,control,end]=points;
          const mid=base.map((v,i)=>(v+2*control[i]+end[i])/4);
          g.beginPath();g.moveTo(base[0],base[1]);
          g.quadraticCurveTo((base[0]+control[0])/2,(base[1]+control[1])/2,mid[0],mid[1]);
          g.lineWidth=.021*(1-k);g.stroke();
        }});
      }
    }
    queue.sort((a,b)=>a.z-b.z);for(const item of queue)item.paint();
  };
})();
