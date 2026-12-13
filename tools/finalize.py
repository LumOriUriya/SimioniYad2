# Photos + data.js catalog + supabase/seed-items.sql, all from tools/catalog.py.
# A cleaned photo (content/clean2) is used only where the cutout kept the item intact (checked by eye);
# everywhere else the shop's own photo is used as is (4:5 crop). Selfie tiles: cropped below the chin.
import sys, json, os
sys.path.insert(0, "tools")
from catalog import ITEMS
from PIL import Image, ImageFilter
# Full-size sources (content/prep, from content/orig). RAW = keys where the cutout faded the item: the shop's photo is used as is.
RAW = set(open("tools/raw-keys.txt").read().split()) if os.path.exists("tools/raw-keys.txt") else set()

def raw(k):
    im = Image.open(f"content/prep/{k}.jpg").convert("RGB")
    w = min(im.width, round(im.height * 0.8)); h = min(im.height, round(w / 0.8))
    x = (im.width - w) // 2; y = (im.height - h) // 2
    return im.crop((x, y, x + w, y + h))

for it in ITEMS:
    n = len(it["tiles"]) if "tiles" in it else len(it["imgs"])
    it["imgs"] = []
    for i in range(1, n + 1):
        k = f"{it['id']}-{i}"; dst = f"img/products/{k}.webp"
        (raw(k) if k in RAW else Image.open(f"content/clean3/{k}.webp")).save(dst, "WEBP", quality=88)
        it["imgs"].append(k)

js = lambda v: json.dumps(v, ensure_ascii=False)
prods = []
for k, it in enumerate(sorted(ITEMS, key=lambda i: bool(i.get("face"))), 1):
    prods.append("  { id: %d, sort: %d, category: %s, brand: %s, name: %s,\n    size: %s, condition: %s, price: %s, status: \"available\",\n    desc: %s,\n    images: %s },"
      % (it["id"], k, js(it["cat"]), js(it["brand"]), js(it["en"][0]), js(it["size"]), js(it["cond"]),
         "null" if it["price"] is None else it["price"], js(it["en"][1]), js([f"img/products/{i}.webp?v=2" for i in it["imgs"]])))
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
    imgs = "array[" + ",".join(q(f"https://lumoriuriya.github.io/SimioniYad2/img/products/{i}.webp?v=2") for i in it["imgs"]) + "]::text[]"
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
