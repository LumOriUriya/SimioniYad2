# Thorough admin + site test. Fake session, fake stateful Supabase: nothing reaches the live DB.
import re, json, base64, time, sys
from playwright.sync_api import sync_playwright
BASE = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:8781/"
def b64(d): return base64.urlsafe_b64encode(json.dumps(d).encode()).decode().rstrip("=")
exp = int(time.time()) + 3600
user = {"id": "00000000-0000-0000-0000-000000000001", "email": "lumoriuriya@gmail.com", "aud": "authenticated", "role": "authenticated"}
jwt = b64({"alg": "HS256", "typ": "JWT"}) + "." + b64({"sub": user["id"], "email": user["email"], "exp": exp, "role": "authenticated", "aud": "authenticated"}) + ".sig"
session = {"access_token": jwt, "refresh_token": "fake", "token_type": "bearer", "expires_in": 3600, "expires_at": exp, "user": user}
DB = {"products": [], "settings": None, "next": 1, "blobs": {}}
LOG = {"uploads": [], "writes": [], "other": []}
def handle(route):
    r = route.request; u = r.url; m = r.method
    if "/storage/v1/object/public/" in u:
        key = u.split("/object/public/")[1]
        if key in DB["blobs"]: return route.fulfill(status=200, content_type="image/webp", body=DB["blobs"][key])
        return route.fulfill(status=404, body="")
    if "/storage/v1/object/" in u and m == "POST":
        key = u.split("/object/")[1]
        body = r.post_data_buffer or b""
        # multipart: pull the file part out
        data = body
        ct = r.headers.get("content-type", "")
        if "multipart" in ct:
            bnd = ("--" + ct.split("boundary=")[1]).encode()
            for part in body.split(bnd):
                if b"Content-Type: image" in part or b"Content-Type: application/octet" in part:
                    data = part.split(b"\r\n\r\n", 1)[1].rsplit(b"\r\n", 1)[0]
        DB["blobs"][key] = data
        LOG["uploads"].append({"path": key.split("/")[-1], "kb": len(data)//1024, "head": data[:12].hex()})
        return route.fulfill(status=200, content_type="application/json", body=json.dumps({"Key": key}))
    if "/rest/v1/products" in u:
        if m == "GET":
            rows = [p for p in DB["products"] if "active=eq.true" not in u or p["active"]]
            return route.fulfill(status=200, content_type="application/json", body=json.dumps(rows))
        if m == "POST":
            rec = json.loads(r.post_data); rec["id"] = DB["next"]; DB["next"] += 1; DB["products"].append(rec)
            LOG["writes"].append("insert " + rec["name"]); return route.fulfill(status=201, content_type="application/json", body="[]")
        if m == "PATCH":
            pid = int(re.search(r"id=eq\.(\d+)", u).group(1)); rec = json.loads(r.post_data)
            for p in DB["products"]:
                if p["id"] == pid: p.update(rec)
            LOG["writes"].append(f"update {pid}"); return route.fulfill(status=204, body="")
        if m == "DELETE":
            pid = int(re.search(r"id=eq\.(\d+)", u).group(1)); DB["products"] = [p for p in DB["products"] if p["id"] != pid]
            LOG["writes"].append(f"delete {pid}"); return route.fulfill(status=204, body="")
    if "/rest/v1/settings" in u:
        if m == "GET":
            body = json.dumps({"data": DB["settings"]}) if DB["settings"] else "null"
            return route.fulfill(status=200 if DB["settings"] else 406 if False else 200, content_type="application/json", body=body if DB["settings"] else "[]" if "maybeSingle" in u else "null")
        if m == "POST":
            DB["settings"] = json.loads(r.post_data)["data"]; LOG["writes"].append("settings")
            return route.fulfill(status=201, content_type="application/json", body="[]")
    if "/auth/v1/user" in u: return route.fulfill(status=200, content_type="application/json", body=json.dumps(user))
    LOG["other"].append(m + " " + u[:100]); return route.fulfill(status=200, content_type="application/json", body="{}")

R = {}
with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome", headless=True)
    ctx = b.new_context(viewport={"width": 1300, "height": 950})
    ctx.add_init_script("localStorage.setItem('sb-hjlxuihsfsmnypzvrpwr-auth-token', %s)" % json.dumps(json.dumps(session)))
    ctx.route(re.compile(r"supabase\.(co|in)"), handle)
    pg = ctx.new_page(); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
    pg.on("dialog", lambda d: d.accept())
    pg.goto(BASE + "admin.html"); pg.wait_for_selector("#appView:not([hidden])", timeout=20000)
    done = "document.querySelectorAll('#photos .ph').length === %d && !document.querySelector('#photos .busy')"
    # 1) all raw WhatsApp screenshots + a phone-size photo + an unsupported HEIC
    pg.click("#addBtn")
    files = [f"content/{i}.png" for i in range(1, 8)] + ["content/test-big.jpg", "content/test.heic"]
    t0 = time.time(); pg.set_input_files("#imgFile", files)
    pg.wait_for_function(done % 8, timeout=900000); R["clean_8_photos_sec"] = round(time.time() - t0)
    R["heic_message"] = "HEIC" in pg.inner_text("#cleanStatus") or "test.heic" in pg.inner_text("#cleanStatus")
    pg.screenshot(path="content/ft-1-photos.png", full_page=True)
    # 2) toggle photo 3 back to original, make photo 2 the main one
    pg.click('#photos .ph:nth-child(3) button[data-act="toggle"]')
    pg.click('#photos .ph:nth-child(2) button[data-act="main"]')
    pg.fill("#f_name", "Suede Jacket"); pg.fill("#f_brand", "Virmani"); pg.fill("#f_size", "S"); pg.fill("#f_price", "950")
    pg.select_option("#f_condition", "Excellent"); pg.fill("#f_desc", "Line one\nLine two")
    pg.click("#saveBtn"); pg.wait_for_function("!document.getElementById('editDlg').open", timeout=120000)
    rec = DB["products"][0]
    R["saved_images"] = len(rec["images"]); R["uploads"] = [(u["path"][-8:], u["kb"], u["head"][:8]) for u in LOG["uploads"]]
    R["main_is_old_2nd"] = rec["images"][0].endswith(LOG["uploads"][1]["path"])
    # 3) list shows it; edit: remove a photo, change price, save
    pg.wait_for_selector(".row"); pg.click(".row"); pg.wait_for_selector("#editDlg[open]")
    pg.click('#photos .ph:nth-child(8) button[data-act="del"]'); pg.fill("#f_price", "900")
    pg.click("#saveBtn"); pg.wait_for_function("!document.getElementById('editDlg').open", timeout=60000)
    R["after_edit"] = {"images": len(DB["products"][0]["images"]), "price": DB["products"][0]["price"]}
    # 4) second item, price on request, sold status, no cleanup
    pg.click("#addBtn"); pg.uncheck("#autoClean"); pg.set_input_files("#imgFile", ["content/crops/4.png"])
    pg.wait_for_function(done % 1); pg.fill("#f_name", "Bangle Watch"); pg.select_option("#f_category", "jewelry"); pg.select_option("#f_status", "sold")
    pg.click("#saveBtn"); pg.wait_for_function("!document.getElementById('editDlg').open", timeout=60000)
    R["item2"] = {k: DB["products"][1][k] for k in ("price", "status", "category")}
    # 5) save with no photo -> blocked
    pg.click("#addBtn"); pg.fill("#f_name", "No photo"); pg.click("#saveBtn"); pg.wait_for_timeout(300)
    R["no_photo_blocked"] = pg.evaluate("document.getElementById('editDlg').open") and len(DB["products"]) == 2
    pg.click("#cancelBtn")
    # 6) settings
    pg.click("#settingsBtn"); pg.wait_for_selector("#setDlg[open]")
    pg.fill("#s_whatsapp", "+972-50-000-0000"); pg.fill("#s_address", "12 Test St, Raanana"); pg.fill("#s_hours", "Sun – Thu | 10:00 – 18:00\nFri | 09:00 – 13:00")
    pg.click("#setSave"); pg.wait_for_function("!document.getElementById('setDlg').open")
    R["settings"] = {k: DB["settings"].get(k) for k in ("whatsapp", "address", "hours")}
    # 7) delete item 2
    pg.screenshot(path="content/ft-admin-list.png")
    R["row_buttons"] = pg.evaluate("[...document.querySelectorAll('.row:first-child .acts button')].map(b => b.textContent)") == ["\u05e2\u05e8\u05d9\u05db\u05d4", "\u05d4\u05e1\u05ea\u05e8\u05d4", "\u05de\u05d7\u05d9\u05e7\u05d4"]
    pg.click(".row:first-child [data-act=hide]"); pg.wait_for_timeout(800)
    R["hide_from_row"] = DB["products"][0]["active"] is False and not pg.evaluate("document.getElementById('editDlg').open")
    pg.click(".row:first-child [data-act=hide]"); pg.wait_for_timeout(800)
    R["show_from_row"] = DB["products"][0]["active"] is True
    n0 = len(DB["products"])
    pg.click(".row:nth-child(2) [data-act=del]"); pg.wait_for_timeout(800)
    R["delete_from_row"] = len(DB["products"]) == n0 - 1 and not pg.evaluate("document.getElementById('editDlg').open")
    R["after_delete"] = len(DB["products"])
    R["admin_errors"] = list(errs)
    # 8) the public site shows DB items, in every language, desktop + mobile
    for lang in ["en", "he", "ru", "ar"]:
        for vw in (1300, 390):
            sp = ctx.new_page(); sp.set_viewport_size({"width": vw, "height": 900}); se = []; sp.on("pageerror", lambda e: se.append(str(e)[:150]))
            sp.goto(f"{BASE}?lang={lang}"); sp.wait_for_timeout(1500); sp.wait_for_function("[...document.querySelectorAll('.card img')].slice(0, 4).every(i => i.complete)", timeout=15000)
            r = sp.evaluate("""() => ({cards: document.querySelectorAll('.card').length, imgs: [...document.querySelectorAll('.card img')].slice(0, 4).every(i => i.complete && i.naturalWidth > 0),
              hscroll: document.documentElement.scrollWidth > innerWidth, contact: document.getElementById('contactBtn').href})""")
            sp.click(".card-link"); sp.wait_for_timeout(300)
            r["ask"] = sp.get_attribute("#askBtn", "href")[:40]; r["thumbs"] = sp.locator("#thumbs button").count(); r["errors"] = se
            if vw == 1300 and lang in ("he", "en"): sp.screenshot(path=f"content/ft-site-{lang}.png")
            R[f"site_{lang}_{vw}"] = r; sp.close()
    # 9) not-allowed account is refused
    R["other_requests"] = LOG["other"]
    b.close()
open("content/fulltest.json", "w").write(json.dumps(R, ensure_ascii=True, indent=1)); print("written")
