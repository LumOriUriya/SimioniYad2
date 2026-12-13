import re, json
from playwright.sync_api import sync_playwright
AXE = open("C:/Users/uriya/LumOU/kolbohome/node_modules/axe-core/axe.min.js", encoding="utf-8").read()
out = {}
with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome", headless=True)
    for name, vp in [("desktop", (1440, 900)), ("mobile", (390, 844)), ("w320", (320, 700))]:
        for lang in ["en", "he", "ru", "ar"]:
            pg = b.new_page(viewport={"width": vp[0], "height": vp[1]})
            pg.route(re.compile(r"supabase\.(co|in)"), lambda r: r.abort())
            errs = []; pg.on("pageerror", lambda e: errs.append(str(e)[:150]))
            r = {}
            for page in ["", "accessibility.html"]:
                pg.goto(f"http://localhost:8781/{page}?lang={lang}"); pg.wait_for_timeout(700)
                pg.add_script_tag(content=AXE)
                r[page or "index"] = pg.evaluate("async () => (await axe.run()).violations.map(v => v.id + ':' + v.nodes.length + ':' + v.nodes[0].target)")
                r[(page or "index") + "_hs"] = pg.evaluate("document.documentElement.scrollWidth > innerWidth")
                r[(page or "index") + "_empty"] = pg.evaluate("[...document.querySelectorAll('[data-t],[data-x]')].filter(e => !e.textContent.trim()).map(e => e.dataset.t || e.dataset.x)")
                if not page and name != "w320":
                    pg.screenshot(path=f"content/lang-{lang}-{name}.png", full_page=(name == "desktop"))
                    pg.focus(".card-link"); pg.keyboard.press("Enter"); pg.wait_for_timeout(300)
                    pg.add_script_tag(content=AXE)
                    r["dlg"] = pg.evaluate("async () => (await axe.run(document.getElementById('itemDlg'))).violations.map(v => v.id)")
                    if name == "desktop": pg.screenshot(path=f"content/lang-{lang}-item.png")
            r["dir"] = pg.evaluate("document.dir"); r["err"] = errs
            bad = {k: v for k, v in r.items() if v and k not in ("dir",)}
            out[f"{name}-{lang}"] = bad or "OK " + r["dir"]
            pg.close()
    b.close()
print(json.dumps(out, ensure_ascii=True, indent=0))
