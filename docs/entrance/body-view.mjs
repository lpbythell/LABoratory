import * as THREE from 'three';
import { GLTFLoader } from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/loaders/GLTFLoader.js';
import { labBodyMaterial } from './lab-body-material.mjs';

export async function prepareBody(canvas) {
  const loader = new GLTFLoader();
  loader.register(labBodyMaterial(THREE));
  const model = await loader.loadAsync(new URL('./lab-body-material.glb', import.meta.url).href);
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.7));
  const scene = new THREE.Scene();
  scene.add(model.scene, new THREE.HemisphereLight(0xfff4dd, 0x9e9182, 2));
  const light = new THREE.DirectionalLight(0xfff8ed, 2.2);
  light.position.set(-2, 3, 4);
  scene.add(light);
  const camera = new THREE.OrthographicCamera();
  camera.position.z = 5;
  const mixer = new THREE.AnimationMixer(model.scene);
  const clip = model.animations[0];
  const action = mixer.clipAction(clip).play();
  action.paused = true;
  let previousWidth, previousHeight;
  return function renderBody(state, time) {
    const width = canvas.clientWidth, height = canvas.clientHeight;
    if (!width || !height) return;
    if (width !== previousWidth || height !== previousHeight) {
      previousWidth = width;
      previousHeight = height;
      renderer.setSize(width, height, false);
      const half = 1.24;
      camera.right = half * Math.max(1, width / height);
      camera.left = -camera.right;
      camera.top = half * Math.max(1, height / width);
      camera.bottom = -camera.top;
      camera.updateProjectionMatrix();
    }
    const phase = time % (2 * clip.duration);
    action.time = clip.duration - Math.abs(phase - clip.duration);
    mixer.update(0);
    model.scene.rotation.set(state.pitch, state.yaw, 0);
    renderer.render(scene, camera);
  };
}
