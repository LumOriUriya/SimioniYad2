# End-to-end admin test with a fake session and a fake Supabase: nothing reaches the live DB.
import re, json, base64, time
from playwright.sync_api import sync_playwright
def b64(d): return base64.urlsafe_b64encode(json.dumps(d).encode()).decode().rstrip("=")
exp = int(time.time()) + 3600
user = {"id": "00000000-0000-0000-0000-000000000001", "email": "lumoriuriya@gmail.com", "aud": "authenticated", "role": "authenticated"}
jwt = b64({"alg": "HS256", "typ": "JWT"}) + "." + b64({"sub": user["id"], "email": user["email"], "exp": exp, "role": "authenticated", "aud": "authenticated"}) + ".sig"
session = {"access_token": jwt, "refresh_token": "fake", "token_type": "bearer", "expires_in": 3600, "expires_at": exp, "user": user}
log = {"uploads": [], "inserts": [], "other": []}
def handle(route):
    r = route.request; u = r.url
    if "/storage/v1/object/" in u and r.method == "POST":
        log["uploads"].append({"type": r.headers.get("content-type"), "bytes": len(r.post_data_buffer or b""), "path": u.split("/object/")[1]})
        return route.fulfill(status=200, content_type="application/json", body=json.dumps({"Key": u.split("/object/")[1]}))
    if "/rest/v1/products" in u and r.method == "GET":
        return route.fulfill(status=200, content_type="application/json", body="[]")
    if "/rest/v1/products" in u and r.method == "POST":
        log["inserts"].append(json.loads(r.post_data))
        return route.fulfill(status=201, content_type="application/json", body="[]")
    if "/auth/v1/user" in u:
        return route.fulfill(status=200, content_type="application/json", body=json.dumps(user))
    log["other"].append(r.method + " " + u[:90])
    return route.fulfill(status=200, content_type="application/json", body="{}")
with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome", headless=True)
    ctx = b.new_context(viewport={"width": 1300, "height": 950})
    ctx.add_init_script("localStorage.setItem('sb-hjlxuihsfsmnypzvrpwr-auth-token', %s)" % json.dumps(json.dumps(session)))
    pg = ctx.new_page()
    pg.route(re.compile(r"supabase\.(co|in)"), handle)
    errs = []; pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
    pg.goto("http://localhost:8781/admin.html")
    pg.wait_for_selector("#appView:not([hidden])", timeout=15000)
    pg.click("#addBtn")
    files = ["content/1.png", "content/crops/4.png", "content/crops/7.png"]  # 1.png = raw WhatsApp screenshot with caption + time
    pg.set_input_files("#imgFile", files)
    t0 = time.time()
    pg.wait_for_function("document.querySelectorAll('#photos .ph').length === 3 && !document.querySelector('#photos .busy')", timeout=600000)
    secs = round(time.time() - t0)
    toggles = pg.locator('#photos button[data-act="toggle"]').count()
    status = pg.inner_text("#cleanStatus")
    pg.screenshot(path="content/admin-photos.png")
    pg.fill("#f_name", "Test Item"); pg.fill("#f_price", "123")
    pg.click("#saveBtn")
    pg.wait_for_function("!document.getElementById('editDlg').open", timeout=60000)
    ins = log["inserts"][0] if log["inserts"] else {}
    print(json.dumps({"clean_seconds_for_3": secs, "toggles": toggles, "status_ascii": status.encode("ascii", "replace").decode(),
        "uploads": log["uploads"], "insert_images": ins.get("images"), "insert_name": ins.get("name"), "insert_price": ins.get("price"),
        "other_requests": log["other"], "errors": errs}, indent=1))
    b.close()
