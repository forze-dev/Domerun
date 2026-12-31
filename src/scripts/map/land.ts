// Природна земля під куполами: вся площа світу. Малюється один раз (tools/webmap/land.py у репозиторії гри).
// Далека сітка на весь світ і детальна посередині, де стоять куполи.
import * as THREE from 'three';

const BASE = '/map/land-1';

interface Grid { heights: Float32Array; count: number; half: number; step: number }

export class Land {
  readonly group = new THREE.Group();
  size = 5000;
  private near?: Grid;
  private far?: Grid;

  async load(anisotropy: number, progress: (part: number) => void) {
    const meta = await (await fetch(`${BASE}/land.json`)).json();
    this.size = meta.size;
    let done = 0;
    const step = <T,>(p: Promise<T>) => p.then((v) => { progress(++done / 4); return v; });
    const [farH, nearH, farC, nearC] = await Promise.all([
      step(image(`${BASE}/far-height.png`)), step(image(`${BASE}/near-height.png`)),
      step(image(`${BASE}/far.webp`)), step(image(`${BASE}/near.webp`)),
    ]);
    this.far = grid(farH, meta.size / 2, meta.farStep);
    this.near = grid(nearH, meta.near, meta.nearStep);
    this.group.add(mesh(this.far, picture(farC, anisotropy), meta.near), mesh(this.near, picture(nearC, anisotropy), 0));
  }

  /** Висота землі в точці світу (для камери). */
  height(x: number, z: number): number {
    const g = this.near && Math.abs(x) < this.near.half && Math.abs(z) < this.near.half ? this.near : this.far;
    if (!g) return 63;
    const i = Math.min(g.count - 1, Math.max(0, Math.round((x + g.half) / g.step)));
    const j = Math.min(g.count - 1, Math.max(0, Math.round((z + g.half) / g.step)));
    return g.heights[j * g.count + i];
  }
}

function image(src: string) {
  return new Promise<HTMLImageElement>((done, fail) => {
    const img = new Image();
    img.onload = () => done(img);
    img.onerror = () => fail(new Error(src));
    img.src = src;
  });
}

function grid(img: HTMLImageElement, half: number, step: number): Grid {
  const canvas = document.createElement('canvas');
  canvas.width = img.width;
  canvas.height = img.height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(img, 0, 0);
  const pixels = ctx.getImageData(0, 0, img.width, img.height).data;
  const heights = new Float32Array(img.width * img.height);
  for (let i = 0; i < heights.length; i++) heights[i] = pixels[i * 4] + 1;
  return { heights, count: img.width, half, step };
}

function picture(img: HTMLImageElement, anisotropy: number) {
  const t = new THREE.Texture(img);
  t.colorSpace = THREE.SRGBColorSpace;
  t.flipY = false;
  t.anisotropy = anisotropy;
  t.needsUpdate = true;
  return t;
}

/** hole: половина сторони квадрата посередині, який не малюється (там детальна сітка). */
function mesh(g: Grid, map: THREE.Texture, hole: number) {
  const position = new Float32Array(g.count * g.count * 3);
  const uv = new Float32Array(g.count * g.count * 2);
  for (let j = 0; j < g.count; j++)
    for (let i = 0; i < g.count; i++) {
      const n = j * g.count + i;
      const x = i * g.step - g.half, z = j * g.step - g.half;
      // край далекої сітки заходить під детальну: трохи нижче, щоб не мерехтіти й не лишати щілини
      const under = Math.abs(x) < hole && Math.abs(z) < hole ? 3 : 0;
      position.set([x, g.heights[n] - under, z], n * 3);
      uv.set([i / (g.count - 1), j / (g.count - 1)], n * 2);
    }
  const index: number[] = [];
  for (let j = 0; j < g.count - 1; j++)
    for (let i = 0; i < g.count - 1; i++) {
      const x = i * g.step - g.half, z = j * g.step - g.half;
      if (hole && x >= -hole && x + g.step <= hole && z >= -hole && z + g.step <= hole) continue;
      const a = j * g.count + i, b = a + 1, c = a + g.count, d = c + 1;
      index.push(a, c, b, b, c, d);
    }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(position, 3));
  geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geometry.setIndex(index);
  geometry.computeBoundingSphere();
  return new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ map }));
}
