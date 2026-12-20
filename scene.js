// SIMIONI scene: 1. the door of the boutique (scroll-scrubbed film from sprite atlases, 4K stills at both ends),
// 2. the rail (the interior still as the wall, her real cut-outs as buttons on the brass rail, CSS parallax),
// 3. pick a piece (close-up with a card), 4. zones, 5. the "New in" poster. Plain DOM + canvas 2D: no WebGL anywhere.
(function () {
  const S = window.SIM, t = window.t, L = window.LANG, html = document.documentElement;
  const $ = (id) => document.getElementById(id);
  const esc = S.esc;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const smooth = (a, b, v) => { const x = clamp((v - a) / (b - a)); return x * x * (3 - 2 * x); };
  const motion = () => html.dataset.motion !== "off";
  const phoneMQ = matchMedia("(max-width: 700px) and (orientation: portrait)");

  // ======================= 1. the door =======================
  const door = (() => {
    const sec = $("door"), stage = sec.querySelector(".door-stage"), cv = $("doorFilm"), g = cv.getContext("2d");
    const s1 = $("doorS1"), s2 = $("doorS2"), L1 = $("doorL1"), L2 = $("doorL2"), text = sec.querySelector(".door-text"), hint = sec.querySelector(".door-hint"), poster = $("poster");
    // tools/door_frames.py: 121 frames of 1920x1080; desktop atlases 8 frames (2 x 4), phone atlases 12 crops of 720x1080 (6 x 2) at x 770
    const N = 121, FW = 1920, FH = 1080, D = { per: 8, cols: 2, files: 16, tw: 1920 }, M = { per: 12, cols: 6, files: 11, tw: 720, x: 770 };
    const V = "?v=1", atlas = { d: [], m: [] };
    const POS_D = 0.3, POS_M = 0.62;                       // object-position x: the wall stays in view on desktop, the door on phones
    let cur = 0, target = 0, raf = 0, drawn = "", started = false;

    const usePhone = () => phoneMQ.matches;
    // the part of the 1920x1080 frame that is on screen (object-fit: cover)
    function view() {
      const W = stage.clientWidth, H = stage.clientHeight, k = Math.max(W / FW, H / FH), vw = W / k, vh = H / k;
      return { W, H, k, vw, vh, x0: (usePhone() ? POS_M : POS_D) * (FW - vw), y0: (FH - vh) / 2 };
    }
    // the stills use the same window as the film, so the hand-over is seamless
    function placeStills() {
      const v = view();
      if (usePhone() && v.vw <= M.tw) {
        const pct = clamp((v.x0 - M.x) / (M.tw - v.vw)) * 100;
        s1.style.objectPosition = s2.style.objectPosition = L1.style.objectPosition = L2.style.objectPosition = `${pct}% 50%`;
      } else s1.style.objectPosition = s2.style.objectPosition = L1.style.objectPosition = L2.style.objectPosition = `${POS_D * 100}% 50%`;
      loops.src(usePhone() && v.vw <= M.tw ? "m" : "d");
      // the poster hangs on the shop window (desktop) or on the pier beside the door (phones), in frame coordinates
      const [fx, fy] = usePhone() ? [1300, 330] : [1418, 560];
      poster.style.left = `${(fx - v.x0) * v.k}px`; poster.style.top = `${(fy - v.y0) * v.k}px`;
      poster.style.setProperty("--pw", `${Math.max(112, Math.min(176, (usePhone() ? 150 : 170) * v.k))}px`);
      const dpr = Math.min(2, devicePixelRatio || 1);
      cv.width = Math.round(v.W * dpr); cv.height = Math.round(v.H * dpr); drawn = "";
    }

    // atlases load after the page (the 4K still is the first paint); a failed file is retried twice (Pages 503s)
    function loadImg(src, tries = 3) {
      return new Promise((res) => {
        const im = new Image(); im.decoding = "async";
        im.onload = () => (im.decode ? im.decode().catch(() => {}) : Promise.resolve()).then(() => res(im));
        im.onerror = () => (tries > 1 ? setTimeout(() => loadImg(src, tries - 1).then(res), 600) : res(null));
        im.src = src;
      });
    }
    async function loadAll() {
      if (started) return; started = true;
      s2.src = (usePhone() ? "img/door/s2-m.webp" : "img/door/s2.webp") + V;
      L2.preload = "auto";
      const kind = usePhone() ? "m" : "d", A = kind === "m" ? M : D;
      const order = [0, A.files - 1, ...Array.from({ length: A.files - 2 }, (_, i) => i + 1)];
      for (const i of order) { atlas[kind][i] = await loadImg(`img/door/${kind}${i}.webp${V}`); drawn = ""; tick(); }
    }

    // living loops (video/h1, video/h2). h1 = the hero (2026-12-20): the WHOLE door clip as one film, the shop front, the door
    // opening and the walk in to the rail at 0.7x, then back out (tools/hero_film.py); it opens and loops on frame 0 = s1.
    // h2: k1's own frames ping-ponged around frame 120 = s2, so the crossfade over the still is invisible.
    // A loop shows only after it is really playing; a phone that refuses play() is asked again every 0.7 s.
    const loops = (() => {
      const V2 = "?v=2", el = [L1, L2], ok = [false, false]; let kind = "", want = -1;
      el.forEach((v, i) => {
        v.addEventListener("playing", () => { if (v.readyState >= 3 || v.currentTime > 0) ok[i] = true; render(cur); });
        v.addEventListener("timeupdate", () => { if (!ok[i] && v.currentTime > 0.05) { ok[i] = true; render(cur); } });
      });
      function src(k) {
        if (k === kind) return; kind = k; ok[0] = ok[1] = false;
        el.forEach((v, i) => { v.src = `video/h${i + 1}-${k}.mp4${V2}`; if (i === 0 || started) v.preload = "auto"; });
        L1.poster = (k === "m" ? "img/door/s1-m.webp" : "img/door/s1.webp") + V;
      }
      function set(i) {                      // i: the hold that is on (0 = shop front, 1 = interior, -1 = none)
        if (!motion()) i = -1;
        if (i === want) return; want = i;
        el.forEach((v, j) => {
          if (j === i) { v.preload = "auto"; try { v.currentTime = 0; } catch (e) {} const pr = v.play(); if (pr) pr.catch(() => {}); }
          else setTimeout(() => { if (want !== j) { v.pause(); ok[j] = false; } }, 450);
        });
      }
      // autoplay refused (low-power mode): the first touch, click or key starts it
      const kick = () => { const v = el[want]; if (v && v.paused && motion()) { const pr = v.play(); if (pr) pr.catch(() => {}); } };
      ["pointerdown", "touchstart", "keydown"].forEach((ev) => addEventListener(ev, kick, { passive: true }));
      setInterval(() => { const v = el[want]; if (v && v.paused && motion() && !document.hidden) { const pr = v.play(); if (pr) pr.catch(() => {}); } }, 700);
      return { src, set, on: (i) => ok[i] && want === i, el, state: () => ({ hold: want, t: want > -1 ? +el[want].currentTime.toFixed(2) : null, playing: want > -1 && !el[want].paused && ok[want] }) };
    })();
    window.SimFilm = { loop: loops.state };

    function frameAt(f, kind) {
      const A = kind === "m" ? M : D, list = atlas[kind];
      for (let d = 0; d < N; d++) for (const s of [f - d, f + d]) {
        if (s < 0 || s >= N) continue;
        const im = list[Math.floor(s / A.per)]; if (im) return { im, j: s % A.per, A };
      }
      return null;
    }
    function draw(f) {
      const v = view(), kind = usePhone() && v.vw <= M.tw ? "m" : "d";
      const key = kind + f + "x" + cv.width; if (key === drawn) return;
      const hit = frameAt(f, kind) || (kind === "m" ? null : null); if (!hit) return;
      const { im, j, A } = hit, tx = (j % A.cols) * A.tw, ty = Math.floor(j / A.cols) * FH;
      const sx = kind === "m" ? clamp(v.x0 - M.x, 0, M.tw - v.vw) : v.x0;
      g.imageSmoothingQuality = "high";
      g.drawImage(im, tx + sx, ty + v.y0, v.vw, v.vh, 0, 0, cv.width, cv.height);
      drawn = key;
    }

    function progress() {
      const r = sec.getBoundingClientRect(), total = sec.offsetHeight - stage.offsetHeight;
      return total > 0 ? clamp((parseFloat(getComputedStyle(stage).top) - r.top) / total) : 0;
    }
    function render(p) {
      const live = motion();
      // 0-.08 hold on the shop front, .08-.86 the walk in, .84-.94 the interior still, then hold
      const f = Math.round(clamp((p - 0.08) / 0.78) * (N - 1));
      if (live) draw(f);
      const o1 = live ? 1 - smooth(0.06, 0.12, p) : 1, o2 = live ? smooth(0.84, 0.94, p) : 0;
      s1.style.opacity = o1;
      cv.style.opacity = live && p > 0.05 ? 1 : 0;
      s2.style.opacity = o2;
      // the shop front's loop plays from the moment the page opens; the interior's once the walk-in has arrived
      loops.set(p < 0.09 ? 0 : p > 0.86 ? 1 : -1);
      L1.style.opacity = loops.on(0) ? o1 : 0;
      L2.style.opacity = loops.on(1) ? o2 : 0;
      const out = live ? smooth(0.02, 0.13, p) : 0;
      text.style.opacity = poster.style.opacity = 1 - out;
      text.style.transform = `translateY(${-out * 28}px)`;
      // opacity only (never visibility on the h1: axe page-has-heading-one); faded-out links leave the tab order
      text.style.pointerEvents = poster.style.pointerEvents = out > 0.6 ? "none" : "";
      hint.style.opacity = live ? 1 - smooth(0, 0.05, p) : 0;
      stage.style.setProperty("--grad", String(1 - out));      // the phone gradient leaves with the words
    }
    function tick() {
      if (raf) return;
      raf = requestAnimationFrame(function step() {
        raf = 0;
        cur += (target - cur) * 0.2; if (Math.abs(target - cur) < 0.0006) cur = target;
        render(cur);
        if (cur !== target) tick();
      });
    }
    function onScroll() { target = motion() ? progress() : 0; tick(); }
    function setMode() {
      sec.classList.toggle("is-film", motion());
      placeStills(); onScroll();
      if (motion()) (document.readyState === "complete" ? loadAll() : addEventListener("load", loadAll, { once: true }));
    }
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", () => { placeStills(); render(cur); });
    phoneMQ.addEventListener?.("change", () => { started = false; atlas.d = []; atlas.m = []; setMode(); });
    return { setMode };
  })();

  // ======================= 5. "New in" poster =======================
  function renderPoster() {
    // counted from the items the admin marked "New in" (column is_new); no column or no marked items: no poster, no dates
    const n = S.items.filter((p) => p.is_new === true && p.status !== "sold").length;
    $("poster").hidden = !n;
    $("posterN").textContent = n === 1 ? t("new_1") : t("new_n", { n });
  }

  // ======================= 2-4. the rail =======================
  const rail = (() => {
    const stage = $("railStage"), scroller = $("railScroll"), track = $("railTrack"), list = $("railList"), rod = track.querySelector(".rail-rod");
    const wallBox = stage.querySelector(".rail-wall"), wall = $("railWall"), zonesEl = $("zones"), card = $("focusCard"), live = $("railLive");
    const ZONES = ["rail", "shoes", "bags", "jewelry"];
    const byFile = new Map((window.RAIL || []).map((r) => [`${r.id}-1.webp`, r]));
    let liveRail = null;
    let zone = "rail", all = [], pieces = [], geo = null, focus = -1, wallK = 0, wallX = 0, fadeT = 0;
    stage.dir = "ltr";                    // the scene is a picture: left to right in every language
    card.dir = html.dir;

    // items in the scene: available, named, with a clean cut-out (everything else stays in the grid only)
    function collect() {
      all = S.items.filter((p) => p.status !== "sold" && byFile.has(S.fileOf(p)) && (p.name || p["name_" + L] || p.name_he))
        .map((p) => ({ p, r: byFile.get(S.fileOf(p)) }));
      const present = ZONES.filter((z) => all.some((x) => x.r.zone === z));
      if (!present.includes(zone)) zone = present[0] || "rail";
      zonesEl.innerHTML = present.map((z) => `<button type="button" data-zone="${z}" aria-pressed="${z === zone}">${esc(t("zone." + z))}</button>`).join("");
      stage.closest(".rail").hidden = !all.length;
    }
    const label = (x) => t("piece_label", { name: S.tr(x.p).name, price: S.priceOf(x.p) });

    function build() {
      pieces = all.filter((x) => x.r.zone === zone);
      list.innerHTML = pieces.map((x, i) => `<li data-i="${i}" class="is-${x.r.mode === "bench" ? "stand" : x.r.mode}"><button type="button" class="piece" data-i="${i}" aria-label="${esc(label(x))}">` +
        `<img src="img/rail/${x.r.id}-s.webp?v=1" alt="" width="${x.r.sw}" height="${x.r.sh}" draggable="false" decoding="async" /></button></li>`).join("");
      scroller.setAttribute("aria-label", t("rail_label", { n: pieces.length }));
      layout(); scroller.scrollLeft = 0; parallax();
      if (liveRail) liveRail.attach();
    }

    // geometry: the wall (s2) is scaled so its painted rail sits on our rail line and, with motion on, it is wide enough to
    // move at ~82% of the rail's speed (gentle parallax: the rail and the pieces move slightly faster than the wall)
    function layout() {
      const W = stage.clientWidth, H = stage.clientHeight; if (!W || !H) return;
      const phone = W < 700, railY = H * (phone ? 0.25 : 0.24);
      // a sparse zone (bags, jewellery) gets bigger pieces, grouped in the middle, so the wall never reads empty
      const big = pieces.length <= 4 ? 1.4 : 1;
      const sizes = pieces.map((x) => { const h = x.r.h * H * (phone ? 0.92 : 1) * big; return { h, w: h * x.r.sw / x.r.sh }; });
      const pad = Math.max(W * (phone ? 0.08 : 0.1), 40), gap = H * 0.035;
      let x = pad; const xs = [];
      pieces.forEach((p, i) => { const s = sizes[i];
        if (p.r.mode === "bench") { xs.push(0); return; }
        // clothes hang close together, like a real rail (they overlap a little); shoes and bags get air
        const adv = p.r.mode === "hang" && p.r.zone === "rail" ? s.w * 0.8 : s.w + gap;
        xs.push(x); x += adv; });
      const slotted = pieces.map((p, i) => (p.r.mode === "bench" ? -1 : i)).filter((i) => i > -1);
      const lastI = slotted.at(-1);
      let R = (lastI != null ? xs[lastI] + sizes[lastI].w : 0) + pad;
      const shift = R < W ? (W - R) / 2 : 0; R = Math.max(R, W);
      const need = motion() ? W + 0.82 * (R - W) : W;
      const Hw = Math.max(railY / 0.42, (H - railY) / 0.58, need * 9 / 16), Ww = Hw * 16 / 9, wallTop = railY - 0.42 * Hw;
      const floor = Math.min(wallTop + 0.85 * Hw, H * 0.95);
      wall.style.width = Ww + "px"; wall.style.height = Hw + "px";
      wallK = motion() && R > W ? (Ww - W) / (R - W) : 0;
      wallX = motion() ? 0 : (W - Ww) / 2;
      wallBox.style.top = wallTop + "px";
      track.style.width = R + "px";
      rod.style.top = railY + "px"; rod.style.height = Math.max(3, Hw * 0.0068) + "px";
      const hang = pieces.map((p, i) => p.r.mode === "hang" ? i : -1).filter((i) => i > -1);
      rod.hidden = !hang.length;
      if (hang.length) { const a = xs[hang[0]] + shift, b = xs[hang.at(-1)] + shift + sizes[hang.at(-1)].w;
        rod.style.left = Math.max(0, a - H * 0.12) + "px"; rod.style.width = Math.min(R, b + H * 0.12) - Math.max(0, a - H * 0.12) + "px"; }
      [...list.children].forEach((li, i) => {
        const p = pieces[i], s = sizes[i], left = xs[i] + shift;
        li.style.left = left + "px"; li.style.width = s.w + "px"; li.style.height = s.h + "px";
        // on the oak bench (painted in the wall at x 0-19%, seat at 70.5% of its height): only while the wall stands still
        if (p.r.mode === "bench") {
          const onBench = wallK === 0;
          li.classList.toggle("is-stand", true);
          li.style.left = (onBench ? wallX + 0.095 * Ww - s.w / 2 : Math.max(8, shift - s.w - gap)) + "px";
          li.style.top = (onBench ? wallTop + 0.703 * Hw : floor) - s.h + "px";
          return;
        }
        li.style.top = (p.r.mode === "hang" ? railY - Hw * 0.004 - (p.r.hook >= 0 ? 0 : 0) : floor - s.h) + "px";
        // a hanging piece meets the rail where its hook is
        if (p.r.mode === "hang") { li.style.left = left + s.w * (0.5 - p.r.hook) + "px"; li.style.setProperty("--hook", p.r.hook * 100 + "%"); }
      });
      geo = { W, H, R, railY, phone };
      arrows(); parallax();
    }
    function parallax() { wallBox.style.transform = `translate3d(${wallX - scroller.scrollLeft * wallK}px,0,0)`; arrows(); }
    function arrows() {
      const max = scroller.scrollWidth - scroller.clientWidth;
      $("railPrev").hidden = $("railNext").hidden = max <= 2 || focus > -1;
      $("railPrev").disabled = scroller.scrollLeft <= 2; $("railNext").disabled = scroller.scrollLeft >= max - 2;
    }
    scroller.addEventListener("scroll", parallax, { passive: true });
    const step = (d) => scroller.scrollBy({ left: d * scroller.clientWidth * 0.6, behavior: motion() ? "smooth" : "auto" });
    $("railPrev").onclick = () => step(-1);
    $("railNext").onclick = () => step(1);

    // the vertical wheel moves the rail while the scene is fully in view, and lets the page go at either end
    scroller.addEventListener("wheel", (e) => {
      if (focus > -1 || Math.abs(e.deltaX) >= Math.abs(e.deltaY)) return;
      const r = stage.getBoundingClientRect(), max = scroller.scrollWidth - scroller.clientWidth;
      if (max <= 0 || r.top < -2 || r.bottom > innerHeight + 2) return;
      if ((e.deltaY < 0 && scroller.scrollLeft <= 0) || (e.deltaY > 0 && scroller.scrollLeft >= max - 1)) return;
      e.preventDefault(); scroller.scrollLeft += e.deltaY;
    }, { passive: false });

    // drag with the mouse (touch scrolls natively); a drag never counts as a click
    let drag = null, dragged = false;
    scroller.addEventListener("pointerdown", (e) => {
      if (e.pointerType !== "mouse" || e.button !== 0 || focus > -1) return;
      drag = { x: e.clientX, s: scroller.scrollLeft }; dragged = false;
    });
    addEventListener("pointermove", (e) => {
      if (!drag) return; const dx = e.clientX - drag.x;
      if (!dragged && Math.abs(dx) > 6) { dragged = true; scroller.classList.add("is-drag"); }
      if (dragged) scroller.scrollLeft = drag.s - dx;
    });
    addEventListener("pointerup", () => { if (drag) { drag = null; scroller.classList.remove("is-drag"); } });
    scroller.addEventListener("click", (e) => { if (dragged) { e.stopPropagation(); e.preventDefault(); dragged = false; return; }
      const b = e.target.closest(".piece"); if (b) open(+b.dataset.i); }, true);
    // keyboard: a focused piece is scrolled into view
    list.addEventListener("focusin", (e) => {
      const li = e.target.closest("li"); if (!li || focus > -1) return;
      const l = li.offsetLeft, w = li.offsetWidth, s = scroller.scrollLeft, W = scroller.clientWidth;
      if (l < s + 40) scroller.scrollLeft = l - 40; else if (l + w > s + W - 40) scroller.scrollLeft = l + w - W + 40;
    });

    // ---------- 4. zones: crossfade the pieces on the same wall ----------
    zonesEl.onclick = (e) => {
      const b = e.target.closest("button[data-zone]"); if (!b || b.dataset.zone === zone) return;
      if (focus > -1) close(false);
      zone = b.dataset.zone;
      zonesEl.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      clearTimeout(fadeT);
      const swap = () => { build(); list.classList.remove("is-out"); live.textContent = `${t("zone." + zone)}: ${t("rail_label", { n: pieces.length })}`; };
      if (motion()) { list.classList.add("is-out"); fadeT = setTimeout(swap, 220); } else swap();
    };

    // ---------- 3. pick a piece ----------
    let full = new Map();
    const preload = (x) => { const src = `img/rail/${x.r.id}.webp?v=1`; if (!full.has(src)) { const im = new Image(); im.src = src; full.set(src, im.decode().then(() => src).catch(() => null)); } return full.get(src); };
    list.addEventListener("pointerover", (e) => { const b = e.target.closest(".piece"); if (b) preload(pieces[+b.dataset.i]); });

    function open(i, keepFocus) {
      if (!pieces[i]) return;
      const W = geo.W, H = geo.H, phone = geo.phone, x = pieces[i];
      focus = i; stage.classList.add("is-focus"); scroller.inert = true; arrows();
      [...list.children].forEach((li, j) => {
        li.classList.toggle("is-picked", j === i);
        if (j === i) {
          // its resting place (layout box, not the box mid-transition), in stage coordinates
          const r = { left: li.offsetLeft - scroller.scrollLeft, top: li.offsetTop, width: li.offsetWidth, height: li.offsetHeight };
          const maxH = phone ? H * 0.47 : H * 0.84, maxW = phone ? W * 0.72 : W * 0.4;
          const sc = Math.min(maxH / r.height, maxW / r.width);
          const cx = phone ? W * 0.5 : W * 0.56, cy = phone ? H * 0.06 + maxH / 2 : H * 0.5;
          li.style.transform = `translate(${cx - (r.left + r.width / 2)}px, ${cy - (r.top + r.height / 2)}px) scale(${sc})`;
        } else li.style.transform = `translateX(${(j < i ? -1 : 1) * W * (phone ? 0.75 : 0.5)}px)`;
      });
      // the close-up uses the full-resolution cut-out, so the piece stays sharp at that size
      const img = list.children[i].querySelector("img");
      preload(x).then((src) => { if (src && focus === i) img.src = src; });
      fill(x, i);
      card.hidden = false;
      if (!keepFocus || !card.contains(document.activeElement)) $("fcName").focus({ preventScroll: true });
      live.textContent = t("focus_live", { name: S.tr(x.p).name, price: S.priceOf(x.p), i: i + 1, n: pieces.length });
    }
    function fill(x, i) {
      const p = x.p, tr = S.tr(p);
      $("fcBrand").textContent = p.brand || ""; $("fcBrand").hidden = !p.brand;
      $("fcName").textContent = tr.name;
      tr.nameLang ? ($("fcName").lang = "en", $("fcName").dir = "ltr") : ($("fcName").removeAttribute("lang"), $("fcName").removeAttribute("dir"));
      $("fcMeta").innerHTML = [p.size && `${esc(t("size"))} <bdi dir="ltr">${esc(p.size)}</bdi>`, esc(S.catName(p.category))].filter(Boolean).join(" · ");
      $("fcPrice").innerHTML = S.priceHtml(p);
      const c = S.askLink(p), ask = $("fcAsk");
      ask.href = c.href || "#visit";
      if (c.wa) { ask.target = "_blank"; ask.rel = "noopener"; } else { ask.removeAttribute("target"); ask.removeAttribute("rel"); }
      $("fcPrev").disabled = pieces.length < 2; $("fcNext").disabled = pieces.length < 2;
    }
    function reset() {
      [...list.children].forEach((li) => { li.style.transform = ""; li.classList.remove("is-picked"); });
    }
    function close(restore = true) {
      if (focus < 0) return;
      const i = focus; focus = -1;
      reset(); stage.classList.remove("is-focus"); card.hidden = true; scroller.inert = false; arrows();
      if (restore) list.children[i]?.querySelector(".piece")?.focus({ preventScroll: true });
    }
    function go(d) {
      if (focus < 0 || pieces.length < 2) return;
      const n = (focus + d + pieces.length) % pieces.length;
      // bring the next piece's spot near the middle first, so it glides in from the side
      reset(); const li = list.children[n];
      scroller.scrollLeft = li.offsetLeft + li.offsetWidth / 2 - scroller.clientWidth / 2; parallax();
      open(n, true);
    }
    $("fcBack").onclick = () => close();
    $("fcPrev").onclick = () => go(-1);
    $("fcNext").onclick = () => go(1);
    $("fcPhotos").onclick = (e) => S.open(pieces[focus].p, e.currentTarget);
    stage.addEventListener("keydown", (e) => {
      if (focus < 0) return;
      if (e.key === "Escape") { e.preventDefault(); close(); }
      else if (e.key === "ArrowRight" && !e.target.closest("input,select,textarea")) { e.preventDefault(); go(1); }
      else if (e.key === "ArrowLeft" && !e.target.closest("input,select,textarea")) { e.preventDefault(); go(-1); }
    });
    // swipe between pieces in the close-up
    let sw = null;
    stage.addEventListener("pointerdown", (e) => { if (focus > -1 && !e.target.closest("button,a")) sw = { x: e.clientX, y: e.clientY }; });
    stage.addEventListener("pointerup", (e) => {
      if (!sw) return; const dx = e.clientX - sw.x, dy = e.clientY - sw.y; sw = null;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) go(dx < 0 ? 1 : -1);
    });
    // a click on the wall (not on the card or the piece) goes back to the rail
    stage.addEventListener("click", (e) => { if (focus > -1 && !card.contains(e.target) && !e.target.closest(".is-picked") && e.target.closest(".rail-stage")) close(); });

    let rw = 0;
    addEventListener("resize", () => { if (stage.clientWidth === rw) return; rw = stage.clientWidth; if (focus > -1) close(false); layout(); });
    // the full wall image once the scene is near
    new IntersectionObserver(([e], io) => { if (e.isIntersecting) { io.disconnect(); wall.src = "img/door/s2-wall.webp?v=1"; } }, { rootMargin: "600px 0px" }).observe(stage);

    // ---- the rail lives (2026-12-20): one AI video image-to-video clip of her 11 hanging pieces swaying in a breeze, stabilised,
    // each piece cut out of it with its own moving alpha (video/rail-live.mp4: colour on top, alpha below, 1920 x 2160).
    // Each hanging piece gets a canvas over its photo (cell in clip px + place in % of the piece box); visible pieces are
    // redrawn on every new video frame; the photo stays as the poster, under a pick, with motion off and if autoplay fails.
    liveRail = (() => {
      const CELLS = {"1":[44,34,272,518,-11.818,-1.31,123.636,113.1],"3":[328,34,347,339,-11.744,-2.007,123.488,113.378],"4":[685,34,291,459,-11.915,-1.481,123.83,113.333],"5":[997,34,221,380,-11.732,-1.796,123.464,113.772],"6":[1236,34,331,498,-11.985,-1.364,123.97,113.182],"7":[1576,34,303,420,-11.837,-1.622,123.673,113.514],"8":[103,574,310,498,-12.0,-1.364,124.0,113.182],"9":[490,574,274,439,-11.712,-1.55,123.423,113.437],"10":[846,574,264,506,-11.682,-1.31,123.364,110.48],"11":[1192,574,287,400,-11.588,-1.705,123.176,113.636],"12":[1561,574,250,420,-11.881,-1.622,123.762,113.514]}, LV = "1";
      const v = document.createElement("video"); let go = false, last = -1, wd = 0, src = false;
      v.muted = true; v.defaultMuted = true; v.loop = true; v.playsInline = true; v.preload = "none";
      v.setAttribute("muted", ""); v.setAttribute("playsinline", ""); v.setAttribute("aria-hidden", "true"); v.tabIndex = -1;
      v.style.cssText = "position:absolute;left:0;top:0;width:1px;height:1px;opacity:0;pointer-events:none";
      stage.appendChild(v); v.addEventListener("playing", () => { go = true; });
      const wc = document.createElement("canvas"), wx = wc.getContext("2d", { willReadFrequently: true });
      let items = [], inView = false;
      function attach() {
        items = [];
        [...list.children].forEach((li, i) => { const p = pieces[i], c = p && CELLS[p.r.id]; if (!c || p.r.mode !== "hang") return;
          const cv = document.createElement("canvas"); cv.className = "live"; cv.width = c[2]; cv.height = c[3]; cv.setAttribute("aria-hidden", "true");
          cv.style.cssText = `left:${c[4]}%;top:${c[5]}%;width:${c[6]}%;height:${c[7]}%`;
          li.querySelector(".piece").appendChild(cv); items.push({ li, cv, cx: cv.getContext("2d"), c, drawn: false }); });
      }
      function draw() {
        for (const it of items) {
          const r = it.li.getBoundingClientRect(), sr = stage.getBoundingClientRect();
          if (r.right < sr.left - 40 || r.left > sr.right + 40) continue;
          const [x, y, w, h] = it.c;
          if (wc.width < w || wc.height < h * 2) { wc.width = Math.max(wc.width, w); wc.height = Math.max(wc.height, h * 2); }
          wx.drawImage(v, x, y, w, h, 0, 0, w, h); wx.drawImage(v, x, y + 1080, w, h, 0, h, w, h);
          const col = wx.getImageData(0, 0, w, h), al = wx.getImageData(0, h, w, h).data, d = col.data;
          for (let k = 3; k < d.length; k += 4) d[k] = al[k - 3];
          it.cx.putImageData(col, 0, 0);
          if (!it.drawn) { it.drawn = true; it.li.classList.add("is-live"); }
        }
      }
      function off() { items.forEach((it) => { it.drawn = false; it.li.classList.remove("is-live"); }); }
      function tick() {
        requestAnimationFrame(tick);
        const want = motion() && inView && focus < 0 && !document.hidden && items.length > 0;
        if (!want) { if (!v.paused) v.pause(); if (focus > -1 || !motion()) off(); return; }
        if (!src) { src = true; v.src = `video/rail-live.mp4?v=${LV}`; v.preload = "auto"; }
        const now = performance.now();
        if (v.paused && now - wd > 700) { wd = now; const pr = v.play(); if (pr && pr.catch) pr.catch(() => {}); }
        if (!go || v.readyState < 2 || v.videoHeight < 2160) return;
        if (v.currentTime === last) return; last = v.currentTime; draw();
      }
      new IntersectionObserver(([e]) => { inView = e.isIntersecting; }, { rootMargin: "200px 0px" }).observe(stage);
      requestAnimationFrame(tick);
      return { attach, off, state: () => ({ live: items.filter((it) => it.drawn).length, of: items.length, t: +v.currentTime.toFixed(2), playing: !v.paused && go }) };
    })();
    liveRail.attach();
    window.SimRail = { live: liveRail.state };

    function refresh() { if (focus > -1) return; collect(); build(); }
    return { refresh, layout, isFocus: () => focus > -1 };
  })();

  // ======================= motion switch (one control, saved) =======================
  const mBtn = $("motionBtn");
  function syncMotion() {
    const on = motion();
    mBtn.setAttribute("aria-pressed", String(on)); mBtn.dataset.t = on ? "motion_on" : "motion_off"; mBtn.textContent = t(mBtn.dataset.t);
    door.setMode(); rail.layout();
  }
  mBtn.onclick = () => {
    html.dataset.motion = motion() ? "off" : "on";
    try { localStorage.setItem("motion", html.dataset.motion); } catch {}
    syncMotion();
  };

  const all = () => { renderPoster(); rail.refresh(); };
  document.addEventListener("sim:items", all);
  all(); syncMotion();
})();

// BUILD: raised with version.json on every deploy; an open tab with an older copy reloads itself once
(function () {
  const BUILD = 11;
  fetch("version.json?t=" + Date.now(), { cache: "no-store" }).then((r) => r.json()).then((v) => {
    if (v.build > BUILD && sessionStorage.getItem("simReload") !== String(v.build)) { sessionStorage.setItem("simReload", String(v.build)); location.reload(); }
  }).catch(() => {});
})();
