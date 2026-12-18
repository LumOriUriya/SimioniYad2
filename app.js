(function () {
  const B = window.BRAND, L = window.LANG, t = window.t;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const locale = { en: "en-US", he: "he-IL", ru: "ru-RU", ar: "en-US" }[L];
  const money = (n, unnamed) => (n == null || n === "" ? t(unnamed ? "price_store" : "price_req") : "₪" + Number(n).toLocaleString(locale));
  const priceOf = (p) => (p.status === "sold" ? t("sold") : money(p.price, !p.name && !p["name_" + L]));
  // prices as HTML: a number is isolated left-to-right inside Hebrew/Arabic text
  const priceHtml = (p) => { const s = priceOf(p); return /\d/.test(s) ? `<bdi dir="ltr">${esc(s)}</bdi>` : esc(s); };
  // placeholder or empty contact details are never shown (the owner has not approved public details yet)
  const realPhone = (v) => { const d = String(v || "").replace(/\D/g, ""); return d.length >= 9 && !/^0?\d{1,2}0{7}$/.test(d) ? v : ""; };
  const realAddr = (v) => (v && !/example|הדוגמה|dummy|placeholder/i.test(v) ? v : "");
  const sb = window.supabase ? window.supabase.createClient(window.DB.url, window.DB.key) : null;

  // Catalogue order: the studio pieces first, then the worn and phone photos (data.js `shot`, then `sort`), so the grid
  // reads as one catalogue. DB rows take the order of the built-in item with the same photo; the admin's own items lead.
  const fileOf = (p) => (p.images?.[0] || "").split("/").pop().split("?")[0];
  const rank = new Map(window.PRODUCTS.slice().sort((a, b) => (a.shot === "phone") - (b.shot === "phone") || a.sort - b.sort).map((p, i) => [fileOf(p), i]));
  const ordered = (list) => list.map((p, i) => [p, rank.get(fileOf(p)) ?? -1, i]).sort((a, b) => a[1] - b[1] || a[2] - b[2]).map(([p]) => p);
  const shotOf = (p) => p.shot || window.PRODUCTS.find((x) => fileOf(x) === fileOf(p))?.shot || "studio";
  let items = ordered(window.PRODUCTS);
  let cat = "all";
  let lastFocus = null;

  // name/description in the current language; untranslated text keeps lang="en" for screen readers
  function tr(p) {
    const x = !p.tr_db && window.PRODUCT_TR[L]?.[p.trId ?? p.id];
    const own = p["name_" + L] || (x && x[0]) || (!p.name && catName(p.category));  // unnamed item: its category
    return {
      name: own || p.name, desc: p["desc_" + L] || (x && x[1]) || p.desc || "",
      nameLang: own || L === "en" ? "" : ' lang="en" dir="ltr"', descLang: p["desc_" + L] || (x && x[1]) || L === "en" ? "" : "en",
    };
  }
  const catName = (k) => t("cat." + k);
  const cond = (c) => (c ? t("cond." + c) : "");

  // ---------- brand + settings (DB settings override brand.js; cached for the next visit) ----------
  function applyBrand(b) {
    document.querySelectorAll("[data-b]:not([data-b=address])").forEach((el) => { const v = b[el.dataset.b]; if (v) el.textContent = v; });
    const day = (d) => (window.I18N[L].days[d] || d);
    $("hours").innerHTML = (b.hours || []).map(([d, h]) => `<div><dt>${esc(day(d))}</dt><dd dir="ltr">${esc(window.I18N[L].days[h] || h)}</dd></div>`).join("");
    const addr = realAddr(b.address), phone = realPhone(b.phone);
    const addrEl = document.querySelector("#visit .addr");
    addrEl.textContent = addr || t("addr_req");
    addrEl.classList.toggle("is-req", !addr);
    const contact = $("contactBtn");
    if (b.whatsapp) { contact.href = `https://wa.me/${b.whatsapp}`; contact.textContent = t("contact_wa"); contact.target = "_blank"; contact.rel = "noopener"; }
    else if (phone) { contact.href = "tel:" + phone.replace(/[^\d+]/g, ""); contact.removeAttribute("target"); contact.innerHTML = `${esc(t("call"))} <bdi dir="ltr">${esc(phone)}</bdi>`; }
    contact.hidden = !b.whatsapp && !phone;
    $("mapBtn").href = "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(addr);
    $("mapBtn").hidden = !addr;
    document.title = `${b.name} · ${t("tagline")}`;
  }
  const cacheKey = "brand:" + B.id;
  try { Object.assign(B, JSON.parse(localStorage.getItem(cacheKey) || "{}")); } catch {}
  window.applyI18n();
  applyBrand(B);
  $("year").textContent = new Date().getFullYear();

  // ---------- catalog ----------
  function renderFilters() {
    const present = Object.keys(window.CATEGORIES).filter((k) => items.some((p) => p.category === k));
    const all = [["all", t("all")], ...present.map((k) => [k, catName(k)])];
    if (!all.some(([k]) => k === cat)) cat = "all";
    $("filters").innerHTML = all.map(([k, l]) => `<button type="button" data-cat="${k}" aria-pressed="${k === cat}">${esc(l)}</button>`).join("");
  }
  function badge(p) {
    if (p.status === "sold") return `<span class="badge sold">${esc(t("sold"))}</span>`;
    if (p.status === "reserved") return `<span class="badge">${esc(t("reserved"))}</span>`;
    return "";
  }
  const cardHtml = (p) => {
    const x = tr(p);
    return `
      <li class="card${p.status === "sold" ? " is-sold" : ""}">
        <div class="ph"><img src="${esc(p.images?.[0] || "")}" alt="" loading="lazy" />${badge(p)}</div>
        <p class="brand" lang="en" dir="ltr">${esc(p.brand)}</p>
        <h3><button type="button" class="card-link" data-id="${p.id}"${x.nameLang}>${esc(x.name)}</button></h3>
        <p class="meta">${[p.size && `${esc(t("size"))} <bdi dir="ltr">${esc(p.size)}</bdi>`, esc(cond(p.condition))].filter(Boolean).join(" · ")}</p>
        <p class="price">${priceHtml(p)}</p>
      </li>`;
  };
  function renderGrid() {
    const list = items.filter((p) => cat === "all" || p.category === cat);
    const studio = list.filter((p) => shotOf(p) !== "phone"), phone = list.filter((p) => shotOf(p) === "phone");
    $("count").textContent = `${list.length} ${list.length === 1 ? t("piece") : t("pieces")}`;
    $("grid").innerHTML = studio.map(cardHtml).join("") || (phone.length ? "" : `<li class="empty">${esc(t("empty"))}</li>`);
    $("gridArrived").innerHTML = phone.map(cardHtml).join("");
    $("arrived").hidden = !phone.length;
    fillGrid();
  }
  // The last row never ends half empty: a quiet card fills the columns left over (re-checked when the columns change)
  function fillGrid() {
    const g = $("grid"); g.querySelector(".fill")?.remove();
    const n = g.querySelectorAll(".card").length; if (!n || !g.querySelector(".card .ph")) return;
    const cols = getComputedStyle(g).gridTemplateColumns.split(" ").filter(Boolean).length, left = (cols - (n % cols)) % cols;
    if (!left) return;
    g.insertAdjacentHTML("beforeend", `<li class="fill" style="grid-column: span ${left}"><div class="fill-in" style="height:${g.querySelector(".card .ph").offsetHeight}px">
      <p>${esc(t("more_shop"))}</p><a href="#visit">${esc(t("more_shop_link"))}</a></div></li>`);
  }
  let fillCols = 0;
  addEventListener("resize", () => { const c = getComputedStyle($("grid")).gridTemplateColumns + innerWidth; if (c !== fillCols) { fillCols = c; requestAnimationFrame(fillGrid); } });
  function render() { renderFilters(); renderGrid(); document.dispatchEvent(new CustomEvent("sim:items")); }

  $("filters").onclick = (e) => {
    const b = e.target.closest("button[data-cat]"); if (!b) return;
    cat = b.dataset.cat; renderFilters(); renderGrid();
    $("filters").querySelector(`[data-cat="${cat}"]`).focus();
  };

  // ---------- item dialog ----------
  function showImg(p, i, name) {
    $("itemImg").src = p.images[i];
    $("itemImg").alt = t("photo_of", { name, n: i + 1, total: p.images.length });
    $("thumbs").querySelectorAll("button").forEach((b, j) => b.setAttribute("aria-current", j === i ? "true" : "false"));
  }
  // WhatsApp with the piece named, else her phone, else nothing (placeholder details are never shown)
  function askLink(p) {
    const x = tr(p), item = [p.brand, x.name].filter(Boolean).join(" ") + (p.size ? ` (${t("size_short", { s: p.size })})` : "");
    if (B.whatsapp) return { href: `https://wa.me/${B.whatsapp}?text=${encodeURIComponent(t("wa_msg", { item }))}`, wa: true };
    const ph = realPhone(B.phone);
    return { href: ph ? "tel:" + ph.replace(/[^\d+]/g, "") : "", wa: false };
  }
  function open(p, from) {
    lastFocus = from;
    const x = tr(p);
    $("itemBrand").textContent = p.brand || "";
    $("itemName").textContent = x.name;
    x.nameLang ? ($("itemName").lang = "en", $("itemName").dir = "ltr") : ($("itemName").removeAttribute("lang"), $("itemName").removeAttribute("dir"));
    $("itemPrice").innerHTML = priceHtml(p);
    $("itemSpecs").innerHTML = [[t("size"), p.size && `<bdi dir="ltr">${esc(p.size)}</bdi>`], [t("condition"), esc(cond(p.condition))], [t("category"), esc(catName(p.category))]]
      .filter(([, v]) => v).map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${v}</dd></div>`).join("");
    $("itemDesc").textContent = x.desc;
    x.descLang ? ($("itemDesc").lang = "en", $("itemDesc").dir = "ltr") : ($("itemDesc").removeAttribute("lang"), $("itemDesc").removeAttribute("dir"));
    $("thumbs").innerHTML = p.images.length > 1 ? p.images.map((src, i) =>
      `<button type="button" data-i="${i}" aria-label="${esc(t("photo_n", { n: i + 1 }))}"><img src="${esc(src)}" alt="" /></button>`).join("") : "";
    $("thumbs").onclick = (e) => { const b = e.target.closest("button"); if (b) showImg(p, +b.dataset.i, x.name); };
    showImg(p, 0, x.name);
    const ask = $("askBtn"), c = askLink(p);
    ask.href = c.href; ask.textContent = c.wa ? t("ask_wa") : t("ask_call");
    if (c.wa) ask.target = "_blank"; else ask.removeAttribute("target");
    ask.hidden = p.status === "sold" || !c.href;
    $("itemDlg").showModal();
  }
  $("grid").onclick = $("gridArrived").onclick = (e) => {
    const b = e.target.closest(".card-link"); if (!b) return;
    open(items.find((p) => String(p.id) === b.dataset.id), b);
  };
  $("itemClose").onclick = () => $("itemDlg").close();
  $("itemDlg").addEventListener("click", (e) => { if (e.target === $("itemDlg")) $("itemDlg").close(); });
  $("itemDlg").addEventListener("close", () => lastFocus?.focus());

  // shared with scene.js (the door and the rail)
  window.SIM = { get items() { return items; }, tr, priceOf, priceHtml, esc, open, askLink, catName, fileOf, shotOf };
  render();
  document.documentElement.classList.remove("js-wait");
  // the sticky chips sit right under the sticky header
  const topH = () => document.documentElement.style.setProperty("--top-h", document.querySelector(".top").offsetHeight + "px");
  topH(); addEventListener("resize", topH);

  // ---------- live data from the DB (falls back to the built-in catalog) ----------
  if (sb) {
    sb.schema(B.schema).from("products").select("*").eq("active", true).order("sort").order("id").then(({ data, error }) => {
      if (error || !data?.length) return;
      const db = data.map((r) => ({ ...r, images: r.images || [], tr_db: true }));
      // The DB holds the current catalog once seed-items.sql ran (same photo files, same version). Until then: the admin's
      // own items (photos in storage) first, then the built-in catalog; rows from an older seed are left out.
      const file = (p) => (p.images[0] || "").split("/").pop();
      const seededRow = (r) => (r.images[0] || "").includes("/img/products/");
      const builtIn = new Set(window.PRODUCTS.map(file));
      const seeded = db.filter((r) => builtIn.has(file(r))).length > window.PRODUCTS.length / 2;
      items = ordered(seeded ? db : db.filter((r) => !seededRow(r)).concat(window.PRODUCTS.map((p) => ({ ...p, id: "b" + p.id, trId: p.id }))));
      render();
    });
    sb.schema(B.schema).from("settings").select("data").eq("id", 1).maybeSingle().then(({ data }) => {
      if (!data?.data) return;
      const d = Object.fromEntries(Object.entries(data.data).filter(([, v]) => v && (!Array.isArray(v) || v.length)));
      Object.assign(B, d); localStorage.setItem(cacheKey, JSON.stringify(d)); applyBrand(B);
    });
  }
})();
