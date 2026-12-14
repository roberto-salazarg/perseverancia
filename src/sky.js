import * as THREE from 'three';

export const SKY = {
  horizon: new THREE.Color('#d9a273'),
  mid: new THREE.Color('#b9733f'),
  zenith: new THREE.Color('#6e3f22'),
};

export function createSky(sunDir) {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      sunDir: { value: sunDir.clone().normalize() },
      time: { value: 0 },
      cHorizon: { value: SKY.horizon },
      cMid: { value: SKY.mid },
      cZenith: { value: SKY.zenith },
    },
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = position;
        vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        gl_Position = p.xyww;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 sunDir; uniform float time;
      uniform vec3 cHorizon; uniform vec3 cMid; uniform vec3 cZenith;
      varying vec3 vDir;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p){
        vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
        return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y);
      }
      float fbm(vec2 p){ float s=0.0, a=0.5; for(int i=0;i<5;i++){ s+=a*noise(p); p*=2.03; a*=0.5; } return s; }
      void main() {
        vec3 d = normalize(vDir);
        float h = d.y;
        vec3 col = mix(cHorizon, cMid, smoothstep(0.0, 0.22, h));
        col = mix(col, cZenith, smoothstep(0.22, 0.95, h));
        float sd = max(dot(d, normalize(sunDir)), 0.0);
        // aureola dorada amplia + halo azulado cercano (atardecer marciano)
        col += vec3(1.0, 0.62, 0.30) * pow(sd, 10.0) * 0.45;
        col += vec3(1.0, 0.80, 0.55) * pow(sd, 3.0) * 0.10;
        col = mix(col, vec3(0.62, 0.70, 0.80), pow(sd, 90.0) * 0.55);
        col += vec3(1.0, 0.95, 0.85) * pow(sd, 900.0) * 1.5;
        // disco solar
        col += vec3(1.6, 1.45, 1.2) * smoothstep(0.99985, 0.99993, sd) * 4.0;
        // vetas de polvo en suspensión
        vec2 uv = d.xz / (max(h, 0.0) + 0.12);
        float n = fbm(uv * 0.9 + vec2(time * 0.004, 0.0));
        float band = smoothstep(0.55, 0.02, h);
        col = mix(col, cHorizon * 1.08, (n - 0.35) * 0.75 * band);
        if (h < 0.0) col = cHorizon * 0.92;
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(3000, 48, 24), mat);
  mesh.renderOrder = -1;
  mesh.frustumCulled = false;
  return mesh;
}
