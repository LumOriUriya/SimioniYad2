import sys, json, re
sys.argv = ["x"]; src = open("tools/fulltest.py", encoding="utf-8").read()
head = src.split("R = {}")[0]; exec(head)
from playwright.sync_api import sync_playwright
R = {}
with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome", headless=True)
    ctx = b.new_context(); ctx.add_init_script("localStorage.setItem('sb-hjlxuihsfsmnypzvrpwr-auth-token', %s)" % json.dumps(json.dumps(session)))
    ctx.route(re.compile(r"supabase\.(co|in)"), handle)
    pg = ctx.new_page(); pg.goto(BASE + "admin.html"); pg.wait_for_selector("#appView:not([hidden])")
    pg.click("#addBtn"); pg.uncheck("#autoClean")
    pg.set_input_files("#imgFile", ["content/crops/4.png", "content/test.heic", "content/test-big.jpg"])
    pg.wait_for_function("document.querySelectorAll('#photos .ph').length === 2")
    R["bad_msg"] = "test.heic" in pg.inner_text("#badFiles")
    pg.fill("#f_name", "X"); pg.click("#saveBtn"); pg.wait_for_function("!document.getElementById('editDlg').open", timeout=60000)
    R["uploads"] = LOG["uploads"]
    import hashlib
    R["png_identical"] = hashlib.md5(open("content/crops/4.png","rb").read()).hexdigest() == hashlib.md5(DB["blobs"][[k for k in DB["blobs"] if k.endswith(".png")][0]]).hexdigest()
    b.close()
print(json.dumps(R, indent=1))
