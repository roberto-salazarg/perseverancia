import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { fbm, rng, clamp } from './noise.js';
import { heightAt } from './terrain.js';

function rockGeometry(seed) {
  let g = new THREE.IcosahedronGeometry(1, 3);
  g.deleteAttribute('normal');
  g.deleteAttribute('uv');
  g = mergeVertices(g);
  const p = g.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const n = fbm(v.x * 1.3 + seed, v.y * 1.3 + v.z * 0.7, 4, seed) * 0.35;
    // facetas: cortes planos tipo roca fracturada
    const facet = Math.max(0, Math.abs(fbm(v.x * 0.6, v.z * 0.6, 1, seed + 3)) - 0.2) * 0.4;
    v.multiplyScalar(1 + n - facet);
    v.y *= 0.62;
    if (v.y < -0.15) v.y = -0.15 + (v.y + 0.15) * 0.3; // base aplanada
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}

export function createRocks({ count = 1400, radius = 260, avoid = new THREE.Vector3(6, 0, 26) } = {}) {
  const group = new THREE.Group();
  const rand = rng(42);
  const mat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.92, metalness: 0.02 });
  const palette = ['#5b3a2c', '#6e4332', '#47302a', '#7a4a34', '#3b2924'].map((h) => new THREE.Color(h));
  const dummy = new THREE.Object3D();
  const col = new THREE.Color();

  for (let k = 0; k < 4; k++) {
    const per = Math.floor(count / 4);
    const mesh = new THREE.InstancedMesh(rockGeometry(k * 11.7 + 3), mat, per);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    let placed = 0, tries = 0;
    while (placed < per && tries++ < per * 40) {
      const a = rand() * Math.PI * 2;
      const r = rand() < 0.35 ? rand() * 45 : Math.sqrt(rand()) * radius;
      const x = Math.cos(a) * r, z = Math.sin(a) * r + 10;
      // densidad agrupada en campos de rocas
      const dens = clamp(fbm(x * 0.012, z * 0.012, 2, 100) * 1.6 + 0.35, 0.03, 1);
      if (rand() > dens) continue;
      if (Math.hypot(x - avoid.x, z - avoid.z) < 5) continue;
      const dCam = Math.hypot(x - avoid.x, z - avoid.z);
      const big = rand() < 0.04 && dCam > 35;
      let s = big ? 1.5 + rand() * 2.8 : 0.12 + rand() ** 3 * 1.1;
      if (dCam < 25) s = Math.min(s, 0.15 + dCam * 0.02); // primer plano despejado
      dummy.position.set(x, heightAt(x, z) - s * 0.12, z);
      dummy.rotation.set((rand() - 0.5) * 0.4, rand() * Math.PI * 2, (rand() - 0.5) * 0.4);
      dummy.scale.set(s * (0.8 + rand() * 0.5), s * (0.7 + rand() * 0.6), s * (0.8 + rand() * 0.5));
      dummy.updateMatrix();
      mesh.setMatrixAt(placed, dummy.matrix);
      col.copy(palette[Math.floor(rand() * palette.length)]).multiplyScalar(0.85 + rand() * 0.3);
      mesh.setColorAt(placed, col);
      placed++;
    }
    mesh.count = placed;
    group.add(mesh);
  }
  return group;
}
