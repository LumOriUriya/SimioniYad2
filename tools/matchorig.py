# Match each gallery tile (square center crop thumbnail) to its full-size original in content/orig.
import os, sys, json
import numpy as np
from PIL import Image, ImageOps
sys.path.insert(0, "tools")
from catalog import ITEMS
def vec(im):
    im = ImageOps.exif_transpose(im).convert("RGB"); w, h = im.size; s = min(w, h)
    im = im.crop(((w - s)//2, (h - s)//2, (w - s)//2 + s, (h - s)//2 + s)).resize((24, 24), Image.BILINEAR)
    a = np.asarray(im, float)
    a = a[2:-2, 2:-2]  # tiles were inset a few px
    return (a - a.mean()) / (a.std() + 1e-6)
O = sorted(f for f in os.listdir("content/orig") if f.endswith(".jpg"))
ov = {f: vec(Image.open("content/orig/" + f)) for f in O}
tiles = [t for it in ITEMS for t in it.get("tiles", [])]
res = {}
for t in tiles:
    tv = vec(Image.open(f"content/grid/tiles/{t}.png"))
    sc = sorted(((float((tv * v).mean()), f) for f, v in ov.items()), reverse=True)
    res[t] = {"best": sc[0][1], "score": round(sc[0][0], 3), "second": round(sc[1][0], 3)}
json.dump(res, open("content/match.json", "w"), indent=1)
used = [r["best"] for r in res.values()]
print("tiles", len(tiles), "unique originals", len(set(used)), "low", [(t, r["score"], r["second"]) for t, r in res.items() if r["score"] < 0.8 or r["score"] - r["second"] < 0.1])
print("unused", [f for f in O if f not in used])
