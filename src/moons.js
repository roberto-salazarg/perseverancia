import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { fbm } from './noise.js';

function moonGeometry(seed, squash) {
  let g = new THREE.IcosahedronGeometry(1, 5);
  g.deleteAttribute('normal'); g.deleteAttribute('uv');
  g = mergeVertices(g);
  const p = g.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    let n = fbm(v.x * 1.2 + seed, v.y * 1.2 + v.z, 4, seed) * 0.12;
    // cráteres
    const c = fbm(v.x * 3 + v.z, v.y * 3 - seed, 2, seed + 5);
    n -= Math.max(0, c - 0.35) * 0.25;
    v.multiplyScalar(1 + n);
    v.multiply(squash);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}

// Fobos (grande, irregular) y Deimos (pequeño), lejos en el cielo.
export function createMoons(camera, target) {
  const group = new THREE.Group();
  const forward = new THREE.Vector3().subVectors(target, camera.position).setY(0).normalize();
  const right = new THREE.Vector3().crossVectors(forward, new THREE.Vector3(0, 1, 0)).normalize();
  const place = (mesh, side, up, dist) => {
    const dir = forward.clone().addScaledVector(right, side).add(new THREE.Vector3(0, up, 0)).normalize();
    mesh.position.copy(camera.position).addScaledVector(dir, dist);
  };
  const mat = (hex, em) => new THREE.MeshStandardMaterial({
    color: hex, roughness: 1, fog: false, emissive: new THREE.Color(em), emissiveIntensity: 1,
  });

  const phobos = new THREE.Mesh(moonGeometry(1.3, new THREE.Vector3(1.35, 1.0, 1.1)), mat('#b5a596', '#8a7466'));
  phobos.scale.setScalar(30);
  phobos.rotation.set(0.4, 1.2, 0.3);
  place(phobos, 0.40, 0.24, 1300);

  const deimos = new THREE.Mesh(moonGeometry(7.1, new THREE.Vector3(1.2, 0.95, 1.0)), mat('#c0b0a0', '#94806f'));
  deimos.scale.setScalar(14);
  place(deimos, -0.12, 0.33, 1300);

  phobos.name = 'Fobos';
  deimos.name = 'Deimos';
  group.add(phobos, deimos);
  group.userData = { phobos, deimos };
  return group;
}
