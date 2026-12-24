"""Ілюстрації новорічної сторінки: зимовий острів, сніговик, бар, ялинки, програвач.

    python -I scripts/render_event_art.py <корінь репозиторію гри> [island|snowman|bar|people|ridge|jukebox ...]

Скіни людей бару: tools/assets/npc_skins/final/*_ny.png репозиторію гри (лише читання). Решта намальована кодом.
"""
import json
import math
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

sys.path.insert(0, str(Path(__file__).resolve().parent))
from voxel import SNOW, SNOW_SIDE, STONE, Scene, bark, bricks, noise, person, planks, rgb, rotm, stripes  # noqa: E402

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "src" / "assets" / "events"
GAME = Path(sys.argv[1])
rng = np.random.default_rng(12)
WHO = ("barman", "hunter", "medic", "demolition", "scout")
skin = lambda w: Image.open(GAME / f"tools/assets/npc_skins/final/{w}_ny.png")  # noqa: E731

LEAF = noise("2c6b45", 9)
COAL = noise("17151f", 3)
HAT = noise("1b1924", 3)
RED = noise("b3202c", 7)
GOLDT = noise("e5b03a", 9)
COPPER = noise("8a4f36", 7)
IRON = noise("4b4a63", 5)
TWIG = bark("5b4330")
SNOWY = {"py": SNOW, "side": SNOW_SIDE, "all": SNOW_SIDE}


def lantern(sc, x, y, z, light=True, k=1.0, power=1.3, reach=5):
    a = 0.19 * k
    glass = noise("ffc45a", 10)
    glass[:, [0, 1, 14, 15], :3] = rgb("8a4f36")
    glass[[0, 1, 14, 15], :, :3] = rgb("6e3d2b")
    glass[5:11, 5:11, :3] = rgb("fff3b8")
    sc.box((x - a, y + .06 * k, z - a), (x + a, y + .46 * k, z + a), glass, glow=.95, fit=True)
    sc.box((x - a - .03, y, z - a - .03), (x + a + .03, y + .07 * k, z + a + .03), COPPER, shadow=False)
    sc.box((x - a - .03, y + .45 * k, z - a - .03), (x + a + .03, y + .53 * k, z + a + .03), COPPER, shadow=False)
    sc.box((x - a * .55, y + .53 * k, z - a * .55), (x + a * .55, y + .63 * k, z + a * .55), IRON, shadow=False)
    if light:
        sc.light((x, y + .3, z + .05), "#ffb45a", power, reach, shadow=False)


def snowman(sc, x, y, z, yaw=0, k=1.0):
    R, o = rotm("y", yaw), (x, y, z)
    b = lambda lo, hi, t, **kw: sc.box(np.array(lo) * k, np.array(hi) * k, t, R=R @ kw.pop("r", np.eye(3)), o=np.array(o, float) + R @ (np.array(kw.pop("at", (0, 0, 0)), float) * k), **kw)  # noqa: E731
    b((-.62, 0, -.55), (.62, .78, .55), SNOWY)
    b((-.48, .78, -.43), (.48, 1.42, .43), SNOWY)
    b((-.36, 1.42, -.34), (.36, 1.98, .34), SNOWY)
    b((-.41, 1.40, -.39), (.41, 1.52, .39), RED)
    b((-.33, .98, .43), (-.15, 1.42, .47), RED)
    b((-.33, .94, .43), (-.15, .98, .47), noise("f1ecea", 4))
    b((-.54, 1.96, -.51), (.54, 2.04, .51), HAT)
    b((-.35, 2.04, -.33), (.35, 2.55, .33), HAT)
    b((-.37, 2.04, -.35), (.37, 2.16, .35), RED)
    for ex in (-.2, .12):
        b((ex, 1.76, .34), (ex + .09, 1.86, .365), COAL)
    b((-.055, 1.63, .34), (.055, 1.74, .52), noise("ec7a1c", 6))
    b((-.035, 1.65, .52), (.035, 1.72, .66), noise("d9640f", 6))
    for i, mx in enumerate((-.19, -.1, 0, .1, .19)):
        my = 1.545 + (.03 if i in (0, 4) else 0)
        b((mx - .025, my, .34), (mx + .025, my + .05, .362), COAL)
    for by in (.86, 1.05, 1.24):
        b((-.045, by, .43), (.045, by + .09, .46), COAL)
    for s in (-1, 1):
        r = rotm("z", s * 35)
        b((0 if s > 0 else -.75, -.045, -.045), (.75 if s > 0 else 0, .045, .045), TWIG, r=r, at=(s * .46, 1.12, 0))
        tip = r @ np.array([s * .52, 0, 0])
        b((-.035, 0, -.035), (.035, .28, .035), TWIG, r=rotm("z", s * 4), at=(s * .46 + tip[0], 1.12 + tip[1], 0))


def fir(sc, x, z, y=0, h=4, snow=True, seed=0, leaf=None):
    r = np.random.default_rng(seed)
    leaf = LEAF if leaf is None else leaf
    sc.box((x - .16, y, z - .16), (x + .16, y + .6, z + .16), TWIG)
    yy, n = y + .45, h
    for i in range(n):
        a = (.32 + .30 * (n - i)) * (1 + r.uniform(-.06, .06))
        hh = .62
        sc.box((x - a, yy, z - a), (x + a, yy + hh * .62, z + a), leaf)
        if snow:
            sc.box((x - a - .02, yy + hh * .5, z - a - .02), (x + a + .02, yy + hh * .74, z + a + .02), SNOWY)
        b = a * .72
        sc.box((x - b, yy + hh * .6, z - b), (x + b, yy + hh, z + b), leaf)
        yy += hh * (.86 if n > 4 else .92)
    sc.box((x - .14, yy, z - .14), (x + .14, yy + .4, z + .14), SNOWY if snow else leaf)
    return yy + .4


def gift(sc, x, y, z, s, a, b, yaw=0):
    R, o = rotm("y", yaw), (x, y, z)
    sc.box((-s, 0, -s), (s, 1.5 * s, s), noise(a, 5), R=R, o=o)
    for q in (((-s * .2, 0, -s - .01), (s * .2, 1.5 * s + .012, s + .01)), ((-s - .01, 0, -s * .2), (s + .01, 1.5 * s + .01, s * .2))):
        sc.box(*q, noise(b, 5), R=R, o=o, shadow=False)
    sc.box((-s * .55, 1.5 * s, -s * .15), (-s * .06, 1.9 * s, s * .15), noise(b, 5), R=R, o=o, shadow=False)
    sc.box((s * .06, 1.5 * s, -s * .15), (s * .55, 1.9 * s, s * .15), noise(b, 5), R=R, o=o, shadow=False)


# ---------------------------------------------------------------- зимовий острів: перефарбований острів із головної
def make_snowman_sprite(size=900):
    sc = Scene()
    snowman(sc, 0, 0, 0)
    sc.light((-1.6, .5, 1.6), "#ffb45a", 1.0, 4, shadow=False)
    return sc.render(size, size, (1.9, 2.5, 6.4), (0, 1.28, 0), 27, ambient="#a3b2f2", amb=.8, sun=((-.6, .8, .75), "#f2f6ff", 1.0), crop=True)


def island():
    im = Image.open(ROOT / "src/assets/island.png").convert("RGBA")
    a = np.asarray(im, np.float32)
    r, g, b, al = (a[..., i] for i in range(4))
    H, W = g.shape
    y, x = np.mgrid[0:H, 0:W]
    mx, mn = np.maximum(np.maximum(r, g), b), np.minimum(np.minimum(r, g), b)
    sat = (mx - mn) / np.maximum(mx, 1)
    green = g - np.maximum(r, b)
    # трава й листя: зелений переважає; портал, його відсвіт і скло купола лишаємо
    k = np.clip((green - 4) / 22, 0, 1) * np.clip((sat - .18) / .16, 0, 1)
    yel = np.clip((np.minimum(r, g) - b - 40) / 40, 0, 1) * np.clip((g - r * .80) / 20, 0, 1)   # жовтувата трава біля ліхтарів
    k = np.maximum(k, yel * (y > 520))
    portal = ((x > 408) & (x < 530) & (y > 335) & (y < 500))
    lamp = np.zeros_like(k, bool)
    for cx, cy in ((99, 613), (319, 502), (581, 522), (433, 640), (680, 728), (596, 236), (833, 692), (948, 725)):
        lamp |= (np.abs(x - cx) < 26) & (np.abs(y - cy) < 30)
    glass = (y < 330) & ~((x > 95) & (x < 350) & (y > 275)) & ~((x > 355) & (x < 905) & (y > 262))
    glass |= (x > 1050) & (y < 610) | (x < 96) & (y < 560) | (x > 905) & (y < 380)
    k[portal | lamp | glass] = 0
    k = np.asarray(Image.fromarray((k * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(.6)), np.float32) / 255
    lum = (.30 * r + .59 * g + .11 * b) / 255
    t = np.clip((lum - .10) / .48, 0, 1) ** .62
    dark, mid, light = rgb("4a63a6"), rgb("a9c8f3"), rgb("fbfdff")
    ramp = np.where(t[..., None] < .5, dark + (mid - dark) * (t[..., None] * 2), mid + (light - mid) * (t[..., None] * 2 - 1))
    warm = np.clip((r - b) / 160, 0, 1)[..., None] * (y > 480)[..., None] * .35          # тепле світло ліхтарів на снігу
    ramp = ramp * (1 - warm) + np.minimum(255, ramp * np.array([1.12, .96, .74])) * warm
    rgbo = a[..., :3] * (1 - k[..., None]) + ramp * k[..., None]
    # сніг на верхніх гранях каменю: світлі, малонасичені, над темнішим рядком нижче
    out = np.dstack([rgbo, al])
    res = Image.fromarray(np.clip(out, 0, 255).astype(np.uint8), "RGBA")
    sm = make_snowman_sprite()
    h = 128
    sm = sm.resize((sm.width * h // sm.height, h), Image.LANCZOS)
    sh = Image.new("RGBA", (sm.width + 20, 26))
    from PIL import ImageDraw
    ImageDraw.Draw(sh).ellipse((4, 4, sm.width + 14, 22), fill=(40, 50, 110, 120))
    sh = sh.filter(ImageFilter.GaussianBlur(4))
    X, Y = 214, 508
    res.alpha_composite(sh, (X - 10, Y + h - 20))
    res.alpha_composite(sm, (X, Y))
    res.save(OUT / "island-winter.png", optimize=True)


def snowman_big():
    sc = Scene()
    for i, (r, h) in enumerate(((1.75, .14), (1.45, .24), (1.05, .33))):
        sc.box((-r, -.2, -r * .8), (r, h - .14, r * .8), SNOWY)
    snowman(sc, 0, .19, -.1, yaw=-6)
    lantern(sc, -1.12, .1, .7, k=.95)
    lantern(sc, 1.15, .1, .45, k=.95)
    gift(sc, .62, .1, 1.02, .15, "2d7f57", "f2c14e", 20)
    gift(sc, -.72, .1, 1.05, .12, "b3202c", "f3efe9", -14)
    im = sc.render(900, 900, (1.7, 2.35, 7.2), (0, 1.22, 0), 27.5, ambient="#8d9cf0", amb=.7, sun=((-.7, .75, .8), "#f0f4ff", 1.0), crop=True)
    im.save(OUT / "snowman.png", optimize=True)


# ---------------------------------------------------------------- кромка лісу
def ridge():
    sc = Scene()
    r = np.random.default_rng(5)
    for x in np.arange(-15, 15, 1.0):
        for z in np.arange(-6, 3.2, 1.0):
            edge = max(0, (abs(x) - 4) * .13)
            hh = .25 + edge + .34 * math.sin(x * .55 + z * .7) + .2 * math.sin(x * 1.3 - z) + (-z) * .07
            hh = round(hh * 4) / 4
            sc.box((x, -2.4, z), (x + 1, hh, z + 1), SNOWY)
    for i, (x, z, h) in enumerate(((-13.2, -2, 6), (-11.2, -4, 5), (-9.6, -1, 4), (-8.1, -4.5, 5), (-6.7, -2.6, 3), (13, -2.4, 6), (11.1, -4.2, 5), (9.4, -1.2, 5), (7.9, -4.4, 4), (6.4, -2.8, 3), (-12.2, .7, 4), (12.3, .8, 3), (-4.6, -5, 3), (4.8, -5.2, 3))):
        fir(sc, x, z, y=.35 + max(0, (abs(x) - 4) * .13), h=h, seed=i)
    lantern(sc, -7.9, .95, 1.6, k=1.5, power=2.0, reach=6)
    lantern(sc, 8.2, 1.0, 1.4, k=1.5, power=2.0, reach=6)
    im = sc.render(1920, 620, (0, 3.0, 17), (0, 1.55, 0), 21, ambient="#5a6cc4", amb=.62, sun=((.35, .8, .5), "#b9ccff", .34), fog=(15, 25, "#2a2358", .5))
    im.crop((0, 40, 1920, 620)).save(OUT / "ridge.png", optimize=True)


def jukebox():
    sc = Scene()
    wood, dark = planks("6d4526"), planks("4a2d1b")
    sc.box((-1, 0, -1), (1, 1.72, 1), {"side": wood, "all": dark})
    for x in (-1.05, .87):
        for z in (-1.05, .87):
            sc.box((x, -.02, z), (x + .18, 1.8, z + .18), dark)
            for y in (0, 1.62):
                sc.box((x - .02, y, z - .02), (x + .2, y + .2, z + .2), GOLDT)
    grille = noise("150f22", 3, (24, 24))
    sc.box((-.72, .3, 1.0), (.72, 1.42, 1.02), grille, fit=True)
    for i, hh in enumerate((.18, .42, .3, .62, .86, .5, .7, .34, .2)):
        x = -.62 + i * .14
        sc.box((x, .86 - hh / 2, 1.02), (x + .09, .86 + hh / 2, 1.06), noise("2df4b6", 6), glow=.95)
    sc.light((0, .85, 1.6), "#2df4b6", .9, 2.6, shadow=False)
    sc.box((-1.08, 1.78, -1.08), (1.08, 1.92, 1.08), dark)
    sc.box((-1.1, 1.92, -1.1), (1.1, 2.02, -.2), SNOWY)
    sc.box((-1.1, 1.92, -.2), (-.62, 2.0, 1.1), SNOWY)
    sc.box((.66, 1.92, -.2), (1.1, 1.99, .8), SNOWY)
    for x, l in ((-.98, .3), (-.8, .16), (.93, .24), (.72, .12), (-.3, .1)):
        sc.box((x, 1.78 - l, 1.08), (x + .07, 1.9, 1.15), noise("bfe4ff", 5), glow=.25)
    sc.box((-.6, 1.92, .16), (.6, 1.95, .34), COAL)
    im = sc.render(700, 760, (3.1, 3.7, 6.6), (0, .98, 0), 24, ambient="#8d84cc", amb=.62, sun=((-.4, .9, .8), "#ffe6c4", .62), crop=True)
    im.save(OUT / "jukebox.png", optimize=True)


# ---------------------------------------------------------------- бар
BULB = ("#ff5a5a", "#fac324", "#2df4b6", "#5aa8ff", "#ff7ad9")
# місце: (x, y, z, поворот, поза, руки, голова)
SEATS = {
    "bar": (0.55, .5, 1.35, 0, "stand", (38, 12), (8, 4)),
    "counter_near": (-1.75, 0, 3.72, 158, "stand", (55, 20), (-46, 0)),
    "counter_far": (2.75, 0, 3.7, 200, "stand", (20, 58), (52, 0)),
    "table_l": (-4.55, -.06, 5.1, 58, "sit", (44, 30), (-14, 4)),
    "table_l2": (-2.2, -.06, 5.35, -62, "sit", (30, 46), (18, 2)),
    "table_r": (2.35, -.06, 5.5, 62, "sit", (40, 30), (-20, 2)),
    "table_r2": (4.7, -.06, 5.2, -58, "sit", (30, 44), (16, 3)),
    "wall": (-6.05, 0, 3.75, 62, "stand", (62, 34), (-20, 0)),
    "hearth": (-4.0, 0, 1.75, 22, "stand", (6, 62), (6, 0)),
    "tree": (4.15, 0, 2.55, -24, "stand", (10, 70), (8, -8)),
}
EVENINGS = (
    {"barman": "bar", "hunter": "table_l", "medic": "counter_far", "demolition": "table_r2", "scout": "hearth"},
    {"barman": "bar", "hunter": "counter_near", "medic": "table_r", "demolition": "hearth", "scout": "table_r2"},
    {"barman": "bar", "hunter": "tree", "medic": "table_l2", "demolition": "table_l", "scout": "counter_far"},
)


def bar_room(sc):
    global rng
    rng = np.random.default_rng(12)
    floor, wall, beam, log = planks("8a5a34"), planks("6b452a", row=4), planks("4d3020"), bark("5a3a25")
    top, front = planks("b07a45"), planks("7a4c2b")
    for x in range(-8, 8, 2):
        for z in range(-1, 11, 2):
            sc.box((x, -.3, z), (x + 2, 0, z + 2), floor, skip=("px", "nx", "nz", "ny"))
    rug = noise("8f2230", 6)
    sc.box((-2.6, 0, 4.5), (2.6, .03, 9), noise("d9a441", 6), shadow=False)
    sc.box((-2.4, 0, 4.7), (2.4, .045, 9), rug, shadow=False)
    sc.box((-8, 0, -.4), (8, 5, 0), wall)
    sc.box((-7.6, 0, 0), (-7.2, 5, 9), wall)
    sc.box((7.2, 0, 0), (7.6, 5, 9), wall)
    sc.box((-8, 4.6, -.4), (8, 4.9, 9), beam)
    for z in (1.0, 3.6, 6.2):
        sc.box((-7.4, 4.2, z), (7.4, 4.62, z + .45), log.transpose(1, 0, 2))
    for x in (-3.75, 3.3):
        sc.box((x, 0, .05), (x + .45, 4.4, .5), log)
    for x in (-7.2, 6.75):
        sc.box((x, 0, 3.55), (x + .45, 4.4, 4.0), log)
    sc.box((-7.2, 0, .02), (7.2, .32, .14), beam)
    # стійка: три півблоки заввишки
    sc.box((-2.9, 0, 2.35), (3.3, 1.36, 2.95), {"side": front, "all": front})
    for x in np.arange(-2.7, 3.2, 1.0):
        sc.box((x, .22, 2.95), (x + .74, 1.12, 3.0), planks("93603a"), shadow=False)
    sc.box((-3.05, 1.36, 2.2), (3.45, 1.5, 3.12), top)
    sc.box((-2.9, .12, 3.02), (3.3, .2, 3.14), GOLDT)
    # полиці
    for y in (1.75, 2.55, 3.35):
        sc.box((-2.9, y, .02), (3.0, y + .09, .5), top)
        x = -2.75
        while x < 2.8:
            kind = rng.integers(0, 6)
            c = ("3fae7a", "c9483f", "3f77c9", "d79a2b", "8a56c4", "c7d3e6")[rng.integers(0, 6)]
            if kind < 4:
                hh = rng.uniform(.3, .44)
                sc.box((x, y + .09, .16), (x + .17, y + .09 + hh, .33), noise(c, 9), glow=.12)
                sc.box((x + .055, y + .09 + hh, .215), (x + .115, y + .2 + hh, .275), noise(c, 9), shadow=False)
                x += .27
            elif kind == 4:
                sc.box((x, y + .09, .14), (x + .24, y + .33, .38), planks("a8743f"))
                x += .36
            else:
                x += .22
    for x, z, c in ((-2.2, 2.6, "a8743f"), (-.9, 2.5, "a8743f"), (1.7, 2.62, "c7d3e6"), (2.5, 2.5, "a8743f")):
        sc.box((x, 1.5, z), (x + .2, 1.76, z + .2), planks(c))
        sc.box((x + .2, 1.55, z + .07), (x + .27, 1.7, z + .13), planks(c))
        sc.box((x, 1.74, z), (x + .2, 1.8, z + .2), noise("fff6e2", 4), shadow=False)
    # діжки
    for x, y in ((3.9, 0), (4.0, .92)):
        sc.box((x, y, .1), (x + .85, y + .9, .95), planks("80522f", row=8))
        for q in (.14, .68):
            sc.box((x - .02, y + q, .08), (x + .87, y + q + .08, .97), IRON)
    # камін
    br = bricks("8e4537", "4b2a28")
    sc.box((-7.2, 0, .0), (-6.45, 2.1, .95), br)
    sc.box((-5.15, 0, .0), (-4.45, 2.1, .95), br)
    sc.box((-7.2, 1.45, .0), (-4.45, 2.1, .95), br)
    sc.box((-6.45, 0, .0), (-5.15, 1.5, .12), noise("1c1418", 4))
    sc.box((-6.9, 2.1, 0), (-4.75, 4.6, .7), br)
    sc.box((-7.2, 2.05, -.0), (-4.3, 2.2, 1.12), top)
    for x, hh, c in ((-6.3, .5, "ff8a1e"), (-6.05, .78, "ffb52e"), (-5.8, .6, "ff7a18"), (-5.55, .85, "ffc23d"), (-5.32, .42, "ff7a18")):
        sc.box((x, .16, .35), (x + .2, .16 + hh, .55), noise(c, 12), glow=1)
        sc.box((x + .05, .16, .55), (x + .15, .16 + hh * .55, .62), noise("fff0a0", 8), glow=1)
    sc.box((-6.35, 0, .25), (-5.25, .17, .7), TWIG.transpose(1, 0, 2))
    for x, c in ((-6.85, "b3202c"), (-5.95, "2d7f57"), (-5.05, "b3202c")):
        sc.box((x, 1.5, 1.12), (x + .24, 2.0, 1.2), noise(c, 7))
        sc.box((x, 1.4, 1.12), (x + .4, 1.6, 1.2), noise(c, 7))
        sc.box((x - .03, 1.94, 1.1), (x + .27, 2.08, 1.23), noise("f3efe9", 4))
    # ялинка: іграшки на шарах
    tx, tz = 5.75, 1.9
    end = fir(sc, tx, tz, h=5, snow=False, seed=3, leaf=noise("2a7a4c", 10))
    sc.box((tx - .17, end - .16, tz - .06), (tx + .17, end + .18, tz + .06), noise("ffd75a", 6), glow=.95)
    r = np.random.default_rng(8)
    yy = .45
    for i in range(5):
        a = .32 + .30 * (5 - i)
        for j in range(6 - i):
            c = BULB[(i + j) % 5]
            px = tx - a + (j + .5) * 2 * a / (6 - i) + r.uniform(-.05, .05)
            sc.box((px - .08, yy + .02, tz + a), (px + .08, yy + .18, tz + a + .15), noise(c, 8), glow=.45 if j % 2 else .1)
        for j in range(4 - i // 2):
            pz = tz - a + (j + .6) * 2 * a / (4 - i // 2)
            sc.box((tx - a - .13, yy + .05, pz - .07), (tx - a, yy + .19, pz + .07), noise(BULB[(i * 2 + j + 1) % 5], 8), glow=.4 if j % 2 else .1)
        yy += .62 * .86
    gift(sc, 4.75, 0, 3.75, .27, "b3202c", "f2c14e", 12)
    gift(sc, 5.6, 0, 4.0, .34, "3f77c9", "f3efe9", -10)
    gift(sc, 6.45, 0, 3.85, .24, "2d7f57", "f2c14e", 25)
    # скриня Тайника
    sc.box((-4.3, 0, 2.3), (-3.35, .52, 2.95), planks("5c4030"))
    sc.box((-4.32, .52, 2.28), (-3.33, .8, 2.97), planks("6b4a35"))
    for x in (-4.2, -3.56):
        sc.box((x, 0, 2.26), (x + .1, .82, 3.0), IRON)
    sc.box((-3.9, .42, 2.95), (-3.74, .62, 3.03), noise("2df4b6", 6), glow=.95)
    sc.light((-3.8, .55, 3.4), "#2df4b6", .5, 1.6, shadow=False)
    # столики й табурети
    for x, z in ((-3.4, 5.35), (3.5, 5.55)):
        sc.box((x - .09, 0, z - .09), (x + .09, .82, z + .09), log)
        sc.box((x - .3, 0, z - .3), (x + .3, .07, z + .3), beam)
        sc.box((x - .55, .82, z - .55), (x + .55, .93, z + .55), top)
        sc.box((x - .28, .93, z - .1), (x - .1, 1.16, z + .08), planks("a8743f"))
        sc.box((x - .28, 1.14, z - .1), (x - .1, 1.2, z + .08), noise("fff6e2", 4), shadow=False)
        sc.box((x + .16, .93, z + .1), (x + .26, 1.05, z + .2), noise("fff3d6", 4), glow=.6)
        sc.box((x + .19, 1.05, z + .13), (x + .23, 1.13, z + .17), noise("ffc23d", 6), glow=1)
        sc.light((x + .2, 1.3, z + .15), "#ffb45a", .55, 2.4, shadow=False)
    for x, z in ((-4.55, 5.1), (-2.2, 5.35), (2.35, 5.5), (4.7, 5.2)):
        sc.box((x - .27, .44, z - .27), (x + .27, .56, z + .27), top)
        for a in (-.22, .13):
            for b in (-.22, .13):
                sc.box((x + a, 0, z + b), (x + a + .09, .44, z + b + .09), beam)
    # висока стійка під лівою стіною
    sc.box((-7.2, 1.1, 3.0), (-6.5, 1.24, 6.2), top)
    for z in (3.2, 5.8):
        sc.box((-6.75, 0, z), (-6.6, 1.1, z + .15), beam)
    sc.box((-6.95, 1.24, 4.9), (-6.75, 1.5, 5.1), planks("a8743f"))
    # лампи
    for x, z in ((-2.3, 2.75), (0, 2.75), (2.3, 2.75), (-4.9, 5.0), (4.9, 5.0)):
        sc.box((x - .025, 3.75, z - .025), (x + .025, 4.3, z + .025), IRON, shadow=False)
        sc.box((x - .16, 3.38, z - .16), (x + .16, 3.72, z + .16), noise("ffdf8a", 8), glow=1)
        sc.box((x - .2, 3.7, z - .2), (x + .2, 3.78, z + .2), IRON, shadow=False)
        sc.light((x, 3.3, z + .1), "#ffb765", 1.15, 6.2)
    sc.light((-5.8, .8, 1.5), "#ff8a35", 1.5, 5.5)
    sc.light((5.4, 2.2, 4.0), "#ffd29a", .8, 4.5, shadow=False)
    sc.light((0, 2.6, 1.0), "#ffc98a", .7, 3.8, shadow=False)
    sc.light((0, 3.2, 8.5), "#c9a4ff", .55, 8.5, shadow=False)
    # гірлянди під балками й хвоя
    for z, y, n, amp in ((3.55, 4.16, 5, .42), (6.15, 4.16, 4, .5)):
        for i in range(n * 9 + 1):
            t = i / 9
            x = -7.0 + 14.0 * t / n
            yy = y - amp * math.sin(math.pi * (t % 1))
            sc.box((x - .17, yy - .05, z - .05), (x + .17, yy + .05, z + .05), noise("24603f", 12), shadow=False)
            c = BULB[i % 5]
            sc.box((x - .065, yy - .2, z - .02), (x + .065, yy - .05, z + .11), noise(c, 6), glow=1)
    # вінок над стійкою
    for a in range(0, 360, 24):
        x, y = .1 + .42 * math.cos(math.radians(a)), 4.0 + .34 * math.sin(math.radians(a))
        sc.box((x - .1, y - .1, .5), (x + .1, y + .1, .62), noise("2a7a4c", 14), shadow=False)
        if a % 72 == 0:
            sc.box((x - .05, y - .05, .62), (x + .05, y + .05, .68), noise("ff5a5a", 6), glow=.7)
    sc.box((-.08, 3.5, .6), (.28, 3.66, .7), RED, shadow=False)


def bar(ss=2, W=1680, H=820, only=None):
    spots = []
    for n, who in enumerate(EVENINGS):
        sc = Scene()
        bar_room(sc)
        for w, seat in who.items():
            x, y, z, yaw, pose, arms, head = SEATS[seat]
            person(sc, skin(w), (x, y, z), yaw, pose, arms, head)
        im = sc.render(W, H, (0, 2.5, 15.2), (0, 2.02, 2), 28, ss=ss, ambient="#7a62a8", amb=.42, bg="#0d0a16", fog=(20, 34, "#1a1230", .4))
        im.save(OUT / f"bar-{n + 1}.png", optimize=True)
        ev = {}
        for w, seat in who.items():
            x, y, z = SEATS[seat][:3]
            t, b = sc.project((x, y + 2.05, z)), sc.project((x, y + .2, z))
            ev[w] = [round(t[0] * 100, 2), round(t[1] * 100, 2), round(b[1] * 100, 2)]
        spots.append(ev)
        print("bar", n + 1, flush=True)
        if only:
            break
    (ROOT / "src/data/event-bar.json").write_text(json.dumps(spots), encoding="utf-8")


def people():
    pose = {"barman": ((62, 20), (-6, 2)), "hunter": ((14, 6), (8, 0)), "medic": ((30, 30), (-8, 2)), "demolition": ((78, 8), (6, -3)), "scout": ((8, 40), (-10, 0))}
    for w in WHO:
        sc = Scene()
        arms, head = pose[w]
        person(sc, skin(w), (0, 0, 0), -20 if w in ("barman", "medic", "scout") else 20, "stand", arms, head)
        if w == "barman":
            pass
        sc.light((-1.4, 2.6, 2.2), "#ffb765", .8, 5, shadow=False)
        im = sc.render(520, 900, (0, 1.5, 7.2), (0, .95, 0), 18.5, ambient="#9a90d8", amb=.66, sun=((.5, .8, .9), "#fff0dc", .5), crop=True)
        im.save(OUT / f"npc-{w}.png", optimize=True)


def santa():
    sk = Image.open(GAME / "Santa-Claus-on-planetminecraft-com.png")
    for name, yaw, arms in (("santa", -18, (8, 166)),):
        sc = Scene()
        person(sc, sk, (0, 0, 0), yaw, "stand", arms, (-6, 0))
        sc.render(520, 960, (0, 1.6, 7.2), (0, 1.02, 0), 20, ambient="#d8d4ec", amb=.5, sun=((-.6, .8, .85), "#fff4e2", .75), crop=True).save(OUT / f"{name}.png", optimize=True)


def candy():
    """Три новорічні смаколики: палиця, шкарпетка, іграшка."""
    kw = dict(ambient="#d8d4f0", amb=.5, sun=((-.6, .8, .9), "#fff4e4", .72), crop=True)
    sc = Scene()
    st = [noise("f7f4f2", 3), noise("2fae6b", 6), noise("f7f4f2", 3), noise("d2303c", 6)]
    path = [(0, y) for y in np.arange(0, 1.5, .25)] + [(.02, 1.5), (.14, 1.72), (.36, 1.84), (.6, 1.78), (.76, 1.58), (.78, 1.34)]
    for i, (x, y) in enumerate(path):
        e = (i % 3) * .006
        sc.box((x - .15 - e, y - .13, -.15 - e), (x + .15 + e, y + .13, .15 + e), st[i % 4])
    sc.render(420, 520, (2.2, 1.9, 7), (.3, .88, 0), 20, **kw).save(OUT / "candy-cane.png", optimize=True)
    sc = Scene()
    r, g = stripes("c22734", "d63a46", 2, False), noise("2f8a5c", 6)
    sc.box((-.32, .5, -.2), (.32, 1.5, .2), r)
    sc.box((-.32, 0, -.2), (.5, .5, .2), r)
    sc.box((.5, .04, -.18), (.78, .42, .18), g)
    sc.box((-.36, -.03, -.21), (.02, .3, .21), g)
    sc.box((-.4, 1.42, -.28), (.4, 1.76, .28), noise("f5f2ef", 6))
    sc.box((-.33, .86, .19), (.33, 1.0, .215), noise("f5d06a", 6))
    sc.box((-.44, 1.7, -.05), (-.34, 1.98, .05), noise("f5d06a", 5))
    sc.render(420, 520, (2.2, 1.9, 7), (.15, .95, 0), 20, **kw).save(OUT / "candy-stocking.png", optimize=True)
    sc = Scene()
    c, b = noise("cf2b3a", 7), noise("f5c445", 6)
    n = 11                                                  # куля з кубиків
    for i in range(n):
        y = -.66 + i * .12
        ry = math.sqrt(max(0, .70 ** 2 - (y + .06) ** 2))
        for w in (1.0, .86, .7, .5):
            dx = round(ry * w / .12) * .12
            dz = round(ry * math.sqrt(1 - w * w * .92) / .12) * .12
            sc.box((-dx, .75 + y, -dz), (dx, .87 + y, dz), b if i in (5,) else noise("f7f1ee", 4) if i in (3, 7) else c)
    sc.box((-.16, 1.36, -.16), (.16, 1.52, .16), b)
    for lo, hi in (((-.12, 1.52, -.03), (-.05, 1.76, .03)), ((.05, 1.52, -.03), (.12, 1.76, .03)), ((-.12, 1.72, -.03), (.12, 1.8, .03))):
        sc.box(lo, hi, b)
    sc.render(420, 520, (2.2, 1.9, 7), (0, .92, 0), 20, **kw).save(OUT / "candy-bauble.png", optimize=True)


JOBS = {"santa": santa, "candy": candy, "island": island, "snowman": snowman_big, "ridge": ridge, "jukebox": jukebox, "bar": bar, "people": people}
if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    for j in sys.argv[2:] or JOBS:
        if j == "bar-draft":
            bar(1, 1120, 546, True)
        else:
            JOBS[j]()
        print(j, flush=True)
