/* =========================================================
   CAMPAIGN SETTINGS — edit these values, the whole page updates.
   ========================================================= */
const CONFIG = {
  appName: "The Corporate Minds", // brand name
  studio: "The Corporate Minds", // shown in the intro credit + footer
  // Pay rules: per minute of testing, counted per day.
  ratePerMinute: 1,               // ₹ per minute
  maxMinutesPerDay: 10,           // minutes counted per day (more is not paid)
  minMinutesPerDay: 5,            // under this a day pays nothing
  currency: "INR",                // ISO code
  locale: "en-IN",                // number formatting
  totalSlots: 15,                 // tester seats
  claimedSlots: 4,                // update as people join (or load from your backend)
  testDays: 14,                   // length of the test
  signupDeadline: "2026-12-31T23:59:59", // countdown target (local time)

  // Where sign-ups go. Paste a Formspree / Getform / Google Apps Script URL
  // that accepts a JSON POST. Empty = demo mode (nothing is sent).
  formEndpoint: "",

  // The app this round tests. Change these for every new campaign.
  currentApp: {
    name: "EliteMind",
    tagline: "AI-powered career platform. Build an ATS-friendly resume with AI, talk to career experts and get hired faster.",
    platform: "Android",
    icon: "../images/brand/logo-brain.png",
    screens: ["../images/apps/elitemind-home.jpg", "../images/apps/elitemind-builder.jpg"],  // 1-2 phone screenshots
    playUrl: ""  // not on Google Play yet; empty hides the button
  }};

/* ========================================================= */
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const total = CONFIG.totalSlots;
  const claimed = Math.min(CONFIG.claimedSlots, total);
  const left = total - claimed;
  const money = (n, digits = 0) =>
    new Intl.NumberFormat(CONFIG.locale, { style: "currency", currency: CONFIG.currency, maximumFractionDigits: digits, minimumFractionDigits: digits }).format(n);
  const maxPerDay = CONFIG.ratePerMinute * CONFIG.maxMinutesPerDay;
  const share = maxPerDay * CONFIG.testDays;                 // most one tester can earn
  CONFIG.poolAmount = share * total;                         // whole pool if every seat earns the most

  // ---- Bind text values ----
  const values = {
    appName: CONFIG.appName,
    studio: CONFIG.studio,
    totalSlots: total,
    claimedSlots: claimed,
    slotsLeft: left,
    testDays: CONFIG.testDays,
    poolFormatted: money(CONFIG.poolAmount),
    shareFormatted: money(share, Number.isInteger(share) ? 0 : 2),
    rate: money(CONFIG.ratePerMinute),
    maxPerDay: money(maxPerDay),
    minPerDay: money(CONFIG.ratePerMinute * CONFIG.minMinutesPerDay),
    maxMinutes: CONFIG.maxMinutesPerDay,
    minMinutes: CONFIG.minMinutesPerDay
  };
  $$("[data-bind]").forEach(el => { el.textContent = values[el.dataset.bind] ?? ""; });

  // ---- Now testing: fill the app card from CONFIG.currentApp ----
  const appCfg = CONFIG.currentApp || {};
  $$("[data-app]").forEach(el => {
    const k = el.dataset.app;
    if (k === "icon" || k === "art") { if (appCfg[k]) el.src = appCfg[k]; el.alt = k === "icon" ? `${appCfg.name || ""} icon` : `${appCfg.name || ""} on Google Play`; }
    else if (k === "play") {
      if (appCfg.playUrl) el.href = appCfg.playUrl;
      else el.setAttribute("aria-disabled", "true");
    }
    else el.textContent = appCfg[k] || "";
  });
  $$("[data-app-screen]").forEach(img => {
    const src = (appCfg.screens || [])[+img.dataset.appScreen];
    if (src) { img.src = src; img.alt = `${appCfg.name || "App"} screen`; }
    else img.closest(".phone").hidden = true;
  });
  $("#year").textContent = new Date().getFullYear();
  $("#dossierNo").textContent = String(claimed + 1).padStart(3, "0");

  // ---- Phone menu (hamburger) ----
  const burger = $(".nav__burger");
  if (burger) {
    // While the menu is open the page underneath is frozen in place (works on
    // iOS and Android too), so scrolling can never move the page or the header.
    let lockedY = 0;
    const setMenu = open => {
      if (open === document.body.classList.contains("nav-open")) return;
      const bs = document.body.style;
      if (open) {
        lockedY = scrollY;
        bs.position = "fixed"; bs.top = `${-lockedY}px`; bs.left = "0"; bs.right = "0"; bs.width = "100%";
      } else {
        bs.position = ""; bs.top = ""; bs.left = ""; bs.right = ""; bs.width = "";
        document.documentElement.style.scrollBehavior = "auto";
        scrollTo(0, lockedY);
        document.documentElement.style.scrollBehavior = "";
      }
      document.body.classList.toggle("nav-open", open);
      burger.setAttribute("aria-expanded", String(open));
      burger.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    };
    burger.addEventListener("click", () => setMenu(!document.body.classList.contains("nav-open")));
    $(".nav__scrim")?.addEventListener("click", () => setMenu(false));
    $$(".nav__links a").forEach(a => a.addEventListener("click", e => {
      const href = a.getAttribute("href");
      setMenu(false);
      if (href.startsWith("#")) {
        e.preventDefault();
        const el = document.querySelector(href);
        if (el) el.scrollIntoView();
        history.replaceState(null, "", href);
      }
    }));
    addEventListener("keydown", e => { if (e.key === "Escape") setMenu(false); });
  }

  // ---- Highlight the menu link of the section you are in ----
  const spyLinks = $$('.nav__links a[href^="#"]');
  const spyTargets = spyLinks.map(a => [a, document.querySelector(a.getAttribute("href"))]).filter(([, el]) => el);
  let spyQueued = false;
  const spy = () => {
    spyQueued = false;
    const line = innerHeight * 0.4;
    let current = null;
    for (const [a, el] of spyTargets) if (el.getBoundingClientRect().top <= line) current = a;
    // past the last section (join, timeline) keep the nearest one above
    spyLinks.forEach(a => a.classList.toggle("is-active", a === current));
  };
  addEventListener("scroll", () => { if (!spyQueued) { spyQueued = true; requestAnimationFrame(spy); } }, { passive: true });
  spy();

  // ---- Intro / load ----
  const start = () => requestAnimationFrame(() => document.body.classList.add("is-loaded"));
  // open the curtain as soon as the page itself is ready; the video frames
  // keep loading in the background, so there is no wait on slow connections
  if (document.readyState !== "loading") start(); else addEventListener("DOMContentLoaded", start);

  addEventListener("scroll", () => {
    document.body.classList.toggle("is-scrolled", scrollY > 40);
  }, { passive: true });

  // ---- Count-up numbers ----
  const countUp = el => {
    const target = CONFIG.poolAmount;
    if (reduced) { el.textContent = money(target); return; }
    cancelAnimationFrame(el._raf);
    const dur = 1800, t0 = performance.now();
    const tick = t => {
      const p = Math.min((t - t0) / dur, 1);
      const eased = 1 - Math.pow(1 - p, 4);
      el.textContent = money(Math.round(target * eased));
      if (p < 1) el._raf = requestAnimationFrame(tick);
    };
    el._raf = requestAnimationFrame(tick);
  };
  const resetCount = el => { cancelAnimationFrame(el._raf); el.textContent = money(0); };
  $$("[data-countup]").forEach(el => { el.textContent = money(0); });

  // ---- Countdown ----
  const deadline = new Date(CONFIG.signupDeadline).getTime();
  const cd = k => $(`[data-cd="${k}"]`);
  const pad = n => String(n).padStart(2, "0");
  const updateCd = () => {
    let s = Math.max(0, Math.floor((deadline - Date.now()) / 1000));
    const d = Math.floor(s / 86400); s %= 86400;
    const h = Math.floor(s / 3600); s %= 3600;
    const m = Math.floor(s / 60); s %= 60;
    cd("d").textContent = pad(d); cd("h").textContent = pad(h);
    cd("m").textContent = pad(m); cd("s").textContent = pad(s);
  };
  updateCd(); setInterval(updateCd, 1000);

  // ---- Slots grid ----
  const slotsEl = $("#slots");
  for (let i = 1; i <= total; i++) {
    const taken = i <= claimed;
    const next = i === claimed + 1;
    const li = document.createElement("li");
    li.className = `slot ${taken ? "slot--taken" : "slot--open"} ${next ? "slot--next" : ""}`;
    li.style.setProperty("--d", `${(i - 1) * 0.06}s`);
    li.innerHTML = `
      <span class="slot__n">${pad(i)}</span>
      ${taken ? `<span class="slot__stamp" aria-hidden="true">Taken</span>` : ""}
      <div>
        <span class="slot__redact"></span><span class="slot__redact"></span>
        <p class="slot__state">${taken ? "Claimed" : next ? "Next up" : "Open"}</p>
      </div>
      ${taken ? "" : `<a href="#join" aria-label="Claim slot ${i}"></a>`}`;
    slotsEl.appendChild(li);
  }

  // ---- Vault: pool split into shares around the core ----
  const vault = $("#vaultShares");
  for (let i = 0; i < total; i++) {
    const a = `${(360 / total) * i}deg`;
    const s = document.createElement("span");
    s.className = `vault__share ${i < claimed ? "is-claimed" : ""}`;
    s.style.setProperty("--a", a);
    s.style.setProperty("--r", "46%");
    s.textContent = pad(i + 1);
    // percentages in translate refer to the element, so use px radius from the container
    vault.appendChild(s);

    const p = document.createElement("span");
    p.className = "vault__pulse";
    p.style.setProperty("--a", a);
    p.style.setProperty("--d", `${(i * 0.2).toFixed(2)}s`);
    vault.appendChild(p);
  }
  const sizeVault = () => {
    const r = vault.clientWidth * 0.44;
    vault.style.setProperty("--r", `${r}px`);
    $$(".vault__share, .vault__pulse", vault).forEach(el => el.style.setProperty("--r", `${r}px`));
  };
  sizeVault(); addEventListener("resize", sizeVault);

  // ---- A bug chase on every section divider, alternating direction ----
  const firstBand = $(".bugband");
  if (firstBand) {
    $$("main > .section").filter(sec => sec.previousElementSibling !== firstBand && sec.id !== "app")
      .forEach((sec, i) => {
        const band = firstBand.cloneNode(true);
        band.classList.add("bugband--divider");
        if (i % 2 === 0) band.classList.add("bugband--back");
        band.style.setProperty("--d", `${-((i * 5.3) % 18)}s`);
        sec.before(band);
      });
  }

  // phones: reveal a little before things scroll into view, so nothing
  // sits blank and then pops in
  const smallScreen = matchMedia("(max-width: 720px)").matches;
  const RV_MARGIN = smallScreen ? "0px 0px 12% 0px" : "0px 0px -8% 0px";
  const RV_THRESHOLD = smallScreen ? 0.01 : 0.15;

  // ---- Scroll reveals (same behaviour as the reference pages) ----
  // Each block appears as it scrolls in and leaves the way it went out:
  // upwards past the top, or back down below the bottom.
  const RV = [
    ".section__head .eyebrow", ".section__head .h2", ".section__head .progress",
    ".app__copy > .eyebrow", ".app__id", ".app__facts", ".app__copy .hero__cta",
    ".score__copy > .eyebrow", ".score__copy .h2", ".score__copy .lede", ".share",
    ".join__copy > *", ".timeline__step", ".faq__grid > .h2", ".faq details",
    ".footer__big", ".footer__tag", ".app__phones", ".vault"
  ];
  $$(".reveal-up").forEach(el => el.classList.remove("reveal-up"));
  $$(".clip-reveal").forEach(el => el.classList.remove("clip-reveal"));
  const rvEls = $$(RV.join(","));
  rvEls.forEach(el => {
    el.classList.add("rv");
    // stagger siblings that arrive together
    const sibs = [...el.parentElement.children].filter(c => rvEls.includes(c));
    const i = sibs.indexOf(el);
    if (i > 0) el.style.setProperty("--delay", `${Math.min(i, 5) * 0.1}s`);
  });

  const onEnter = el => {
    el.querySelectorAll?.("[data-countup]").forEach(countUp);
    if (el.matches("[data-countup]")) countUp(el);
    if (el === slotsEl) $(".progress__fill").style.width = `${(claimed / total) * 100}%`;
  };
  const io = new IntersectionObserver(entries => {
    for (const e of entries) {
      e.target.classList.toggle("is-in", e.isIntersecting);
      if (e.isIntersecting) onEnter(e.target);
      else e.target.dataset.side = e.boundingClientRect.top < 0 ? "above" : "below";
    }
  }, { threshold: RV_THRESHOLD, rootMargin: RV_MARGIN });
  [...rvEls, slotsEl].forEach(el => io.observe(el));

  // Pictures: an outline is drawn first, then the picture flickers on
  const VIS = [".mission", ".dossier"];
  const outline = el => {
    el.querySelector(":scope > .ol")?.remove();
    const w = el.offsetWidth, h = el.offsetHeight;
    const r = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0;
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns, "svg");
    svg.setAttribute("class", "ol"); svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
    const rect = document.createElementNS(ns, "rect");
    rect.setAttribute("x", 1); rect.setAttribute("y", 1);
    rect.setAttribute("width", Math.max(0, w - 2)); rect.setAttribute("height", Math.max(0, h - 2));
    rect.setAttribute("rx", r); rect.setAttribute("pathLength", 1);
    svg.append(rect); el.append(svg);
  };
  const vio = new IntersectionObserver(entries => {
    for (const e of entries) {
      if (e.isIntersecting) {
        outline(e.target);
        e.target.getBoundingClientRect();
        requestAnimationFrame(() => e.target.classList.add("is-in"));
        onEnter(e.target);
      } else e.target.classList.remove("is-in");
    }
  }, { threshold: RV_THRESHOLD, rootMargin: RV_MARGIN });
  $$(VIS.join(",")).forEach(el => {
    el.classList.add("vis");
    [...el.children].forEach(c => c.classList.add("lit"));
    vio.observe(el);
  });

  // Short texts are written in letter by letter, and rubbed out when they leave
  const prepare = el => {
    const chars = [];
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) if (walker.currentNode.nodeValue.trim()) nodes.push(walker.currentNode);
    for (const node of nodes) {
      const frag = document.createDocumentFragment();
      for (const part of node.nodeValue.split(/(\s+)/)) {
        if (!part) continue;
        if (/^\s+$/.test(part)) { frag.append(part); continue; }
        const w = document.createElement("span"); w.className = "w";
        for (const ch of part) { const c = document.createElement("span"); c.className = "c"; c.textContent = ch; w.append(c); chars.push(c); }
        frag.append(w);
      }
      node.replaceWith(frag);
    }
    el.classList.add("writing");
    return { chars, shown: 0, raf: 0 };
  };
  const writers = new Map();
  const wio = new IntersectionObserver(entries => {
    for (const e of entries) {
      const st = writers.get(e.target);
      cancelAnimationFrame(st.raf);
      if (!e.isIntersecting) { for (const c of st.chars) c.classList.remove("on"); st.shown = 0; continue; }
      const rate = Math.max(90, st.chars.length / 2.2), start = performance.now();
      const step = t => {
        const n = Math.min(st.chars.length, Math.floor((t - start) / 1000 * rate));
        for (; st.shown < n; st.shown++) st.chars[st.shown].classList.add("on");
        if (n < st.chars.length) st.raf = requestAnimationFrame(step);
      };
      st.raf = requestAnimationFrame(step);
    }
  }, { threshold: 0.3 });
  if (!reduced) $$(".mission__body p:last-child, .app__tagline, .timeline__step p").forEach(el => { writers.set(el, prepare(el)); wio.observe(el); });

  // ---- Scroll story: scroll position picks the frame ----
  // (frames are drawn on a canvas, see below)
  // The loop below only runs while the page is moving.
  const story = $("#story");
  const beats = $$(".beat", story);
  const sparks = $("#sparks");
  const cam = $("#storyCam");
  const dimEl = $("#storyDim");
  const hintEl = $("#scrollHint");
  const glow = $("#framesGlow");
  const gctx = glow.getContext("2d");
  glow.width = 32; glow.height = 18;

  const clamp01 = v => Math.min(1, Math.max(0, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  // Piecewise-linear track: [[progress, value], ...]
  const track = (pts, p) => {
    if (p <= pts[0][0]) return pts[0][1];
    for (let i = 1; i < pts.length; i++) {
      if (p <= pts[i][0]) {
        const [a, va] = pts[i - 1], [b, vb] = pts[i];
        return lerp(va, vb, (p - a) / (b - a));
      }
    }
    return pts[pts.length - 1][1];
  };

  // Phones: the video is twice the screen width and the camera follows the coin
  // (x = where the subject is across the frame, 0..1, measured from the video)
  const PHONE_X = [[0, 0.4], [0.28, 0.4], [0.36, 0.3], [0.42, 0.42], [0.5, 0.6], [0.6, 0.68], [0.72, 0.73], [1, 0.73]];
  // Phones: vertical centre of the video band (fraction of screen height)
  const PHONE_Y = [[0, 0.5], [0.72, 0.5], [0.84, 0.3], [1, 0.3]];  // brain moves up, text sits below it
  // Wide screens: slide right at the end so the text has room on the left
  const WIDE_X = [[0, 0], [1, 0]];  // the brain already ends on the right

  const phoneMq = matchMedia("(max-aspect-ratio: 1/1)");

  // ---- Frames: the video as 240 still images, drawn on a canvas ----
  // No video seeking (which stutters); each scroll step just draws two
  // already-decoded frames, cross-faded, so 24 fps reads as continuous.
  const lite = (navigator.deviceMemory && navigator.deviceMemory <= 2) || (navigator.connection && navigator.connection.saveData);
  const small = matchMedia("(max-width: 900px)").matches;
  // Phones/tablets: 120 frames at 1280px (every 2nd frame), about a quarter of
  // the memory of the desktop set. Desktop: all 240 frames at 1600px.
  const phone = small || matchMedia("(pointer: coarse)").matches;
  const STEP = phone || lite ? 2 : 1;
  const FRAMES = 240;
  const FRAME_SRC = i => phone || lite
    ? `../images/v2frames-p/f_${String(Math.floor(i / 2) + 1).padStart(3, "0")}.webp`
    : `../images/v2frames/f_${String(i + 1).padStart(3, "0")}.webp`;
  const canvas = $("#storyCanvas");
  const ctx = canvas.getContext("2d", { alpha: false });
  const imgs = new Array(FRAMES).fill(null);
  let needDraw = true, lastDrawKey = "";
  // Loader: the frame the scroll is on right now (and its neighbours) always
  // jumps the queue, so the picture matches the scroll even while loading.
  const requested = new Set();
  let wantIdx = 0;
  const load = i => new Promise(res => {
    if (i < 0 || i >= FRAMES || requested.has(i)) return res();
    requested.add(i);
    const im = new Image();
    im.decoding = "async";
    im.onload = () => { imgs[i] = im; if (Math.abs(i - wantIdx) <= STEP * 2) { needDraw = true; if (!running) kick(); } res(); };
    im.onerror = res;
    im.src = FRAME_SRC(i);
  });
  const nextWanted = () => {
    for (let d = 0; d <= STEP * 6; d += STEP) {
      for (const k of [wantIdx + d, wantIdx - d]) {
        const kk = Math.min(FRAMES - 1, Math.max(0, k - (k % STEP)));
        if (!requested.has(kk)) return kk;
      }
    }
    return -1;
  };
  (async () => {
    await load(0);
    const order = [];
    for (let step of [8, 4, 2, 1]) for (let i = 0; i < FRAMES; i += Math.max(step, STEP)) if (!order.includes(i) && i) order.push(i);
    const worker = async () => {
      for (;;) {
        let k = nextWanted();
        if (k < 0) { while (order.length && requested.has(order[0])) order.shift(); if (!order.length) return; k = order.shift(); }
        await load(k);
      }
    };
    await Promise.all([worker(), worker(), worker(), worker()]);
  })();
  const nearest = (i, dir) => { for (let k = i; k >= 0 && k < FRAMES; k += dir) if (imgs[k]) return k; return -1; };

  const drawFrames = pos => {
    let i0 = Math.floor(pos), f = pos - i0;
    let a = imgs[i0] ? i0 : nearest(i0, -1);
    if (a < 0) a = nearest(i0, 1);
    if (a < 0) return;
    const b = (f > 0.001 && imgs[i0 + 1]) ? i0 + 1 : -1;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const cw = Math.round(canvas.clientWidth * dpr), ch = Math.round(canvas.clientHeight * dpr);
    const key = `${a}|${b}|${f.toFixed(3)}|${cw}x${ch}`;
    if (key === lastDrawKey && !needDraw) return;
    lastDrawKey = key; needDraw = false;
    if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
    const im = imgs[a];
    const k = Math.max(cw / im.naturalWidth, ch / im.naturalHeight);
    const dw = im.naturalWidth * k, dh = im.naturalHeight * k, dx = (cw - dw) / 2, dy = (ch - dh) / 2;
    ctx.globalAlpha = 1;
    ctx.drawImage(im, dx, dy, dw, dh);
    if (b >= 0 && b !== a) { ctx.globalAlpha = f; ctx.drawImage(imgs[b], dx, dy, dw, dh); ctx.globalAlpha = 1; }
  };

  // Tiny copy of the frame, blurred by CSS, fills the space around it
  let glowAt = 0;
  const paintGlow = () => {
    const now = performance.now();
    if (now - glowAt < 120 || !canvas.width) return;
    glowAt = now;
    try { gctx.drawImage(canvas, 0, 0, glow.width, glow.height); } catch (e) { /* not ready */ }
  };

  // Floating golden particles
  for (let i = 0; i < 22; i++) {
    const s = document.createElement("i");
    s.className = "spark";
    s.style.cssText = `left:${Math.random() * 100}%;--s:${2 + Math.random() * 4}px;--t:${4 + Math.random() * 5}s;--d:${-Math.random() * 8}s;--x:${(Math.random() - .5) * 120}px`;
    sparks.appendChild(s);
  }

  const counted = new WeakSet();
  let shifted = false;
  const SOURCE_FPS = 24;
  const render = (p, rest = false) => {
    wantIdx = Math.round(shownFrame);
    drawFrames(shownFrame);

    // camera
    const W = innerWidth, H = VH();
    if (phoneMq.matches) {
      const w = W * 2, h = w * 9 / 16;
      const x = Math.min(0, Math.max(W - w, W / 2 - track(PHONE_X, p) * w));
      const y = track(PHONE_Y, p) * H - h / 2;
      cam.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
    } else {
      const sx = track(WIDE_X, p) * W;
      cam.style.transform = `translate3d(${sx.toFixed(1)}px, 0, 0)`;
      if ((sx > 0) !== shifted) { shifted = sx > 0; story.classList.toggle("is-shifted", shifted); }
    }

    // overlays
    sparks.style.opacity = (clamp01((p - 0.36) / 0.05) * 0.8).toFixed(3);
    story.classList.toggle("is-end", p > 0.78);
    if (hintEl) hintEl.style.opacity = Math.max(0, 1 - p * 14).toFixed(3);
    document.body.classList.toggle("nav-on", p > 0.76);

    let dim = 0;
    beats.forEach(b => {
      const a = +b.dataset.in, z = +b.dataset.out;
      let o = clamp01((p - a) / 0.03);
      if (z <= 1) o = Math.min(o, clamp01((z - p) / 0.03));
      if (a === 0) o = z <= 1 ? clamp01((z - p) / 0.03) : 1; // first line shows at rest
      if (b.dataset.dim) dim = Math.max(dim, o * +b.dataset.dim);
      if (o < 0.05) b.querySelectorAll("[data-countup]").forEach(el => { if (counted.has(el)) { counted.delete(el); resetCount(el); } });
      if (b._o === o) return;
      b._o = o;
      const drift = (1 - o) * (p < a + 0.03 && a > 0 ? 30 : -30);
      b.style.opacity = o;
      b.style.transform = `translate3d(0, ${drift.toFixed(1)}px, 0)`;
      b.style.visibility = o > 0 ? "visible" : "hidden";
      b.classList.toggle("is-live", o > 0.5);
      if (o > 0.5) b.querySelectorAll("[data-countup]").forEach(el => {
        if (!counted.has(el)) { counted.add(el); countUp(el); }
      });
    });
    beatDim = dim; applyDim();
    paintGlow();
  };

  // ---- Smoothing loop: frame-rate independent, sleeps when settled ----
  let target = 0, current = 0, running = false, last = 0, shownFrame = 0;
  // The video plays over (story height - 2 screens). The last screen is
  // the hand-over: the video stays put while the next section slides up
  // over it like a curtain, and the video dims as it is covered.
  let beatDim = 0, coverDim = 0;
  const applyDim = () => {
    const d = Math.max(beatDim, coverDim);
    if (dimEl._d !== d) { dimEl._d = d; dimEl.style.opacity = d.toFixed(3); }
  };
  // Stable screen height: the same "vh" the CSS uses (it does not change while
  // the mobile address bar slides in and out, unlike innerHeight), so the
  // scroll maths never jumps on real phones.
  const vhProbe = document.createElement("div");
  vhProbe.style.cssText = "position:fixed;top:0;left:0;width:1px;height:100vh;visibility:hidden;pointer-events:none";
  document.body.appendChild(vhProbe);
  const VH = () => vhProbe.offsetHeight || innerHeight;
  const readScroll = () => {
    const vh = VH();
    const max = Math.max(1, story.offsetHeight - 1.35 * vh);
    target = reduced ? 1 : clamp01((scrollY - story.offsetTop) / max);
    const cover = reduced ? 0 : clamp01((scrollY - story.offsetTop - max) / (0.35 * vh));
    coverDim = cover * 0.85;
    const beatsEl = story.querySelector(".beats");
    if (beatsEl._c !== cover) { beatsEl._c = cover; beatsEl.style.opacity = (1 - cover).toFixed(3); }
    applyDim();
  };
  // The picture follows the scroll exactly: no easing lag, no glide after
  // the scroll stops. One frame per scroll position, drawn on the next paint.
  const tick = () => {
    current = target;
    shownFrame = Math.round(current * (FRAMES - 1));
    render(current, true);
    running = false;
  };
  const kick = () => {
    readScroll();
    if (!running) { running = true; requestAnimationFrame(tick); }
  };
  addEventListener("scroll", kick, { passive: true });
  // "Skip intro" jumps to the last shot of the intro ("Test the app. Share the reward.")
  const skipLink = story.querySelector(".skip-story");
  if (skipLink) skipLink.addEventListener("click", e => {
    e.preventDefault();
    const max = Math.max(1, story.offsetHeight - 1.35 * VH());
    scrollTo({ top: story.offsetTop + max * 0.95, behavior: "auto" });
  });
  // The mobile address bar sliding in/out only changes the height: ignore
  // those, so the picture is never cleared and redrawn mid-scroll.
  let lastW = innerWidth;
  addEventListener("resize", () => {
    if (innerWidth === lastW) return;
    lastW = innerWidth; needDraw = true; readScroll(); render(current);
  });
  const onMq = () => render(current);
  if (phoneMq.addEventListener) phoneMq.addEventListener("change", onMq); else if (phoneMq.addListener) phoneMq.addListener(onMq);
  readScroll(); current = target; shownFrame = Math.round(current * (FRAMES - 1)); render(current, true);

  // ---- Form ----
  const form = $("#joinForm");
  const status = $("#formStatus");
  const btn = $("#submitBtn");
  if (left === 0) btn.textContent = "Join the waitlist";

  const setErr = (id, msg) => { $(`#err-${id}`).textContent = msg; };
  form.addEventListener("submit", async e => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    let ok = true;
    setErr("name", ""); setErr("email", ""); setErr("device", ""); setErr("agree", "");
    if (!data.name?.trim()) { setErr("name", "Tell us your name."); ok = false; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email || "")) { setErr("email", "Enter the Gmail you use on Google Play."); ok = false; }
    if (!data.device) { setErr("device", "Pick your Android version."); ok = false; }
    if (!data.agree) { setErr("agree", "Tick the box to confirm."); ok = false; }
    if (!ok) { form.querySelector(".field__err:not(:empty)")?.closest(".field, .check")?.querySelector("input")?.focus(); return; }

    status.className = "form__status";
    if (!CONFIG.formEndpoint) {
      status.textContent = "Demo mode: nothing was sent. Add a formEndpoint in script.js to receive sign-ups.";
      status.classList.add("is-err");
      return;
    }
    btn.disabled = true; btn.textContent = "Sending…";
    try {
      const res = await fetch(CONFIG.formEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ ...data, app: CONFIG.appName, waitlist: left === 0 })
      });
      if (!res.ok) throw new Error(res.status);
      form.classList.add("is-sent");
      status.classList.add("is-ok");
      status.textContent = left === 0 ? "You're on the waitlist. Watch your inbox." : "You're in. Check your inbox for the invite.";
    } catch {
      status.classList.add("is-err");
      status.textContent = "That didn't go through. Try again in a minute.";
      btn.disabled = false; btn.textContent = "Claim my seat";
    }
  });
})();
