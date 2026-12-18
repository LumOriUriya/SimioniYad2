# Door film (hero): k1.mp4 (1920x1080, 121 frames) -> sprite atlases, never hundreds of single files (Pages 503s).
#  desktop: img/door/d<N>.webp, 8 frames each, 2 cols x 4 rows of 1920x1080 (native, no upscale)
#  phone:   img/door/m<N>.webp, 12 frames each, 6 cols x 2 rows of 720x1080 crops (x 770..1490, the door at ~62%)
# Stills: s1/s2 at 3840 (hold frames) + phone crops at native pixels. cv2 reads, PIL writes (no ffmpeg here).
import cv2, json, os, sys
from PIL import Image, ImageFilter
SRC = "C:/Users/uriya/fb-reels/wa/sites/simioni/assets/"
OUT = "img/door/"
for f in os.listdir(OUT): os.remove(OUT + f)
cap = cv2.VideoCapture(SRC + "k1.mp4"); frames = []
while True:
    ok, fr = cap.read()
    if not ok: break
    frames.append(Image.fromarray(cv2.cvtColor(fr, cv2.COLOR_BGR2RGB)))
N = len(frames); W, H = frames[0].size
sharp = lambda im, r=1.0, p=60: im.filter(ImageFilter.UnsharpMask(radius=r, percent=p, threshold=2))
MX, MW = 770, 720
def pack(prefix, per, cols, crop, q):
    files = []
    for a in range(0, N, per):
        group = frames[a:a + per]
        tw, th = (crop[2] - crop[0], crop[3] - crop[1]) if crop else (W, H)
        rows = (len(group) + cols - 1) // cols
        at = Image.new("RGB", (tw * cols, th * rows))
        for j, fr in enumerate(group):
            t = fr.crop(crop) if crop else fr
            at.paste(sharp(t), ((j % cols) * tw, (j // cols) * th))
        name = f"{prefix}{a // per}.webp"; at.save(OUT + name, "WEBP", quality=q, method=6); files.append(name)
    return files
d = pack("d", 8, 2, None, 84)
m = pack("m", 12, 6, (MX, 0, MX + MW, H), 84)
for s in ("s1", "s2"):
    im = Image.open(SRC + s + ".png").convert("RGB")
    im.save(OUT + s + ".webp", "WEBP", quality=88, method=6)                     # 3840x2160
    k = im.width / W; x0 = round(MX * k); im.crop((x0, 0, x0 + round(MW * k), im.height)).save(OUT + s + "-m.webp", "WEBP", quality=88, method=6)  # 1440x2160
    im.resize((1920, 1080), Image.LANCZOS).save(OUT + s + "-1920.webp", "WEBP", quality=86, method=6)
json.dump({"n": N, "w": W, "h": H, "d": {"per": 8, "cols": 2, "files": len(d)}, "m": {"per": 12, "cols": 6, "files": len(m), "x": MX, "cw": MW}},
          open(OUT + "door.json", "w"))
print(N, W, H, len(d), len(m))
