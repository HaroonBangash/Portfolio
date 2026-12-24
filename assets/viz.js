(() => {
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const INK = "#4B4F47", GRID = "rgba(23,25,21,.1)", MUTE = "rgba(23,25,21,.14)", GREEN = "#16634A", FLAG = "#D9532C", LABEL = "500 12px 'IBM Plex Mono',ui-monospace,Consolas,monospace";
  const mix = (a, b, t) => { const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), A = p(a), B = p(b); return `rgb(${A.map((v, k) => Math.round(v + (B[k] - v) * Math.max(0, Math.min(1, t))))})`; };
  const seen = (el, fn) => new IntersectionObserver((e, o) => e.forEach(x => { if (x.isIntersecting) { o.disconnect(); fn(); } }), { threshold: .25 }).observe(el);
  const setup = (cv, h) => { const d = Math.min(devicePixelRatio || 1, 2), W = cv.clientWidth, H = typeof h === "function" ? h(W) : h; cv.style.height = H + "px"; cv.width = W * d; cv.height = H * d; const c = cv.getContext("2d"); c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, W, H); return [c, W, H]; };
  const ease = t => 1 - Math.pow(1 - t, 3);
  const run = (ms, f) => { if (calm) return f(1); const s = performance.now(); const go = n => { const t = Math.min(1, (n - s) / ms); f(ease(t)); if (t < 1) requestAnimationFrame(go); }; requestAnimationFrame(go); };
  const press = (box, b) => box.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", x === b));

  /* churn drivers */
  const churn = document.getElementById("v-churn");
  if (churn) {
    const rows = [["Support contact rate", .14], ["Critical errors", .006], ["Licensed seats", .006], ["Logins", .004], ["Payment failure rate", 0], ["Seat utilisation", -.001], ["Raw ticket count", -.003], ["Acquisition cost", -.006], ["Feature adoption", -.012], ["Raw failed invoices", -.088], ["Plan price", -.124]];
    churn.innerHTML = rows.map(([n, r]) => { const w = Math.max(.35, Math.abs(r) / .15 * 50), on = Math.abs(r) > .02; return `<div><span>${n}</span><i style="--l:${r < 0 ? 50 - w : 50}%;--w:${w}%;--o:${r < 0 ? "right" : "left"};--c:${on ? GREEN : "rgba(23,25,21,.3)"}"></i><b>${r > 0 ? "+" : r < 0 ? "−" : ""}${Math.abs(r).toFixed(3)}</b></div>`; }).join("");
    seen(churn, () => churn.classList.add("go"));
  }

  /* 500 providers, real or drawn from pure chance */
  const pc = document.getElementById("v-prov");
  if (pc) {
    const real = PROVIDERS.map(p => p[0]), say = document.getElementById("prov-say"), ctl = document.getElementById("prov-ctl");
    let from = real.map(() => 0), to = real, mode = "real", hover = -1, pts = [];
    const swarm = (vals, W, H) => { const R = Math.max(2.3, W / 172), bins = {}, o = new Array(vals.length); vals.map((v, i) => [v, i]).sort((a, b) => a[0] - b[0]).forEach(([v, i]) => { const k = Math.round(v / 3.8 * W / 2 / (R * 2.25)), n = bins[k] = (bins[k] || 0) + 1; o[i] = [W / 2 + k * R * 2.25, H - 44 - (n - .5) * R * 2.25]; }); return [o, R]; };
    let A = null;
    const draw = t => {
      const [c, W, H] = setup(pc, w => Math.min(440, Math.max(230, w * .6))); const [B, R] = swarm(to, W, H); if (!A || A.W !== W) { A = swarm(from, W, H)[0]; A.W = W; }
      const X = z => W / 2 + z / 3.8 * W / 2;
      c.fillStyle = "rgba(23,25,21,.045)"; c.fillRect(X(-2), 0, X(2) - X(-2), H - 36);
      c.fillStyle = INK; c.font = LABEL; c.textAlign = "center"; [-2, 0, 2].forEach(z => c.fillText(z ? (z > 0 ? "+2" : "−2") + " std errors" : "average", X(z), H - 12));
      pts = B.map((b, i) => { const x = A[i][0] + (b[0] - A[i][0]) * t, y = A[i][1] + (b[1] - A[i][1]) * t, z = to[i], out = Math.abs(z) > 2; c.beginPath(); c.arc(x, y, i === hover ? R * 1.9 : R, 0, 7); c.fillStyle = out ? FLAG : mix("#B9C6BC", "#2C6A54", Math.abs(z) / 2); c.fill(); if (i === hover) { c.lineWidth = 1.5; c.strokeStyle = "#171915"; c.stroke(); } return [x, y]; });
      if (t === 1) { A = B; A.W = W; }
    };
    const count = v => v.filter(z => Math.abs(z) > 2).length;
    const text = () => say.textContent = mode === "real" ? `Real data: ${count(real)} of 500 providers sit outside two standard errors. Chance alone predicts about 23.` : `Pure chance: ${count(to)} of 500 made-up providers land outside the band. Nobody here is better or worse than anyone else.`;
    const chance = () => real.map(() => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(6.28318 * Math.random()));
    ctl.addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; press(ctl, b); mode = b.dataset.m; from = to; to = mode === "real" ? real : chance(); hover = -1; text(); run(900, draw); });
    pc.addEventListener("pointermove", e => { if (mode !== "real") return; const r = pc.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; let b = 200, h = -1; pts.forEach((p, i) => { const q = (p[0] - x) ** 2 + (p[1] - y) ** 2; if (q < b) { b = q; h = i; } }); if (h !== hover) { hover = h; draw(1); if (h < 0) text(); else { const p = PROVIDERS[h]; say.textContent = `This provider had ${p[1]}% of ${p[2]} claims denied, ${Math.abs(p[0]).toFixed(1)} standard errors ${p[0] < 0 ? "below" : "above"} average.`; } } });
    pc.addEventListener("pointerleave", () => { if (hover >= 0) { hover = -1; draw(1); text(); } });
    text(); draw(0); seen(pc, () => run(1300, draw)); addEventListener("resize", () => { A = null; draw(1); });
  }

  /* 1,000 transactions, clustered */
  const sc = document.getElementById("v-seg");
  if (sc) {
    const T = [0, ["At-risk, high value", "21% of transactions bring in 37.6% of sales, and rate the visit 5.4 out of 10."], ["Satisfied, high value", "25% of transactions, 36.0% of sales, rated 8.4 out of 10."], ["Dissatisfied, low spend", "30% of transactions, 14.6% of sales, rated 5.6 out of 10."], ["Satisfied, low spend", "25% of transactions, 11.9% of sales, rated 8.5 out of 10."]];
    const col = [0, FLAG, GREEN, "#C4892A", "#3D7A9C"], ctl = document.getElementById("seg-ctl"), say = document.getElementById("seg-say"); let on = 1, k = 0;
    ctl.innerHTML = [1, 2, 3, 4].map(i => `<button type="button" data-i="${i}" aria-pressed="${i === 1}">${T[i][0]}</button>`).join("");
    const draw = t => {
      const [c, W, H] = setup(sc, w => Math.min(520, Math.max(330, w * .68))), X = v => 38 + v / 1060 * (W - 48), Y = r => H - 42 - (r - 3.9) / 6.2 * (H - 60);
      c.font = LABEL; c.fillStyle = INK; c.textAlign = "center"; [0, 250, 500, 750, 1000].forEach(v => c.fillText("$" + v, X(v) + (v ? 0 : 10), H - 12)); c.textAlign = "right"; [4, 6, 8, 10].forEach(r => { c.fillText(r, 26, Y(r) + 5); });
      c.strokeStyle = GRID; [4, 6, 8, 10].forEach(r => { c.beginPath(); c.moveTo(38, Y(r)); c.lineTo(W, Y(r)); c.stroke(); });
      [0, 1].forEach(pass => SEGMENTS.forEach(([s, r, g], i) => { if ((g === on) !== !!pass) return; const y = Y(7) + (Y(r) + ((i * 37) % 11 - 5) * .5 - Y(7)) * k; c.beginPath(); c.arc(X(s * k + 300 * (1 - k)), y, g === on ? 3 + 2.2 * t : 2.6, 0, 7); c.fillStyle = g === on ? col[g] : MUTE; c.fill(); }));
    };
    const text = () => say.textContent = T[on][1];
    ctl.addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; press(ctl, b); on = +b.dataset.i; text(); run(500, draw); });
    text(); draw(1); seen(sc, () => run(1400, t => { k = t; draw(1); })); addEventListener("resize", () => draw(1));
  }

  /* 10,074 checks, one dot each, filled by scrolling */
  const ck = document.getElementById("v-checks");
  if (ck) {
    const S = [[2088, "#F4EEDC"], [927, "#E7D27A"], [1827, "#B4E19A"], [3165, "#7FD6B0"], [2067, "#79C3D2"]], N = 10074, cols = [], n = document.getElementById("check-n"); S.forEach(([m, t]) => { for (let i = 0; i < m; i++) cols.push(t); });
    document.querySelectorAll("#check-keys i").forEach((e, i) => e.style.setProperty("--c", S[i][1]));
    let last = -1, base = null;
    const paint = force => {
      const r = ck.getBoundingClientRect(), p = calm ? 1 : Math.max(0, Math.min(1, (innerHeight * .98 - r.top) / (innerHeight * .62))), upto = Math.round(N * p); if (upto === last && !force) return; last = upto;
      const W0 = ck.clientWidth, s = Math.max(4.2, Math.sqrt(W0 * (W0 < 700 ? 560 : 420) / N)), per = Math.floor(W0 / s), rowsN = Math.ceil(N / per);
      if (force || !base) base = setup(ck, rowsN * s); const [c, W, H] = base; c.clearRect(0, 0, W, H); const q = s * .34;
      for (let i = 0; i < N; i++) { const row = i % rowsN, x = ((i / rowsN | 0) + .5) * (W / Math.ceil(N / rowsN)), y = (row + .5) * s; c.fillStyle = i < upto ? cols[i] : "rgba(244,238,220,.13)"; c.beginPath(); c.arc(x, y, q, 0, 7); c.fill(); }
      n.textContent = upto.toLocaleString("en");
    };
    paint(true); let q = 0; addEventListener("scroll", () => { if (!q) q = requestAnimationFrame(() => { q = 0; paint(); }); }, { passive: true }); addEventListener("resize", () => paint(true));
  }

  /* screenshot viewer */
  const shots = [...document.querySelectorAll("[data-view]")];
  if (shots.length) {
    const d = document.createElement("dialog"); d.innerHTML = `<div><span></span><button type="button">Previous</button><button type="button">Next</button><button type="button">Close</button></div><img alt="">`; document.body.append(d);
    const [pv, nx, cl] = d.querySelectorAll("button"), im = d.querySelector("img"), cp = d.querySelector("span"); let i = 0;
    const show = k => { i = (k + shots.length) % shots.length; const s = shots[i].querySelector("img"); im.src = s.src; im.alt = s.alt; cp.textContent = s.alt; };
    shots.forEach((b, k) => b.addEventListener("click", () => { show(k); d.showModal(); }));
    pv.onclick = () => show(i - 1); nx.onclick = () => show(i + 1); cl.onclick = () => d.close(); d.addEventListener("click", e => { if (e.target === d) d.close(); }); d.addEventListener("keydown", e => { if (e.key === "ArrowRight") show(i + 1); if (e.key === "ArrowLeft") show(i - 1); });
  }

  /* Coursepilot worked examples */
  const ask = document.getElementById("v-ask");
  if (ask) {
    const col = { SUPPORTED: "#1F8A5B", PARTIAL: "#C4892A", INSUFFICIENT: "#D2473F" }, ctl = ask.querySelector(".ctl"), out = ask.querySelector(".out");
    const show = i => { const e = EXAMPLES[i]; out.innerHTML = ""; const add = (t, c, x) => { const n = document.createElement(t); if (c) n.className = c; n.textContent = x; out.append(n); return n; }; add("p", "q", e.q); add("span", "tag", e.s.charAt(0) + e.s.slice(1).toLowerCase()).style.setProperty("--t", col[e.s]); add("p", "", e.a); if (e.r.length) { const u = document.createElement("ul"); e.r.forEach(x => { const l = document.createElement("li"); l.textContent = x; u.append(l); }); out.append(u); } };
    ctl.addEventListener("click", e => { const b = e.target.closest("button"); if (b) { press(ctl, b); show(+b.dataset.i); } }); show(0);
  }

  /* role filter */
  const lens = document.getElementById("lens");
  if (lens) {
    const grid = document.getElementById("works"), all = [...grid.children];
    const show = (role, url) => { const on = all.filter(c => c.dataset[role]).sort((a, b) => a.dataset[role] - b.dataset[role]); [...on, ...all.filter(c => !c.dataset[role])].forEach(c => grid.append(c)); all.forEach(c => { c.hidden = !c.dataset[role]; c.classList.remove("last"); }); if (on.length % 2 === 0) on.at(-1).classList.add("last"); lens.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", b.dataset.role === role)); if (url) try { const u = new URL(location.href); role === "all" ? u.searchParams.delete("role") : u.searchParams.set("role", role); history.replaceState(null, "", u); } catch (e) {} };
    lens.addEventListener("click", e => { const b = e.target.closest("button"); if (b) show(b.dataset.role, true); });
    const q = new URLSearchParams(location.search).get("role"); show(["ai", "fs", "ml", "da"].includes(q) ? q : "all");
  }
  const copy = document.getElementById("copy");
  if (copy) copy.addEventListener("click", async () => { const m = "haroonbangash98@gmail.com"; try { await navigator.clipboard.writeText(m); copy.textContent = "Email address copied"; } catch (e) { copy.textContent = m; } });

  /* videos play only while they are on screen */
  const vids = [...document.querySelectorAll("video[data-auto]")];
  if (vids.length) {
    const io = new IntersectionObserver(es => es.forEach(e => { const v = e.target; if (e.isIntersecting && !calm && !v.dataset.off) v.play().catch(() => {}); else v.pause(); }), { threshold: .2 });
    vids.forEach(v => { io.observe(v); const b = v.parentElement.querySelector(".vp"); if (!b) return; const n = () => b.textContent = v.paused ? "Play" : "Pause"; v.addEventListener("play", n); v.addEventListener("pause", n); n(); b.addEventListener("click", () => { if (v.paused) { delete v.dataset.off; v.play(); } else { v.dataset.off = 1; v.pause(); } }); });
  }
  document.querySelectorAll(".tour").forEach(t => { const f = [...t.querySelectorAll("figure")], c = t.querySelector(".ctl"); c.addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; press(c, b); f.forEach((x, i) => { x.hidden = i !== +b.dataset.i; const v = x.querySelector("video"); if (v) x.hidden ? v.pause() : (v.currentTime = 0, calm || v.play().catch(() => {})); }); }); });

  /* opening stage */
  const open = document.querySelector(".show"), tabs = document.getElementById("tabs");
  if (open && tabs) {
    const scr = [...open.querySelectorAll(".scr")], bt = [...tabs.children], hold = document.getElementById("hold");
    let i = 0, t = 0, off = calm;
    const show = k => { const L = scr.length; i = (k + L) % L; scr.forEach((e, n) => { const d = (n - i + L) % L, v = e.querySelector("video"); e.dataset.p = d === L - 1 ? 3 : d > 2 ? "x" : d; if (v) d || calm ? v.pause() : (v.currentTime = 0, v.play().catch(() => {})); e.tabIndex = d ? -1 : 0; e.setAttribute("aria-hidden", d ? "true" : "false"); }); bt.forEach((b, n) => b.setAttribute("aria-pressed", n === i)); };
    const go = () => { clearTimeout(t); tabs.classList.remove("run"); if (off) return; void tabs.offsetWidth; tabs.classList.add("run"); t = setTimeout(() => { show(i + 1); go(); }, 6500); };
    bt.forEach((b, n) => b.addEventListener("click", () => { off = true; show(n); go(); hold.textContent = "Play"; }));
    hold.textContent = off ? "Play" : "Pause"; hold.addEventListener("click", () => { off = !off; hold.textContent = off ? "Play" : "Pause"; go(); });
    scr.forEach(e => e.addEventListener("click", v => { if (e.dataset.p !== "0") { v.preventDefault(); off = true; show(scr.indexOf(e)); go(); hold.textContent = "Play"; } }));
    document.addEventListener("visibilitychange", () => document.hidden ? clearTimeout(t) : go());
    show(0); go();
  }

  /* AfterClass: its own screening rules and fee arithmetic, bundled from the repository */
  const tx = document.getElementById("ac-text");
  if (tx) {
    const v = document.getElementById("ac-verdict"), ex = document.getElementById("ac-ex");
    const W = { clear: ["Nothing flagged", "#1F8A5B", "It still goes to a person, who approves every request before anyone sees it."], review: ["Needs a closer look", "#C4892A"], likely_prohibited: ["Likely not allowed", "#D2473F"] };
    const run2 = () => { const r = AfterClass.screenText("request", tx.value), w = W[r.verdict]; v.style.setProperty("--t", w[1]); v.innerHTML = ""; const b = document.createElement("b"); b.textContent = tx.value.trim() ? w[0] : "Type a request to test it"; const p = document.createElement("p"); p.textContent = tx.value.trim() ? (r.flags[0] ? r.flags[0].guidance : w[2]) : ""; v.append(b, p); };
    tx.addEventListener("input", run2); ex.addEventListener("click", e => { const b = e.target.closest("button"); if (b) { tx.value = b.textContent; run2(); } }); run2();
    const pr = document.getElementById("ac-price"), m = n => "£" + (n / 100).toFixed(2);
    const fee = () => { const f = AfterClass.calculateFees(pr.value * 100, { talentFeeBps: 2000, buyerFeeBps: 500 }); document.getElementById("ac-p").textContent = m(f.baseMinor); document.getElementById("ac-b").textContent = m(f.totalMinor); document.getElementById("ac-t").textContent = m(f.talentNetMinor); document.getElementById("ac-f").textContent = m(f.platformFeeMinor); };
    pr.addEventListener("input", fee); fee();
  }

  /* live value function, on the path-planning case study */
  const cv = document.getElementById("field"), T = cv && window.Terrain && Terrain(cv);
  if (cv && !T) cv.style.background = "url(../media/field.webp) 70% 100%/cover";
  if (T) {
    const btn = document.getElementById("holdfield"); let hold = calm, vis = true, raf = 0, f = 0, mine = false;
    const loop = () => { raf = 0; if (hold || !vis) return; f++; if (!mine && f % 840 === 0) T.randomGoal(); T.tick(1); T.render(); raf = requestAnimationFrame(loop); }, start = () => { if (!raf) raf = requestAnimationFrame(loop); };
    const name = () => btn.textContent = hold ? "Play" : "Pause"; name();
    if (calm) { T.settle(); T.render(); }
    cv.addEventListener("pointermove", e => T.look(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2));
    cv.addEventListener("click", e => { const r = cv.getBoundingClientRect(), g = T.pick(e.clientX - r.left, e.clientY - r.top); if (g && T.setGoal(...g)) { mine = true; if (hold) { T.settle(); T.render(); } } });
    btn.addEventListener("click", () => { hold = !hold; name(); start(); });
    new IntersectionObserver(([e]) => { vis = e.isIntersecting; start(); }).observe(cv); addEventListener("resize", () => { T.resize(); T.render(); }); start();
  }

  // My approach: the tabs show one track at a time (arrow keys move between them); in a track, one step is open at a time
  const ap = document.getElementById("approach");
  if (ap) {
    const tabs = [...ap.querySelectorAll(".ap-tabs button")], panes = [...ap.querySelectorAll(".ap-pane")];
    const pick = (i, focus) => {
      tabs.forEach((t, k) => { t.setAttribute("aria-selected", k === i); t.tabIndex = k === i ? 0 : -1; });
      panes.forEach((p, k) => { p.hidden = k !== i; });
      if (focus) tabs[i].focus();
      place();
      if (seen) play(panes[i]);
    };
    // the words in motion (styles in site.css): split each heading into letters and each line into words, then replay
    // a track's text by taking its class off and putting it back
    const split = (el, letters) => {
      let i = 0;
      const walk = n => [...n.childNodes].forEach(c => {
        if (c.nodeType === 1) return walk(c);
        if (c.nodeType !== 3) return;
        const frag = document.createDocumentFragment();
        c.textContent.split(/(\s+)/).forEach(w => {
          if (!w) return;
          if (/^\s+$/.test(w)) return frag.append(w);
          const s = document.createElement("span");
          if (letters) { s.className = "ap-lw"; [...w].forEach(ch => { const l = document.createElement("span"); l.className = "ap-l"; l.textContent = ch; l.style.setProperty("--i", i++); s.append(l); }); }
          else { s.className = "ap-w"; s.textContent = w; s.style.setProperty("--i", i++); }
          frag.append(s);
        });
        c.replaceWith(frag);
      });
      if (letters) { el.setAttribute("aria-label", el.textContent.trim()); walk(el); [...el.children].forEach(k => k.setAttribute("aria-hidden", "true")); }
      else walk(el);
    };
    const restart = (el, cls) => { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };
    const play = p => { p.style.removeProperty("--bd"); restart(p, "ap-on"); };
    let seen = false;
    const pill = document.createElement("i"); pill.className = "ap-pill"; pill.setAttribute("aria-hidden", "true");
    ap.querySelector(".ap-tabs").prepend(pill); ap.querySelector(".ap-tabs").classList.add("has-pill");
    const place = () => { const t = tabs.find(t => t.getAttribute("aria-selected") === "true"); if (t) { pill.style.width = t.offsetWidth + "px"; pill.style.transform = `translateX(${t.offsetLeft}px)`; } };
    addEventListener("resize", place); document.fonts && document.fonts.ready.then(place);
    panes.forEach(p => {
      p.querySelectorAll("h2").forEach(h => split(h, true));
      p.querySelectorAll(".ap-sub, .ap-body p").forEach(e => split(e, false));
      p.querySelectorAll("details").forEach((d, k) => {
        d.style.setProperty("--k", k); if (d.open) d.classList.add("ap-go");
        d.querySelectorAll(".ap-chips li").forEach((l, n) => l.style.setProperty("--i", n));
        d.addEventListener("toggle", () => { if (d.open) { if (p.classList.contains("ap-on")) p.style.setProperty("--bd", "0s"); restart(d, "ap-go"); } });
      });
    });
    new IntersectionObserver((es, o) => { if (es[0].isIntersecting) { seen = true; o.disconnect(); play(panes.find(p => !p.hidden)); } }, { threshold: .2 }).observe(ap.querySelector(".ap-card"));
    tabs.forEach((t, i) => {
      t.addEventListener("click", () => pick(i));
      t.addEventListener("keydown", e => { const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (d) { e.preventDefault(); pick((i + d + tabs.length) % tabs.length, true); } });
    });
    // browsers that do not know <details name> get the same behaviour by hand
    panes.forEach(p => { const all = [...p.querySelectorAll("details")]; all.forEach(d => d.addEventListener("toggle", () => { if (d.open) all.forEach(o => { if (o !== d) o.open = false; }); })); });
    ap.classList.add("ap-js"); pick(0);
  }
})();
