// Плитки BlueMap одного купола: формат PRBM, атлас текстур, обрізання по формі купола.
import * as THREE from 'three';

export interface Dome { x: number; y: number; z: number }

/** Форма купола з гри (tools/arenagen: сфера зверху, сплюснута знизу). Екватор на рівні ніг: центр острова + 1. */
export const R = 38;
export const DEPTH = 24;
export const equator = (d: Dome) => d.y + 1;

const DATA = '/map/maps/islands';
const ATLAS = 2048;
const SLOT = 32;
const PER_ROW = ATLAS / SLOT;

interface TextureInfo { texture: string; halfTransparent: boolean }

export class Atlas {
  readonly canvas = document.createElement('canvas');
  readonly texture: THREE.CanvasTexture;
  private info: TextureInfo[] = [];
  private slots = new Map<number, { u: number; v: number; h: number; soft: boolean }>();
  private loading = new Map<number, Promise<void>>();
  private ctx: CanvasRenderingContext2D;

  constructor(anisotropy: number) {
    this.canvas.width = this.canvas.height = ATLAS;
    this.ctx = this.canvas.getContext('2d')!;
    this.ctx.imageSmoothingEnabled = false;
    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.flipY = false;
    this.texture.magFilter = THREE.NearestFilter;
    this.texture.minFilter = THREE.LinearMipmapLinearFilter;
    this.texture.anisotropy = anisotropy;
  }

  async init(progress: (part: number) => void) {
    this.info = JSON.parse(new TextDecoder().decode(await fetchBytes(`${DATA}/textures.json`, progress)));
  }

  /** Малює в атлас текстури з цими номерами; усе, що вже є, пропускає. */
  async need(ids: Iterable<number>) {
    const jobs: Promise<void>[] = [];
    let added = false;
    for (const id of ids) {
      let job = this.loading.get(id);
      if (!job) {
        added = true;
        const n = this.loading.size;
        const x = (n % PER_ROW) * SLOT, y = Math.floor(n / PER_ROW) * SLOT;
        job = loadImage(this.info[id]?.texture).then((img) => {
          if (!img) return;
          const size = img.width;
          // поля навколо: той самий візерунок, щоб здалеку не проступали сусіди по атласу
          this.ctx.drawImage(img, 0, 0, size, size, x, y, SLOT, SLOT);
          this.ctx.clearRect(x + 8, y + 8, 16, 16);
          this.ctx.drawImage(img, 0, 0, size, size, x + 8, y + 8, 16, 16);
        });
        this.loading.set(id, job);
        this.slots.set(id, { u: (x + 8) / ATLAS, v: (y + 8) / ATLAS, h: 16 / ATLAS, soft: !!this.info[id]?.halfTransparent });
      }
      jobs.push(job);
    }
    await Promise.all(jobs);
    if (added) this.texture.needsUpdate = true;
  }

  slot(id: number) { return this.slots.get(id)!; }
}

function loadImage(src?: string) {
  return new Promise<HTMLImageElement | null>((done) => {
    if (!src) return done(null);
    const img = new Image();
    img.onload = () => done(img);
    img.onerror = () => done(null);
    img.src = src;
  });
}

export async function fetchBytes(url: string, progress?: (part: number) => void): Promise<Uint8Array> {
  const res = await fetch(url);
  if (res.status === 204) return new Uint8Array(0);
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  const total = Number(res.headers.get('content-length')) || 0;
  if (!progress || !res.body || !total) {
    const all = new Uint8Array(await res.arrayBuffer());
    progress?.(1);
    return all;
  }
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let got = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    got += value.length;
    progress(Math.min(1, got / total));
  }
  const all = new Uint8Array(got);
  let at = 0;
  for (const c of chunks) { all.set(c, at); at += c.length; }
  return all;
}

const TYPES: any[] = [null, Float32Array, null, Int8Array, Int16Array, null, Int32Array, Uint8Array, Uint16Array, null, Uint32Array];

/** PRBM: заголовок, атрибути (по значенню на вершину), групи «текстура, початок, кількість». */
function decode(bytes: Uint8Array) {
  const flags = bytes[1];
  const count = bytes[2] + (bytes[3] << 8) + (bytes[4] << 16);
  const attributes: Record<string, { data: any; size: number; scale: number }> = {};
  let pos = 8;
  for (let i = 0; i < (flags & 0x1f); i++) {
    let name = '';
    while (bytes[pos]) name += String.fromCharCode(bytes[pos++]);
    pos++;
    const f = bytes[pos++];
    const size = ((f >> 4) & 3) + 1;
    const Type = TYPES[f & 0x0f];
    pos = Math.ceil(pos / 4) * 4;
    const data = new Type(bytes.buffer, pos, size * count);
    pos += Type.BYTES_PER_ELEMENT * size * count;
    const normalized = (f >> 6) & 1;
    const scale = !normalized ? 1 : Type === Uint8Array ? 1 / 255 : Type === Int8Array ? 1 / 127 : 1;
    attributes[name] = { data, size, scale };
  }
  pos = Math.ceil(pos / 4) * 4;
  const view = new DataView(bytes.buffer);
  const groups: [number, number, number][] = [];
  while (pos + 4 <= bytes.length) {
    const id = view.getInt32(pos, true);
    if (id === -1) break;
    groups.push([id, view.getInt32(pos + 4, true), view.getInt32(pos + 8, true)]);
    pos += 12;
  }
  return { attributes, groups };
}

const splitNumber = (n: number) => {
  let path = n < 0 ? '-' : '';
  for (const digit of String(Math.abs(n))) path += `${digit}/`;
  return path;
};
const tileUrl = (x: number, z: number) => `${DATA}/tiles/0/${`x${splitNumber(x)}z${splitNumber(z)}`.slice(0, -1)}.prbm`;

class Builder {
  position: number[] = [];
  uv: number[] = [];
  color: number[] = [];

  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.position, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.color, 3));
    g.computeBoundingSphere();
    return g;
  }
}

export const srgbToLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);

/**
 * Повний купол: усі плитки, що його торкаються, без усього, що поза формою купола (земля під ним, сусіди).
 * Координати вершин відносно центру купола (x, екватор, z).
 */
export async function buildDome(dome: Dome, atlas: Atlas, progress: (part: number) => void, signal: { cancelled: boolean }) {
  const tiles: [number, number][] = [];
  const first = (v: number) => Math.floor((v - R - 1 - 2) / 32), last = (v: number) => Math.floor((v + R + 1 - 2) / 32);
  for (let x = first(dome.x); x <= last(dome.x); x++) for (let z = first(dome.z); z <= last(dome.z); z++) tiles.push([x, z]);

  let done = 0;
  const parts = await Promise.all(tiles.map(async ([x, z]) => {
    const bytes = await fetchBytes(tileUrl(x, z));
    progress(++done / tiles.length * 0.85);
    return { x, z, data: bytes.length ? decode(bytes) : null };
  }));
  if (signal.cancelled) return null;

  const used = new Set<number>();
  for (const p of parts) p.data?.groups.forEach(([id]) => used.add(id));
  await atlas.need(used);

  const solid = new Builder(), soft = new Builder();
  const eq = equator(dome);
  for (const part of parts) {
    if (!part.data) continue;
    // положення плитки в світі: (x*32 + 2, 0, z*32 + 2)
    const ox = part.x * 32 + 2 - dome.x, oy = -eq, oz = part.z * 32 + 2 - dome.z;
    const { position, uv, color, ao, sunlight, blocklight, normal } = part.data.attributes;
    for (const [id, start, count] of part.data.groups) {
      const slot = atlas.slot(id);
      const out = slot.soft ? soft : solid;
      for (let v = start; v < start + count; v += 3) {
        const p = position.data;
        const cx = (p[v * 3] + p[v * 3 + 3] + p[v * 3 + 6]) / 3 + ox;
        const cy = (p[v * 3 + 1] + p[v * 3 + 4] + p[v * 3 + 7]) / 3 + oy;
        const cz = (p[v * 3 + 2] + p[v * 3 + 5] + p[v * 3 + 8]) / 3 + oz;
        const ry = cy >= 0 ? R + 0.9 : DEPTH + 0.9;
        if ((cx * cx + cz * cz) / ((R + 0.9) * (R + 0.9)) + (cy * cy) / (ry * ry) > 1) continue;
        // світло як у BlueMap: тінь у кутах, небо й смолоскипи, напрямок грані
        const nx = normal ? normal.data[v * normal.size] * normal.scale : 0;
        const ny = normal ? normal.data[v * normal.size + 1] * normal.scale : 1;
        const nz = normal ? normal.data[v * normal.size + 2] * normal.scale : 0;
        const face = (1 - Math.abs(nx * 0.894 + nz * 0.447) * 0.28) * (1 - Math.max(0, -ny) * 0.4);
        const sun = sunlight ? sunlight.data[v] : 15, lamp = blocklight ? blocklight.data[v] : 0;
        const light = (0.45 + 0.55 * Math.min(15, Math.max(sun, lamp)) / 15) * face;
        for (let k = v; k < v + 3; k++) {
          out.position.push(p[k * 3] + ox, p[k * 3 + 1] + oy, p[k * 3 + 2] + oz);
          out.uv.push(slot.u + uv.data[k * 2] * slot.h, slot.v + (1 - uv.data[k * 2 + 1]) * slot.h);
          const shade = light * (ao ? 0.35 + 0.65 * ao.data[k * ao.size] * ao.scale : 1);
          for (let c = 0; c < 3; c++) out.color.push(srgbToLinear(Math.min(1, color.data[k * color.size + c] * color.scale * shade)));
        }
      }
    }
  }
  progress(1);
  return { solid: solid.geometry(), soft: soft.geometry() };
}
