# Чистка альфа-каналу після Codex (ореол, "майже непрозорі" пікселі) + обрізання по вмісту.
# python -I website/scripts/clean_alpha.py <in.png> <out.png> [макс. ширина або висота] [нижній поріг альфи, типово 32]
import sys

import numpy as np
from PIL import Image

low = float(sys.argv[4]) if len(sys.argv) > 4 else 32
a = np.asarray(Image.open(sys.argv[1]).convert("RGBA")).copy()
al = np.clip((a[..., 3].astype(np.float32) - low) * 255 / (240 - low), 0, 255)
a[..., 3] = al.round().astype(np.uint8)
a[a[..., 3] == 0, :3] = 0
im = Image.fromarray(a, "RGBA")
im = im.crop(im.getchannel("A").getbbox())
if len(sys.argv) > 3:
    m = int(sys.argv[3])
    im.thumbnail((m, m), Image.LANCZOS)
im.save(sys.argv[2], optimize=True)
print(sys.argv[2], im.size)
