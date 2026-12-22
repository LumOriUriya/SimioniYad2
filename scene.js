// SIMIONI scene: 1. the door of the boutique (the shop front and the interior, each a 4K still with its plain looping video),
// 2. the rail (the interior still as the wall, her real cut-outs as buttons on the brass rail, CSS parallax),
// 3. pick a piece (close-up with a card), 4. zones, 5. the "New in" poster. Plain DOM + canvas 2D: no WebGL anywhere.
(function () {
  const S = window.SIM, t = window.t, L = window.LANG, html = document.documentElement;
  const $ = (id) => document.getElementById(id);
  const esc = S.esc;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const motion = () => html.dataset.motion !== "off";
  const phoneMQ = matchMedia("(max-width: 700px) and (orientation: portrait)");

  // ======================= 1. the door =======================
  // The hero is the shop front with its living film (video/h1: the door opens, the walk in to her rail, back to the door; it
  // opens and loops on frame 0 = the 4K still s1). Under it, the interior: the 4K still s2 with its own loop (video/h2).
  // Both are plain looping videos: they load ahead, play while on screen and pause off screen; motion off = the stills.
  const door = (() => {
    const sec = $("door"), stage = sec.querySelector(".door-stage"), inside = $("doorIn");
    const s1 = $("doorS1"), s2 = $("doorS2"), L1 = $("doorL1"), L2 = $("doorL2"), poster = $("poster");
    const FW = 1920, FH = 1080, M = { tw: 720, x: 770 };    // the phone clips are the 720 px door crop at x 770 of the 1920 frame
    const V = "?v=1", POS_D = 0.3, POS_M = 0.62;             // object-position x: the wall stays in view on desktop, the door on phones
    const usePhone = () => phoneMQ.matches;
    // the part of the 1920x1080 frame that is on screen (object-fit: cover)
    function view() {
      const W = stage.clientWidth, H = stage.clientHeight, k = Math.max(W / FW, H / FH), vw = W / k, vh = H / k;
      return { W, H, k, vw, vh, x0: (usePhone() ? POS_M : POS_D) * (FW - vw), y0: (FH - vh) / 2 };
    }
    // the stills and the loops share one window, so the loop sits exactly on its still
    function placeStills() {
      const v = view(), m = usePhone() && v.vw <= M.tw;
      const pos = m ? `${clamp((v.x0 - M.x) / (M.tw - v.vw)) * 100}% 50%` : `${POS_D * 100}% 50%`;
      s1.style.objectPosition = s2.style.objectPosition = L1.style.objectPosition = L2.style.objectPosition = pos;
      loops.src(m ? "m" : "d");
      // the poster hangs on the shop window (desktop) or on the pier beside the door (phones), in frame coordinates
      const [fx, fy] = usePhone() ? [1300, 330] : [1418, 560];
      poster.style.left = `${(fx - v.x0) * v.k}px`; poster.style.top = `${(fy - v.y0) * v.k}px`;
      poster.style.setProperty("--pw", `${Math.max(112, Math.min(176, (usePhone() ? 150 : 170) * v.k))}px`);
    }
    const loops = (() => {
      const V2 = "?v=4", el = [L1, L2], seen = [false, false], near = [false, false]; let kind = "";
      el.forEach((v) => {
        v.addEventListener("playing", () => v.classList.add("on"));
        v.addEventListener("canplay", () => play(v));
      });
      function src(k) {
        if (k === kind) return; kind = k;
        el.forEach((v, i) => { const u = `video/h${i + 1}-${k}.mp4${V2}`; if (v.getAttribute("src") === u) return; v.classList.remove("on"); v.src = u; v.preload = near[i] || i === 0 ? "auto" : "none"; });
        L1.poster = (k === "m" ? "img/door/s1-m.webp" : "img/door/s1.webp") + V;
        L2.poster = (k === "m" ? "img/door/s2-m.webp" : "img/door/s2.webp") + V;
      }
      // start only once it can run (no stall at the start), only on screen, only with motion on
      function play(v) {
        const i = el.indexOf(v);
        if (!motion() || !seen[i] || document.hidden) { if (!v.paused) v.pause(); return; }
        if (v.readyState < 3) { if (v.preload !== "auto") { v.preload = "auto"; v.load(); } return; }
        if (v.paused) { const pr = v.play(); if (pr) pr.catch(() => {}); }
      }
      // one screen ahead: download; on screen: play; off screen: pause
      const ahead = new IntersectionObserver((es) => es.forEach((e) => { const i = el.indexOf(e.target);
        if (e.isIntersecting && !near[i]) { near[i] = true; if (motion() && e.target.preload !== "auto") { e.target.preload = "auto"; e.target.load(); } } }), { rootMargin: "100% 0px" });
      const onScreen = new IntersectionObserver((es) => es.forEach((e) => { seen[el.indexOf(e.target)] = e.isIntersecting; play(e.target); }), { threshold: 0.01 });
      el.forEach((v) => { ahead.observe(v); onScreen.observe(v); });
      // autoplay refused (low-power mode): the first touch, click or key starts it
      const kick = () => el.forEach(play);
      ["pointerdown", "touchstart", "keydown"].forEach((ev) => addEventListener(ev, kick, { passive: true }));
      document.addEventListener("visibilitychange", kick);
      return { src, kick, state: () => el.map((v) => ({ t: +v.currentTime.toFixed(2), playing: !v.paused && v.classList.contains("on") })) };
    })();
    window.SimFilm = { loop: loops.state };
    function setMode() {
      sec.classList.toggle("is-film", motion());
      if (!s2.getAttribute("src")) s2.src = (usePhone() ? "img/door/s2-m.webp" : "img/door/s2.webp") + V;
      placeStills(); loops.kick();
    }
    addEventListener("resize", placeStills);
    phoneMQ.addEventListener?.("change", () => { s2.src = (usePhone() ? "img/door/s2-m.webp" : "img/door/s2.webp") + V; setMode(); });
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
      arrows(); parallax(); if (liveRail) liveRail.sync();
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
      focus = i; stage.classList.add("is-focus"); scroller.inert = true; arrows(); if (liveRail) liveRail.sync();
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
      reset(); stage.classList.remove("is-focus"); card.hidden = true; scroller.inert = false; arrows(); if (liveRail) liveRail.sync();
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
    // each piece cut out of it into its own small "stacked alpha" H.264 clip (video/rail/<id>.mp4, tools/rail_cut.sh): the
    // colour on top, the alpha matte as greyscale below. One shared WebGL context takes rgb from the top half and alpha from
    // the bottom half and the result is copied into the piece's own canvas, so the sway plays in every browser (Safari and
    // iPhone included, which cannot show WebM transparency). Plain video time, nothing tied to scroll. The photo stays as the
    // poster, under a pick, with motion off (and so under reduced motion), and wherever WebGL is missing.
    liveRail = (() => {
      const CELLS = {"1":[-11.818,-1.31,123.636,113.1],"3":[-11.744,-2.007,123.488,113.378],"4":[-11.915,-1.481,123.83,113.333],"5":[-11.732,-1.796,123.464,113.772],"6":[-11.985,-1.364,123.97,113.182],"7":[-11.837,-1.622,123.673,113.514],"8":[-12.0,-1.364,124.0,113.182],"9":[-11.712,-1.55,123.423,113.437],"10":[-11.682,-1.31,123.364,110.48],"11":[-11.588,-1.705,123.176,113.636],"12":[-11.881,-1.622,123.762,113.514]}, LV = "4";
      // the shared GL: a quad, a texture, and the shader (rgb from the top half, alpha from the bottom half, premultiplied)
      const gl = (() => {
        try {
          const cv = document.createElement("canvas"); cv.width = cv.height = 2;
          const g = cv.getContext("webgl", { alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: true, antialias: false, depth: false, stencil: false });
          if (!g) return null;
          const sh = (type, src) => { const s = g.createShader(type); g.shaderSource(s, src); g.compileShader(s); return s; };
          const pr = g.createProgram();
          g.attachShader(pr, sh(g.VERTEX_SHADER, "attribute vec2 p;varying vec2 u;void main(){u=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}"));
          g.attachShader(pr, sh(g.FRAGMENT_SHADER, "precision mediump float;varying vec2 u;uniform sampler2D t;void main(){vec3 c=texture2D(t,vec2(u.x,u.y*.5)).rgb;float a=texture2D(t,vec2(u.x,.5+u.y*.5)).r;gl_FragColor=vec4(c*a,a);}"));
          g.linkProgram(pr); if (!g.getProgramParameter(pr, g.LINK_STATUS)) return null;
          g.useProgram(pr);
          g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), g.STATIC_DRAW);
          const loc = g.getAttribLocation(pr, "p"); g.enableVertexAttribArray(loc); g.vertexAttribPointer(loc, 2, g.FLOAT, false, 0, 0);
          g.bindTexture(g.TEXTURE_2D, g.createTexture());
          [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]].forEach(([k, v]) => g.texParameteri(g.TEXTURE_2D, k, v));
          g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, false);
          g.clearColor(0, 0, 0, 0);
          return { g, cv };
        } catch { return null; }
      })();
      const ok = !!gl && !!document.createElement("video").canPlayType('video/mp4; codecs="avc1.640020"');
      let items = [], near = false, inView = false, raf = 0;
      function attach() {
        items.forEach(({ v, c }) => { v.removeAttribute("src"); v.load(); v.remove(); c.remove(); });
        items = [];
        if (!ok) return;
        [...list.children].forEach((li, i) => { const p = pieces[i], cell = p && CELLS[p.r.id]; if (!cell || p.r.mode !== "hang") return;
          const pos = `left:${cell[0]}%;top:${cell[1]}%;width:${cell[2]}%;height:${cell[3]}%`;
          // the source keeps its own stacked shape (twice the piece's height; the rail clips it, unseen): engines that
          // paint the video at its laid-out size before the upload then still hand the shader the right proportions
          const vpos = `left:${cell[0]}%;top:${cell[1]}%;width:${cell[2]}%;height:${cell[3] * 2}%`;
          const v = document.createElement("video"); v.className = "live-src"; v.muted = true; v.defaultMuted = true; v.loop = true; v.playsInline = true;
          v.setAttribute("muted", ""); v.setAttribute("playsinline", ""); v.setAttribute("aria-hidden", "true"); v.tabIndex = -1; v.disablePictureInPicture = true;
          v.preload = near ? "auto" : "none"; v.src = `video/rail/${p.r.id}.mp4?v=${LV}`; v.style.cssText = vpos;
          const c = document.createElement("canvas"); c.className = "live"; c.setAttribute("aria-hidden", "true"); c.style.cssText = pos;
          const it = { li, v, c, x: null, t: -1, drawn: false };
          v.addEventListener("loadedmetadata", () => { c.width = v.videoWidth; c.height = v.videoHeight >> 1; it.x = c.getContext("2d"); });
          v.addEventListener("canplay", sync);
          const piece = li.querySelector(".piece"); piece.appendChild(v); piece.appendChild(c); items.push(it); });
        sync();
      }
      // one piece's current frame: shader into the shared GL canvas, then copied into the piece's canvas
      function draw(it) {
        const { v, c } = it; if (!it.x || v.readyState < 2) return;
        const w = c.width, h = c.height, { g, cv } = gl;
        if (cv.width < w || cv.height < h) { cv.width = Math.max(cv.width, w); cv.height = Math.max(cv.height, h); }
        g.viewport(0, cv.height - h, w, h); g.clear(g.COLOR_BUFFER_BIT);
        try { g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, v); } catch { return; }
        g.drawArrays(g.TRIANGLE_STRIP, 0, 4);
        it.x.clearRect(0, 0, w, h); it.x.drawImage(cv, 0, 0, w, h, 0, 0, w, h);
        it.t = v.currentTime;
        if (!it.drawn && !v.paused) { it.drawn = true; it.li.classList.add("is-live"); }
      }
      function frame() {
        raf = 0; if (!running()) return;
        items.forEach((it) => { if (it.v.currentTime !== it.t || !it.drawn) draw(it); });
        raf = requestAnimationFrame(frame);
      }
      const running = () => motion() && inView && focus < 0 && !document.hidden;
      // play while the rail is on screen (and nothing is picked), pause otherwise; start each only once it can run
      function sync() {
        const want = running();
        items.forEach((it) => { const { li, v } = it;
          if (!want) { if (!v.paused) v.pause(); if (focus > -1 || !motion()) { li.classList.remove("is-live"); it.drawn = false; } return; }
          if (v.readyState < 3) { if (v.preload !== "auto") { v.preload = "auto"; v.load(); } return; }
          if (v.paused) { const pr = v.play(); if (pr && pr.catch) pr.catch(() => {}); }
        });
        if (want && !raf && items.length) raf = requestAnimationFrame(frame);
        if (!want && raf) { cancelAnimationFrame(raf); raf = 0; }
      }
      function off() { items.forEach((it) => { it.li.classList.remove("is-live"); it.drawn = false; if (!it.v.paused) it.v.pause(); }); }
      new IntersectionObserver(([e]) => { if (e.isIntersecting && !near) { near = true; if (motion()) items.forEach(({ v }) => { if (v.preload !== "auto") { v.preload = "auto"; v.load(); } }); } }, { rootMargin: "100% 0px" }).observe(stage);
      new IntersectionObserver(([e]) => { inView = e.isIntersecting; sync(); }, { threshold: 0.01 }).observe(stage);
      document.addEventListener("visibilitychange", sync);
      ["pointerdown", "touchstart", "keydown"].forEach((ev) => addEventListener(ev, () => { if (inView) sync(); }, { passive: true }));
      return { attach, off, sync, state: () => ({ gl: !!gl, live: items.filter((it) => it.li.classList.contains("is-live")).length, of: items.length, t: items[0] ? +items[0].v.currentTime.toFixed(2) : 0, playing: items.some((it) => !it.v.paused) }) };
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
  const BUILD = 16;
  fetch("version.json?t=" + Date.now(), { cache: "no-store" }).then((r) => r.json()).then((v) => {
    if (v.build > BUILD && sessionStorage.getItem("simReload") !== String(v.build)) { sessionStorage.setItem("simReload", String(v.build)); location.reload(); }
  }).catch(() => {});
})();
