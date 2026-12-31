// Карта куполів: сцена, камера, вибір купола і прогулянка всередині.
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { Atlas, DEPTH, R, buildDome, equator, type Dome } from './tiles';
import { DomeView, loadIsland } from './domes';
import { Land } from './land';

const root = document.getElementById('map3d')!;
const text = JSON.parse(document.getElementById('map-text')!.textContent!);
const ui = <T extends HTMLElement = HTMLElement>(name: string) => root.querySelector<T>(`[data-ui="${name}"]`)!;
const touch = matchMedia('(pointer: coarse)').matches;
const narrow = () => innerWidth < 800;

function start() {
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas: ui<HTMLCanvasElement>('canvas'), antialias: true, powerPreference: 'high-performance' });
  } catch {
    ui('nogl').hidden = false;
    root.classList.add('nogl');
    ui('loading').hidden = true;
    return;
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio, touch ? 1.5 : 2));
  const anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());

  const scene = new THREE.Scene();
  scene.background = sky();
  scene.fog = new THREE.Fog(0xbcd6fb, 4000, 13000);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8a8494, 1.9));
  const camera = new THREE.PerspectiveCamera(55, 1, 1, 30000);

  const land = new Land();
  const atlas = new Atlas(anisotropy);
  const solidMaterial = new THREE.MeshBasicMaterial({ map: atlas.texture, vertexColors: true, alphaTest: 0.5, side: THREE.DoubleSide });
  const softMaterial = new THREE.MeshBasicMaterial({ map: atlas.texture, vertexColors: true, transparent: true, depthWrite: false });
  let views: DomeView[] = [];
  scene.add(land.group);

  // ---------- камера навколо ----------
  const orbit = new OrbitControls(camera, renderer.domElement);
  orbit.enableDamping = true;
  orbit.dampingFactor = 0.12;
  orbit.minDistance = 8;
  orbit.maxDistance = 9000;
  orbit.zoomToCursor = false;
  orbit.screenSpacePanning = false;
  orbit.listenToKeyEvents(window);
  orbit.keyPanSpeed = 24;

  let dirty = true;
  const redraw = () => { dirty = true; };
  orbit.addEventListener('change', redraw);

  // ---------- переліт ----------
  let flight: { from: THREE.Vector3[]; to: THREE.Vector3[]; t: number; done?: () => void } | null = null;
  const look = new THREE.Vector3();
  function fly(position: THREE.Vector3, target: THREE.Vector3, done?: () => void) {
    const from = inside ? look.clone() : orbit.target.clone();
    flight = { from: [camera.position.clone(), from], to: [position, target], t: matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 0, done };
    dirty = true;
  }

  const fit = () => Math.max(1, 1.25 / camera.aspect);
  function around(target: THREE.Vector3, distance: number, azimuth: number, polar: number) {
    return new THREE.Vector3().setFromSphericalCoords(distance * fit(), polar, azimuth).add(target);
  }

  let home = new THREE.Vector3(0, 200, 0);
  let homeAngle = 0.6;
  /** Бік, з якого між камерою й куполом не стоїть сусід. */
  function clearSide(target: THREE.Vector3, distance: number, polar: number) {
    let best = 0.6, least = Infinity;
    for (let k = 0; k < 16; k++) {
      const azimuth = 0.6 + (k * Math.PI) / 8;
      const sight = new THREE.Line3(target, around(target, distance, azimuth, polar));
      const near = new THREE.Vector3();
      let blocked = 0;
      for (const v of views) {
        if (v.group.position.distanceTo(target) < 20) continue;
        blocked += Math.max(0, R + 14 - sight.closestPointToPoint(v.group.position, true, near).distanceTo(v.group.position));
      }
      if (blocked < least) { least = blocked; best = azimuth; }
      if (!blocked) break;
    }
    return best;
  }
  let cluster = { center: new THREE.Vector3(0, 190, 0), radius: 450 };
  const showHome = () => { select(null); fly(around(home, 130, homeAngle, 1.08), home.clone()); };
  const showAll = () => { select(null); fly(around(cluster.center, cluster.radius * 1.9, 0.55, 0.85), cluster.center.clone()); };
  const showWorld = () => { select(null); fly(around(new THREE.Vector3(0, 60, 0), 4700, 0, 0.35), new THREE.Vector3(0, 60, 0)); };

  // ---------- вибір ----------
  let picked: DomeView | null = null;
  function select(view: DomeView | null) {
    if (picked) picked.picked = false;
    picked = view;
    if (view) view.picked = true;
    ui('card').hidden = !view;
    dirty = true;
  }
  const ray = new THREE.Raycaster();
  let down: { x: number; y: number; id: number } | null = null;
  // на телефоні підказка потрібна лише доти, доки людина не торкнулася
  renderer.domElement.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') root.classList.add('touched'); });
  renderer.domElement.addEventListener('pointerdown', (e) => { down = e.isPrimary ? { x: e.clientX, y: e.clientY, id: e.pointerId } : null; });
  renderer.domElement.addEventListener('pointerup', (e) => {
    if (!down || down.id !== e.pointerId || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6 || inside) return;
    const box = renderer.domElement.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2(((e.clientX - box.left) / box.width) * 2 - 1, -((e.clientY - box.top) / box.height) * 2 + 1), camera);
    const hit = ray.intersectObjects(views.map((v) => v.shell), false)[0];
    if (!hit) return select(null);
    const view = views.find((v) => v.shell === hit.object)!;
    select(view);
    const target = view.group.position.clone().add(new THREE.Vector3(0, 6, 0));
    const offset = camera.position.clone().sub(orbit.target);
    const distance = Math.min(Math.max(offset.length(), 90), 150 * fit());
    fly(offset.setLength(distance).add(target), target);
  });

  // ---------- усередині купола ----------
  let inside: { view: DomeView; yaw: number; pitch: number; back: [THREE.Vector3, THREE.Vector3] } | null = null;
  const keys = new Set<string>();
  const held = new Set<string>();

  async function open(view: DomeView) {
    ui<HTMLButtonElement>('open').disabled = true;
    const ok = await load(view, true);
    ui<HTMLButtonElement>('open').disabled = false;
    if (!ok || picked !== view) return;
    const back: [THREE.Vector3, THREE.Vector3] = [camera.position.clone(), orbit.target.clone()];
    const at = view.group.position.clone().add(new THREE.Vector3(0.5, 15, 23));
    const to = view.group.position.clone().add(new THREE.Vector3(0.5, 3, -8));
    orbit.enabled = false;
    ui('card').hidden = true;
    fly(at, to, () => {
      const d = to.clone().sub(at).normalize();
      inside = { view, yaw: Math.atan2(-d.x, -d.z), pitch: Math.asin(d.y), back };
      view.picked = false;
      root.classList.remove('touched');
      root.classList.add('inside');
      ui('back').hidden = false;
      ui('pad').hidden = !touch;
      camera.fov = 75;
      camera.updateProjectionMatrix();
    });
  }

  function leave() {
    if (!inside) return;
    const { back, view } = inside;
    look.set(0, 0, -20).applyQuaternion(camera.quaternion).add(camera.position);
    fly(back[0], back[1], () => { orbit.enabled = true; orbit.target.copy(back[1]); select(view); });
    inside = null;
    held.clear();
    root.classList.remove('inside');
    ui('back').hidden = true;
    ui('pad').hidden = true;
    camera.fov = 55;
    camera.updateProjectionMatrix();
  }

  /** Камера лишається під склом і над травою. */
  function keepInside() {
    if (!inside) return;
    const c = inside.view.group.position, p = camera.position;
    const x = p.x - c.x, z = p.z - c.z;
    let y = Math.max(1.6, p.y - c.y);
    const f = Math.sqrt((x * x + z * z) / (R - 2) ** 2 + (y / (R - 2)) ** 2);
    const k = f > 1 ? 1 / f : 1;
    y = Math.max(1.6, y * k);
    p.set(c.x + x * k, c.y + y, c.z + z * k);
  }

  function walk(forward: number, side: number, up: number) {
    if (!inside) return;
    const s = Math.sin(inside.yaw), c = Math.cos(inside.yaw);
    camera.position.x += -s * forward + c * side;
    camera.position.z += -c * forward - s * side;
    camera.position.y += up;
    keepInside();
    dirty = true;
  }

  const pointers = new Map<number, { x: number; y: number }>();
  renderer.domElement.addEventListener('pointerdown', (e) => {
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (inside) renderer.domElement.setPointerCapture(e.pointerId);
  });
  const lift = (e: PointerEvent) => pointers.delete(e.pointerId);
  addEventListener('pointerup', lift);
  addEventListener('pointercancel', lift);
  renderer.domElement.addEventListener('pointermove', (e) => {
    const was = pointers.get(e.pointerId);
    if (!was || !inside) return;
    const other = [...pointers].find(([id]) => id !== e.pointerId)?.[1];
    if (other) {
      // два пальці: розвести чи звести — крок уперед чи назад
      walk((Math.hypot(e.clientX - other.x, e.clientY - other.y) - Math.hypot(was.x - other.x, was.y - other.y)) * 0.12, 0, 0);
    } else {
      const speed = 2.2 / renderer.domElement.clientHeight;
      inside.yaw += (e.clientX - was.x) * speed;
      inside.pitch = Math.max(-1.5, Math.min(1.5, inside.pitch + (e.clientY - was.y) * speed));
    }
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    dirty = true;
  });
  renderer.domElement.addEventListener('wheel', (e) => { if (inside) { e.preventDefault(); walk(-Math.sign(e.deltaY) * 2.5, 0, 0); } }, { passive: false });

  addEventListener('keydown', (e) => {
    if (e.target instanceof HTMLElement && e.target.closest('header')) return;
    if (e.key === 'Escape') return inside ? leave() : select(null);
    if (e.code === 'Enter' && picked && !inside && !(e.target instanceof HTMLButtonElement)) return void open(picked);
    if (inside && /^(Key[WASDQE]|Arrow|Space|Shift)/.test(e.code)) { keys.add(e.code); e.preventDefault(); }
    else if (!inside && (e.key === '+' || e.key === '=' || e.key === '-')) {
      const offset = camera.position.clone().sub(orbit.target).multiplyScalar(e.key === '-' ? 1.2 : 1 / 1.2);
      camera.position.copy(orbit.target).add(offset);
      dirty = true;
    }
  });
  addEventListener('keyup', (e) => keys.delete(e.code));
  addEventListener('blur', () => { keys.clear(); held.clear(); });

  for (const button of root.querySelectorAll<HTMLElement>('[data-move]')) {
    const code = button.dataset.move!;
    button.addEventListener('pointerdown', (e) => { e.preventDefault(); held.add(code); button.setPointerCapture(e.pointerId); });
    for (const end of ['pointerup', 'pointercancel', 'lostpointercapture']) button.addEventListener(end, () => held.delete(code));
  }

  ui('open').addEventListener('click', () => picked && open(picked));
  ui('close').addEventListener('click', () => select(null));
  ui('back').addEventListener('click', leave);
  ui('home').addEventListener('click', () => { leave(); showHome(); });
  ui('all').addEventListener('click', () => { leave(); showAll(); });
  ui('world').addEventListener('click', () => { leave(); showWorld(); });

  // ---------- повні куполи поблизу ----------
  const maxFull = touch ? 2 : 5;
  const reach = touch ? 140 : 230;
  const loaded: DomeView[] = [];
  const jobs = new Map<DomeView, Promise<boolean>>();
  let busy = 0, texturesReady: Promise<void> | null = null;

  function load(view: DomeView, show = false): Promise<boolean> {
    if (view.full || view.plain) return Promise.resolve(true);
    let job = jobs.get(view);
    if (!job) {
      busy++;
      job = (async () => {
        const signal = { cancelled: false };
        texturesReady ??= atlas.init((p) => status(text.textures, p)).catch((e) => { texturesReady = null; throw e; });
        await texturesReady;
        const built = await buildDome(view.dome, atlas, (p) => status(text.dome, p), signal);
        if (!built) return false;
        // купол, якого BlueMap ще не намалював (новий), лишається простим: інакше всередині було б порожньо
        if (built.solid.attributes.position.count + built.soft.attributes.position.count < 3000) {
          built.solid.dispose();
          built.soft.dispose();
          view.plain = true;
          return true;
        }
        const full = new THREE.Group();
        const soft = new THREE.Mesh(built.soft, softMaterial);
        soft.renderOrder = 2;
        full.add(new THREE.Mesh(built.solid, solidMaterial), soft);
        view.setFull(full);
        loaded.push(view);
        ui('offline').hidden = true;
        dirty = true;
        return true;
      })().catch((e) => { console.warn(e); offline(); return false; }).finally(() => {
        jobs.delete(view);
        if (!--busy) ui('status').hidden = true;
      });
      jobs.set(view, job);
    }
    if (show) ui('status').hidden = false;
    return job;
  }

  let failed = 0, moved = false;
  orbit.addEventListener('start', () => { moved = true; });
  function stream() {
    if (busy || flight || performance.now() < failed || !views.length) return;
    const keep = new Set<DomeView>();
    if (inside) keep.add(inside.view);
    if (picked) keep.add(picked);
    const nearest = views
      .map((v) => ({ v, d: camera.position.distanceTo(v.group.position) }))
      .filter((o) => o.d < reach * fit())
      .sort((a, b) => a.d - b.d);
    if (!moved && !keep.size) {
      const middle = views.find((v) => v.group.position.distanceTo(home) < 20);
      if (middle) keep.add(middle);
    }
    if (moved) for (const o of nearest) if (keep.size < maxFull) keep.add(o.v);
    // зайві віддаємо, коли місця бракує: пам'ять телефона невелика
    while (loaded.length > maxFull) {
      const i = loaded.findIndex((v) => !keep.has(v));
      if (i < 0) break;
      loaded.splice(i, 1)[0].setFull(null);
      dirty = true;
    }
    const next = [...keep].find((v) => !v.full && !v.plain);
    if (next) {
      if (loaded.length >= maxFull) {
        const i = loaded.findIndex((v) => !keep.has(v));
        if (i >= 0) loaded.splice(i, 1)[0].setFull(null);
      }
      load(next, true);
    }
  }

  function status(label: string, part: number) {
    ui('status').hidden = false;
    ui('status').textContent = `${label} ${Math.round(part * 100)}%`;
  }
  function offline() {
    failed = performance.now() + 20_000;
    ui('offline').hidden = false;
  }

  // ---------- завантаження ----------
  const parts = { land: 0, domes: 0 };
  function progress() {
    const part = parts.land * 0.85 + parts.domes * 0.15;
    ui('bar').style.width = `${Math.round(part * 100)}%`;
    ui('percent').textContent = `${Math.round(part * 100)}%`;
    if (part >= 1) ui('loading').hidden = true;
  }

  async function domes() {
    ui('offline').hidden = true;
    try {
      let res = await fetch('/map/domes.json', { cache: 'no-cache' });
      // сервер працює, але ще без плагіна, який пише список: беремо той, що лежить на сайті
      if (res.status === 404) res = await fetch('/map/domes-fallback.json', { cache: 'no-cache' });
      if (!res.ok) throw new Error(String(res.status));
      const data: { domes: Dome[] } = await res.json();
      await loadIsland().catch((e) => console.warn(e));
      for (const v of views) scene.remove(v.group);
      loaded.length = 0;
      views = data.domes.map((d) => new DomeView(d));
      for (const v of views) scene.add(v.group);
      if (views.length) {
        const middle = views.reduce((sum, v) => sum.add(v.group.position), new THREE.Vector3()).divideScalar(views.length);
        cluster = { center: middle, radius: Math.max(150, ...views.map((v) => Math.hypot(v.dome.x - middle.x, v.dome.z - middle.z) + R)) };
        home = views.reduce((a, b) => (b.group.position.distanceTo(middle) < a.group.position.distanceTo(middle) ? b : a)).group.position.clone().add(new THREE.Vector3(0, 6, 0));
      }
      failed = 0;
    } catch (e) {
      console.warn(e);
      offline();
    }
    parts.domes = 1;
    progress();
    dirty = true;
  }

  ui('retry').addEventListener('click', () => { failed = 0; domes(); });

  function resize() {
    const w = root.clientWidth, h = root.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    dirty = true;
  }
  new ResizeObserver(resize).observe(root);
  resize();

  camera.position.copy(around(home, 130, homeAngle, 1.08));
  orbit.target.copy(home);

  land.load(anisotropy, (p) => { parts.land = p; progress(); })
    .then(redraw)
    .catch((e) => { console.warn(e); parts.land = 1; progress(); });
  domes().then(() => {
    homeAngle = clearSide(home, 130, 1.08);
    camera.position.copy(around(home, 130, homeAngle, 1.08));
    orbit.target.copy(home);
  });

  // ---------- кадри ----------
  const frames: number[] = [];
  let last = performance.now(), checked = 0;
  renderer.setAnimationLoop((now) => {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (flight) {
      flight.t = Math.min(1, flight.t + dt / 0.9);
      const k = flight.t * flight.t * (3 - 2 * flight.t);
      camera.position.lerpVectors(flight.from[0], flight.to[0], k);
      look.lerpVectors(flight.from[1], flight.to[1], k);
      camera.lookAt(look);
      if (flight.t >= 1) {
        const { to, done } = flight;
        flight = null;
        if (orbit.enabled) orbit.target.copy(to[1]);
        done?.();
      }
      dirty = true;
    } else if (inside) {
      const down = (...codes: string[]) => codes.some((c) => keys.has(c) || held.has(c));
      const forward = +down('KeyW', 'ArrowUp') - +down('KeyS', 'ArrowDown');
      const side = +down('KeyD', 'ArrowRight') - +down('KeyA', 'ArrowLeft');
      const up = +down('KeyE', 'Space') - +down('KeyQ', 'ShiftLeft', 'ShiftRight');
      if (forward || side || up) walk(forward * 14 * dt, side * 14 * dt, up * 10 * dt);
      camera.rotation.set(inside.pitch, inside.yaw, 0, 'YXZ');
    } else if (orbit.enabled) {
      orbit.update();
      // крізь землю камера не проходить
      const ground = land.height(camera.position.x, camera.position.z) + 4;
      if (camera.position.y < ground) {
        camera.position.y = ground;
        camera.lookAt(orbit.target);
        dirty = true;
      }
    }
    if (now - checked > 300) { checked = now; stream(); }
    for (const v of loaded) if (v.step(dt)) dirty = true;
    if (!dirty && !(window as any).__mapBench) return;
    dirty = false;
    const near = inside ? 0.1 : Math.max(0.5, camera.position.distanceTo(orbit.target) / 150);
    if (Math.abs(camera.near - near) > near * 0.2) { camera.near = near; camera.updateProjectionMatrix(); }
    renderer.render(scene, camera);
    frames.push(now);
    while (frames[0] < now - 1000) frames.shift();
  });

  // для перевірок: знімки й частота кадрів (tools у репозиторії гри)
  (window as any).__map = {
    info: () => ({ fps: frames.length, calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, full: loaded.length, domes: views.length, busy }),
    view: (x: number, y: number, z: number, distance: number, azimuth: number, polar: number) => {
      const target = new THREE.Vector3(x, y, z);
      select(null);
      moved = true;
      camera.position.copy(around(target, distance, azimuth, polar));
      orbit.target.copy(target);
      dirty = true;
    },
    home: () => home.toArray(),
    pick: (i: number) => { select(views[i]); const t = views[i].group.position.clone(); camera.position.copy(around(t, 130, 0.6, 1.2)); orbit.target.copy(t); },
    open: (i: number) => { select(views[i]); return open(views[i]); },
    nearest: () => views.map((v, i) => [v.group.position.distanceTo(home), i]).sort((a, b) => a[0] - b[0])[0]?.[1],
  };
}

function sky() {
  const canvas = document.createElement('canvas');
  canvas.width = 2;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const gradient = ctx.createLinearGradient(0, 0, 0, 256);
  gradient.addColorStop(0, '#6ea4f4');
  gradient.addColorStop(0.65, '#bcd6fb');
  gradient.addColorStop(1, '#e4eefc');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 2, 256);
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

start();
