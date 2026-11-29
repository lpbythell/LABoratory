import {specimen,unit,cross,mul} from './specimen.js';
const projects=[['Lichen Clock','lichen-clock'],['Sundby Portals','sundby-portals'],['Two Rocks Talking About the Weather','two-rocks'],['Primitive Tools of Superorganism Earth','primitive-tools']];
const canvas=document.querySelector('canvas'),guide=document.querySelector('#guide'),label=document.querySelector('output');
const pause=document.querySelector('#pause'),replay=document.querySelector('#replay');
const gl=canvas.getContext('webgl',{alpha:true,antialias:true,preserveDrawingBuffer:false});
function fallback(){guide.textContent='Explore the sculptures through the works index.';pause.hidden=replay.hidden=true}
const vertex=`
attribute vec3 p,n,root,meta;
uniform vec3 eye,right,up,forward;
uniform float time,age,aspect;
uniform vec3 tips[4];
varying vec3 normal,local,view;
varying float material,id,visibleGrowth;
void main(){
 float growth=smoothstep(meta.x,meta.x+.8,age);
 vec3 point=mix(root,p,growth);
 normal=n;
 if(meta.y<3.5){
  float rigid=.095*sin(time*.42);
  mat2 rotation=mat2(cos(rigid),sin(rigid),-sin(rigid),cos(rigid));
  if(meta.z>.5){
   vec3 tip=tips[0];if(meta.z==2.)tip=tips[1];if(meta.z==3.)tip=tips[2];if(meta.z==4.)tip=tips[3];
   float weight=smoothstep(.76,2.1,length(root.xz));
   float settle=smoothstep(3.9,6.6,age);
   float side=(meta.z==1.||meta.z==4.)?1.:-1.;
   float height=meta.z<2.5?1.:-1.;
   vec3 target=right*(1.73*side)+up*(height*(meta.z==2.?1.23:.97))-forward*.63;
   vec3 anchor=tip;anchor.xz=rotation*anchor.xz;
   vec3 sway=.085*vec3(sin(time*.82+meta.z),cos(time*.66+meta.z),sin(time*.58+root.y));
   if(meta.y==3.){
    point=mix(anchor,target,settle)+sway*(1.-settle)+growth*(right*p.x+up*p.y-forward*p.z);
    normal=right*n.x+up*n.y-forward*n.z;
   }else{
    point.xz=rotation*point.xz;normal.xz=rotation*n.xz;
    point+=weight*((target-anchor)*settle+sway*(1.-weight*settle));
   }
  }else{point.xz=rotation*point.xz;normal.xz=rotation*n.xz;}
 }
 vec3 delta=point-eye;
 float depth=dot(delta,forward);
 gl_Position=vec4(2.75*dot(delta,right)/aspect,2.75*dot(delta,up),depth*1.001-.2,depth);
 if(meta.y<3.5){gl_Position.xy*=.83;gl_Position.y-=.25*depth;}
 visibleGrowth=growth;

 local=p;view=-delta;material=meta.y;id=meta.y==3.?meta.z:0.;
}`;
const fragment=`
precision highp float;
varying vec3 normal,local,view;
varying float material,id,visibleGrowth;
uniform float picking,hover;
uniform sampler2D slide;
float hash(vec3 p){p=fract(p*.31831+.13);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float noise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
 mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1)),f.x),f.y),f.z);}
void main(){
 if(visibleGrowth<.01)discard;
 if(picking>.5){gl_FragColor=vec4(id/255.,0,0,1);return;}
 if(material>3.5){
  vec3 direction=normalize(local);
  vec2 uv=vec2(atan(direction.z,direction.x)/6.283185+.5,asin(direction.y)/3.141593+.5);
  vec3 scan=texture2D(slide,uv*vec2(4.,2.)).rgb;
  float density=dot(scan,vec3(.28,.55,.17));
  vec3 stone=mix(vec3(.08,.12,.125),vec3(.37,.365,.265),density);
  gl_FragColor=vec4(stone+scan*.055,1.);return;
 }
 vec3 v=normalize(view),n=normalize(normal);if(dot(n,v)<0.)n=-n;
 float g=noise(local*7.),grain=noise(local*66.),dust=noise(local*155.);
 float vein=abs(sin(17.*local.y+9.*local.x+6.*g));
 vec3 col;
 if(material<.5){
 col=mix(vec3(.115,.144,.145),vec3(.55,.55,.47),.48*g+.33*grain+.19*dust);
 col+=vec3(.23,.20,.15)*(1.-smoothstep(.02,.18,vein))*(.3+grain);
 }else if(material<1.5){col=mix(vec3(.21,.24,.18),vec3(.49,.51,.36),g*.4+grain*.6);}
 else if(material<2.8){col=mix(vec3(.26,.34,.19),vec3(.79,.81,.53),grain*.39+g*.3+(material-2.));}
 else{col=mix(vec3(.60,.22,.073),vec3(.98,.66,.27),.3+grain*.47);}
 float key=max(0.,dot(n,normalize(vec3(-.55,.86,.57))));
 float rim=pow(1.-max(0.,dot(v,n)),3.);
 vec3 lit=col*(.43+1.02*key)+rim*vec3(.18,.215,.18);
 if(id>.5&&abs(hover-id)<.1)lit+=vec3(.18,.13,.045);
 gl_FragColor=vec4(lit,1);
}`;
function launch(){
 function shader(type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}
 const program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,vertex));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fragment));gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);
 const mesh=specimen();
 function buffer(kind,data){gl.bindBuffer(kind,gl.createBuffer());gl.bufferData(kind,data,gl.STATIC_DRAW)}
 buffer(gl.ARRAY_BUFFER,mesh.vertices);buffer(gl.ELEMENT_ARRAY_BUFFER,mesh.indices);
 ['p','n','root','meta'].forEach((name,i)=>{const loc=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,3,gl.FLOAT,false,48,i*12)});
 const uniforms=Object.fromEntries('time age aspect eye right up forward picking hover'.split(' ').map(k=>[k,gl.getUniformLocation(program,k)]));
 gl.enable(gl.DEPTH_TEST);gl.disable(gl.DITHER);
 let paused=matchMedia('(prefers-reduced-motion:reduce)').matches,age=paused?7:0,time=0,yaw=.75,pitch=.19,drag=null,hover=0,last=0,dirty=true;
 gl.uniform3fv(gl.getUniformLocation(program,'tips[0]'),mesh.tips.flat());
 const texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,1,1,0,gl.RGB,gl.UNSIGNED_BYTE,new Uint8Array([85,90,80]));
 for(const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,axis,gl.MIRRORED_REPEAT);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
 const slide=new Image();slide.onload=()=>{
  gl.bindTexture(gl.TEXTURE_2D,texture);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,slide);
  gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);dirty=true
 };slide.src='media/prototaxites-31.jpg';
 const motionLabel=()=>pause.textContent=paused?'Play':'Pause';motionLabel();
 function draw(pick=false){
  const dpr=Math.min(devicePixelRatio,1.5),w=Math.round(canvas.clientWidth*dpr),h=Math.round(canvas.clientHeight*dpr);
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  gl.viewport(0,0,w,h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  const orbit=pitch+.065*Math.sin(time*.29),eyeDir=[Math.sin(yaw)*Math.cos(orbit),Math.sin(orbit),Math.cos(yaw)*Math.cos(orbit)];
  const forward=mul(eyeDir,-1),right=unit(cross(forward,[0,1,0])),up=cross(right,forward);
  const distance=(6.65+.16*Math.sin(time*.38)-1.35*Math.exp(-age*.8))/Math.min(1,w/h/1.42);
  gl.uniform3fv(uniforms.eye,mul(eyeDir,distance));gl.uniform3fv(uniforms.right,right);gl.uniform3fv(uniforms.up,up);gl.uniform3fv(uniforms.forward,forward);
  for(const [key,value] of Object.entries({age,time,aspect:w/h,picking:+pick,hover}))gl.uniform1f(uniforms[key],value);
  let start=0;
  for(const bloom of mesh.blooms){
   gl.drawElements(gl.TRIANGLES,bloom.first-start,gl.UNSIGNED_SHORT,start*2);
   gl.drawElements(gl.TRIANGLES,bloom.count,gl.UNSIGNED_SHORT,bloom.first*2);
   start=bloom.first+bloom.count;
  }
 }
 const pixel=new Uint8Array(4);
 function hit(e){draw(true);const rect=canvas.getBoundingClientRect();gl.readPixels(Math.floor((e.clientX-rect.left)*canvas.width/rect.width),canvas.height-1-Math.floor((e.clientY-rect.top)*canvas.height/rect.height),1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);draw();return pixel[0]}
 function clearHover(){hover=0;label.textContent='';canvas.style.cursor='';dirty=true}
 canvas.onpointerdown=e=>{clearHover();drag={id:e.pointerId,x:e.clientX,y:e.clientY,yaw,pitch,moved:false};canvas.setPointerCapture(e.pointerId)};
 canvas.onpointermove=e=>{
  if(drag){const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.hypot(dx,dy)>4)drag.moved=true;
   yaw=drag.yaw-dx*.008;pitch=Math.max(-1.2,Math.min(1.2,drag.pitch+dy*.007));dirty=true;return}
  hover=hit(e);const item=projects[hover-1];label.textContent=item?item[0]+' ↗':'';canvas.style.cursor=item?'pointer':'grab';
  label.style.left=Math.min(e.clientX+12,innerWidth-label.offsetWidth-8)+'px';label.style.top=e.clientY+14+'px';dirty=true
 };
 canvas.onpointerleave=clearHover;canvas.onpointercancel=()=>{drag=null;clearHover()};
 const preview=document.querySelector('#preview');
 const projectLink=document.querySelector('#project-link');
 const indexShortcut=document.querySelector('#index-shortcut');
 let selection=-1;
 function showProject(index){
  selection=index;
  const [name,slug]=projects[index]||['Works index','work'];
  document.querySelector('#project-title').textContent=name;
  projectLink.href=slug+'.html';
  indexShortcut.hidden=index<0;
  clearHover()
 }
 function closePreview(){showProject(-1)}
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&selection>=0){closePreview();canvas.focus()}});
 document.querySelector('main').addEventListener('pointermove',e=>{
  if(paused)return;
  preview.style.setProperty('--look-x',((e.clientX/innerWidth-.5)*24)+'px');
  preview.style.setProperty('--look-y',((e.clientY/innerHeight-.5)*12)+'px')
 });
 canvas.onkeydown=e=>{
  if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
  e.preventDefault();showProject(selection<0?(e.key==='ArrowLeft'?projects.length-1:0):(selection+(e.key==='ArrowLeft'?-1:1)+projects.length)%projects.length)
 };
 canvas.onpointerup=e=>{if(!drag)return;const select=!drag.moved;drag=null;if(select){const index=hit(e)-1;if(projects[index])showProject(index)}};
 pause.onclick=()=>{paused=!paused;clearHover();motionLabel()};
 replay.onclick=()=>{closePreview();age=time=0;yaw=.75;pitch=.19;paused=false;clearHover();motionLabel()};
 window.addEventListener('resize',()=>dirty=true);
 function tick(now){const dt=Math.min(.05,(now-last)/1000);last=now;
  if(!document.hidden){if(!paused){age+=dt;time+=dt;if(!drag&&!hover)yaw+=dt*(.105+.28*Math.exp(-age*.45))*Math.max(0,1-age/6.6)}
   if(!paused||dirty){draw();dirty=false}}
  requestAnimationFrame(tick)}
 requestAnimationFrame(tick)
}
if(gl){try{launch()}catch(e){console.error(e);fallback()}}else fallback();
