/* The opening card on the home page.

   What plays, in order, on the first visit in a tab ("full"):
     1. intro    seven shapes fly in, gather into a dot, the dot becomes the logo
     2. build    the logo flies to the bar, the card is dragged out like a frame in a drawing tool,
                 the name is typed, the portrait card swings in, the rest fades in
     3. tags     skills drop from the top of the card and settle into a pile (they can be dragged)
     4. eyes     the portrait blinks, glances toward the text, blinks back; on a loop of uneven pauses

   "Ask Haroon" in the bar lifts the portrait card into a sheet over the page, and puts it back.

   Later visits in the same tab ("quick") skip 1 and 2. With reduced motion ("calm") nothing moves:
   the pile is simply shown already settled. Add ?hx=full, ?hx=quick or ?hx=calm to the address to force one. */
(() => {
  "use strict";
  const root = document.documentElement, hx = document.getElementById("top");
  if (!hx) return;
  window.__hx = 1;
  const $ = (s, p = document) => p.querySelector(s), $$ = (s, p = document) => [...p.querySelectorAll(s)];
  const mode = window.__hxMode || "quick";
  const FLAGS = ["anim", "n", "g", "l", "f", "r", "h", "i", "o", "p", "b1", "b2"].map(x => "hx-" + x);
  const flag = (...c) => root.classList.add(...c.map(x => "hx-" + x));
  const remember = () => { try { sessionStorage.setItem("hx-intro", "1"); } catch (e) {} };
  const rnd = (a, b) => a + Math.random() * (b - a);

  /* ------------------------------------------------------------------ the card's small controls */
  const mail = ($(".hx-mail") || {}).href || "";

  // bar: mark the section in view
  const tabs = $$(".hx-nav .t");
  if (tabs.length && "IntersectionObserver" in window) {
    const by = new Map(tabs.map(a => [a.getAttribute("href").slice(1), a]));
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting || !by.has(e.target.id)) return;
      tabs.forEach(t => { const on = t === by.get(e.target.id); t.classList.toggle("on", on); on ? t.setAttribute("aria-current", "true") : t.removeAttribute("aria-current"); });
    }), { rootMargin: "-42% 0px -54% 0px" });
    by.forEach((a, id) => { const el = document.getElementById(id); if (el) io.observe(el); });
  }

  // phones: the menu button drops a sheet of tiles. A tile, the shade, Escape or a pull on the grip puts it away
  const burger = $("#hx-burger"), drop = $("#hx-drop"), dropBg = $("#hx-drop-bg");
  if (burger && drop && dropBg) {
    const nav = $(".hx-nav"), behind = [...document.body.children].filter(el => ![nav, drop, dropBg].includes(el) && el.tagName !== "SCRIPT");
    const isOpen = () => burger.getAttribute("aria-expanded") === "true";
    const setMenu = on => {
      if (on === isOpen()) return;
      burger.setAttribute("aria-expanded", on); burger.setAttribute("aria-label", on ? "Close menu" : "Menu");
      drop.style.transform = ""; drop.classList.toggle("open", on); dropBg.classList.toggle("open", on);
      root.classList.toggle("hx-lock", on); behind.forEach(el => { el.inert = on; });
    };
    burger.addEventListener("click", () => setMenu(!isOpen()));
    dropBg.addEventListener("click", () => setMenu(false));
    $(".hx-logo").addEventListener("click", () => setMenu(false));
    drop.addEventListener("click", e => { if (e.target.closest("a.dp")) setMenu(false); });
    addEventListener("keydown", e => { if (e.key === "Escape" && isOpen()) { setMenu(false); burger.focus(); } });
    matchMedia("(min-width:768px)").addEventListener("change", () => setMenu(false));
    $("#dp-ask").addEventListener("click", () => { setMenu(false); $("#hx-open").click(); });

    // the grip: pull up to close
    const dgrip = $("#dp-grip"); let gy = null;
    dgrip.addEventListener("pointerdown", e => { gy = e.clientY; drop.classList.add("drag"); try { dgrip.setPointerCapture(e.pointerId); } catch (x) {} });
    dgrip.addEventListener("pointermove", e => { if (gy != null) drop.style.transform = `translateY(${Math.min(0, e.clientY - gy)}px)`; });
    ["pointerup", "pointercancel"].forEach(t => dgrip.addEventListener(t, e => { if (gy == null) return; const far = gy - e.clientY > 60; gy = null; drop.classList.remove("drag"); drop.style.transform = ""; if (far && t === "pointerup") setMenu(false); }));

    // the swipe: it is a link, so a tap or Enter works too; a swipe that stops short springs back
    const sw = $("#dp-swipe"), knob = $(".dp-knob", sw); let sx = null, dx = 0, swiped = false, sending = false;
    const room = () => sw.clientWidth - knob.offsetWidth - 2 * knob.offsetLeft;
    sw.addEventListener("pointerdown", e => { sx = e.clientX; dx = 0; swiped = false; });
    sw.addEventListener("pointermove", e => {
      if (sx == null) return; dx = Math.max(0, Math.min(room(), e.clientX - sx));
      if (!swiped && Math.abs(e.clientX - sx) > 6) { swiped = true; sw.classList.add("drag"); try { sw.setPointerCapture(e.pointerId); } catch (x) {} }
      if (swiped) { knob.style.transform = `translateX(${dx}px)`; sw.classList.toggle("full", dx > room() * .8); }
    });
    ["pointerup", "pointercancel"].forEach(t => sw.addEventListener(t, () => {
      if (sx == null) return; sx = null;
      if (t === "pointerup" && swiped && dx > room() * .8) { sending = true; sw.click(); sending = false; }
      sw.classList.remove("drag", "full"); knob.style.transform = ""; setTimeout(() => { swiped = false; }, 0);
    }));
    sw.addEventListener("click", e => { if (swiped && !sending) e.preventDefault(); });
  }

  // Ask / Contact
  const seg = $$(".hx-seg button");
  const pick = b => seg.forEach(x => {
    const on = x === b; x.setAttribute("aria-selected", on);
    const p = document.getElementById(x.getAttribute("aria-controls")); if (p) p.hidden = !on;
  });
  seg.forEach(b => b.addEventListener("click", () => pick(b)));

  // Contact: copy the email address
  const copy = $("#hx-copy");
  if (copy) copy.addEventListener("click", () => {
    const text = copy.dataset.copy, ok = () => { copy.textContent = "Copied"; setTimeout(() => { copy.textContent = "Copy"; }, 1600); };
    const old = () => { const t = document.createElement("textarea"); t.value = text; t.style.cssText = "position:fixed;left:0;top:0;opacity:0"; copy.after(t); t.select(); try { if (document.execCommand("copy")) ok(); } catch (e) {} t.remove(); copy.focus(); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(ok, old); else old();
  });

  // quick answers: written by Haroon, not generated. An answer takes the place of the three questions,
  // in a box that keeps its height, so nothing else on the card moves.
  const qa = $("#hx-qa"), qs = $("#hx-qs"), ans = $("#hx-ans"), ansQ = $("#hx-ans-q"), ansA = $("#hx-ans-a"), back = $("#hx-back"), form = $("#hx-form"), input = $("#hx-q");
  const ANSWERS = [
    ["AI systems, web products and the data behind them: RAG assistants, machine learning models, dashboards and full-stack apps.", "See the 18 projects", "#work"],
    ["PyTorch and scikit-learn for models. RAG, Gemini and n8n for LLM work. SQL and Power BI for data. Next.js and PostgreSQL for products.", "Skills, with evidence", "#skills"],
    ["Yes. I’m based in Rawalpindi, Pakistan, and open to remote roles and freelance projects.", "Email me", mail]
  ];
  let sayT = 0;
  const reply = (question, text, label, href) => {
    if (!qa || !ans) return;
    clearTimeout(sayT);
    if (!qa.classList.contains("on")) qa.style.minHeight = qa.offsetHeight + "px";
    qa.classList.add("on"); ans.hidden = false; ansQ.textContent = question;
    const link = () => { if (!label) return; const a = document.createElement("a"); a.href = href; a.textContent = label + " →"; ansA.append(" ", a); };
    if (mode === "calm") { ansA.textContent = text; link(); return; }
    let i = 0; ansA.textContent = ""; ansA.setAttribute("aria-busy", "true");
    const tick = () => { i = Math.min(text.length, i + 3); ansA.textContent = text.slice(0, i); if (i < text.length) sayT = setTimeout(tick, 16); else { link(); ansA.removeAttribute("aria-busy"); } };
    tick();
  };
  if (qs) qs.addEventListener("click", e => { const b = e.target.closest("button"); if (b) reply(b.textContent, ...ANSWERS[+b.dataset.q]); });
  if (back) back.addEventListener("click", () => { clearTimeout(sayT); qa.classList.remove("on"); ans.hidden = true; const f = $("button", qs); if (f) f.focus(); });
  if (form && input) form.addEventListener("submit", e => {
    e.preventDefault();
    const q = input.value.trim(); if (!q) { input.focus(); return; }
    reply(q, "Opening your email app with that question, ready to send.");
    location.href = mail.split("?")[0] + "?subject=" + encodeURIComponent("A question from your portfolio") + "&body=" + encodeURIComponent(q);
  });

  /* ------------------------------------------------------------------ "Ask Haroon"
     The button in the bar lifts the portrait card out of the page into a sheet that rises from the
     bottom edge, over a blurred page. It is the same card, so its answers and its eyes carry on.
     The slot it leaves keeps its size, which also keeps the tags' wall where it was. */
  const opener = $("#hx-open"), modal = $("#hx-modal"), sheet = $("#hx-sheet"), shut = $("#hx-close"), card = $("#hx-id"), slot = $(".hx-slot");
  if (opener && modal && sheet && shut && card && slot && sheet.animate) {
    let open = false, busy = false, pull = null;
    const rest = () => [...document.body.children].filter(el => el !== modal && el.tagName !== "SCRIPT");
    const inView = r => r.width > 0 && r.bottom > 60 && r.top < innerHeight - 60;
    const to = (r, base) => `translate(${r.left - base.left}px,${r.top - base.top}px) scale(${r.width / base.width})`;
    opener.setAttribute("role", "button"); opener.setAttribute("aria-haspopup", "dialog");

    const show = () => {
      if (open || busy) return; open = true;
      finish();
      const from = card.getBoundingClientRect(), bar = innerWidth - root.clientWidth;
      slot.style.height = slot.offsetHeight + "px"; slot.classList.add("out");
      root.classList.add("hx-lock"); if (bar > 0) document.body.style.paddingRight = bar + "px";
      if (qa && !qa.classList.contains("on")) qa.style.minHeight = "";
      modal.hidden = false; sheet.appendChild(card); shut.hidden = false; sheet.scrollTop = 0; if (seg[0]) pick(seg[0]);
      rest().forEach(el => { el.inert = true; });
      const base = sheet.getBoundingClientRect();
      requestAnimationFrame(() => modal.classList.add("on"));
      if (mode !== "calm") sheet.animate([{ transform: inView(from) ? to(from, base) : "translateY(104%)" }, { transform: "none" }], { duration: 540, easing: "cubic-bezier(.22,1,.3,1)" });
      shut.focus({ preventScroll: true });
    };
    const hide = () => {
      if (!open || busy) return; open = false; busy = true;
      modal.classList.remove("on");
      let ended = false;
      const end = () => {
        if (ended) return; ended = true;
        if (qa && !qa.classList.contains("on")) qa.style.minHeight = "";
        slot.insertBefore(card, slot.firstChild); shut.hidden = true; modal.hidden = true; sheet.style.transform = "";
        slot.style.height = ""; slot.classList.remove("out");
        rest().forEach(el => { el.inert = false; });
        root.classList.remove("hx-lock"); document.body.style.paddingRight = "";
        busy = false; opener.focus({ preventScroll: true });
        if (document.activeElement !== opener && burger) burger.focus({ preventScroll: true }); // on phones the opener is not shown
      };
      if (mode === "calm") return end();
      const pulled = sheet.style.transform, base = sheet.getBoundingClientRect(), home = slot.getBoundingClientRect();
      const a = sheet.animate([{ transform: pulled || "none" }, { transform: !pulled && inView(home) ? to(home, base) : "translateY(104%)" }], { duration: 360, easing: "cubic-bezier(.5,0,.3,1)", fill: "forwards" });
      a.onfinish = () => { end(); a.cancel(); }; setTimeout(end, 700);
    };
    opener.addEventListener("click", e => { e.preventDefault(); show(); });
    shut.addEventListener("click", hide);
    $(".hx-shade", modal).addEventListener("click", hide);
    addEventListener("keydown", e => { if (open && e.key === "Escape") hide(); });
    // the grip at the top of the sheet can be pulled down to put the card back
    const grip = $(".hx-grip", sheet);
    if (grip) {
      grip.addEventListener("pointerdown", e => { pull = e.clientY; try { grip.setPointerCapture(e.pointerId); } catch (x) {} });
      grip.addEventListener("pointermove", e => { if (pull != null) sheet.style.transform = `translateY(${Math.max(0, e.clientY - pull)}px)`; });
      const let_go = e => {
        if (pull == null) return; const far = e.clientY - pull > 90; pull = null;
        if (far) return hide();
        const from = sheet.style.transform; sheet.style.transform = "";
        if (from) sheet.animate([{ transform: from }, { transform: "none" }], { duration: 220, easing: "ease-out" });
      };
      grip.addEventListener("pointerup", let_go); grip.addEventListener("pointercancel", let_go);
    }
  }

  const replay = $("#hx-replay");
  if (replay) replay.addEventListener("click", () => {
    try { sessionStorage.removeItem("hx-intro"); } catch (e) {}
    try { history.scrollRestoration = "manual"; } catch (e) {}
    scrollTo(0, 0); location.reload();
  });

  /* ------------------------------------------------------------------ the question box types its own prompts */
  let typingOn = false;
  function startTyping() {
    if (typingOn || !input || mode === "calm") return; typingOn = true;
    const lines = ["Ask about a project…", "How do you test a RAG system?", "What did you build for Tecbro?", "Are you free for a project?"];
    let l = 0, i = 0, dir = 1;
    const tick = () => {
      if (document.activeElement === input || input.value || document.hidden) return void setTimeout(tick, 600);
      const s = lines[l]; i += dir; input.placeholder = s.slice(0, i) || " ";
      if (dir > 0 && i >= s.length) { dir = -1; return void setTimeout(tick, 1700); }
      if (dir < 0 && i <= 0) { dir = 1; l = (l + 1) % lines.length; return void setTimeout(tick, 350); }
      setTimeout(tick, dir > 0 ? 48 : 18);
    };
    input.placeholder = " "; tick();
  }

  /* ------------------------------------------------------------------ the portrait's eyes
     hero-eyes.webp holds nine states stacked top to bottom, all made by moving the photograph's own
     lid, lashes and eye-white:
     0 open · 1 2 3 lid coming down · 4 closed · 5 6 7 lid going up with the eyes turned · 8 open, eyes turned.
     State 0 is the portrait itself, so the overlay is simply hidden for it. */
  let eyesOn = false;
  function startEyes() {
    const el = $(".hx-eyes"); if (eyesOn || !el || mode === "calm") return; eyesOn = true;
    const show = i => { el.style.backgroundPosition = "0 " + (i / 8 * 100) + "%"; el.style.opacity = i ? 1 : 0; };
    const wait = (ms, fn) => setTimeout(() => document.hidden ? wait(500, fn) : fn(), ms);
    // a sequence is [state, how long it shows]; frames are picked on the display's own clock
    const play = (seq, done) => {
      const ends = []; let total = 0; seq.forEach(([, ms]) => ends.push(total += ms));
      const t0 = performance.now();
      const tick = now => { const t = now - t0; let k = 0; while (k < seq.length - 1 && t >= ends[k]) k++; show(seq[k][0]); if (k === seq.length - 1) return done(); requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
    };
    // a lid closes faster than it opens
    const blink = [[1, 28], [2, 28], [3, 30], [4, 64], [3, 40], [2, 46], [1, 52], [0, 0]];   // a plain blink
    const aside = [[1, 28], [2, 28], [3, 30], [4, 86], [5, 42], [6, 46], [7, 52], [8, 0]];   // blink, and open looking toward the text
    const back = [[7, 28], [6, 28], [5, 30], [4, 86], [3, 42], [2, 46], [1, 52], [0, 0]];    // blink, and open looking at the visitor
    const loop = () => wait(rnd(1500, 2600), () => play(aside, () => wait(rnd(1000, 1500), () => play(back, () => wait(rnd(1900, 3300), () => play(blink, loop))))));
    const im = new Image(); im.onload = loop; im.src = getComputedStyle(el).backgroundImage.replace(/^url\(["']?|["']?\)$/g, "");
  }

  /* ------------------------------------------------------------------ falling tags
     A small rigid-body world for boxes: separating-axis test, two-point contact manifolds and a
     sequential-impulse solver with warm starting (the method of Erin Catto's Box2D-Lite, written
     out here for this one job). Lengths are CSS pixels, time is seconds. */
  const SKILLS = ["RAG", "AI agents", "PyTorch", "Power BI", "Next.js", "SQL", "#bars", "LLM evaluation", "n8n", "scikit-learn", "TypeScript", "DAX", "#nodes", "Gemini API", "React", "PostgreSQL", "Docker", "pandas", "#db", "Embeddings", "Reranking", "TensorFlow", "Reinforcement learning", "Computer vision", "#code", "OpenCV", "Star schemas", "Power Query", "Tableau", "Node", "#curve", "Prisma", "React Native", "Clustering", "Classification", "Churn analysis", "#sum", "Attribution", "Significance testing", "Row-level security", "Automated testing", "DDPG", "PPO", "#spark", "ROS", "Gazebo", "Simulink", "Keras", "MySQL", "Excel", "Git", "Cited answers", "Cohort analysis", "Multi-agent RL", "Security testing", "Regression", "SAC", "TD3"];
  const HUES = ["g", "w", "y", "p", "b", "w", "m", "w", "y", "g", "p", "w", "b", "m"];
  const S = 'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';
  const ICONS = {
    bars: ["k", `<svg viewBox="0 0 24 24" ${S}><path d="M5 20V11M12 20V4M19 20v-6"/></svg>`],
    nodes: ["y", `<svg viewBox="0 0 24 24" ${S}><circle cx="5" cy="12" r="2.2"/><circle cx="18" cy="5.5" r="2.2"/><circle cx="18" cy="18.5" r="2.2"/><path d="M7 11l9-4.5M7 13l9 4.5"/></svg>`],
    db: ["w", `<svg viewBox="0 0 24 24" ${S}><ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v12c0 1.7 3.1 3 7 3s7-1.3 7-3V6M5 12c0 1.7 3.1 3 7 3s7-1.3 7-3"/></svg>`],
    code: ["g", `<svg viewBox="0 0 24 24" ${S}><path d="M8.5 7L3.5 12l5 5M15.5 7l5 5-5 5"/></svg>`],
    curve: ["k", `<svg viewBox="0 0 64 64"><path d="M6 52C22 50 26 18 34 18s10 32 24 34z" fill="#F6F4EE"/><circle cx="34" cy="10" r="4.5" fill="#7FD6B0"/></svg>`],
    sum: ["b", `<svg viewBox="0 0 24 24" ${S}><path d="M17.5 6.5V4.5h-11l6 7.5-6 7.5h11v-2"/></svg>`],
    spark: ["m", `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.5l2.3 6.4 6.7 2.6-6.7 2.6L12 20.5l-2.3-6.4L3 11.5l6.7-2.6z"/></svg>`]
  };
  let tagsOn = false;
  function startTags(instant) {
    const pit = $("#hx-pit"), frame = $(".hx-frame"), copy = $(".hx-copy"), idc = $(".hx-slot");
    if (tagsOn || !pit || !frame) return;
    // phones have no pile; if the window is later made wider, it is shown already settled
    const phone = matchMedia("(max-width:767.98px)");
    if (phone.matches) { phone.addEventListener("change", () => startTags(true), { once: true }); return; }
    tagsOn = true;

    const G = 2300, SLOP = .6, BIAS = .2, BOUNCE = .22, FRICTION = .55, ITER = 8, H = 1 / 120;
    const body = (x, y, hw, hh, solid) => { const m = solid ? 0 : hw * hh * .004; return { x, y, a: 0, vx: 0, vy: 0, w: 0, hw, hh, im: m ? 1 / m : 0, ii: m ? 3 / (m * (hw * hw + hh * hh)) : 0, c: 1, s: 0, ex: hw, ey: hh, el: null }; };
    const floor = body(0, 0, 6000, 400, true), wallL = body(0, 0, 400, 9000, true), wallR = body(0, 0, 400, 9000, true);
    const bodies = [floor, wallL, wallR];
    let cache = new Map(), drag = null, geoNow = null;

    const clip = (P, cx, cy, off) => {
      const d0 = cx * P[0] + cy * P[1] - off, d1 = cx * P[2] + cy * P[3] - off, o = [];
      if (d0 <= 0) o.push(P[0], P[1]); if (d1 <= 0) o.push(P[2], P[3]);
      if (d0 * d1 < 0) { const t = d0 / (d0 - d1); o.push(P[0] + t * (P[2] - P[0]), P[1] + t * (P[3] - P[1])); }
      return o.length === 4 ? o : null;
    };
    // contact points between two boxes; the normal points from A to B
    const collide = (A, B) => {
      const ca = A.c, sa = A.s, cb = B.c, sb = B.s, dx = B.x - A.x, dy = B.y - A.y;
      const dAx = ca * dx + sa * dy, dAy = -sa * dx + ca * dy, dBx = cb * dx + sb * dy, dBy = -sb * dx + cb * dy;
      const c11 = Math.abs(ca * cb + sa * sb), c12 = Math.abs(sa * cb - ca * sb), c21 = Math.abs(ca * sb - sa * cb), c22 = c11;
      const fAx = Math.abs(dAx) - A.hw - (c11 * B.hw + c12 * B.hh); if (fAx > 0) return null;
      const fAy = Math.abs(dAy) - A.hh - (c21 * B.hw + c22 * B.hh); if (fAy > 0) return null;
      const fBx = Math.abs(dBx) - B.hw - (c11 * A.hw + c21 * A.hh); if (fBx > 0) return null;
      const fBy = Math.abs(dBy) - B.hh - (c12 * A.hw + c22 * A.hh); if (fBy > 0) return null;
      let axis = 0, sep = fAx, nx = dAx > 0 ? ca : -ca, ny = dAx > 0 ? sa : -sa;
      if (fAy > .95 * sep + .01 * A.hh) { axis = 1; sep = fAy; nx = dAy > 0 ? -sa : sa; ny = dAy > 0 ? ca : -ca; }
      if (fBx > .95 * sep + .01 * B.hw) { axis = 2; sep = fBx; nx = dBx > 0 ? cb : -cb; ny = dBx > 0 ? sb : -sb; }
      if (fBy > .95 * sep + .01 * B.hh) { axis = 3; sep = fBy; nx = dBy > 0 ? -sb : sb; ny = dBy > 0 ? cb : -cb; }
      // reference face (on R), incident edge (on I)
      const R = axis < 2 ? A : B, I = axis < 2 ? B : A, fnx = axis < 2 ? nx : -nx, fny = axis < 2 ? ny : -ny;
      const alongX = axis === 0 || axis === 2;
      const front = R.x * fnx + R.y * fny + (alongX ? R.hw : R.hh);
      const snx = alongX ? -R.s : R.c, sny = alongX ? R.c : R.s, side = R.x * snx + R.y * sny, half = alongX ? R.hh : R.hw;
      const ci = I.c, si = I.s, lx = -(ci * fnx + si * fny), ly = -(-si * fnx + ci * fny);
      let x0, y0, x1, y1;
      if (Math.abs(lx) > Math.abs(ly)) { if (lx > 0) { x0 = I.hw; y0 = -I.hh; x1 = I.hw; y1 = I.hh; } else { x0 = -I.hw; y0 = I.hh; x1 = -I.hw; y1 = -I.hh; } }
      else if (ly > 0) { x0 = I.hw; y0 = I.hh; x1 = -I.hw; y1 = I.hh; } else { x0 = -I.hw; y0 = -I.hh; x1 = I.hw; y1 = -I.hh; }
      let P = [I.x + ci * x0 - si * y0, I.y + si * x0 + ci * y0, I.x + ci * x1 - si * y1, I.y + si * x1 + ci * y1];
      P = clip(P, -snx, -sny, -side + half); if (!P) return null;
      P = clip(P, snx, sny, side + half); if (!P) return null;
      const out = [];
      for (let k = 0; k < 4; k += 2) { const s = fnx * P[k] + fny * P[k + 1] - front; if (s <= 0) out.push({ x: P[k] - s * fnx, y: P[k + 1] - s * fny, nx, ny, sep: s, Pn: 0, Pt: 0 }); }
      return out.length ? out : null;
    };

    const step = dt => {
      const n = bodies.length;
      for (let i = 0; i < n; i++) { const b = bodies[i]; if (b.im) b.vy += G * dt; b.c = Math.cos(b.a); b.s = Math.sin(b.a); b.ex = Math.abs(b.c) * b.hw + Math.abs(b.s) * b.hh; b.ey = Math.abs(b.s) * b.hw + Math.abs(b.c) * b.hh; }
      if (drag) {   // a damped spring from the grabbed point to the pointer
        const b = drag.b, rx = b.c * drag.lx - b.s * drag.ly, ry = b.s * drag.lx + b.c * drag.ly;
        const ax = 320 * (drag.x - b.x - rx) - 34 * (b.vx - b.w * ry), ay = 320 * (drag.y - b.y - ry) - 34 * (b.vy + b.w * rx) - G;
        b.vx += ax * dt; b.vy += ay * dt; b.w += (rx * ay - ry * ax) * dt * 3 / (b.hw * b.hw + b.hh * b.hh); b.w *= .94;
      }
      const next = new Map(), list = [];
      for (let i = 0; i < n; i++) {
        const A = bodies[i];
        for (let j = i + 1; j < n; j++) {
          const B = bodies[j];
          if ((!A.im && !B.im) || Math.abs(A.x - B.x) > A.ex + B.ex || Math.abs(A.y - B.y) > A.ey + B.ey) continue;
          const cs = collide(A, B); if (!cs) continue;
          const key = i * 4096 + j, old = cache.get(key);
          if (old) for (const c of cs) for (const o of old) { const ex = c.x - o.x, ey = c.y - o.y; if (ex * ex + ey * ey < 9) { c.Pn = o.Pn; c.Pt = o.Pt; break; } }
          next.set(key, cs); list.push([A, B, cs]);
        }
      }
      cache = next;
      for (const [A, B, cs] of list) for (const c of cs) {
        const r1x = c.x - A.x, r1y = c.y - A.y, r2x = c.x - B.x, r2y = c.y - B.y, tx = c.ny, ty = -c.nx;
        const rn1 = r1x * c.nx + r1y * c.ny, rn2 = r2x * c.nx + r2y * c.ny, rt1 = r1x * tx + r1y * ty, rt2 = r2x * tx + r2y * ty, q1 = r1x * r1x + r1y * r1y, q2 = r2x * r2x + r2y * r2y, im = A.im + B.im;
        c.mn = 1 / (im + A.ii * (q1 - rn1 * rn1) + B.ii * (q2 - rn2 * rn2));
        c.mt = 1 / (im + A.ii * (q1 - rt1 * rt1) + B.ii * (q2 - rt2 * rt2));
        c.bias = -BIAS / dt * Math.min(0, c.sep + SLOP);
        const vn = (B.vx - B.w * r2y - A.vx + A.w * r1y) * c.nx + (B.vy + B.w * r2x - A.vy - A.w * r1x) * c.ny;
        if (vn < -170) c.bias = Math.max(c.bias, -BOUNCE * vn);
        c.r1x = r1x; c.r1y = r1y; c.r2x = r2x; c.r2y = r2y;
      }
      // last step's impulses go back in only now: applied any earlier, the push that holds a deep pile up reads as an impact at the next contact and bounces it, and the pile never rests
      for (const [A, B, cs] of list) for (const c of cs) {
        const { r1x, r1y, r2x, r2y } = c, px = c.Pn * c.nx + c.Pt * c.ny, py = c.Pn * c.ny - c.Pt * c.nx;
        A.vx -= A.im * px; A.vy -= A.im * py; A.w -= A.ii * (r1x * py - r1y * px);
        B.vx += B.im * px; B.vy += B.im * py; B.w += B.ii * (r2x * py - r2y * px);
      }
      for (let it = 0; it < ITER; it++) for (const [A, B, cs] of list) for (const c of cs) {
        const { r1x, r1y, r2x, r2y, nx, ny } = c, tx = ny, ty = -nx;
        let dvx = B.vx - B.w * r2y - A.vx + A.w * r1y, dvy = B.vy + B.w * r2x - A.vy - A.w * r1x;
        let d = c.mn * (c.bias - (dvx * nx + dvy * ny)); const n0 = c.Pn; c.Pn = Math.max(n0 + d, 0); d = c.Pn - n0;
        let px = d * nx, py = d * ny;
        A.vx -= A.im * px; A.vy -= A.im * py; A.w -= A.ii * (r1x * py - r1y * px);
        B.vx += B.im * px; B.vy += B.im * py; B.w += B.ii * (r2x * py - r2y * px);
        dvx = B.vx - B.w * r2y - A.vx + A.w * r1y; dvy = B.vy + B.w * r2x - A.vy - A.w * r1x;
        d = -c.mt * (dvx * tx + dvy * ty); const cap = FRICTION * c.Pn, t0 = c.Pt; c.Pt = Math.max(-cap, Math.min(cap, t0 + d)); d = c.Pt - t0;
        px = d * tx; py = d * ty;
        A.vx -= A.im * px; A.vy -= A.im * py; A.w -= A.ii * (r1x * py - r1y * px);
        B.vx += B.im * px; B.vy += B.im * py; B.w += B.ii * (r2x * py - r2y * px);
      }
      const kv = 1 / (1 + dt * .25), kw = 1 / (1 + dt * 1.1);
      for (let i = 3; i < n; i++) { const b = bodies[i]; b.vx *= kv; b.vy *= kv; b.w *= kw; b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.w * dt; }
    };

    // where the walls are: the card's inner edge, its floor, and the portrait card (when it sits beside the text)
    const geo = () => {
      const pr = pit.getBoundingClientRect(), ir = idc ? idc.getBoundingClientRect() : pr, cr = copy ? copy.getBoundingClientRect() : pr;
      const beside = idc && ir.left > cr.left + 140 && ir.bottom > pr.top && ir.top < pr.bottom;
      const L = 10, R = beside ? ir.left - pr.left - 14 : pr.width - 10, F = pr.height - 10;
      return { L, R, F, beside, free: beside ? pr.bottom - cr.bottom - 26 : pr.height - 24 };
    };
    // tags lying across the buttons or the paragraph once the pile has stopped
    const inTheWay = () => {
      const pr = pit.getBoundingClientRect(), hit = new Set();
      for (const el of copy ? copy.querySelectorAll(".hx-cta a, .hx-lede") : []) {
        const r = el.getBoundingClientRect(); if (!r.width || r.bottom < pr.top || r.top > pr.bottom) continue;
        const box = body((r.left + r.right) / 2 - pr.left, (r.top + r.bottom) / 2 - pr.top, r.width / 2 + 5, r.height / 2 + 5, true);
        for (let i = 3; i < bodies.length; i++) { const b = bodies[i]; if (Math.abs(b.x - box.x) < box.hw + b.ex && Math.abs(b.y - box.y) < box.hh + b.ey && collide(box, b)) hit.add(b); }
      }
      return [...hit];
    };
    // ...are tossed back towards the open side
    const toss = list => { const way = geoNow.beside ? 1 : Math.random() < .5 ? 1 : -1; for (const b of list) { b.vx = way * rnd(240, 380); b.vy = -rnd(400, 540); b.w = rnd(-4, 4); } };
    const walls = () => {
      const g = geoNow = geo();
      floor.x = (g.L + g.R) / 2; floor.y = g.F + 400; wallL.x = g.L - 400; wallL.y = g.F - 4000; wallR.x = g.R + 400; wallR.y = g.F - 4000;
      for (let i = 3; i < bodies.length; i++) { const b = bodies[i], r = Math.max(b.hw, b.hh); b.x = Math.max(g.L + r, Math.min(g.R - r, b.x)); b.y = Math.min(g.F - Math.min(b.hw, b.hh), b.y); }
    };
    const paint = () => { for (let i = 3; i < bodies.length; i++) { const b = bodies[i]; b.el.style.transform = "translate(" + (b.x - b.hw).toFixed(1) + "px," + (b.y - b.hh).toFixed(1) + "px) rotate(" + b.a.toFixed(3) + "rad)"; } };

    const go = () => {
      // make the tags, measure them, and keep as many as the space under the text can hold
      const items = SKILLS.map((t, i) => {
        const el = document.createElement("span"), ic = t[0] === "#" && ICONS[t.slice(1)];
        el.className = "hx-tag " + (ic ? "ic " + ic[0] : HUES[i % HUES.length]);
        if (ic) el.innerHTML = ic[1]; else el.textContent = t;
        pit.appendChild(el); return el;
      }).map(el => ({ el, hw: el.offsetWidth / 2, hh: el.offsetHeight / 2 }));
      walls();
      const g = geoNow, room = (g.R - g.L) * Math.max(130, g.free) * .6;
      let area = 0, N = 0;
      for (const it of items) { const a = it.hw * it.hh * 4; if (area + a > room && N >= 12) break; area += a; N++; }
      items.slice(N).forEach(it => it.el.remove()); items.length = N;

      const spawn = (it, k) => {
        const b = body(0, 0, it.hw, it.hh, false), r = Math.hypot(it.hw, it.hh), lo = geoNow.L + r, hi = Math.max(lo + 1, geoNow.R - r);
        const lean = geoNow.beside ? .3 : 0;   // beside the text the heap peaks right of the buttons
        b.x = Math.random() < .35 ? rnd(lo, hi) : lo + (hi - lo) * (lean + (1 - lean) * (Math.random() + Math.random()) / 2);
        b.y = instant ? -r - 20 - k * 30 : -r - rnd(10, 130);
        b.a = rnd(-.95, .95); b.w = rnd(-3.2, 3.2); b.vx = rnd(-70, 70); b.vy = instant ? 0 : rnd(120, 460);
        b.el = it.el; it.el._b = b; it.el.style.visibility = "visible"; bodies.push(b);
      };
      const still = () => { for (let i = 3; i < bodies.length; i++) { const b = bodies[i]; if (b.vx * b.vx + b.vy * b.vy > 45 || Math.abs(b.w) > .16) return false; } return true; };

      if (instant) {   // reduced motion: work the pile out quietly, then show it
        items.forEach(spawn);
        const settle = (most, least) => {
          for (let go = 0; go < 6; go++) {
            for (let k = 0, calmFor = 0; k < most && calmFor < 40; k++) { step(1 / 100); calmFor = k > least && still() ? calmFor + 1 : 0; }
            const list = inTheWay(); if (!list.length) break; toss(list);
          }
          for (let i = 3; i < bodies.length; i++) { const b = bodies[i]; b.vx = b.vy = b.w = 0; }
          paint();
        };
        settle(1100, 150);
        new ResizeObserver(() => { walls(); settle(500, 20); }).observe(frame);
        return;
      }

      let running = false, last = 0, acc = 0, sim = 0, next = 0, quiet = 0, t0 = -1, since = 0, tosses = 0;
      const tick = now => {
        if (!running) return;
        if (t0 < 0) t0 = sim;
        const dt = Math.min(.05, (now - last) / 1000); last = now; acc += dt;
        let k = 0;
        while (acc >= H && k < 6) {
          while (next < items.length && sim - t0 >= next * .046) spawn(items[next], next++);
          step(H); acc -= H; sim += H; k++;
        }
        if (k === 6) acc = 0;
        for (let i = 3; i < bodies.length; i++) { const b = bodies[i]; if (b.y > geoNow.F + 300) { b.y = -60; b.vy = 0; b.x = (geoNow.L + geoNow.R) / 2; } }
        paint();
        const busy = next < items.length || drag;
        quiet = busy || !still() ? 0 : quiet + dt;
        // a pile still shifting 5 seconds after the last tag or touch is eased to a stop over the next 2
        since = busy ? 0 : since + dt;
        if (since > 5) { const f = Math.exp(-dt * 9 * (since - 5)); for (let i = 3; i < bodies.length; i++) { const b = bodies[i]; b.vx *= f; b.vy *= f; b.w *= f; } }
        if (quiet > .7 || since > 7) {
          const list = tosses < 5 ? inTheWay() : [];
          if (list.length) { toss(list); tosses++; quiet = since = 0; }
          else { for (let i = 3; i < bodies.length; i++) { const b = bodies[i]; b.vx = b.vy = b.w = 0; } running = false; return; }
        }
        requestAnimationFrame(tick);
      };
      const wake = () => { quiet = since = tosses = 0; if (!running) { running = true; last = performance.now(); acc = 0; requestAnimationFrame(tick); } };

      // tags can be picked up and thrown with a mouse or pen (touch is left alone so the page still scrolls)
      const spot = e => { const r = pit.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
      pit.addEventListener("pointerdown", e => {
        const el = e.target.closest(".hx-tag"), b = el && el._b; if (!b || e.pointerType === "touch" || e.button) return;
        const [px, py] = spot(e), dx = px - b.x, dy = py - b.y;
        drag = { b, el, lx: b.c * dx + b.s * dy, ly: -b.s * dx + b.c * dy, x: px, y: py };
        el.classList.add("grab"); try { el.setPointerCapture(e.pointerId); } catch (x) {} e.preventDefault(); wake();
      });
      pit.addEventListener("pointermove", e => { if (drag) { [drag.x, drag.y] = spot(e); wake(); } });
      const drop = () => { if (drag) { drag.el.classList.remove("grab"); drag = null; wake(); } };
      pit.addEventListener("pointerup", drop); pit.addEventListener("pointercancel", drop);
      new ResizeObserver(() => { walls(); if (bodies.length > 3) wake(); }).observe(frame);

      // begin once the pile's area is on screen
      new IntersectionObserver((es, o) => { if (es.some(e => e.isIntersecting)) { o.disconnect(); wake(); } }, { threshold: .12 }).observe(pit);
    };
    const fonts = document.fonts && document.fonts.ready ? Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 1500))]) : Promise.resolve();
    fonts.then(go);
  }

  /* ------------------------------------------------------------------ intro and build (first visit in a tab) */
  const timers = new Set(), anims = [];
  let raf = 0, done = false;
  const at = (ms, fn) => { const id = setTimeout(() => { timers.delete(id); fn(); }, ms); timers.add(id); };
  const anim = (el, frames, opts) => { const a = el.animate(frames, Object.assign({ fill: "both" }, opts)); anims.push(a); return a; };
  const nameEl = $(".hx-name"), nameText = nameEl ? nameEl.textContent : "";

  function finish() {   // also the way out if the visitor scrolls, clicks or presses a key mid-way
    if (done) return; done = true;
    timers.forEach(clearTimeout); timers.clear(); cancelAnimationFrame(raf);
    anims.forEach(a => { try { a.cancel(); } catch (e) {} });
    const intro = $(".hx-intro"); if (intro) intro.remove();
    root.classList.remove(...FLAGS);
    if (nameEl) { nameEl.textContent = nameText; nameEl.removeAttribute("aria-label"); }
    $$(".hx-sel,.hx-cur").forEach(el => { el.style.display = "none"; });
    ["wheel", "touchstart", "keydown", "pointerdown"].forEach(t => removeEventListener(t, finish));
    remember(); startTags(false); startTyping(); startEyes();
  }

  function build() {
    remember();
    const intro = $(".hx-intro"), dot = $(".hx-dot"), bg = $(".hx-intro-bg"), logo = $(".hx-logo"), wrap = $(".hx-wrap"), frame = $(".hx-frame"), sel = $(".hx-sel"), size = $(".hx-size"), cur = $("#hx-cur"), ask = $(".hx-cur.ask");
    // the logo leaves the middle of the screen for its place in the bar
    const r = logo.getBoundingClientRect();
    anim(dot, [{ transform: "translate(-50%,-50%)" }, { transform: `translate(calc(-50% + ${r.left + r.width / 2 - innerWidth / 2}px),calc(-50% + ${r.top + r.height / 2 - innerHeight / 2}px))` }], { duration: 470, easing: "cubic-bezier(.65,0,.2,1)" });
    anim(bg, [{ opacity: 1 }, { opacity: 0 }], { duration: 330 });
    flag("n");
    at(140, () => flag("l"));
    at(480, () => { flag("g"); if (intro) intro.remove(); });

    // the card is dragged out from its top-left corner
    const fx = frame.offsetLeft, fy = frame.offsetTop, W = frame.offsetWidth, Ht = frame.offsetHeight;
    const box = (w, h) => { sel.style.width = w + "px"; sel.style.height = h + "px"; size.textContent = Math.round(w) + " × " + Math.round(h); cur.style.transform = `translate(${fx + w - 2}px,${fy + h - 2}px)`; };
    at(300, () => { sel.style.cssText = `display:block;left:${fx}px;top:${fy}px;background:var(--card)`; cur.style.display = "block"; box(28, 20); });
    at(520, () => {
      const s = performance.now();
      const drawStep = n => { const t = Math.min(1, (n - s) / 360), e = 1 - Math.pow(1 - t, 3); box(Math.max(28, W * e), Math.max(20, Ht * (.25 * t + .75 * e))); if (t < 1) raf = requestAnimationFrame(drawStep); };
      raf = requestAnimationFrame(drawStep);
    });
    at(900, () => {
      cancelAnimationFrame(raf); box(W, Ht);
      flag("f", "h"); sel.style.background = "none"; sel.style.width = sel.style.height = "auto"; sel.style.right = sel.style.bottom = "0";
      // first name is there at once; the rest is typed
      const cut = nameText.indexOf(" ") < 0 ? nameText.length : nameText.indexOf(" ");
      nameEl.setAttribute("aria-label", nameText); nameEl.textContent = "";
      const us = [...nameText].map((ch, i) => { const u = document.createElement("u"); u.textContent = ch; u.setAttribute("aria-hidden", "true"); if (i >= cut) u.className = "off"; nameEl.appendChild(u); return u; });
      const caret = document.createElement("i"); caret.className = "hx-caret"; caret.setAttribute("aria-hidden", "true"); nameEl.appendChild(caret);
      const put = i => { const u = us[i]; caret.style.left = u.offsetLeft + u.offsetWidth + "px"; };
      put(cut - 1);
      const nr = nameEl.getBoundingClientRect(), wr = wrap.getBoundingClientRect();
      cur.style.transition = "transform .42s cubic-bezier(.3,.8,.3,1),opacity .3s"; cur.style.transform = `translate(${nr.left - wr.left - 18}px,${nr.bottom - wr.top - 6}px)`;
      let i = cut;
      const type = () => { if (i < us.length) { us[i].className = ""; put(i); i++; at(64, type); } };
      at(250, type);
    });
    at(1180, () => flag("i"));
    at(1450, () => flag("o"));
    at(1500, () => { if (ask) { ask.style.display = "block"; } startTyping(); startEyes(); });
    at(1600, () => flag("p"));
    at(1760, () => { cur.style.opacity = "0"; });
    at(1820, () => flag("b1"));
    at(1960, () => flag("b2"));
    at(2300, () => { if (ask) ask.style.opacity = "0"; });
    at(2450, () => { sel.style.opacity = "0"; flag("r"); });
    at(2560, () => startTags(false));
    at(3400, finish);
  }

  function intro() {
    const hello = $(".hx-hello"), box = $(".hx-shapes"), dot = $(".hx-dot"), logo = $(".hx-logo");
    if (!box || !dot || !logo || !dot.animate) return finish();
    const vw = innerWidth, vh = innerHeight, u = Math.max(58, Math.min(vw * .115, 196));
    box.style.setProperty("--u", u + "px");
    // [shape, resting x, y (in units of u), tilt, where it flies in from (px), when]
    const SH = [["circle", -.92, .22, 0, -vw * .75, 60, 200], ["square", .62, .3, 38, vw * .75, -40, 320], ["tri", -.14, -.44, -14, -40, -vh * .8, 440],
      ["grid", -2.08, .3, -12, -vw * .8, 140, 560], ["arrow", 1.44, -.56, 0, vw * .65, -vh * .65, 580], ["box", 1.98, .32, 14, vw * .8, 80, 650], ["curve", .4, -1.3, 0, 80, -vh * .85, 720]];
    anim(hello, [{ opacity: 0 }, { opacity: 1, offset: .2 }, { opacity: 1, offset: .75 }, { opacity: 0 }], { duration: 560, delay: 60 });
    SH.forEach(([n, x, y, rot, fx, fy, t], i) => {
      const el = $(".s-" + n, box), rest = `translate(${x * u}px,${y * u}px) rotate(${rot}deg)`;
      anim(el, [{ opacity: 1, transform: `translate(${fx}px,${fy}px) rotate(${rot - 70}deg) scale(.7)` }, { opacity: 1, transform: rest }], { duration: 640, delay: t, easing: "cubic-bezier(.2,1.3,.35,1)" });
      // they jostle a little while they wait
      at(t + 640, () => anim(el, [{ transform: rest }, { transform: `translate(${x * u + (i % 2 ? 7 : -7)}px,${y * u + (i % 3 ? -9 : 8)}px) rotate(${rot + (i % 2 ? 7 : -7)}deg)` }], { duration: 420 + i * 40, direction: "alternate", iterations: Infinity, easing: "ease-in-out" }));
      // then fold into the middle
      at(1640 + i * 55, () => anim(el, [{ opacity: 1, transform: rest }, { opacity: 1, transform: `translate(0,0) rotate(${rot + 140}deg) scale(0)` }], { duration: 400, easing: "cubic-bezier(.55,0,.85,.35)" }));
    });
    anim(dot, [{ transform: "translate(-50%,-50%) scale(0)" }, { transform: "translate(-50%,-50%) scale(1)" }], { duration: 380, delay: 1800, easing: "cubic-bezier(.3,1.6,.5,1)" });
    // the dot stretches into the logo
    at(2460, () => {
      const r = logo.getBoundingClientRect(), cs = getComputedStyle(logo);
      dot.style.padding = cs.padding;
      anim(dot, [{ width: "46px", height: "46px", borderRadius: "23px" }, { width: r.width + "px", height: r.height + "px", borderRadius: cs.borderRadius }], { duration: 300, easing: "cubic-bezier(.3,1.25,.4,1)" });
      const mark = $("svg", dot), word = $("span", dot);
      anim(mark, [{ opacity: 0, transform: "scale(.4) rotate(-40deg)" }, { opacity: 1, transform: "none" }], { duration: 320, delay: 300, easing: "cubic-bezier(.3,1.5,.5,1)" });
      anim(word, [{ opacity: 1, clipPath: "inset(0 100% 0 0)" }, { opacity: 1, clipPath: "inset(0 0 0 0)" }], { duration: 340, delay: 380, easing: `steps(${word.textContent.length},end)` });
    });
    at(3560, build);
    ["wheel", "touchstart", "keydown", "pointerdown"].forEach(t => addEventListener(t, finish, { passive: true }));
  }

  try {
    if (mode === "full") intro();
    else if (mode === "calm") { done = true; root.classList.remove(...FLAGS); startTags(true); }
    else { done = true; root.classList.remove(...FLAGS); remember(); setTimeout(() => startTags(false), 250); startTyping(); startEyes(); }
  } catch (e) { done = false; finish(); }
})();
