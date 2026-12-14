import * as THREE from 'three';

// Sol de tarde: bajo, cálido, con sombras largas y suaves + luz ambiente rojiza.
export const SUN_DIR = new THREE.Vector3(-0.55, 0.15, -1).normalize();
const SUN_DISTANCE = 300;

export function createLights(scene) {
  const sun = new THREE.DirectionalLight('#ffbb78', 3.4);
  sun.position.copy(SUN_DIR).multiplyScalar(SUN_DISTANCE);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -110, right: 110, top: 110, bottom: -110, near: 10, far: 700 });
  sun.shadow.radius = 4; // PCFShadowMap + radius (PCFSoftShadowMap ya no existe en three r187)
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.06;

  const ambient = new THREE.HemisphereLight('#f0b080', '#5a2a18', 1.35);
  scene.add(sun, sun.target, ambient);

  // La zona con sombras sigue al punto que mira la cámara.
  const follow = (target) => {
    sun.target.position.copy(target);
    sun.position.copy(target).addScaledVector(SUN_DIR, SUN_DISTANCE);
  };
  return { sun, ambient, follow };
}
