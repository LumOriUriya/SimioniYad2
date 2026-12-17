# Corridor images (img/depth/<id>.webp, 720px) from each item's first cut-out photo (the shop's backdrop at
# the corners), and depth/pieces.js listing the items that have one. Items without a cut-out stay out of the
# corridor, since their backdrop would break the blend. Run after the catalog changes.
import re, os
from PIL import Image
src = open('data.js', encoding='utf-8').read()
items = re.findall(r'\{ id: (\d+),.*?status: "(\w+)".*?images: \[([^\]]*)\]', src, re.S)
def cut(im):
    w, h = im.size
    return all(abs(p[0]-241) < 6 and abs(p[1]-237) < 6 and abs(p[2]-231) < 7
               for p in (im.getpixel(xy) for xy in [(3, 3), (w-4, 3), (3, h-4), (w-4, h-4), (w//2, 3)]))
ids = []
for f in os.listdir('img/depth'): os.remove('img/depth/' + f)
for i, st, imgs in items:
    if st == 'sold': continue
    for f in [x.split('?')[0] for x in re.findall(r'"([^"]+)"', imgs)]:
        im = Image.open(f).convert('RGB')
        if cut(im):
            im.resize((720, round(im.height * 720 / im.width)), Image.LANCZOS).save(f'img/depth/{i}.webp', 'WEBP', quality=80)
            ids.append(int(i)); break
open('depth/pieces.js', 'w', encoding='utf-8').write('// written by tools/depth_images.py: items with a cut-out photo, in catalog order\nwindow.DEPTH_IDS = ' + str(ids) + ';\n')
print(len(ids), 'items')
