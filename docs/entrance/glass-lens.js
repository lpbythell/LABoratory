// The GLB has a spherical front, flat rear face and a short polished edge.
// Trace through those two interfaces to a film plane behind the rear face.
(async () => {
  const canvas = document.querySelector('.glass-lens');
  const video = document.querySelector('.portal video');
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: false });
  if (!gl) return;
  const response = await fetch('entrance/optical-lens.glb');
  if (!response.ok) return;
  const bytes = await response.arrayBuffer();
  const headerLength = new DataView(bytes).getUint32(12, true);
  const model = JSON.parse(new TextDecoder().decode(new Uint8Array(bytes, 20, headerLength)));
  const binaryOffset = 28 + headerLength;
  const primitive = model.meshes[0].primitives[0];
  const material = model.materials[primitive.material].extensions;
  const program = gl.createProgram();
  function shader(type, source) {
    const part = gl.createShader(type);
    gl.shaderSource(part, source);
    gl.compileShader(part);
    if (!gl.getShaderParameter(part, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(part));
    gl.attachShader(program, part);
  }
  shader(gl.VERTEX_SHADER, `
    attribute vec3 position, normal;
    varying vec3 surface, outward;
    void main() {
      surface = position;
      outward = normal;
      gl_Position = vec4(position.xy, -position.z, 1.);
    }`);
  shader(gl.FRAGMENT_SHADER, `
    precision highp float;
    varying vec3 surface, outward;
    uniform sampler2D film;
    uniform vec2 crop, tilt;
    uniform vec3 absorption;
    uniform float ior, hasFilm;
    void main() {
      vec3 n = normalize(outward);
      vec3 eye = normalize(vec3(tilt, 1.));
      vec3 inside = refract(-eye, n, 1./ior);
      float path = surface.z / max(.01, -inside.z);
      vec3 rear = surface + inside * path;
      vec3 exitRay = refract(inside, vec3(0.,0.,1.), ior);
      vec2 screen = rear.xy + exitRay.xy * (.30 / max(.01,-exitRay.z));
      vec2 uv = .5 + .5 * crop * screen;
      vec3 image = pow(texture2D(film, uv).rgb, vec3(2.2));
      vec3 transmission = exp(-absorption * path);
      float f0 = pow((ior-1.)/(ior+1.),2.);
      float fresnel = f0 + (1.-f0)*pow(1.-max(0.,dot(eye,n)),5.);
      float reflection = fresnel*.08;
      if (hasFilm < .5) {
        gl_FragColor = vec4(.9,.96,1.,clamp(reflection+.08*length(surface.xy)*length(surface.xy),0.,1.));
      } else {
        vec3 colour = image * transmission * (1.-fresnel) + reflection;
        gl_FragColor = vec4(pow(clamp(colour,0.,1.),vec3(1./2.2)),1.);
      }
    }`);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  function buffer(index, target) {
    const view = model.bufferViews[model.accessors[index].bufferView];
    gl.bindBuffer(target, gl.createBuffer());
    gl.bufferData(target, new Uint8Array(bytes,binaryOffset+view.byteOffset,view.byteLength),gl.STATIC_DRAW);
  }
  for (const [semantic,index] of Object.entries(primitive.attributes)) {
    buffer(index,gl.ARRAY_BUFFER);
    const location = gl.getAttribLocation(program,semantic.toLowerCase());
    gl.enableVertexAttribArray(location);
    gl.vertexAttribPointer(location,3,gl.FLOAT,false,0,0);
  }
  buffer(primitive.indices,gl.ELEMENT_ARRAY_BUFFER);
  gl.enable(gl.CULL_FACE);
  const uniform = name => gl.getUniformLocation(program,name);
  gl.uniform1f(uniform('ior'),material.KHR_materials_ior.ior);
  const volume = material.KHR_materials_volume;
  gl.uniform3fv(uniform('absorption'),volume.attenuationColor.map(c=>-Math.log(c)/volume.attenuationDistance));
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
  for (const direction of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D,direction,gl.CLAMP_TO_EDGE);
  for (const filter of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D,filter,gl.LINEAR);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([0,0,0,255]));
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
  const tilt=uniform('tilt'), crop=uniform('crop'), hasFilm=uniform('hasFilm');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let x=0,y=0,lastTime=-1,lastSource='';
  window.addEventListener('pointermove', e=>{
    x=(e.clientX/innerWidth-.5)*.09;
    y=(.5-e.clientY/innerHeight)*.09;
    if (reduced.matches) return;
    draw();
  },{passive:true});
  function draw() {
    const size=Math.min(800,Math.round(canvas.clientWidth*devicePixelRatio));
    if (!size) return;
    if(canvas.width!==size || canvas.height!==size) canvas.width=canvas.height=size;
    gl.viewport(0,0,size,size);
    const video=document.querySelector('.portal video:not([hidden])');   // one film per orb; draw whichever is showing
    const playing=!!video && !video.parentElement.hidden && video.readyState>=2;
    if(playing && (video.currentTime!==lastTime || video.currentSrc!==lastSource)) {
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,video);
      lastTime=video.currentTime;
      lastSource=video.currentSrc;
    }
    const aspect=playing ? video.videoWidth/video.videoHeight : 1;
    gl.uniform2f(crop,Math.min(1,1/aspect),Math.min(1,aspect));
    gl.uniform1f(hasFilm,playing?1:0);
    gl.uniform2f(tilt,reduced.matches?0:x,reduced.matches?0:y);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawElements(gl.TRIANGLES,model.accessors[primitive.indices].count,gl.UNSIGNED_SHORT,0);
  }
  window.drawPortalGlass=draw;
  draw();
})().catch(error=>console.warn('Glass lens:',error.message));
