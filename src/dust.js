import * as THREE from 'three';
import { rng } from './noise.js';

function dotTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.4, 'rgba(255,255,255,0.5)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// Polvo suspendido que deriva con el viento alrededor de la cámara.
export function createDust(count = 3500, box = new THREE.Vector3(140, 30, 140)) {
  const rand = rng(9);
  const pos = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    pos[i * 3] = (rand() - 0.5) * box.x;
    pos[i * 3 + 1] = rand() ** 2 * box.y;
    pos[i * 3 + 2] = (rand() - 0.5) * box.z;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({
    size: 0.18, map: dotTexture(), color: '#f0c896', transparent: true, opacity: 0.55,
    depthWrite: false, sizeAttenuation: true,
  });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  const wind = new THREE.Vector3(2.2, 0.15, 0.8);
  points.userData.update = (dt, t, center) => {
    const p = geo.attributes.position;
    for (let i = 0; i < count; i++) {
      let x = p.array[i * 3] + wind.x * dt;
      let y = p.array[i * 3 + 1] + (wind.y + Math.sin(t * 0.7 + i) * 0.25) * dt;
      let z = p.array[i * 3 + 2] + wind.z * dt;
      if (x > box.x / 2) x -= box.x;
      if (z > box.z / 2) z -= box.z;
      if (y > box.y) y = 0; else if (y < 0) y = box.y;
      p.array[i * 3] = x; p.array[i * 3 + 1] = y; p.array[i * 3 + 2] = z;
    }
    p.needsUpdate = true;
    points.position.set(center.x, 0, center.z);
  };
  return points;
}
