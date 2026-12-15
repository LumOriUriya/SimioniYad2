# Step 2: img/products (emptied first), data.js and supabase/seed-items.sql from catalog2 + plan2.
import os, sys, json, glob
from PIL import Image
sys.path.insert(0, "tools")
from catalog2 import ITEMS
V = "?v=3"
plan = json.load(open("content/plan2.json"))
RAW_OLD = set(open("tools/raw-keys.txt").read().split())
RAW_NEW = set(open("tools/raw-keys2.txt").read().split()) if os.path.exists("tools/raw-keys2.txt") else set()
def crop45(path):
    im = Image.open(path).convert("RGB")
    w = min(im.width, round(im.height * 0.8)); h = min(im.height, round(w / 0.8))
    x = (im.width - w) // 2; y = (im.height - h) // 2
    return im.crop((x, y, x + w, y + h))
for f in glob.glob("img/products/*.webp"): os.remove(f)
for k, v in plan.items():
    if "old" in v: im = crop45(f"content/prep/{v['old']}.jpg") if v["old"] in RAW_OLD else Image.open(f"content/clean3/{v['old']}.webp")
    else: im = crop45(f"content/prep2/{k}.jpg") if k in RAW_NEW else Image.open(f"content/clean4/{k}.webp")
    im.save(f"img/products/{k}.webp", "WEBP", quality=88)
for it in ITEMS:
    gs = it["g"] if isinstance(it["g"], tuple) else (it["g"],)
    it["keys"] = [k for k in plan if k.split("-")[0] == str(it["id"])]
    it["keys"].sort(key=lambda k: int(k.split("-")[1]))

js = lambda v: json.dumps(v, ensure_ascii=False)
prods = ["  { id: %d, sort: %d, category: %s, brand: \"\", name: %s,\n    size: %s, condition: %s, price: %s, status: \"available\",\n    desc: %s,\n    images: %s },"
  % (it["id"], it["id"], js(it["cat"]), js(it["en"][0]), js(it["size"]), js(it["cond"]), "null" if it["price"] is None else it["price"],
     js(it["en"][1]), js([f"img/products/{k}.webp{V}" for k in it["keys"]])) for it in ITEMS]
tr = [f"  {L}: {{\n" + "\n".join(f"    {it['id']}: {js(list(it[L]))}," for it in ITEMS) + "\n  }," for L in ("he", "ru", "ar")]
src = open("data.js", encoding="utf-8").read()
a = src.index("window.PRODUCTS = ["); b = src.index("];", a) + 2; c = src.index("window.PRODUCT_TR = {")
open("data.js", "w", encoding="utf-8", newline="\n").write(src[:a] + "window.PRODUCTS = [\n" + "\n".join(prods) + "\n];" + src[b:c] + "window.PRODUCT_TR = {\n" + "\n".join(tr) + "\n};\n")

q = lambda s: "$q$" + s + "$q$"
rows = []
for it in ITEMS:
    imgs = "array[" + ",".join(q(f"https://lumoriuriya.github.io/SimioniYad2/img/products/{k}.webp{V}") for k in it["keys"]) + "]::text[]"
    rows.append("(" + ", ".join([q(it["en"][0]), q(""), q(it["cat"]), q(it["size"]), q(it["cond"]),
        "null::integer" if it["price"] is None else str(it["price"]), q(it["en"][1]), imgs, str(it["id"]),
        q(it["he"][0]), q(it["ru"][0]), q(it["ar"][0]), q(it["he"][1]), q(it["ru"][1]), q(it["ar"][1])]) + ")")
sql = f"""-- SIMIONI: replace the catalog with the shop's named photos ({len(ITEMS)} items). Items added by hand in the admin
-- (photos in storage) are kept; rows from the earlier seed (photos under /img/products/) are replaced.
alter table simioni_yad2.products drop constraint if exists products_category_check;
alter table simioni_yad2.products add constraint products_category_check
  check (category in ('jackets','pants','tops','dresses','bags','shoes','jewelry'));
alter table simioni_yad2.products
  add column if not exists name_he text, add column if not exists name_ru text, add column if not exists name_ar text,
  add column if not exists desc_he text, add column if not exists desc_ru text, add column if not exists desc_ar text;

begin;
delete from simioni_yad2.products where images[1] like '%/SimioniYad2/img/products/%';
insert into simioni_yad2.products (name, brand, category, size, condition, price, "desc", images, sort,
  name_he, name_ru, name_ar, desc_he, desc_ru, desc_ar)
values
{(','+chr(10)).join(rows)};
commit;

notify pgrst, 'reload schema';
"""
open("supabase/seed-items.sql", "w", encoding="utf-8", newline="\n").write(sql)
print(len(ITEMS), "items", len(plan), "photos")
