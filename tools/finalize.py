# Photos + data.js catalog + supabase/seed-items.sql, all from tools/catalog.py.
# A cleaned photo (content/clean2) is used only where the cutout kept the item intact (checked by eye);
# everywhere else the shop's own photo is used as is (4:5 crop). Selfie tiles: cropped below the chin.
import sys, json, os
sys.path.insert(0, "tools")
from catalog import ITEMS
from PIL import Image, ImageFilter
CLEAN = set("g9_2 g9_5 g9_6 g10_1 g10_5 g11_1 g11_2 g11_3 g11_5 g12_2 g12_3 g12_4 g12_5 g12_6 g14_3 g14_4 g14_5 g14_6 g15_1 g15_3 g16_1 g16_3 g16_4 g16_5 g17_1 g17_2 g17_3 g17_4 g17_6 g18_2 g18_3 g20_5 g20_6".split())
FACE_TOP = {"g18_5": 22, "g18_6": 18, "g19_1": 26, "g19_2": 72, "g19_3": 38}

def raw(t):
    im = Image.open(f"content/grid/tiles/{t}.png").convert("RGB")
    top = FACE_TOP.get(t, 0)
    im = im.crop((0, top, im.width, im.height))
    w = min(im.width, round(im.height * 0.8)); h = min(im.height, round(w / 0.8))
    x = (im.width - w) // 2; y = (im.height - h) // 2 if not top else 0
    im = im.crop((x, y, x + w, y + h)).resize((640, 800), Image.LANCZOS)
    return im.filter(ImageFilter.UnsharpMask(1.2, 60, 2))

for it in ITEMS:
    if "tiles" not in it: continue
    it["imgs"] = []
    for n, t in enumerate(it["tiles"], 1):
        dst = f"img/products/{it['id']}-{n}.webp"
        if t in CLEAN: Image.open(f"content/clean2/{t}.webp").save(dst, "WEBP", quality=90)
        else: raw(t).save(dst, "WEBP", quality=90)
        it["imgs"].append(f"{it['id']}-{n}")

js = lambda v: json.dumps(v, ensure_ascii=False)
prods = []
for k, it in enumerate(sorted(ITEMS, key=lambda i: bool(i.get("face"))), 1):
    prods.append("  { id: %d, sort: %d, category: %s, brand: %s, name: %s,\n    size: %s, condition: %s, price: %s, status: \"available\",\n    desc: %s,\n    images: %s },"
      % (it["id"], k, js(it["cat"]), js(it["brand"]), js(it["en"][0]), js(it["size"]), js(it["cond"]),
         "null" if it["price"] is None else it["price"], js(it["en"][1]), js([f"img/products/{i}.webp" for i in it["imgs"]])))
tr = []
for L in ("he", "ru", "ar"):
    tr.append(f"  {L}: {{\n" + "\n".join(f"    {it['id']}: {js(list(it[L]))}," for it in ITEMS) + "\n  },")
src = open("data.js", encoding="utf-8").read()
head = src[:src.index("window.PRODUCTS = [")]
head = head.replace('bags: "Bags & Shoes",', 'bags: "Bags",\n  shoes: "Shoes",') if "shoes:" not in head else head
mid = src[src.index("];", src.index("window.PRODUCTS = [")) + 2: src.index("window.PRODUCT_TR = {")]
open("data.js", "w", encoding="utf-8", newline="\n").write(
    head + "window.PRODUCTS = [\n" + "\n".join(prods) + "\n];" + mid + "window.PRODUCT_TR = {\n" + "\n".join(tr) + "\n};\n")

# SQL: idempotent by name; images point at the site's own files.
q = lambda s: "$q$" + s + "$q$"
rows = []
for k, it in enumerate(sorted(ITEMS, key=lambda i: bool(i.get("face"))), 1):
    imgs = "array[" + ",".join(q(f"https://lumoriuriya.github.io/SimioniYad2/img/products/{i}.webp") for i in it["imgs"]) + "]::text[]"
    rows.append("(" + ", ".join([q(it["en"][0]), q(it["brand"]), q(it["cat"]), q(it["size"]), q(it["cond"]),
        "null" if it["price"] is None else str(it["price"]), q(it["en"][1]), imgs, str(k),
        q(it["he"][0]), q(it["ru"][0]), q(it["ar"][0]), q(it["he"][1]), q(it["ru"][1]), q(it["ar"][1])]) + ")")
sql = f"""-- SIMIONI: the full catalog from the shop's WhatsApp chat ({len(ITEMS)} items). Safe to run twice.
alter table simioni_yad2.products drop constraint if exists products_category_check;
alter table simioni_yad2.products add constraint products_category_check
  check (category in ('jackets','pants','tops','dresses','bags','shoes','jewelry'));
alter table simioni_yad2.products
  add column if not exists name_he text, add column if not exists name_ru text, add column if not exists name_ar text,
  add column if not exists desc_he text, add column if not exists desc_ru text, add column if not exists desc_ar text;

insert into simioni_yad2.products (name, brand, category, size, condition, price, "desc", images, sort,
  name_he, name_ru, name_ar, desc_he, desc_ru, desc_ar)
select v.* from (values
{(','+chr(10)).join(rows)}
) as v(name, brand, category, size, condition, price, "desc", images, sort, name_he, name_ru, name_ar, desc_he, desc_ru, desc_ar)
where not exists (select 1 from simioni_yad2.products p where p.name = v.name and coalesce(p.brand,'') = v.brand);

notify pgrst, 'reload schema';
"""
open("supabase/seed-items.sql", "w", encoding="utf-8", newline="\n").write(sql)
print(len(ITEMS), "items", sum(len(i["imgs"]) for i in ITEMS), "photos")
