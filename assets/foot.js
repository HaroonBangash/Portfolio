/* The closing block on the home page: the shapes that drop onto the name, the copy button,
   and Rawalpindi's clock, globe and day bar (the phone menu has a clock and globe too). Everything it touches reads fine without it. */
(() => {
  "use strict";
  const ft = document.getElementById("reach"); if (!ft) return;
  const $ = s => ft.querySelector(s), calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  ft.classList.add("ft-js");

  // the shapes fall into place the first time the name is on screen
  const mark = $(".ft-mark");
  if (mark && "IntersectionObserver" in window) new IntersectionObserver((es, o) => { if (es.some(e => e.isIntersecting)) { o.disconnect(); ft.classList.add("on"); } }, { threshold: .35 }).observe(mark);
  else ft.classList.add("on");

  // copy buttons (the plain mail link stands in for them when scripts are off)
  ft.querySelectorAll("[data-copy]").forEach(btn => {
    btn.hidden = false;
    const text = btn.dataset.copy, label = btn.textContent;
    const ok = () => { btn.textContent = "Copied"; setTimeout(() => { btn.textContent = label; }, 1600); };
    const old = () => { const t = document.createElement("textarea"); t.value = text; t.setAttribute("readonly", ""); t.style.cssText = "position:fixed;opacity:0"; document.body.appendChild(t); t.select(); let done = false; try { done = document.execCommand("copy"); } catch (e) {} t.remove(); if (done) ok(); else btn.textContent = text; };
    btn.addEventListener("click", () => { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(ok, old); else old(); });
  });

  // the clock: Pakistan keeps UTC+5 all year, so the visitor's own time zone never comes into it
  const hm = $("#ft-hm"), ss = $("#ft-ss"), date = $("#ft-date"), bar = $("#ft-now"), hm2 = document.getElementById("dp-hm"), ss2 = document.getElementById("dp-ss");
  const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const two = n => (n < 10 ? "0" : "") + n;
  const clock = () => {
    const t = new Date(Date.now() + 5 * 36e5), h = t.getUTCHours(), m = t.getUTCMinutes(), s = t.getUTCSeconds();
    if (hm) hm.textContent = two(h) + ":" + two(m);
    if (ss) ss.textContent = ":" + two(s);
    if (hm2) hm2.textContent = two(h) + ":" + two(m);
    if (ss2) ss2.textContent = ":" + two(s);
    if (date) date.textContent = DAYS[t.getUTCDay()] + ", " + t.getUTCDate() + " " + MONTHS[t.getUTCMonth()];
    if (bar) bar.style.width = ((h * 3600 + m * 60 + s) / 864).toFixed(2) + "%";
    setTimeout(clock, 1000 - Date.now() % 1000 + 5);
  };
  clock();

  // the globe: a grid of dots on a sphere, turned so Rawalpindi faces the visitor, swaying a little
  const RAD = Math.PI / 180, LAT = 33.6 * RAD, LON = 73.05 * RAD, TILT = 3 * RAD, ct = Math.cos(TILT), st = Math.sin(TILT);
  const pts = [];
  for (let la = -82.5; la <= 82.5; la += 7.5) for (let lo = 0; lo < 360; lo += 7.5) pts.push([Math.sin(la * RAD), Math.cos(la * RAD), lo * RAD]);
  const globe = (cv, pin) => {
  const ctx = cv && cv.getContext && cv.getContext("2d");
  if (!ctx) return;
  let size = 0, onScreen = false, raf = 0;
  const fit = () => { const w = cv.clientWidth, d = Math.min(2, window.devicePixelRatio || 1); if (!w) return; size = w; cv.width = cv.height = Math.round(w * d); ctx.setTransform(d, 0, 0, d, 0, 0); };
  const draw = now => {
    raf = 0; if (!size) return;
    const r = size / 2, k = r * .94, lon0 = LON + (calm ? 0 : .27 * Math.sin(now / 5200));
    ctx.clearRect(0, 0, size, size);
    ctx.globalAlpha = 1; ctx.fillStyle = "#16634A"; ctx.beginPath(); ctx.arc(r, r, r, 0, 7); ctx.fill();
    ctx.fillStyle = "#EAF6EF";
    for (const [sl, cl, lo] of pts) {
      const x = cl * Math.sin(lo - lon0), z0 = cl * Math.cos(lo - lon0), z = sl * st + z0 * ct; if (z < .05) continue;
      ctx.globalAlpha = .16 + .62 * z; ctx.beginPath(); ctx.arc(r + x * k, r - (sl * ct - z0 * st) * k, (.45 + .95 * z) * size / 190, 0, 7); ctx.fill();
    }
    const cl = Math.cos(LAT), sl = Math.sin(LAT), px = cl * Math.sin(LON - lon0), pz = cl * Math.cos(LON - lon0);
    if (pin) pin.style.transform = "translate(" + (r + px * k).toFixed(1) + "px," + (r - (sl * ct - pz * st) * k).toFixed(1) + "px)";
    if (!calm && onScreen) raf = requestAnimationFrame(draw);
  };
  const kick = () => { if (!raf) raf = requestAnimationFrame(draw); };
  if ("ResizeObserver" in window) new ResizeObserver(() => { fit(); kick(); }).observe(cv); else addEventListener("resize", () => { fit(); kick(); });
  if ("IntersectionObserver" in window) new IntersectionObserver(es => { onScreen = es[es.length - 1].isIntersecting; if (onScreen) kick(); }).observe(cv); else onScreen = true;
  fit(); kick();
  };
  globe($("#ft-globe"), $("#ft-pin"));
  globe(document.getElementById("dp-globe"), document.getElementById("dp-pin"));
})();
