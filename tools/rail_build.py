# Rail scene pieces: img/rail/<id>.webp (full resolution, transparent, for the close-up) and <id>-s.webp (760 px tall,
# for the rail), plus rail.js. Source: content/railcut/<id>.png from tools/railcuts.py (bgremove.js on the original photos).
# Items with a cut-off edge, a backdrop remnant or no name stay out of the scene (grid only): 13, 21, 27, 28, 32, 47, phone shots.
import json, os
import numpy as np
from PIL import Image
# id: (zone, mode, height as a share of the stage height)
P = {1: ("rail", "hang", .52), 3: ("rail", "hang", .34), 4: ("rail", "hang", .46), 5: ("rail", "hang", .38), 6: ("rail", "hang", .50),
     7: ("rail", "hang", .42), 8: ("rail", "hang", .50), 9: ("rail", "hang", .44), 10: ("rail", "hang", .52), 11: ("rail", "hang", .40),
     12: ("rail", "hang", .42),
     14: ("shoes", "stand", .30), 16: ("shoes", "stand", .15), 17: ("shoes", "stand", .17), 18: ("shoes", "stand", .12), 19: ("shoes", "stand", .28),
     20: ("shoes", "stand", .14), 23: ("shoes", "stand", .15), 24: ("shoes", "stand", .15), 25: ("shoes", "stand", .11), 26: ("shoes", "stand", .12),
     29: ("bags", "hang", .26), 30: ("bags", "hang", .26), 33: ("bags", "stand", .22),
     2: ("jewelry", "hang", .24)}
for f in os.listdir("img/rail"): os.remove("img/rail/" + f)
out = []
for i, (zone, mode, h) in P.items():
    im = Image.open(f"content/railcut/{i}.png").convert("RGBA")
    a = np.asarray(im)[..., 3]
    rows = np.where(a.max(1) > 120)[0]; y0 = rows[0]
    top = a[y0:y0 + max(3, im.height // 60)]
    xs = np.where(top.max(0) > 120)[0]
    hook = float(xs.mean() / im.width) if len(xs) else .5     # where the hanger hook (or the handle) meets the rail
    im.save(f"img/rail/{i}.webp", "WEBP", quality=90, method=6)
    s = im.resize((round(im.width * 760 / im.height), 760), Image.LANCZOS) if im.height > 760 else im
    s.save(f"img/rail/{i}-s.webp", "WEBP", quality=88, method=6)
    out.append({"id": i, "zone": zone, "mode": mode, "h": h, "w": im.width, "hh": im.height, "hook": round(hook, 3), "sw": s.width, "sh": s.height})
open("rail.js", "w", encoding="utf-8", newline="\n").write(
    "// written by tools/rail_build.py: the pieces in the rail scene (clean full-resolution cut-outs), by zone.\n"
    "// w x hh = the full cut-out (img/rail/<id>.webp), sw x sh = the rail copy (<id>-s.webp); hook = where it meets the rail.\n"
    "window.RAIL = " + json.dumps(out, separators=(",", ":")).replace("},{", "},\n  {") + ";\n")
print(len(out))
