import * as THREE from 'three';
import { fbm, clamp, smooth, rng } from './noise.js';

export const TERRAIN_SIZE = 1000;
const SEGMENTS = 500;

// Altura del terreno + cuánto "cresta de duna" hay en ese punto.
export function sampleTerrain(x, z) {
  // Ondulación grande del fondo del cráter
  let h = fbm(x * 0.0035, z * 0.0035, 4, 1) * 14;

  // Dunas transversales con dominio deformado (crestas sinuosas)
  const wx = x + fbm(x * 0.012, z * 0.012, 3, 5) * 30;
  const wz = z + fbm(x * 0.012, z * 0.012, 3, 9) * 30;
  const u = (wx * 0.82 + wz * 0.57) * 0.032;
  const t = u - Math.floor(u);
  // Barlovento suave y largo, sotavento (cara de avalancha) corto y empinado
  const profile = t < 0.78 ? smooth(t / 0.78) ** 1.4 : smooth((1 - t) / 0.22);
  const field = clamp(fbm(x * 0.005, z * 0.005, 2, 20) * 1.4 + 0.55, 0, 1.15);
  h += profile * field * 6.5;

  // Detalle fino
  h += fbm(x * 0.06, z * 0.06, 3, 40) * 0.35;

  // Zona algo más llana alrededor del punto de partida (futuro rover)
  const r = Math.hypot(x, z - 20);
  const flat = smooth(clamp((r - 10) / 30, 0, 1));
  h = THREE.MathUtils.lerp(h * 0.35, h, flat);

  return { h, crest: profile * field };
}

export const heightAt = (x, z) => sampleTerrain(x, z).h;

// Textura de detalle repetible: ondulaciones de arena (ripples) + grano.
function makeDetailTextures() {
  const N = 512;
  const bump = new Uint8Array(N * N * 4);
  const color = new Uint8Array(N * N * 4);
  const rand = rng(7);
  // ruido periódico de valor
  const G = 32;
  const grid = Array.from({ length: G * G }, () => rand());
  const vnoise = (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y);
    const xf = smooth(x - xi), yf = smooth(y - yi);
    const g = (a, b) => grid[((b % G + G) % G) * G + ((a % G + G) % G)];
    const a = g(xi, yi), b = g(xi + 1, yi), c = g(xi, yi + 1), d = g(xi + 1, yi + 1);
    return a + (b - a) * xf + (c - a) * yf + (a - b - c + d) * xf * yf;
  };
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const s = (x / N) * G, r = (y / N) * G;
      const warp = vnoise(s * 0.25, r * 0.25) * 1.2;
      const ph = ((x + y * 0.35) / N) * 18 + warp; // 18 ondas por tile
      const f = ph - Math.floor(ph);
      const ripple = f < 0.7 ? f / 0.7 : (1 - f) / 0.3;
      const grain = rand();
      const big = vnoise(s, r);
      const b = clamp(ripple * 0.75 + grain * 0.15 + big * 0.1, 0, 1) * 255;
      const i = (y * N + x) * 4;
      bump[i] = bump[i + 1] = bump[i + 2] = b; bump[i + 3] = 255;
      const c = 0.82 + big * 0.12 + grain * 0.08 + ripple * 0.05;
      color[i] = clamp(c * 255, 0, 255);
      color[i + 1] = clamp(c * 0.97 * 255, 0, 255);
      color[i + 2] = clamp(c * 0.94 * 255, 0, 255);
      color[i + 3] = 255;
    }
  }
  const mk = (data, srgb) => {
    const tex = new THREE.DataTexture(data, N, N);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(TERRAIN_SIZE / 9, TERRAIN_SIZE / 9);
    tex.magFilter = THREE.LinearFilter;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.generateMipmaps = true;
    tex.anisotropy = 8;
    if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  };
  return { bumpMap: mk(bump, false), map: mk(color, true) };
}

export function createTerrain() {
  const geo = new THREE.PlaneGeometry(TERRAIN_SIZE, TERRAIN_SIZE, SEGMENTS, SEGMENTS);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const crest = new Float32Array(pos.count);
  for (let i = 0; i < pos.count; i++) {
    const s = sampleTerrain(pos.getX(i), pos.getZ(i));
    pos.setY(i, s.h);
    crest[i] = s.crest;
  }
  geo.computeVertexNormals();

  // Colores: óxido oscuro en zonas bajas, arena clara en crestas, parches basálticos
  const nrm = geo.attributes.normal;
  const colors = new Float32Array(pos.count * 3);
  const dark = new THREE.Color('#7a3820');
  const mid = new THREE.Color('#a9532c');
  const light = new THREE.Color('#d08250');
  const basalt = new THREE.Color('#4e2a1e');
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const k = clamp((y + 6) / 18, 0, 1);
    c.copy(dark).lerp(mid, smooth(k));
    c.lerp(light, clamp(crest[i] * 0.55 + fbm(x * 0.02, z * 0.02, 2, 60) * 0.2, 0, 0.8));
    const patch = clamp(fbm(x * 0.008, z * 0.008, 3, 80) * 1.8 - 0.35, 0, 1);
    c.lerp(basalt, patch * 0.55 * (1 - crest[i]));
    const slope = 1 - nrm.getY(i);
    c.multiplyScalar(1 - clamp(slope * 1.2, 0, 0.25));
    colors.set([c.r, c.g, c.b], i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const { map, bumpMap } = makeDetailTextures();
  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true, map, bumpMap, bumpScale: 0.55, roughness: 0.96, metalness: 0,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  mesh.castShadow = true;
  return mesh;
}
