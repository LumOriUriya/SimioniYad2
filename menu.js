// Phone menu: the header's nav + tools become a sheet under the header (<= 760px).
// Focus stays inside while open, Esc or a link closes it, focus returns to the button.
(function () {
  const btn = document.querySelector(".menu-btn"), menu = document.getElementById("siteMenu");
  if (!btn || !menu) return;
  const root = document.documentElement, mq = matchMedia("(max-width: 760px)");
  const focusables = () => [btn, ...menu.querySelectorAll("a[href], select, button")].filter((el) => el.offsetParent !== null);
  function setOpen(open, focusBack) {
    btn.setAttribute("aria-expanded", String(open));
    root.classList.toggle("menu-on", open);
    if (open) { const first = menu.querySelector("nav a"); first && first.focus({ preventScroll: true }); }
    else if (focusBack) btn.focus({ preventScroll: true });
  }
  const isOpen = () => btn.getAttribute("aria-expanded") === "true";
  btn.addEventListener("click", () => setOpen(!isOpen(), true));
  menu.addEventListener("click", (e) => { if (e.target.closest("nav a") && isOpen()) setOpen(false, false); });
  document.addEventListener("keydown", (e) => {
    if (!isOpen()) return;
    if (e.key === "Escape") { e.preventDefault(); setOpen(false, true); return; }
    if (e.key !== "Tab") return;
    const f = focusables(); if (!f.length) return;
    const i = f.indexOf(document.activeElement);
    if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
    else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
  });
  mq.addEventListener("change", () => { if (!mq.matches && isOpen()) setOpen(false, false); });
})();
