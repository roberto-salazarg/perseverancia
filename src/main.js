import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { createTerrain, heightAt } from './terrain.js';
import { createRocks } from './rocks.js';
import { createSky, SKY } from './sky.js';
import { createMoons } from './moons.js';
import { createDust } from './dust.js';
import { createLights, SUN_DIR } from './lights.js';

// --- Renderer -------------------------------------------------------------
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.95;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
document.body.appendChild(renderer.domElement);

// --- Escena y cámara ------------------------------------------------------
const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(SKY.horizon.clone(), 0.0042);

const camera = new THREE.PerspectiveCamera(52, innerWidth / innerHeight, 0.1, 6000);
const target = new THREE.Vector3(-6, 0, -20);
target.y = heightAt(target.x, target.z) + 5;
camera.position.set(6, 0, 26);
camera.position.y = heightAt(6, 26) + 3.2;

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.copy(target);
controls.enableDamping = true;
controls.maxPolarAngle = Math.PI * 0.495;
controls.minDistance = 4;
controls.maxDistance = 250;

// --- Sol de tarde ---------------------------------------------------------
const lights = createLights(scene);

// --- Contenido ------------------------------------------------------------
const sky = createSky(SUN_DIR);
scene.add(sky);
scene.add(createTerrain());
scene.add(createRocks());
scene.add(createMoons(camera, target));
const dust = createDust();
scene.add(dust);

// --- Post-proceso ---------------------------------------------------------
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.28, 0.5, 0.92);
composer.addPass(bloom);
composer.addPass(new OutputPass());

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  composer.setSize(innerWidth, innerHeight);
});

// --- Bucle ----------------------------------------------------------------
const timer = new THREE.Timer();
let frames = 0;
renderer.setAnimationLoop((now) => {
  timer.update(now);
  const dt = Math.min(timer.getDelta(), 0.05);
  const t = timer.getElapsed();
  controls.update();
  sky.position.copy(camera.position);
  sky.material.uniforms.time.value = t;
  // la sombra sigue al objetivo de la cámara
  lights.follow(controls.target);
  dust.userData.update(dt, t, controls.target);
  composer.render();
  if (++frames === 3) window.__ready = true;
});
