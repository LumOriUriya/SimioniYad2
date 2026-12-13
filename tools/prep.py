# Build content/prep/<id>-<n>.jpg from the full-size originals (content/orig), faces cropped off.
import os, sys, json
from PIL import Image, ImageOps
sys.path.insert(0, "tools")
from catalog import ITEMS
M = json.load(open("content/match.json"))
FIXED = {1: ["0014", "0015", "0016"], 2: ["0017", "0018"], 3: ["0027"]}
TOP = {"0031": .26, "0032": .32, "0033": .37, "0034": .27, "0035": .26, "0026": .24, "0027": .07}  # fraction cut off the top
os.makedirs("content/prep", exist_ok=True)
src = {}
for it in ITEMS:
    files = [f"IMG-20261213-WA{n}.jpg" for n in FIXED[it["id"]]] if it["id"] in FIXED else [M[t]["best"] for t in it["tiles"]]
    for n, f in enumerate(files, 1):
        im = ImageOps.exif_transpose(Image.open("content/orig/" + f)).convert("RGB")
        top = TOP.get(f[-8:-4], 0)
        if top: im = im.crop((0, round(im.height * top), im.width, im.height))
        im.save(f"content/prep/{it['id']}-{n}.jpg", quality=95)
        src[f"{it['id']}-{n}"] = f
json.dump(src, open("content/prep/src.json", "w"), indent=1)
print(len(src))
