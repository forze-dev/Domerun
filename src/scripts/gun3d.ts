// Маленький переглядач моделей зброї на чистому WebGL: коробки з піксельною текстурою, без бібліотек.
// Дані: public/events/skins3d (scripts/render_event_skins.py). Рядок коробки: [від, до, [uv up, down, east, west, south, north], [вісь, кут, центр]?].
type V3 = [number, number, number];
type Box = [V3, V3, (number[] | 0)[], [('x' | 'y' | 'z'), number, V3]?];
const C: number[][][] = [
  [[0, 1, 0], [1, 1, 0], [1, 1, 1], [0, 1, 1]],
  [[0, 0, 1], [1, 0, 1], [1, 0, 0], [0, 0, 0]],
  [[1, 1, 1], [1, 1, 0], [1, 0, 0], [1, 0, 1]],
  [[0, 1, 0], [0, 1, 1], [0, 0, 1], [0, 0, 0]],
  [[0, 1, 1], [1, 1, 1], [1, 0, 1], [0, 0, 1]],
  [[1, 1, 0], [0, 1, 0], [0, 0, 0], [1, 0, 0]],
];
const N: V3[] = [[0, 1, 0], [0, -1, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]];

function turn(v: number[], axis: string, deg: number): V3 {
  const a = (deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), [x, y, z] = v;
  return axis === 'x' ? [x, c * y - s * z, s * y + c * z] : axis === 'y' ? [c * x + s * z, y, c * z - s * x] : [c * x - s * y, s * x + c * y, z];
}
function mesh(boxes: Box[], size: number) {
  const out: number[] = [], lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (const [f, t, uv, r] of boxes)
    uv.forEach((q, i) => {
      if (!q) return;
      const e = 0.03, u0 = q[0] + (q[2] > q[0] ? e : -e), u1 = q[2] - (q[2] > q[0] ? e : -e), v0 = q[1] + (q[3] > q[1] ? e : -e), v1 = q[3] - (q[3] > q[1] ? e : -e);
      const tex = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
      let n: number[] = N[i];
      const pts = C[i].map((c) => {
        let p = c.map((k, a) => (k ? t : f)[a]);
        if (r) p = turn(p.map((x, a) => x - r[2][a]), r[0], r[1]).map((x, a) => x + r[2][a]);
        p.forEach((x, a) => ((lo[a] = Math.min(lo[a], x)), (hi[a] = Math.max(hi[a], x))));
        return p;
      });
      if (r) n = turn(n, r[0], r[1]);
      for (const k of [0, 2, 1, 0, 3, 2]) out.push(...pts[k], ...n, tex[k][0] / size, tex[k][1] / size);
    });
  return { data: new Float32Array(out), mid: lo.map((a, i) => (a + hi[i]) / 2), half: lo.map((a, i) => (hi[i] - a) / 2) };
}
const VS = `attribute vec3 p,n;attribute vec2 t;uniform vec3 mid;uniform vec2 s,r;varying vec2 uv;varying float l;
vec3 q(vec3 v){float c=cos(r.x),d=sin(r.x);v=vec3(c*v.x+d*v.z,v.y,c*v.z-d*v.x);c=cos(r.y);d=sin(r.y);return vec3(v.x,c*v.y-d*v.z,d*v.y+c*v.z);}
void main(){vec3 v=q(p-mid),m=q(n);uv=t;l=.74+.42*max(0.,dot(m,normalize(vec3(-.35,.8,.5))))+.1*m.z;gl_Position=vec4(v.xy*s,-v.z*.02,1.);}`;
const FS = `precision mediump float;varying vec2 uv;varying float l;uniform sampler2D x;void main(){vec4 c=texture2D(x,uv);if(c.a<.5)discard;gl_FragColor=vec4(min(c.rgb*l,1.),1.);}`;

export function viewer(canvas: HTMLCanvasElement, base: string) {
  const gl = canvas.getContext('webgl', { alpha: true, antialias: true });
  if (!gl) return null;
  const pr = gl.createProgram()!;
  for (const [type, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]] as const) {
    const sh = gl.createShader(type)!;
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    gl.attachShader(pr, sh);
  }
  gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
  gl.useProgram(pr);
  gl.enable(gl.DEPTH_TEST);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  ([['p', 3, 0], ['n', 3, 12], ['t', 2, 24]] as const).forEach(([name, k, off]) => {
    const a = gl.getAttribLocation(pr, name);
    gl.enableVertexAttribArray(a);
    gl.vertexAttribPointer(a, k, gl.FLOAT, false, 32, off);
  });
  const u = (n: string) => gl.getUniformLocation(pr, n);
  const uMid = u('mid'), uS = u('s'), uR = u('r');
  const models = new Map<string, Promise<{ s: Box[]; d: Box[] }>>();
  const textures = new Map<string, Promise<WebGLTexture>>();
  const texture = (name: string) => {
    let t = textures.get(name);
    if (!t) {
      t = (async () => {
        const img = new Image();
        img.src = `${base}/${name}.webp`;
        await img.decode();
        const tex = gl.createTexture()!;
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
        for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
        return tex;
      })();
      textures.set(name, t);
    }
    return t;
  };
  let count = 0, half = [1, 1, 1], turnNo = 0;
  const YAW = -0.31, PITCH = 0.24;
  let yaw = YAW, vel = 0, idle = 0, drag = false, lastX = 0, raf = 0, last = 0, seen = false;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  const draw = () => {
    const d = Math.min(devicePixelRatio || 1, 2), w = Math.round(canvas.clientWidth * d), h = Math.round(canvas.clientHeight * d);
    if (canvas.width !== w || canvas.height !== h) (canvas.width = w), (canvas.height = h);
    gl.viewport(0, 0, w, h);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    if (!count) return;
    const k = Math.min((w * 0.88) / 2 / half[0], (h * 0.66) / 2 / (half[1] + half[2] * 0.25));
    gl.uniform2f(uS, (k * 2) / w, (k * 2) / h);
    gl.uniform2f(uR, yaw, PITCH);
    gl.drawArrays(gl.TRIANGLES, 0, count);
  };
  const frame = (t: number) => {
    const dt = Math.min((t - last) / 1000, 0.05);
    last = t;
    if (!drag) {
      yaw += vel * dt;
      vel *= 0.05 ** dt;
      // без дотиків модель сама погойдується навколо вигідного боку
      if (!calm.matches && Math.abs(vel) < 0.05) {
        idle += dt;
        const face = YAW + Math.sin(idle * 0.7) * 0.55;
        const near = Math.round((yaw - face) / (Math.PI * 2)) * Math.PI * 2 + face;
        yaw += (near - yaw) * Math.min(1, dt * 1.6);
      }
    }
    draw();
    raf = !calm.matches || drag || Math.abs(vel) > 0.01 ? requestAnimationFrame(frame) : 0;
  };
  const wake = () => {
    if (!raf && seen) {
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }
  };
  canvas.addEventListener('pointerdown', (e) => {
    drag = true;
    lastX = e.clientX;
    vel = 0;
    canvas.setPointerCapture(e.pointerId);
    wake();
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dx = (e.clientX - lastX) * 0.011;
    lastX = e.clientX;
    yaw += dx;
    vel = dx * 40;
  });
  for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, () => (drag = false));
  canvas.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    vel += e.key === 'ArrowLeft' ? -2.6 : 2.6;
    wake();
  });
  new IntersectionObserver(([e]) => {
    seen = e.isIntersecting;
    if (seen) wake();
    else cancelAnimationFrame(raf), (raf = 0);
  }).observe(canvas);
  new ResizeObserver(draw).observe(canvas);

  /** skin = 'std' для стандартного вигляду */
  return async (gun: string, skin: string) => {
    const my = ++turnNo;
    if (!models.has(gun)) models.set(gun, fetch(`${base}/${gun}.json`).then((r) => (r.ok ? r.json() : Promise.reject(r.status))));
    const std = skin === 'std';
    const [m, tex] = await Promise.all([models.get(gun)!, texture(std ? 'std' : `${gun}_${skin}`)]);
    if (my !== turnNo) return;
    const g = mesh(std ? m.d : m.s, std ? 64 : 128);
    gl.bufferData(gl.ARRAY_BUFFER, g.data, gl.STATIC_DRAW);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.uniform3fv(uMid, g.mid);
    count = g.data.length / 8;
    half = g.half;
    if (!calm.matches && !drag) vel = 0, (yaw -= 0.9);
    draw();
    wake();
  };
}
