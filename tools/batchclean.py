# Clean every full-size source in content/prep -> content/clean4/<id>-<n>.webp (headless, ormbg, Supabase blocked)
import base64, re, os, json
from playwright.sync_api import sync_playwright
keys = [k for k, v in json.load(open("content/plan2.json")).items() if "new" in v]
os.makedirs("content/clean4", exist_ok=True)
with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome", headless=True)
    pg = b.new_page()
    pg.route(re.compile(r"supabase\.(co|in)"), lambda r: r.abort())
    pg.on("pageerror", lambda e: print("pageerror:", str(e)[:300]))
    pg.goto("http://localhost:8781/tools/bgtest.html")
    pg.wait_for_function("window.ok")
    pg.evaluate("window.COMPOSE = {minW: 960}")
    for k in keys:
        if os.path.exists(f"content/clean4/{k}.webp"): continue
        r = pg.evaluate("u => run(u)", [f"../content/prep2/{k}.jpg"])[0]
        open(f"content/clean4/{k}.webp", "wb").write(base64.b64decode(r["data"].split(",")[1]))
        print(k, r["w"], r["h"], r["ms"], flush=True)
    b.close()
