# Новорічні скіни зброї для сторінки події: прозорі PNG для картинок і легкі дані для 3D-вітрини.
# Для збірки сайту не потрібен. Запуск:
#   python -I scripts/render_event_skins.py <skins.json зі стенда або tools/assets/gun_skins.py>
# Стандартний вигляд бере з art/guns-models (new_<id>.json + atlas_new.png), пари зі списку PAIRS нижче
# (той самий список, що в грі: docs/decisions.md, «Голосування за новорічні скіни: пари»).
import base64
import io
import json
import math
import sys
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "art" / "guns-models"
OUT = ROOT / "src" / "assets" / "events" / "skins"
OUT3D = ROOT / "public" / "events" / "skins3d"
PAIRS = {
    "glock17": ("candy", "elf"), "beretta_m9": ("mistletoe", "cap"), "revolver": ("mandarin", "bell"),
    "deagle": ("snowflake", "icedragon"), "ak47": ("aurora", "vyshyvanka"), "m4a1": ("garland", "bullfinch"),
    "scar_h": ("sweater", "sled"), "remington870": ("cocoa", "carol"), "spas12": ("forest", "shchedryk"),
    "aa12": ("snowman", "star"), "uzi": ("sparkler", "stocking"), "mp5": ("kalyna", "bear"),
    "vector": ("globe", "skates"), "p90": ("penguin", "champagne"), "rpg7": ("firework", "carrot"),
    "m32": ("baubles", "nutcracker"), "minigun": ("icicles", "caramel"),
}
FACES = {
    "north": ((1, 1, 0), (0, 1, 0), (0, 0, 0), (1, 0, 0)), "south": ((0, 1, 1), (1, 1, 1), (1, 0, 1), (0, 0, 1)),
    "east": ((1, 1, 1), (1, 1, 0), (1, 0, 0), (1, 0, 1)), "west": ((0, 1, 0), (0, 1, 1), (0, 0, 1), (0, 0, 0)),
    "up": ((0, 1, 0), (1, 1, 0), (1, 1, 1), (0, 1, 1)), "down": ((0, 0, 1), (1, 0, 1), (1, 0, 0), (0, 0, 0)),
}
NORMALS = {"north": (0, 0, -1), "south": (0, 0, 1), "east": (1, 0, 0), "west": (-1, 0, 0), "up": (0, 1, 0), "down": (0, -1, 0)}
LIGHT = np.array([-0.35, 0.8, 0.5]) / np.linalg.norm([-0.35, 0.8, 0.5])


def rot(axis, deg):
    a = math.radians(deg)
    c, s = math.cos(a), math.sin(a)
    return np.array({"x": [[1, 0, 0], [0, c, -s], [0, s, c]], "y": [[c, 0, s], [0, 1, 0], [-s, 0, c]], "z": [[c, -s, 0], [s, c, 0], [0, 0, 1]]}[axis], float)


def quads(els):
    out = []
    for e in els:
        for name, uv in e["uv"].items():
            p = np.array([[(e["t"] if k else e["f"])[i] for i, k in enumerate(c)] for c in FACES[name]], float)
            n = np.array(NORMALS[name], float)
            if e.get("r"):
                m = rot(e["r"][0], e["r"][1])
                p, n = (p - e["r"][2]) @ m.T + e["r"][2], m @ n
            u0, v0, u1, v1 = uv
            out.append((p, n, np.array([[u0, v0], [u1, v0], [u1, v1], [u0, v1]], float)))
    return out


def std_els(gun):
    m = json.loads((SRC / f"new_{gun}.json").read_text(encoding="utf-8"))
    out = []
    for e in m["elements"]:
        o = {"f": e["from"], "t": e["to"], "uv": {n: [v * 4 for v in f["uv"]] for n, f in e["faces"].items()}}
        r = e.get("rotation")
        if r and r.get("angle"):
            o["r"] = [r["axis"], r["angle"], r["origin"]]
        out.append(o)
    return out


def render(faces, tex, width, yaw, pitch, roll=0, ss=3, max_h=99999):
    view = rot("z", roll) @ rot("x", pitch) @ rot("y", yaw)
    f = [(p @ view.T, view @ n, uv) for p, n, uv in faces]
    pts = np.concatenate([p for p, n, _ in f if n[2] > 1e-4])
    lo, hi = pts.min(0), pts.max(0)
    k = min((width - 4) / (hi[0] - lo[0]), (max_h - 4) / (hi[1] - lo[1]))
    W, H = int(round((hi[0] - lo[0]) * k)) + 4, int(round((hi[1] - lo[1]) * k)) + 4
    w, h = W * ss, H * ss
    col, dep = np.zeros((h, w, 4), np.float32), np.full((h, w), -np.inf)
    th, tw = tex.shape[:2]
    for p, n, uv in f:
        if n[2] <= 1e-4:
            continue
        shade = min(1.12, 0.72 + 0.42 * max(0.0, float(n @ LIGHT)) + 0.08 * float(n[2]))
        s = np.stack([((p[:, 0] - lo[0]) * k + 2) * ss, ((hi[1] - p[:, 1]) * k + 2) * ss], 1)
        for t in ((0, 2, 1), (0, 3, 2)):
            a, b, c = s[list(t)]
            ar = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])
            if abs(ar) < 1e-9:
                continue
            x0, x1 = max(0, int(min(a[0], b[0], c[0]))), min(w, int(max(a[0], b[0], c[0])) + 2)
            y0, y1 = max(0, int(min(a[1], b[1], c[1]))), min(h, int(max(a[1], b[1], c[1])) + 2)
            if x0 >= x1 or y0 >= y1:
                continue
            gx, gy = np.meshgrid(np.arange(x0, x1) + 0.5, np.arange(y0, y1) + 0.5)
            wb = ((gx - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (gy - a[1])) / ar
            wc = ((b[0] - a[0]) * (gy - a[1]) - (gx - a[0]) * (b[1] - a[1])) / ar
            wa = 1 - wb - wc
            ins = (wa >= -1e-6) & (wb >= -1e-6) & (wc >= -1e-6)
            if not ins.any():
                continue
            q = lambda arr: wa * arr[t[0]] + wb * arr[t[1]] + wc * arr[t[2]]  # noqa: E731
            z = q(p[:, 2])
            tx = np.clip(np.clip(q(uv[:, 0]), uv[:, 0].min() + 1e-3, uv[:, 0].max() - 1e-3).astype(int), 0, tw - 1)
            ty = np.clip(np.clip(q(uv[:, 1]), uv[:, 1].min() + 1e-3, uv[:, 1].max() - 1e-3).astype(int), 0, th - 1)
            px = tex[ty, tx]
            vis = ins & (z > dep[y0:y1, x0:x1]) & (px[..., 3] > 127)
            dep[y0:y1, x0:x1][vis] = z[vis]
            patch = col[y0:y1, x0:x1]
            patch[vis, :3] = np.clip(px[vis, :3] * shade, 0, 255)
            patch[vis, 3] = 255
    col[..., :3] *= col[..., 3:] / 255
    sm = col.reshape(H, ss, W, ss, 4).mean((1, 3))
    sm[..., :3] = np.where(sm[..., 3:] > 0, sm[..., :3] * 255 / np.maximum(sm[..., 3:], 1e-6), 0)
    return Image.fromarray(np.clip(sm + 0.5, 0, 255).astype(np.uint8), "RGBA")


def compact(els):
    """Геометрія для вітрини: [f, t, [uv up, down, east, west, south, north], r?]"""
    r1 = lambda a: [round(v, 2) for v in a]  # noqa: E731
    out = []
    for e in els:
        row = [r1(e["f"]), r1(e["t"]), [r1(e["uv"][n]) if n in e["uv"] else 0 for n in ("up", "down", "east", "west", "south", "north")]]
        if e.get("r"):
            row.append([e["r"][0], e["r"][1], r1(e["r"][2])])
        out.append(row)
    return out


def main():
    data = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
    OUT.mkdir(parents=True, exist_ok=True)
    OUT3D.mkdir(parents=True, exist_ok=True)
    atlas = Image.open(SRC / "atlas_new.png").convert("RGBA").resize((64, 64), Image.NEAREST)
    atlas.save(OUT3D / "std.webp", lossless=True, quality=100, method=6)
    std_tex = np.asarray(atlas, np.float32)
    for gun, pair in PAIRS.items():
        els, sels = data[gun]["els"], std_els(gun)
        skins = {s["id"]: s for s in data[gun]["skins"]}
        f, sf = quads(els), quads(sels)
        render(sf, std_tex, 900, -18, 14, max_h=520).save(OUT / f"{gun}_std.png", optimize=True)
        for sid in pair:
            im = Image.open(io.BytesIO(base64.b64decode(skins[sid]["tex"].split(",", 1)[1]))).convert("RGBA")
            tex = np.asarray(im, np.float32)
            render(f, tex, 900, -18, 14, max_h=520).save(OUT / f"{gun}_{sid}.png", optimize=True)
            im.save(OUT3D / f"{gun}_{sid}.webp", lossless=True, quality=100, method=6)
            if gun == "glock17":  # дуель у першому екрані: одна дивиться вправо, друга вліво
                render(f, tex, 1000, 198 if sid == "candy" else -18, 14, roll=8 if sid == "candy" else -8).save(OUT / f"hero_{sid}.png", optimize=True)
        (OUT3D / f"{gun}.json").write_text(json.dumps({"s": compact(els), "d": compact(sels)}, separators=(",", ":")), encoding="utf-8")
        print(gun, [skins[s]["name"] for s in pair], len(els), len(sels), flush=True)


if __name__ == "__main__":
    main()
