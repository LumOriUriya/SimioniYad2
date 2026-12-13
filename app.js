(function () {
  const B = window.BRAND;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const money = (n) => (n == null || n === "" ? "Price on request" : "₪" + Number(n).toLocaleString("en-US"));
  const sb = window.supabase ? window.supabase.createClient(window.DB.url, window.DB.key) : null;

  let items = window.PRODUCTS.slice();
  let cat = "all";
  let lastFocus = null;

  // ---------- brand + settings (DB settings override brand.js; cached for the next visit) ----------
  function applyBrand(b) {
    document.querySelectorAll("[data-b]").forEach((el) => { const v = b[el.dataset.b]; if (v) el.textContent = v; });
    $("hours").innerHTML = (b.hours || []).map(([d, h]) => `<div><dt>${esc(d)}</dt><dd>${esc(h)}</dd></div>`).join("");
    const contact = $("contactBtn");
    if (b.whatsapp) { contact.href = `https://wa.me/${b.whatsapp}`; contact.textContent = "Message us on WhatsApp"; contact.target = "_blank"; contact.rel = "noopener"; }
    else { contact.href = "tel:" + b.phone.replace(/[^\d+]/g, ""); contact.innerHTML = `Call <bdi dir="ltr">${esc(b.phone)}</bdi>`; }
    $("mapBtn").href = "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(b.address);
    document.title = `${b.name} · ${b.tagline}`;
  }
  const cacheKey = "brand:" + B.id;
  try { Object.assign(B, JSON.parse(localStorage.getItem(cacheKey) || "{}")); } catch {}
  applyBrand(B);
  $("year").textContent = new Date().getFullYear();

  // ---------- catalog ----------
  function renderFilters() {
    const present = Object.keys(window.CATEGORIES).filter((k) => items.some((p) => p.category === k));
    const all = [["all", "All"], ...present.map((k) => [k, window.CATEGORIES[k]])];
    if (!all.some(([k]) => k === cat)) cat = "all";
    $("filters").innerHTML = all.map(([k, l]) => `<button type="button" data-cat="${k}" aria-pressed="${k === cat}">${esc(l)}</button>`).join("");
  }
  function badge(p) {
    if (p.status === "sold") return `<span class="badge sold">Sold</span>`;
    if (p.status === "reserved") return `<span class="badge">Reserved</span>`;
    return "";
  }
  function renderGrid() {
    const list = items.filter((p) => cat === "all" || p.category === cat);
    $("count").textContent = `${list.length} ${list.length === 1 ? "piece" : "pieces"}`;
    $("grid").innerHTML = list.map((p) => `
      <li class="card${p.status === "sold" ? " is-sold" : ""}">
        <div class="ph"><img src="${esc(p.images?.[0] || "")}" alt="" loading="lazy" />${badge(p)}</div>
        <p class="brand">${esc(p.brand)}</p>
        <h3><button type="button" class="card-link" data-id="${p.id}">${esc(p.name)}</button></h3>
        <p class="meta">${[p.size && "Size " + esc(p.size), esc(p.condition)].filter(Boolean).join(" · ")}</p>
        <p class="price">${p.status === "sold" ? "Sold" : money(p.price)}</p>
      </li>`).join("") || `<li class="empty">New pieces are on their way.</li>`;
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
  function showImg(p, i) {
    $("itemImg").src = p.images[i];
    $("itemImg").alt = `${p.name}, photo ${i + 1} of ${p.images.length}`;
    $("thumbs").querySelectorAll("button").forEach((b, j) => b.setAttribute("aria-current", j === i ? "true" : "false"));
  }
  function open(p, from) {
    lastFocus = from;
    $("itemBrand").textContent = p.brand || "";
    $("itemName").textContent = p.name;
    $("itemPrice").textContent = p.status === "sold" ? "Sold" : money(p.price);
    $("itemSpecs").innerHTML = [["Size", p.size], ["Condition", p.condition], ["Category", window.CATEGORIES[p.category]]]
      .filter(([, v]) => v).map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join("");
    $("itemDesc").textContent = p.desc || "";
    $("thumbs").innerHTML = p.images.length > 1 ? p.images.map((src, i) =>
      `<button type="button" data-i="${i}" aria-label="Photo ${i + 1}"><img src="${esc(src)}" alt="" /></button>`).join("") : "";
    $("thumbs").onclick = (e) => { const b = e.target.closest("button"); if (b) showImg(p, +b.dataset.i); };
    showImg(p, 0);
    const ask = $("askBtn");
    const msg = `Hi, I'm interested in the ${[p.brand, p.name].filter(Boolean).join(" ")}${p.size ? " (size " + p.size + ")" : ""}. Is it still available?`;
    if (B.whatsapp) { ask.href = `https://wa.me/${B.whatsapp}?text=${encodeURIComponent(msg)}`; ask.textContent = "Ask about this item on WhatsApp"; ask.target = "_blank"; }
    else { ask.href = "tel:" + B.phone.replace(/[^\d+]/g, ""); ask.textContent = "Call to ask about this item"; ask.removeAttribute("target"); }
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
      items = data.map((r) => ({ ...r, images: r.images || [] }));
      render();
    });
    sb.schema(B.schema).from("settings").select("data").eq("id", 1).maybeSingle().then(({ data }) => {
      if (!data?.data) return;
      const d = Object.fromEntries(Object.entries(data.data).filter(([, v]) => v && (!Array.isArray(v) || v.length)));
      Object.assign(B, d); localStorage.setItem(cacheKey, JSON.stringify(d)); applyBrand(B);
    });
  }
})();
