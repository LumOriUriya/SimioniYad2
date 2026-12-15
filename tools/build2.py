# Step 1 (prep): sources for every photo of catalog2. Reused photos keep their earlier cleaned/raw result.
import os, sys, json
from PIL import Image, ImageOps
sys.path.insert(0, "tools")
from catalog2 import ITEMS
D = "img/WhatsApp products"
G = json.load(open("content/groups.json", encoding="utf-8"))
reuse = json.load(open("content/reuse.json"))
os.makedirs("content/prep2", exist_ok=True)
plan = {}
for it in ITEMS:
    gs = it["g"] if isinstance(it["g"], tuple) else (it["g"],)
    refs = [(g, j + 1, f) for g in gs for j, f in enumerate(G[g][1])]
    it["keys"] = []
    for n, (g, j, f) in enumerate(refs, 1):
        k = f"{it['id']}-{n}"; it["keys"].append(k)
        old = reuse.get(f"G{g}.{j}")
        if old: plan[k] = {"old": old}
        else:
            ImageOps.exif_transpose(Image.open(f"{D}/{f}")).convert("RGB").save(f"content/prep2/{k}.jpg", quality=95)
            plan[k] = {"new": f}
json.dump(plan, open("content/plan2.json", "w"), indent=1)
print(len(ITEMS), "items", len(plan), "photos", sum("new" in v for v in plan.values()), "new")
