(function () {
  const ADMIN_EMAIL = "lumoriuriya@gmail.com";
  const B = window.BRAND;
  const sb = window.supabase.createClient(window.DB.url, window.DB.key);
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const ils = (n) => (n == null ? "לפי פנייה" : "₪" + Number(n).toLocaleString("he-IL"));
  const STATUS = { available: "זמין", reserved: "שמור", sold: "נמכר" };
  const CAT_HE = { jackets: "ז׳קטים ומעילים", pants: "מכנסיים וג׳ינסים", tops: "חולצות וסריגים", dresses: "שמלות וחצאיות", bags: "תיקים", shoes: "נעליים", jewelry: "תכשיטים ושעונים" };
  const table = () => sb.schema(B.schema).from("products");
  let rows = [], editing = null;
  const title = (r) => r.name_he || r.name || "ללא שם · " + (CAT_HE[r.category] || "");
  // photos in the edit dialog: { url } already stored, or { file, clean, useClean, busy } new
  let photos = [];
  let bg = null; // lazily imported bgremove.js

  $("f_category").innerHTML = Object.entries(window.CATEGORIES).map(([k, v]) => `<option value="${k}">${esc(CAT_HE[k] || v)}</option>`).join("");
  $("f_condition").innerHTML += window.CONDITIONS.map((c) => `<option>${esc(c)}</option>`).join("");

  function toast(t) {
    const el = $("toast"); el.textContent = t; el.classList.add("show");
    clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove("show"), 2400);
  }

  // ---------- auth ----------
  async function route() {
    const { data } = await sb.auth.getSession();
    const email = data.session?.user?.email?.toLowerCase();
    if (email && email !== ADMIN_EMAIL) {
      await sb.auth.signOut();
      $("loginMsg").textContent = `${email} לא מורשה. הכניסה רק עם LumOriUriya@gmail.com.`;
      return route();
    }
    $("loginView").hidden = !!email;
    $("appView").hidden = !email;
    if (email) load();
  }
  $("googleBtn").onclick = async () => {
    $("loginMsg").textContent = "";
    const { error } = await sb.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: location.origin + location.pathname, queryParams: { login_hint: ADMIN_EMAIL, prompt: "select_account" } },
    });
    if (error) $("loginMsg").textContent = error.message;
  };
  $("logoutBtn").onclick = async () => { await sb.auth.signOut(); route(); };

  // ---------- list ----------
  async function load() {
    $("list").innerHTML = `<p class="empty">טוען…</p>`;
    const { data, error } = await table().select("*").order("sort").order("id");
    if (error) { $("list").innerHTML = `<p class="empty">שגיאה בטעינה: ${esc(error.message)}<br>אם הטבלה עוד לא קיימת, צריך להריץ את supabase/setup.sql</p>`; return; }
    rows = data;
    $("countLine").textContent = `${rows.length} פריטים · ${rows.filter((r) => r.active).length} מוצגים באתר`;
    $("list").innerHTML = rows.length ? rows.map((r) => `
      <div class="row" data-id="${r.id}">
        <img src="${esc(r.images?.[0] || "")}" alt="" loading="lazy" />
        <div><b dir="auto">${esc(title(r))}</b><small dir="auto">${esc([r.brand, r.size && "מידה " + r.size].filter(Boolean).join(" · "))}</small></div>
        <span class="hide-sm muted">${esc(CAT_HE[r.category] || "")}</span>
        <span class="price">${ils(r.price)}</span>
        <span class="hide-sm muted">${STATUS[r.status] || ""}</span>
        <span class="pill ${r.active ? "on" : "off"}">${r.active ? "מוצג באתר" : "מוסתר"}</span>
        <div class="acts">
          <button type="button" data-act="edit" aria-label="עריכה: ${esc(title(r))}">עריכה</button>
          <button type="button" data-act="hide" aria-label="${r.active ? "הסתרה" : "הצגה"}: ${esc(title(r))}">${r.active ? "הסתרה" : "הצגה"}</button>
          <button type="button" data-act="del" class="danger" aria-label="מחיקה: ${esc(title(r))}">מחיקה</button>
        </div>
      </div>`).join("") : `<p class="empty">אין עדיין פריטים. לחצו על "פריט חדש".</p>`;
  }
  $("list").onclick = async (e) => {
    const row = e.target.closest(".row"); if (!row) return;
    const r = rows.find((x) => x.id === +row.dataset.id); if (!r) return;
    const act = e.target.closest("button")?.dataset.act || "edit";
    if (act === "edit") return openEdit(r);
    if (act === "del") {
      if (!confirm(`למחוק את "${title(r)}" לצמיתות?`)) return;
      const { error } = await table().delete().eq("id", r.id);
      if (error) return toast("שגיאה: " + error.message);
      toast("נמחק"); return load();
    }
    if (act === "hide") {
      const { error } = await table().update({ active: !r.active }).eq("id", r.id);
      if (error) return toast("שגיאה: " + error.message);
      toast(r.active ? "הוסתר מהאתר" : "מוצג באתר"); return load();
    }
  };

  // ---------- photos ----------
  function renderPhotos() {
    $("photos").innerHTML = photos.map((p, i) => {
      const src = p.url || (p.useClean && p.clean ? p.cleanUrl : p.origUrl);
      const toggle = p.file && p.clean ? `<button type="button" data-act="toggle" data-i="${i}">${p.useClean ? "למקור" : "לרקע נקי"}</button>` : "";
      return `<div class="ph${i === 0 ? " main" : ""}">
        <img src="${esc(src)}" alt="תמונה ${i + 1}" />
        ${p.busy ? `<div class="busy">${esc(p.busy)}</div>` : ""}
        <div class="bar2">
          ${i > 0 ? `<button type="button" data-act="main" data-i="${i}">ראשית</button>` : `<span class="muted">ראשית</span>`}
          ${toggle}
          <button type="button" data-act="del" data-i="${i}" aria-label="הסרת תמונה ${i + 1}">✕</button>
        </div></div>`;
    }).join("");
  }
  $("photos").onclick = (e) => {
    const b = e.target.closest("button[data-act]"); if (!b) return;
    const i = +b.dataset.i, p = photos[i];
    if (b.dataset.act === "del") photos.splice(i, 1);
    if (b.dataset.act === "main") photos.unshift(photos.splice(i, 1)[0]);
    if (b.dataset.act === "toggle") p.useClean = !p.useClean;
    renderPhotos();
  };

  async function clean(p) {
    p.busy = "מנקה רקע…"; renderPhotos();
    try {
      bg = bg || await import("./bgremove.js");
      const canvas = await bg.cleanPhoto(p.file, { bg: B.bg, onStatus: (s) => { $("cleanStatus").textContent = s; } });
      p.clean = await bg.toBlob(canvas, "image/webp", 0.92);
      p.cleanUrl = URL.createObjectURL(p.clean);
      p.useClean = true;
      $("cleanStatus").textContent = "הרקע הוחלף. אם משהו מהבגד נחתך, לחצו \"למקור\".";
    } catch (err) {
      $("cleanStatus").textContent = "לא הצלחתי לנקות את הרקע בתמונה הזו, היא תישמר כמו שהיא. (" + (err.message || err) + ")";
    } finally { p.busy = ""; renderPhotos(); }
  }

  $("imgFile").onchange = async (e) => {
    const picked = [...e.target.files]; e.target.value = "";
    // only images the browser can open (iPhone HEIC from a computer cannot be shown on the site)
    const files = [], bad = [];
    for (const f of picked) {
      try { const bmp = await createImageBitmap(f); bmp.close?.(); files.push(f); } catch { bad.push(f.name); }
    }
    $("badFiles").textContent = bad.length ? `לא ניתן לפתוח: ${bad.join(", ")}. שמרו את התמונה כ-JPG (באייפון: הגדרות ← מצלמה ← תבניות ← "התאמה מרבית") ונסו שוב.` : "";
    const added = files.map((file) => ({ file, origUrl: URL.createObjectURL(file), useClean: false }));
    photos.push(...added); renderPhotos();
    if ($("autoClean").checked) for (const p of added) await clean(p); // one at a time: keeps memory low
  };

  async function upload(blob, ext) {
    const path = `products/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const { error } = await sb.storage.from(B.bucket).upload(path, blob, { contentType: blob.type, upsert: false });
    if (error) throw error;
    return sb.storage.from(B.bucket).getPublicUrl(path).data.publicUrl;
  }

  // ---------- edit ----------
  const F = ["name", "brand", "category", "size", "condition", "price", "status", "desc", "sort"];
  function openEdit(r) {
    editing = r || null;
    $("badFiles").textContent = "";
    $("editTitle").textContent = r ? "עריכת פריט" : "פריט חדש";
    const d = r || { name: "", brand: "", category: "jackets", size: "", condition: "", price: "", status: "available", desc: "", sort: (rows.at(-1)?.sort || 0) + 1, active: true, images: [] };
    F.forEach((k) => ($("f_" + k).value = d[k] ?? ""));
    $("f_active").checked = d.active;
    $("f_is_new").checked = d.is_new === true;
    photos = (d.images || []).map((url) => ({ url }));
    renderPhotos();
    $("deleteBtn").hidden = !r;
    $("editMsg").textContent = "";
    $("editDlg").showModal();
  }
  $("addBtn").onclick = () => openEdit(null);
  $("cancelBtn").onclick = () => $("editDlg").close();

  $("editForm").onsubmit = async (e) => {
    e.preventDefault();
    if (photos.some((p) => p.busy)) { $("editMsg").textContent = "רגע, עוד מנקה רקע בתמונות."; return; }
    if (!photos.length) { $("editMsg").textContent = "צריך לפחות תמונה אחת."; return; }
    const btn = $("saveBtn"); btn.disabled = true; $("editMsg").textContent = "";
    try {
      const images = [];
      for (const p of photos) {
        if (p.url) images.push(p.url);
        else if (p.useClean && p.clean) images.push(await upload(p.clean, "webp"));
        else {
          // the original, byte for byte, sent as a Blob like the cleaned photos
          const blob = new Blob([await p.file.arrayBuffer()], { type: p.file.type || "image/jpeg" });
          images.push(await upload(blob, (p.file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "")));
        }
      }
      const price = $("f_price").value.trim();
      const rec = {
        name: $("f_name").value.trim(), brand: $("f_brand").value.trim(), category: $("f_category").value,
        size: $("f_size").value.trim(), condition: $("f_condition").value, price: price === "" ? null : Math.round(+price),
        status: $("f_status").value, desc: $("f_desc").value.trim(), sort: Math.round(+$("f_sort").value || 0),
        active: $("f_active").checked, images, updated_at: new Date().toISOString(),
      };
      // "New in" (column is_new): saved when the column exists; before simioni-is-new.sql runs, the rest is saved without it
      rec.is_new = $("f_is_new").checked;
      const save = (r) => (editing ? table().update(r).eq("id", editing.id) : table().insert(r));
      let { error } = await save(rec);
      if (error && /is_new/.test(error.message || "")) { delete rec.is_new; $("isNewHint").hidden = false; ({ error } = await save(rec)); }
      if (error) throw error;
      $("editDlg").close(); toast("נשמר, מופיע באתר"); load();
    } catch (err) {
      $("editMsg").textContent = err.message || String(err);
    } finally { btn.disabled = false; }
  };

  $("deleteBtn").onclick = async () => {
    if (!editing || !confirm(`למחוק את "${editing.name}"?`)) return;
    const { error } = await table().delete().eq("id", editing.id);
    if (error) { $("editMsg").textContent = error.message; return; }
    $("editDlg").close(); toast("נמחק"); load();
  };

  // ---------- site settings (no logo upload on purpose) ----------
  const settingsTable = () => sb.schema(B.schema).from("settings");
  let sData = {};
  $("settingsBtn").onclick = async () => {
    $("setMsg").textContent = "טוען…";
    const { data, error } = await settingsTable().select("data").eq("id", 1).maybeSingle();
    $("setMsg").textContent = error ? "טבלת ההגדרות עוד לא קיימת: צריך להריץ את supabase/setup.sql" : "";
    sData = data?.data || {};
    const v = { ...B, ...sData };
    ["name", "tagline", "phone", "whatsapp", "address"].forEach((k) => ($("s_" + k).value = v[k] || ""));
    $("s_hours").value = (v.hours || []).map((h) => h.join(" | ")).join("\n");
    $("setDlg").showModal();
  };
  $("setCancel").onclick = () => $("setDlg").close();
  $("setForm").onsubmit = async (e) => {
    e.preventDefault();
    const btn = $("setSave"); btn.disabled = true; $("setMsg").textContent = "";
    try {
      const d = {
        ...sData, name: $("s_name").value.trim(), tagline: $("s_tagline").value.trim(), phone: $("s_phone").value.trim(),
        whatsapp: $("s_whatsapp").value.replace(/\D/g, ""), address: $("s_address").value.trim(),
        hours: $("s_hours").value.split("\n").map((l) => l.split("|").map((x) => x.trim())).filter((h) => h[0]).map((h) => [h[0], h[1] || ""]),
      };
      const { error } = await settingsTable().upsert({ id: 1, data: d, updated_at: new Date().toISOString() });
      if (error) throw error;
      $("setDlg").close(); toast("נשמר, מופיע באתר");
    } catch (err) {
      $("setMsg").textContent = err.message || String(err);
    } finally { btn.disabled = false; }
  };

  sb.auth.onAuthStateChange(() => {});
  route();
})();
