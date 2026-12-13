import os, json
from PIL import Image, ImageDraw
keys = list(json.load(open("content/prep/src.json")))
cols = 6; cw, ch = 2*160+6, 200 + 16
for part in range(0, len(keys), 24):
    chunk = keys[part:part+24]; rows = (len(chunk)+cols-1)//cols
    s = Image.new("RGB", (cols*cw, rows*ch), "white"); d = ImageDraw.Draw(s)
    for i, n in enumerate(chunk):
        x, y = (i % cols)*cw, (i//cols)*ch
        a = Image.open(f"content/prep/{n}.jpg").convert("RGB"); a.thumbnail((160, 200))
        b = Image.open(f"content/clean3/{n}.webp").convert("RGB"); b.thumbnail((160, 200))
        s.paste(a, (x, y+16)); s.paste(b, (x+163, y+16)); d.text((x+2, y+2), n, fill="red")
    s.save(f"C:/Users/uriya/AppData/Local/Temp/claude/s/311454120217/scratchpad/rev{part//24}.png")
