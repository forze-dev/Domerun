"""Новорічний значок сайту: звичайний favicon.svg плюс піксельна сніжинка в куті. Виходи: favicon-winter.svg/.ico, apple-touch-icon-winter.png."""
import re
from pathlib import Path

from PIL import Image

PUB = Path(__file__).resolve().parents[1] / "public"
FLAKE = ["#.#.#", "..#..", "#####", "..#..", "#.#.#"]
X, Y = 9, -2
cells = [(X + i, Y + j) for j, r in enumerate(FLAKE) for i, c in enumerate(r) if c == "#"]
halo = {(x + a, y + b) for x, y in cells for a in (-1, 0, 1) for b in (-1, 0, 1) if x + a < 14 and y + b >= -2}


def path(pts):
    return "".join(f"M{x} {y}h1v1h-1z" for x, y in sorted(pts, key=lambda p: (p[1], p[0])))


svg = (PUB / "favicon.svg").read_text(encoding="utf-8").replace("</svg>", f'<path fill="#14111f" d="{path(halo)}"/><path fill="#eaf6ff" d="{path(cells)}"/></svg>')
(PUB / "favicon-winter.svg").write_text(svg, encoding="utf-8", newline="\n")
im = Image.new("RGB", (16, 16), "#14111f")
for fill, d in re.findall(r'<path fill="(#\w+)" d="([^"]+)"', svg):
    for x, y, w, h in ([int(v) for v in m] for m in re.findall(r"M(-?\d+) (-?\d+)h(\d+)v(\d+)", d)):
        im.paste(fill, (x + 2, y + 2, x + 2 + w, y + 2 + h))
im.resize((48, 48), 0).save(PUB / "favicon-winter.ico", sizes=[(16, 16), (32, 32), (48, 48)])
big = Image.new("RGB", (180, 180), "#14111f")
big.paste(im.resize((176, 176), 0), (2, 2))
big.save(PUB / "apple-touch-icon-winter.png", optimize=True)
