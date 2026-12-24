"""Маленький воксельний рендер для ілюстрацій сторінок подій (numpy + Pillow, без GPU).

Усе в сцені - коробки з піксельними текстурами, намальованими тут же (чужих текстур немає). Світло: оточення з AO,
точкові джерела з тінями по сітці зайнятості. Масштаб: 1 одиниця = 1 блок = 16 текселів.
"""
import math

import numpy as np
from PIL import Image

T = 16
FACE = ("px", "nx", "py", "ny", "pz", "nz")


def rotm(axis, deg):
    a = math.radians(deg)
    c, s = math.cos(a), math.sin(a)
    return np.array({"x": [[1, 0, 0], [0, c, -s], [0, s, c]], "y": [[c, 0, s], [0, 1, 0], [-s, 0, c]], "z": [[c, -s, 0], [s, c, 0], [0, 0, 1]]}[axis], float)


def rgb(h):
    h = h.lstrip("#")
    return np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)], float)


# ---------------------------------------------------------------- текстури
_rng = np.random.default_rng(2027)


def noise(base, amp=8, size=(T, T), cells=1):
    h, w = size
    n = _rng.normal(0, 1, (h // cells, w // cells)).repeat(cells, 0).repeat(cells, 1)
    t = np.zeros((h, w, 4), np.float32)
    t[..., :3] = np.clip(rgb(base) + n[..., None] * amp, 0, 255)
    t[..., 3] = 255
    return t


def planks(base, dark=0.72, row=4, amp=6):
    t = noise(base, amp, (32, 64))
    for y in range(0, 32, row):
        t[y:y + row, :, :3] *= 1 + _rng.uniform(-0.09, 0.09)
        t[y + row - 1, :, :3] *= dark
        for x in (int(_rng.integers(0, 64)),):
            t[y:y + row - 1, x, :3] *= dark
        for _ in range(3):
            x = int(_rng.integers(0, 54))
            t[y + int(_rng.integers(0, row - 1)), x:x + int(_rng.integers(4, 10)), :3] *= 0.93
    return np.clip(t, 0, 255)


def bark(base, vertical=True):
    t = noise(base, 5)
    for x in range(T):
        t[:, x, :3] *= (0.76, 1.0, 1.08, 0.94)[x % 4]
    for _ in range(9):
        x, y = _rng.integers(0, T, 2)
        t[y:y + 4, x, :3] *= 0.7
    t = np.clip(t, 0, 255)
    return t if vertical else t.transpose(1, 0, 2)


def bricks(base, mortar, bw=8, bh=4):
    t = noise(mortar, 4)
    for r in range(T // bh):
        for c in range(-1, T // bw + 1):
            x0, y0 = c * bw + (bw // 2 if r % 2 else 0), r * bh
            col = rgb(base) * _rng.uniform(0.82, 1.14)
            for x in range(x0, x0 + bw - 1):
                t[y0:y0 + bh - 1, x % T, :3] = np.clip(col + _rng.normal(0, 5, (bh - 1, 3)) * 0.6, 0, 255)
            for x in range(x0, x0 + bw - 1):
                t[y0, x % T, :3] = np.clip(t[y0, x % T, :3] * 1.14, 0, 255)
    return t


def stripes(a, b, n=4, diag=True):
    y, x = np.mgrid[0:T, 0:T]
    m = (((x + y) if diag else x) // n) % 2
    t = noise(a, 4)
    t[m == 1] = noise(b, 4)[m == 1]
    return t


SNOW = noise("eef6ff", 5)
SNOW_SIDE = noise("dcebfb", 6)
STONE = bricks("5d5378", "3a3252")


# ---------------------------------------------------------------- сцена
class Scene:
    def __init__(self):
        self.q = []       # грані
        self.solid = []   # (lo, hi, R, o) для тіней
        self.lights = []  # (pos, color, power, reach)

    def box(self, lo, hi, tex, R=None, o=(0, 0, 0), glow=0.0, fit=False, shadow=True, skip=(), scale=1.0, double=False):
        """tex: масив, колір '#rrggbb' або словник {грань|'side'|'all': масив}. R,o: поворот і зсув усього куба."""
        lo, hi, o = np.array(lo, float), np.array(hi, float), np.array(o, float)
        R = np.eye(3) if R is None else R
        x0, y0, z0 = lo
        x1, y1, z1 = hi
        fr = {"pz": ((x0, y1, z1), (x1 - x0, 0, 0), (0, y0 - y1, 0)), "nz": ((x1, y1, z0), (x0 - x1, 0, 0), (0, y0 - y1, 0)),
              "nx": ((x0, y1, z0), (0, 0, z1 - z0), (0, y0 - y1, 0)), "px": ((x1, y1, z1), (0, 0, z0 - z1), (0, y0 - y1, 0)),
              "py": ((x0, y1, z0), (x1 - x0, 0, 0), (0, 0, z1 - z0)), "ny": ((x0, y0, z1), (x1 - x0, 0, 0), (0, 0, z0 - z1))}
        nm = {"pz": (0, 0, 1), "nz": (0, 0, -1), "nx": (-1, 0, 0), "px": (1, 0, 0), "py": (0, 1, 0), "ny": (0, -1, 0)}
        for f in FACE:
            if f in skip:
                continue
            t = tex
            if isinstance(t, dict):
                t = t.get(f, t.get("side" if f not in ("py", "ny") else "all", t.get("all")))
            if t is None:
                continue
            if isinstance(t, str):
                t = noise(t, 3)
            p, u, v = (np.array(a, float) for a in fr[f])
            lu, lv = np.linalg.norm(u), np.linalg.norm(v)
            if lu < 1e-6 or lv < 1e-6:
                continue
            uv = (0, 0, t.shape[1], t.shape[0]) if fit else (p @ (np.abs(u) / lu) * T * scale * np.sign(u.sum()), p @ (np.abs(v) / lv) * T * scale * np.sign(v.sum()), lu * T * scale, lv * T * scale)
            nu, nv = max(1, math.ceil(lu / 3)), max(1, math.ceil(lv / 3))
            for i in range(nu):
                for j in range(nv):
                    a = p + u * i / nu + v * j / nv
                    self.q.append((R @ a + o, R @ (u / nu), R @ (v / nv), R @ np.array(nm[f], float), t,
                                   (uv[0] + uv[2] * i / nu, uv[1] + uv[3] * j / nv, uv[2] / nu, uv[3] / nv), glow, fit, double))
        if shadow and glow < 0.5:
            self.solid.append((lo, hi, R, o))

    def light(self, pos, color, power=1.0, reach=6.0, shadow=True):
        self.lights.append((np.array(pos, float), rgb(color) / 255, power, reach, shadow))

    # ------------------------------------------------------------ рендер
    def render(self, W, H, eye, look, fov=40, ss=2, ambient="#6a5f9a", amb=0.5, sun=None, fog=None, grid=6, ao=True, crop=False, bg=None):
        w, h = W * ss, H * ss
        eye, look = np.array(eye, float), np.array(look, float)
        f = look - eye
        f /= np.linalg.norm(f)
        r = np.cross(f, (0, 1, 0))
        r /= np.linalg.norm(r)
        up = np.cross(r, f)
        k = math.tan(math.radians(fov) / 2)
        asp = w / h
        self.project = lambda p: (lambda d: (0.5 + (d @ r) / (d @ f) / (2 * k * asp), 0.5 - (d @ up) / (d @ f) / (2 * k)))(np.array(p, float) - eye)
        X = ((np.arange(w) + 0.5) / w * 2 - 1) * k * asp
        Y = (1 - (np.arange(h) + 0.5) / h * 2) * k
        dep = np.full((h, w), np.inf, np.float32)
        alb = np.zeros((h, w, 3), np.float32)
        nid = np.full((h, w), -1, np.int32)
        glo = np.zeros((h, w), np.float32)
        norms = []
        for qi, (p, u, v, n, tex, uv, glow, fit, double) in enumerate(self.q):
            norms.append(n)
            back = n @ (eye - p) <= 1e-6
            if back and not double:
                continue
            c = np.array([p, p + u, p + u + v, p + v]) - eye
            z = c @ f
            if z.max() < 0.05:
                continue
            if z.min() < 0.05:
                x0, x1, y0, y1 = 0, w, 0, h
            else:
                sx = ((c @ r) / z / (k * asp) + 1) / 2 * w
                sy = (1 - (c @ up) / z / k) / 2 * h
                x0, x1 = max(0, int(sx.min())), min(w, int(sx.max()) + 2)
                y0, y1 = max(0, int(sy.min())), min(h, int(sy.max()) + 2)
            if x0 >= x1 or y0 >= y1:
                continue
            gx, gy = X[None, x0:x1], Y[y0:y1, None]
            dn = f @ n + gx * (r @ n) + gy * (up @ n)
            with np.errstate(divide="ignore", invalid="ignore"):
                t = ((p - eye) @ n) / dn
            lu, lv = u @ u, v @ v
            a = (t * (f @ u + gx * (r @ u) + gy * (up @ u)) - (p - eye) @ u) / lu
            b = (t * (f @ v + gx * (r @ v) + gy * (up @ v)) - (p - eye) @ v) / lv
            ins = (a >= -1e-5) & (a <= 1 + 1e-5) & (b >= -1e-5) & (b <= 1 + 1e-5) & (t > 0.05) & (t < dep[y0:y1, x0:x1])
            if not ins.any():
                continue
            th, tw = tex.shape[:2]
            tu, tv = np.floor(uv[0] + np.clip(a, 1e-4, 1 - 1e-4) * uv[2]), np.floor(uv[1] + np.clip(b, 1e-4, 1 - 1e-4) * uv[3])
            tu, tv = np.where(ins, tu, 0).astype(int) % tw, np.where(ins, tv, 0).astype(int) % th
            px = tex[tv, tu]
            ins &= px[..., 3] > 127
            dep[y0:y1, x0:x1][ins] = t[ins]
            alb[y0:y1, x0:x1][ins] = px[ins, :3]
            nid[y0:y1, x0:x1][ins] = qi
            glo[y0:y1, x0:x1][ins] = glow
        norms = np.array(norms, np.float32)
        # сітка зайнятості для тіней і AO
        pts = []
        for lo, hi, R, o in self.solid:
            m = [np.arange(a + 0.5 / grid, max(b, a + 0.51 / grid), 1 / grid) if b - a > 1 / grid else np.array([(a + b) / 2]) for a, b in zip(lo, hi)]
            g = np.stack(np.meshgrid(*m, indexing="ij"), -1).reshape(-1, 3)
            pts.append(g @ R.T + o)
        pts = np.concatenate(pts)
        g0 = pts.min(0) - 1
        dim = ((pts.max(0) - g0 + 1) * grid).astype(int) + 1
        occ = np.zeros(dim, bool)
        i = ((pts - g0) * grid).astype(int)
        occ[i[:, 0], i[:, 1], i[:, 2]] = True

        def hit(P):
            i = ((P - g0) * grid).astype(np.int32)
            ok = ((i >= 0) & (i < dim)).all(-1)
            i[~ok] = 0
            return occ[i[..., 0], i[..., 1], i[..., 2]] & ok

        rng = np.random.default_rng(7)
        dirs = rng.normal(0, 1, (14, 3))
        dirs /= np.linalg.norm(dirs, axis=1)[:, None]
        out = np.zeros((h, w, 3), np.float32)
        amb_c = rgb(ambient) / 255 * amb
        for y0 in range(0, h, 60):
            y1 = min(h, y0 + 60)
            m = nid[y0:y1] >= 0
            if not m.any():
                continue
            yy, xx = np.nonzero(m)
            d = dep[y0:y1][m][:, None]
            P = eye + d * (f + X[xx][:, None] * r + Y[yy + y0][:, None] * up)
            N = norms[nid[y0:y1][m]]
            A = alb[y0:y1][m] / 255
            G = glo[y0:y1][m][:, None]
            Q = P + N * (0.6 / grid)
            sky = np.ones(len(P))
            if ao:
                blocked = np.zeros(len(P))
                for dd in dirs:
                    dd = dd * np.where(N @ dd < 0, -1, 1)[:, None]
                    b = np.zeros(len(P), bool)
                    for s in (0.22, 0.5, 0.95):
                        b |= hit(Q + dd * s)
                    blocked += b
                sky = 1 - 0.78 * blocked / len(dirs)
            L = amb_c * (sky * (0.86 + 0.14 * N[:, 1]))[:, None]
            if sun:
                sd = np.array(sun[0], float)
                sd /= np.linalg.norm(sd)
                nl = np.clip(N @ sd, 0, 1)
                sh = np.zeros(len(P), bool)
                for s in np.arange(1.2 / grid, 7, 1 / grid):
                    sh |= hit(Q + sd * s)
                L += (nl * ~sh)[:, None] * rgb(sun[1]) / 255 * sun[2]
            for pos, col, power, reach, shadow in self.lights:
                v = pos - P
                dist = np.linalg.norm(v, axis=1)
                near = dist < reach
                nl = np.clip((N * v).sum(1) / np.maximum(dist, 1e-3), 0, 1) * 0.85 + 0.15
                at = np.clip(1 - dist / reach, 0, 1) ** 2 * power * nl
                if shadow and near.any():
                    qn, vn = Q[near], v[near]
                    sh = np.zeros(len(qn), bool)
                    steps = 22
                    for s in range(1, steps):
                        sh |= hit(qn + vn * (s / steps) * 0.93)
                    at[near] *= np.where(sh, 0.16, 1)
                L += at[:, None] * col
            C = A * (L * (1 - G) + G * 1.25)
            if fog:
                fk = np.clip((d - fog[0]) / (fog[1] - fog[0]), 0, 1) * fog[3]
                C = C * (1 - fk) + rgb(fog[2]) / 255 * fk
            out[y0:y1][m] = C
        out = 1 - np.exp(-out * 1.35)                     # м'яке засвічення
        out = np.clip(out * 1.16, 0, 1) ** (1 / 1.12)
        a = (nid >= 0).astype(np.float32)
        sm = (out * a[..., None]).reshape(H, ss, W, ss, 3).mean((1, 3))
        al = a.reshape(H, ss, W, ss).mean((1, 3))
        if bg is not None:
            sm += (1 - al[..., None]) * rgb(bg) / 255
            return Image.fromarray((np.clip(sm, 0, 1) * 255 + 0.5).astype(np.uint8), "RGB")
        c = np.where(al[..., None] > 0, sm / np.maximum(al[..., None], 1e-6), 0)
        im = Image.fromarray((np.dstack([np.clip(c, 0, 1), al]) * 255 + 0.5).astype(np.uint8), "RGBA")
        self.offset = (0, 0)
        if crop:
            bb = im.getchannel("A").getbbox()
            self.offset = bb[:2]
            im = im.crop(bb)
        return im


# ---------------------------------------------------------------- людина зі скіном 64x64
def person(sc, skin, at, yaw=0.0, pose="stand", arms=(0, 0), head=(0, 0), k=0.9375 / 16):
    s = np.asarray(skin.convert("RGBA"), np.float32)
    slim = s[25, 55, 3] < 100
    aw = 3 if slim else 4
    Y = rotm("y", yaw)
    at = np.array(at, float)
    sit = pose == "sit"

    def part(o, d, uv, ov, inf, pivot=(0, 0, 0), R=np.eye(3)):
        """o - нижній кут у пікселях, d = (w, h, t)"""
        for (u, v), e, hat in ((uv, 0, False), (ov, inf, True)):
            w, h, t = d
            tex = {"pz": (u + t, v + t, w, h), "nz": (u + 2 * t + w, v + t, w, h), "nx": (u, v + t, t, h), "px": (u + t + w, v + t, t, h),
                   "py": (u + t, v, w, t), "ny": (u + t + w, v, w, t)}
            tx = {f: s[y:y + b, x:x + a] for f, (x, y, a, b) in tex.items()}
            if hat and not any((t_[..., 3] > 100).any() for t_ in tx.values()):
                continue
            pv = np.array(pivot, float)
            lo, hi = (np.array(o, float) - e - pv) * k, (np.array(o, float) + np.array(d) + e - pv) * k
            sc.box(lo, hi, tx, R=Y @ R, o=at + Y @ (pv * k), fit=True, shadow=not hat, double=hat)

    part((-4, 24, -4), (8, 8, 8), (0, 0), (32, 0), 0.5, (0, 24, 0), rotm("y", head[0]) @ rotm("x", head[1]))
    part((-4, 12, -2), (8, 12, 4), (16, 16), (16, 32), 0.25)
    part((-4 - aw, 12, -2), (aw, 12, 4), (40, 16), (40, 32), 0.25, (-5, 22, 0), rotm("x", -arms[0]) @ rotm("z", -3))
    part((4, 12, -2), (aw, 12, 4), (32, 48), (48, 48), 0.25, (5, 22, 0), rotm("x", -arms[1]) @ rotm("z", 3))
    lr, ll = (rotm("y", -9) @ rotm("x", -82), rotm("y", 9) @ rotm("x", -82)) if sit else (rotm("x", 2), rotm("x", -2))
    part((-4, 0, -2), (4, 12, 4), (0, 16), (0, 32), 0.25, (-2, 12, 0), lr)
    part((0, 0, -2), (4, 12, 4), (16, 48), (0, 48), 0.25, (2, 12, 0), ll)
