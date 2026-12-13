import re, json
from playwright.sync_api import sync_playwright
AXE = open("C:/Users/uriya/LumOU/kolbohome/node_modules/axe-core/axe.min.js", encoding="utf-8").read()
report = {}
with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome", headless=True)
    for name, vp in [("desktop", (1440, 900)), ("mobile", (390, 844))]:
        pg = b.new_page(viewport={"width": vp[0], "height": vp[1]})
        sup = []
        pg.route(re.compile(r"supabase\.(co|in)"), lambda r: (sup.append(r.request.url), r.abort()))
        errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
        r = {}
        for page in ["", "accessibility.html"]:
            pg.goto("http://localhost:8781/" + page); pg.wait_for_timeout(800)
            pg.add_script_tag(content=AXE)
            v = pg.evaluate("async () => (await axe.run()).violations.map(v => ({id: v.id, n: v.nodes.length, t: v.nodes[0].target}))")
            r[page or "index"] = v
            r[(page or "index") + "_hscroll"] = pg.evaluate("document.documentElement.scrollWidth > innerWidth")
            if not page:
                pg.screenshot(path=f"content/shot-{name}.png", full_page=True)
                pg.keyboard.press("Tab"); r["first_tab"] = pg.evaluate("document.activeElement.textContent.trim()")
                pg.focus(".card-link"); pg.keyboard.press("Enter"); pg.wait_for_timeout(400)
                r["dialog_open"] = pg.evaluate("document.getElementById('itemDlg').open")
                pg.screenshot(path=f"content/shot-{name}-item.png")
                pg.add_script_tag(content=AXE)
                r["dialog_axe"] = pg.evaluate("async () => (await axe.run(document.getElementById('itemDlg'))).violations.map(v => ({id: v.id, n: v.nodes.length}))")
                pg.keyboard.press("Escape"); pg.wait_for_timeout(200)
                r["focus_back"] = pg.evaluate("document.activeElement.className")
        pg.goto("http://localhost:8781/admin.html"); pg.wait_for_timeout(800)
        r["admin_login_visible"] = pg.evaluate("!document.getElementById('loginView').hidden")
        r["errors"] = errs; r["supabase_blocked"] = len(sup)
        report[name] = r
    b.close()
print(json.dumps(report, ensure_ascii=True, indent=1))
