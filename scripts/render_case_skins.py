# Скіни кейсів для вікі: 3D-дані для переглядача (src/scripts/gun3d.ts) і плоскі картинки. Для збірки сайту не потрібен.
# Запуск (потрібен Pillow): python scripts/render_case_skins.py <корінь репозиторію гри>
# Новий кейс: додати його в баланс гри, запустити цей скрипт і `npm run sync:wiki`, потім написати статтю
# src/content/wiki/cases/<id>.md (і переклади) з `kind: case`, `ref: <id>`.
# На сайт ідуть лише рідкості зі списку SHOWN: інших скінів тут не має бути взагалі.
import json
import sys
from pathlib import Path

from PIL import Image

from render_event_skins import compact  # той самий формат, що й у вітрині новорічних скінів

SHOWN = ("common", "rare", "epic")
ROOT = Path(__file__).resolve().parents[1]
GAME = Path(sys.argv[1]).resolve()
PACK = GAME / "resourcepack" / "assets" / "skydungeons"
FLAT = GAME / "tools" / "ui-proto" / "game" / "assets"
SIZE = 128  # сторона текстури скіна; uv моделі йдуть у частках 16


def read(path):
    return json.loads(path.read_text(encoding="utf-8"))


def boxes(model):
    out = []
    for e in model["elements"]:
        assert all(f["texture"] == "#s" and "rotation" not in f for f in e["faces"].values()), "модель бере ще щось, крім текстури скіна"
        o = {"f": e["from"], "t": e["to"], "uv": {n: [v * SIZE / 16 for v in f["uv"]] for n, f in e["faces"].items()}}
        r = e.get("rotation")
        if r and r.get("angle"):
            o["r"] = [r["axis"], r["angle"], r["origin"]]
        out.append(o)
    return out


def flat_copy(src, dst):
    # Рідний піксельний розмір: збільшує вже CSS (image-rendering: pixelated).
    Image.open(src).convert("RGBA").save(dst, optimize=True)


def main():
    balance = GAME / "plugin" / "src" / "main" / "resources" / "balance"
    skins = read(balance / "skins.json")["skins"]
    for case in read(balance / "cases.json")["cases"]:
        cid = case["id"]
        data3d, flat = ROOT / "public" / "cases" / cid, ROOT / "src" / "assets" / "cases" / cid
        data3d.mkdir(parents=True, exist_ok=True)
        flat.mkdir(parents=True, exist_ok=True)
        flat_copy(FLAT / f"case_{cid}" / "case_big.png", flat / "case.png")
        for skin in (s for s in skins if s["set"] == cid and s["rarity"] in SHOWN):
            sid, gun = skin["id"], skin["weapon"]
            els = boxes(read(PACK / "models" / "item" / "skin" / sid / f"{gun}.json"))
            tex = Image.open(PACK / "textures" / "item" / "skin" / sid / f"{gun}.png").convert("RGBA")
            assert tex.size == (SIZE, SIZE), (sid, tex.size)
            tex.save(data3d / f"{gun}_{sid}.webp", lossless=True, quality=100, method=6)
            (data3d / f"{gun}.json").write_text(json.dumps({"s": compact(els), "d": []}, separators=(",", ":")), encoding="utf-8")
            flat_copy(FLAT / f"case_{cid}" / f"{sid}_2x.png", flat / f"{sid}.png")
            print(cid, gun, sid, len(els))


if __name__ == "__main__":
    main()
