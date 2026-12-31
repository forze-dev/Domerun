// Куполи здалеку: оболонка за тими самими правилами блоків, що й у грі, і спрощений острів із шаблону всередині
// (public/map/island-1.bin, tools/webmap/island.py у репозиторії гри). Блізько їх заміняє повний купол (tiles.ts).
import * as THREE from 'three';
import { DEPTH, R, equator, fetchBytes, srgbToLinear, type Dome } from './tiles';

/** Півсфера зверху і сплюснута знизу, центр на екваторі. */
function shellGeometry(segments: number) {
  const g = new THREE.SphereGeometry(R, segments, segments);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getY(i) < 0) p.setY(i, (p.getY(i) * DEPTH) / R);
  g.computeBoundingSphere();
  return g;
}

const vertex = `
#include <common>
#include <logdepthbuf_pars_vertex>
#include <fog_pars_vertex>
varying vec3 vLocal;
varying vec3 vNormalL;
void main() {
  vLocal = position;
  vNormalL = normalize(vec3(position.x, position.y * (position.y < 0.0 ? 2.5 : 1.0), position.z));
  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  #include <logdepthbuf_vertex>
  #include <fog_vertex>
}`;

// Кольори тут уже sRGB (середні з текстур блоків). Правила блоків: tools/arenagen/arenagen/island.py, Builder.dome()
const fragment = `
#include <common>
#include <logdepthbuf_pars_fragment>
#include <fog_pars_fragment>
uniform float picked;
uniform float fade;
uniform float front;
varying vec3 vLocal;
varying vec3 vNormalL;
void main() {
  #include <logdepthbuf_fragment>
  vec3 n = normalize(vNormalL);
  vec3 c = floor(vLocal - n * 0.5) + 0.5;            // блок під поверхнею
  float rh = length(c.xz);
  float yy = c.y;
  float phi = atan(c.z, c.x);
  float k = floor(phi / (PI / 8.0) + 0.5);
  bool meridian = rh * abs(sin(phi - k * PI / 8.0)) < 0.62 && rh > 6.5;
  bool major = mod(k, 2.0) == 0.0;
  bool parallel = abs(yy - 9.5) < 0.1 || abs(yy - 19.5) < 0.1 || abs(yy - 29.5) < 0.1 || abs(yy + 9.5) < 0.1 || abs(yy + 18.5) < 0.1;
  bool belt = abs(yy) < 1.01;

  // рамка блока, як у текстур скла; здалеку вона зливається в середнє
  vec3 f = abs(fract(vLocal) - 0.5);
  vec3 a = abs(n);
  vec2 face = a.y > max(a.x, a.z) ? f.xz : (a.x > a.z ? f.zy : f.xy);
  float width = max(fwidth(vLocal.x), max(fwidth(vLocal.y), fwidth(vLocal.z)));
  float frame = mix(step(0.43, max(face.x, face.y)), 0.26, smoothstep(0.08, 0.3, width));

  float noise = fract(sin(dot(c, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
  vec3 color;
  float alpha;
  if (noise > 0.68) {                                  // чисте скло: видно лише рамку
    color = vec3(0.68, 0.83, 0.86); alpha = 0.03 + frame * 0.5;
  } else {                                             // блакитне скло
    color = vec3(0.36, 0.56, 0.84); alpha = mix(0.44, 0.26, front) + frame * 0.2;
  }
  bool solid = false;
  if (meridian && !major && yy > 1.0) { color = vec3(0.24, 0.50, 0.60); alpha = 0.62 + frame * 0.15; }
  if (((meridian && major) || parallel) && !belt) { color = vec3(0.34, 0.72, 0.56) * (1.0 - frame * 0.1); solid = true; }
  if (parallel && meridian && major) { color = vec3(0.66, 0.79, 0.74); solid = true; }
  if (belt) {
    float k24 = floor(phi / (PI / 12.0) + 0.5);
    bool lamp = yy < 0.0 && rh * abs(sin(phi - k24 * PI / 12.0)) < 0.62;
    color = lamp ? vec3(0.66, 0.79, 0.74) : vec3(0.21, 0.21, 0.22);
    solid = true;
  }
  if ((yy > 35.6 && rh < 3.2) || (yy < -23.0 && rh < 2.6)) { color = vec3(0.66, 0.79, 0.74); solid = true; }
  if (solid) alpha = 1.0;
  color *= (1.0 - abs(n.x * 0.894 + n.z * 0.447) * 0.28) * (1.0 - max(0.0, -n.y) * 0.4);
  color = mix(color, vec3(0.18, 0.96, 0.71), picked * 0.5);
  alpha = min(1.0, alpha + picked * 0.1) * fade;
  gl_FragColor = vec4(color, alpha);
  #include <fog_fragment>
}`;

const SHELL = shellGeometry(48);
const ISLAND = new THREE.BufferGeometry();
const ISLAND_MATERIAL = new THREE.MeshBasicMaterial({ vertexColors: true });

/** Спрощений острів, один на всі куполи: чотирикутники з готовими кольорами. */
export async function loadIsland() {
  if (ISLAND.index) return;
  const bytes = await fetchBytes('/map/island-1.bin');
  const quads = new DataView(bytes.buffer, bytes.byteOffset).getUint32(0, true);
  const position = new Int8Array(bytes.buffer, bytes.byteOffset + 4, quads * 12);
  const tone = bytes.subarray(4 + quads * 12, 4 + quads * 24);
  const color = new Float32Array(quads * 12);
  for (let i = 0; i < color.length; i++) color[i] = srgbToLinear(tone[i] / 255);
  const index = new Uint32Array(quads * 6);
  for (let q = 0; q < quads; q++) index.set([0, 1, 2, 0, 2, 3].map((i) => q * 4 + i), q * 6);
  ISLAND.setAttribute('position', new THREE.BufferAttribute(new Float32Array(position), 3));
  ISLAND.setAttribute('color', new THREE.BufferAttribute(color, 3));
  ISLAND.setIndex(new THREE.BufferAttribute(index, 1));
  ISLAND.computeBoundingSphere();
}

export class DomeView {
  readonly group = new THREE.Group();
  readonly shell: THREE.Mesh;
  private readonly back: THREE.Mesh;
  private readonly island = new THREE.Mesh(ISLAND, ISLAND_MATERIAL);
  private readonly materials: THREE.ShaderMaterial[] = [];
  private fade = 1;
  full?: THREE.Group;
  /** Плиток цього купола ще нема: показуємо простий острів. */
  plain = false;

  constructor(readonly dome: Dome) {
    this.group.position.set(dome.x, equator(dome), dome.z);
    const material = (side: THREE.Side) => {
      const m = new THREE.ShaderMaterial({
        uniforms: {
          ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
          picked: { value: 0 }, fade: { value: 1 }, front: { value: side === THREE.FrontSide ? 1 : 0 },
        },
        vertexShader: vertex, fragmentShader: fragment, side, transparent: true, depthWrite: false, fog: true,
      });
      this.materials.push(m);
      return m;
    };
    this.back = new THREE.Mesh(SHELL, material(THREE.BackSide));
    this.shell = new THREE.Mesh(SHELL, material(THREE.FrontSide));
    this.back.renderOrder = 1;
    this.shell.renderOrder = 3;
    this.group.add(this.back, this.island, this.shell);
  }

  set picked(on: boolean) { for (const m of this.materials) m.uniforms.picked.value = on ? 1 : 0; }

  /** Повний купол замість простого (null: повернути простий). Проста оболонка тане поверх повної, щоб не було стрибка. */
  setFull(full: THREE.Group | null) {
    if (this.full) {
      this.group.remove(this.full);
      this.full.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
      this.full = undefined;
    }
    if (full) {
      this.full = full;
      this.group.add(full);
    }
    this.island.visible = !full;
    this.fade = 1;
    this.shade();
  }

  /** Крок танення; true, поки картинка ще змінюється. */
  step(dt: number) {
    if (!this.full || this.fade <= 0) return false;
    this.fade = Math.max(0, this.fade - dt / 0.7);
    this.shade();
    return true;
  }

  private shade() {
    for (const m of this.materials) m.uniforms.fade.value = this.fade;
    this.back.visible = this.shell.visible = this.fade > 0;
  }
}
