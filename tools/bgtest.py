import sys, base64, json, re
from playwright.sync_api import sync_playwright
names = sys.argv[1:]
with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome", headless=True)
    pg = b.new_page()
    pg.route(re.compile(r"supabase\.(co|in)"), lambda r: r.abort())
    pg.on("console", lambda m: print("console:", m.text.encode("ascii","replace").decode()))
    pg.on("pageerror", lambda e: print("pageerror:", str(e)[:300]))
    pg.goto("http://localhost:8781/tools/bgtest.html")
    pg.wait_for_function("window.ok")
    res = pg.evaluate("u => run(u)", ["../content/crops/" + n for n in names])
    for r in res:
        n = r["u"].split("/")[-1].replace(".png", "")
        open(f"content/clean/{n}.webp", "wb").write(base64.b64decode(r["data"].split(",")[1]))
        print(n, r["w"], r["h"], r["ms"], "ms")
    b.close()
