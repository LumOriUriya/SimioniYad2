# Clean every gallery tile used in tools/catalog.py (except selfie tiles) -> content/clean2/<tile>.webp
import sys, base64, re, os
sys.path.insert(0, "tools")
from catalog import ITEMS
from playwright.sync_api import sync_playwright
tiles = [t for it in ITEMS if not it.get("face") for t in it.get("tiles", [])]
os.makedirs("content/clean2", exist_ok=True)
with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome", headless=True)
    pg = b.new_page()
    pg.route(re.compile(r"supabase\.(co|in)"), lambda r: r.abort())
    pg.on("pageerror", lambda e: print("pageerror:", str(e)[:300]))
    pg.goto("http://localhost:8781/tools/bgtest.html")
    pg.wait_for_function("window.ok")
    pg.evaluate("window.COMPOSE = {minW: 640}")
    for t in tiles:
        r = pg.evaluate("u => run(u)", [f"../content/grid/tiles/{t}.png"])[0]
        open(f"content/clean2/{t}.webp", "wb").write(base64.b64decode(r["data"].split(",")[1]))
        print(t, r["w"], r["h"], r["ms"], flush=True)
    b.close()
