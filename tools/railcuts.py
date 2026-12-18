# Full-resolution transparent cut-outs for the rail scene (content/railcut/<id>.png), from each item's original photo.
import sys, os, re, json, base64
from playwright.sync_api import sync_playwright
IDS = [int(x) for x in sys.argv[1:]]
plan = json.load(open("content/plan2.json"))
os.makedirs("content/railcut", exist_ok=True)
def src(i):
    k = f"{i}-1"; v = plan[k]
    if "old" in v: return f"content/prep/{v['old']}.jpg"
    return f"content/prep2/{k}.jpg"
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="C:/Program Files/Google/Chrome/Application/chrome.exe", headless=True, args=["--mute-audio"])
    pg = b.new_page()
    pg.route(re.compile(r"supabase\.(co|in)"), lambda r: r.abort())
    pg.on("pageerror", lambda e: print("pageerror:", str(e)[:300], flush=True))
    pg.goto("http://127.0.0.1:8793/tools/railcuts.html")
    pg.wait_for_function("window.ok")
    for i in IDS:
        r = pg.evaluate("u => run(u)", "../" + src(i))
        open(f"content/railcut/{i}.png", "wb").write(base64.b64decode(r["data"].split(",")[1]))
        print(i, src(i), r["w"], r["h"], r["ms"], "ms", flush=True)
    b.close()
