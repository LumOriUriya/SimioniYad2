# The rail scene's wall: s2 without its four empty hanger clusters (and their shadows). Each cluster is covered with
# empty wall from the same height (same rail, same light band), feathered at the edges. Display only: s2.png is kept.
import numpy as np
from PIL import Image
SRC = "C:/Users/uriya/fb-reels/wa/sites/simioni/assets/s2.png"
im = np.asarray(Image.open(SRC).convert("RGB")).astype(np.float32)
# (x0, x1, source x0, left feather, right feather, y0, y1)
PATCH = [(760, 1010, 1180, 28, 28, 893, 1700), (1590, 1800, 2010, 28, 28, 893, 1700), (2320, 2560, 1990, 28, 28, 893, 1700),
         (2789, 2990, 3010, 6, 60, 893, 1700),
         (2766, 2806, 2716, 10, 10, 948, 1090)]   # the last hook end, under the bracket
out = im.copy()
for x0, x1, s0, fl, fr, y0, y1 in PATCH:
    w = x1 - x0
    a = np.ones(w, np.float32); a[:fl] = np.linspace(0, 1, fl); a[-fr:] = np.linspace(1, 0, fr)
    v = np.ones(y1 - y0, np.float32); v[-40:] = np.linspace(1, 0, 40)
    if y0 > 900: v[:12] = np.linspace(0, 1, 12)
    a = a[None, :, None] * v[:, None, None]
    out[y0:y1, x0:x1] = im[y0:y1, s0:s0 + w] * a + out[y0:y1, x0:x1] * (1 - a)
img = Image.fromarray(out.clip(0, 255).astype(np.uint8))
img.save("img/door/s2-wall.webp", "WEBP", quality=88, method=4)
img.resize((1920, 1080), Image.LANCZOS).save("img/door/s2-wall-1920.webp", "WEBP", quality=86, method=4)
img.crop((600, 860, 3150, 1600)).resize((1275, 370)).save("C:/Users/uriya/AppData/Local/Temp/claude/s/399004016464/scratchpad/simioni/hang4.jpg")
