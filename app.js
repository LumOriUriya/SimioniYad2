(function () {
  const B = window.BRAND, L = window.LANG, t = window.t;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const locale = { en: "en-US", he: "he-IL", ru: "ru-RU", ar: "en-US" }[L];
  const money = (n) => (n == null || n === "" ? t("price_req") : "₪" + Number(n).toLocaleString(locale));
  const sb = window.supabase ? window.supabase.createClient(window.DB.url, window.DB.key) : null;

  let items = window.PRODUCTS.slice();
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
    document.querySelectorAll("[data-b]").forEach((el) => { const v = b[el.dataset.b]; if (v) el.textContent = v; });
    const day = (d) => (window.I18N[L].days[d] || d);
    $("hours").innerHTML = (b.hours || []).map(([d, h]) => `<div><dt>${esc(day(d))}</dt><dd dir="ltr">${esc(window.I18N[L].days[h] || h)}</dd></div>`).join("");
    const contact = $("contactBtn");
    if (b.whatsapp) { contact.href = `https://wa.me/${b.whatsapp}`; contact.textContent = t("contact_wa"); contact.target = "_blank"; contact.rel = "noopener"; }
    else { contact.href = "tel:" + b.phone.replace(/[^\d+]/g, ""); contact.innerHTML = `${esc(t("call"))} <bdi dir="ltr">${esc(b.phone)}</bdi>`; }
    $("mapBtn").href = "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(b.address);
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
  function renderGrid() {
    const list = items.filter((p) => cat === "all" || p.category === cat);
    $("count").textContent = `${list.length} ${list.length === 1 ? t("piece") : t("pieces")}`;
    $("grid").innerHTML = list.map((p) => {
      const x = tr(p);
      return `
      <li class="card${p.status === "sold" ? " is-sold" : ""}">
        <div class="ph"><img src="${esc(p.images?.[0] || "")}" alt="" loading="lazy" />${badge(p)}</div>
        <p class="brand" lang="en" dir="ltr">${esc(p.brand)}</p>
        <h3><button type="button" class="card-link" data-id="${p.id}"${x.nameLang}>${esc(x.name)}</button></h3>
        <p class="meta">${[p.size && `${esc(t("size"))} <bdi dir="ltr">${esc(p.size)}</bdi>`, esc(cond(p.condition))].filter(Boolean).join(" · ")}</p>
        <p class="price">${p.status === "sold" ? esc(t("sold")) : esc(money(p.price))}</p>
      </li>`;
    }).join("") || `<li class="empty">${esc(t("empty"))}</li>`;
  }
  function renderHero() {
    const pics = items.filter((p) => p.images?.length && p.status !== "sold").slice(0, 3);
    $("heroArt").innerHTML = pics.map((p, i) => `<img class="h${i}" src="${esc(p.images[0])}" alt="" />`).join("");
  }
  function render() { renderFilters(); renderGrid(); renderHero(); }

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
  function open(p, from) {
    lastFocus = from;
    const x = tr(p);
    $("itemBrand").textContent = p.brand || "";
    $("itemName").textContent = x.name;
    x.nameLang ? ($("itemName").lang = "en", $("itemName").dir = "ltr") : ($("itemName").removeAttribute("lang"), $("itemName").removeAttribute("dir"));
    $("itemPrice").textContent = p.status === "sold" ? t("sold") : money(p.price);
    $("itemSpecs").innerHTML = [[t("size"), p.size && `<bdi dir="ltr">${esc(p.size)}</bdi>`], [t("condition"), esc(cond(p.condition))], [t("category"), esc(catName(p.category))]]
      .filter(([, v]) => v).map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${v}</dd></div>`).join("");
    $("itemDesc").textContent = x.desc;
    x.descLang ? ($("itemDesc").lang = "en", $("itemDesc").dir = "ltr") : ($("itemDesc").removeAttribute("lang"), $("itemDesc").removeAttribute("dir"));
    $("thumbs").innerHTML = p.images.length > 1 ? p.images.map((src, i) =>
      `<button type="button" data-i="${i}" aria-label="${esc(t("photo_n", { n: i + 1 }))}"><img src="${esc(src)}" alt="" /></button>`).join("") : "";
    $("thumbs").onclick = (e) => { const b = e.target.closest("button"); if (b) showImg(p, +b.dataset.i, x.name); };
    showImg(p, 0, x.name);
    const ask = $("askBtn");
    const item = [p.brand, x.name].filter(Boolean).join(" ") + (p.size ? ` (${t("size_short", { s: p.size })})` : "");
    if (B.whatsapp) { ask.href = `https://wa.me/${B.whatsapp}?text=${encodeURIComponent(t("wa_msg", { item }))}`; ask.textContent = t("ask_wa"); ask.target = "_blank"; }
    else { ask.href = "tel:" + B.phone.replace(/[^\d+]/g, ""); ask.textContent = t("ask_call"); ask.removeAttribute("target"); }
    ask.hidden = p.status === "sold";
    $("itemDlg").showModal();
  }
  $("grid").onclick = (e) => {
    const b = e.target.closest(".card-link"); if (!b) return;
    open(items.find((p) => String(p.id) === b.dataset.id), b);
  };
  $("itemClose").onclick = () => $("itemDlg").close();
  $("itemDlg").addEventListener("click", (e) => { if (e.target === $("itemDlg")) $("itemDlg").close(); });
  $("itemDlg").addEventListener("close", () => lastFocus?.focus());

  render();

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
      items = seeded ? db : db.filter((r) => !seededRow(r)).concat(window.PRODUCTS.map((p) => ({ ...p, id: "b" + p.id, trId: p.id })));
      render();
    });
    sb.schema(B.schema).from("settings").select("data").eq("id", 1).maybeSingle().then(({ data }) => {
      if (!data?.data) return;
      const d = Object.fromEntries(Object.entries(data.data).filter(([, v]) => v && (!Array.isArray(v) || v.length)));
      Object.assign(B, d); localStorage.setItem(cacheKey, JSON.stringify(d)); applyBrand(B);
    });
  }
})();
