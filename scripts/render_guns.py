# Рендер 3D-моделей стволів гри в прозорі PNG для сайту. Для збірки сайту не потрібен.
# python -I website/scripts/render_guns.py <корінь репозиторію гри> <вихідна тека> [тека з моделями]
# Тека з моделями (типово website/art/guns-models): new_<id>.json + atlas_new.png.
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image

root, out = Path(sys.argv[1]).resolve(), Path(sys.argv[2]).resolve()
src = Path(sys.argv[3]).resolve() if len(sys.argv) > 3 else Path(__file__).resolve().parents[1] / "art" / "guns-models"
out.mkdir(parents=True, exist_ok=True)
sys.path.insert(0, str(root / "tools" / "assets"))
import render3d as r3  # noqa: E402

pack = r3.Pack()
pack._tex["skydungeons:item/gun/atlas"] = np.array(Image.open(src / "atlas_new.png").convert("RGBA"))
W, H = 1800, 1100
ids = "uzi mp5 vector p90 glock17 beretta_m9 revolver deagle ak47 m4a1 scar_h remington870 spas12 aa12 rpg7 m32 minigun".split()
for wid in ids:
    mid = f"site:new_{wid}"
    model = json.loads((src / f"new_{wid}.json").read_text(encoding="utf-8"))
    pack._models[mid] = model
    # Ракурс як у GUI гри; 1/_fit повертає спільний масштаб для всіх стволів.
    disp = {"rotation": [18, 34, 0], "translation": [0, 0, 0], "scale": [1.0 / model["_fit"]] * 3}
    faces = r3.transform_faces(r3.model_faces(pack, mid), disp, False)
    cam = r3.Camera(eye=np.array([0.0, 0.0, 3.0]), ortho_scale=26 * 16.0)
    k = np.asarray(r3.render(faces, cam, W, H, bg=(0, 0, 0), ss=2)).astype(np.float32)
    w = np.asarray(r3.render(faces, cam, W, H, bg=(255, 255, 255), ss=2)).astype(np.float32)
    a = np.clip(1 - (w - k).mean(axis=2) / 255, 0, 1)
    rgb = np.clip(k / np.maximum(a, 1e-3)[..., None], 0, 255)
    im = Image.fromarray(np.dstack([rgb, a * 255]).round().astype(np.uint8), "RGBA")
    box = im.getchannel("A").getbbox()
    if box[0] == 0 or box[1] == 0 or box[2] == W or box[3] == H:
        sys.exit(f"{wid}: ствол не вмістився в кадр {W}x{H}, {box}")
    im = im.crop(box)
    im.save(out / f"{wid}.png")
    print(wid, im.size)
