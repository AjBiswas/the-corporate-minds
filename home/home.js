/* The Corporate Minds — home page behaviour (same feel as the Tester Pool) */
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  $("#year").textContent = new Date().getFullYear();

  // Divider between sections: two sparks meet and become the brain
  const tpl = $("#mindTpl");
  $$("main > .section").forEach((sec, i) => {
    const band = tpl.content.firstElementChild.cloneNode(true);
    band.style.setProperty("--d", `${-((i * 2.3) % 7)}s`);
    sec.before(band);
  });

  if (reduced) { $$(".rv, .vis").forEach(el => el.classList.add("is-in")); return; }

  // phones: reveal a little before things scroll into view, so nothing
  // sits blank and then pops in
  const smallScreen = matchMedia("(max-width: 720px)").matches;
  const RV_MARGIN = smallScreen ? "0px 0px 12% 0px" : "0px 0px -8% 0px";
  const RV_THRESHOLD = smallScreen ? 0.01 : 0.15;
  // Blocks come in as you arrive and leave the way they went
  const rvEls = $$(".rv");
  rvEls.forEach(el => {
    const sibs = [...el.parentElement.children].filter(c => rvEls.includes(c));
    const i = sibs.indexOf(el);
    if (i > 0) el.style.setProperty("--delay", `${Math.min(i, 5) * 0.1}s`);
  });
  const io = new IntersectionObserver(entries => {
    for (const e of entries) {
      e.target.classList.toggle("is-in", e.isIntersecting);
      if (!e.isIntersecting) e.target.dataset.side = e.boundingClientRect.top < 0 ? "above" : "below";
    }
  }, { threshold: RV_THRESHOLD, rootMargin: RV_MARGIN });
  rvEls.forEach(el => io.observe(el));

  // Pictures: outline drawn first, then the picture flickers on
  const outline = el => {
    el.querySelector(":scope > .ol")?.remove();
    const w = el.offsetWidth, h = el.offsetHeight;
    const r = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0;
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns, "svg");
    svg.setAttribute("class", "ol"); svg.setAttribute("aria-hidden", "true"); svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
    const rect = document.createElementNS(ns, "rect");
    rect.setAttribute("x", 1); rect.setAttribute("y", 1);
    rect.setAttribute("width", Math.max(0, w - 2)); rect.setAttribute("height", Math.max(0, h - 2));
    rect.setAttribute("rx", r); rect.setAttribute("pathLength", 1);
    svg.append(rect); el.append(svg);
  };
  const vio = new IntersectionObserver(entries => {
    for (const e of entries) {
      if (e.isIntersecting) { outline(e.target); e.target.getBoundingClientRect(); requestAnimationFrame(() => e.target.classList.add("is-in")); }
      else e.target.classList.remove("is-in");
    }
  }, { threshold: RV_THRESHOLD, rootMargin: RV_MARGIN });
  $$(".vis").forEach(el => vio.observe(el));

  // Short descriptions write themselves letter by letter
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
  $$(".app__what").forEach(el => { writers.set(el, prepare(el)); wio.observe(el); });
})();

/* ---------- Scroll story: one exact video frame per scroll position ---------- */
(() => {
  const story = document.getElementById("story");
  if (!story) return;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const canvas = document.getElementById("storyCanvas");
  const ctx = canvas.getContext("2d");
  const dimEl = document.getElementById("storyDim");
  const hintEl = document.getElementById("scrollHint");
  const beats = [...story.querySelectorAll(".beat")];
  const finalBeat = story.querySelector(".beat--final");
  const firstCard = story.querySelector(".beat--card");
  const FRAMES = 240;
  const LOOP_A = 150, LOOP_B = 238;   // the brain forming and glowing
  const START = 40;                   // the scroll story skips the still opening, starts as the light leaves their heads
  const lite = (navigator.deviceMemory && navigator.deviceMemory <= 2) || (navigator.connection && navigator.connection.saveData);
  const small = matchMedia("(max-width: 900px)").matches;
  // Phones/tablets: 120 frames at 1280px ("p" set = every 2nd frame), about a
  // quarter of the memory of the desktop set, so the browser never falls behind
  // painting. Desktop: all 240 frames at 1920px.
  const phone = small || matchMedia("(pointer: coarse)").matches;
  const STEP = phone || lite ? 2 : 1;
  // Upright phones get their own portrait film (720x1280, "m" set), drawn
  // full screen; landscape phones/tablets keep the wide "p" set.
  const portrait = phone && innerHeight > innerWidth;
  if (portrait) story.classList.add("is-portrait");
  const src = i => portrait
    ? `../images/homeframes/m/f_${String(Math.floor(i / 2) + 1).padStart(3, "0")}.webp`
    : phone || lite
    ? `../images/homeframes/p/f_${String(Math.floor(i / 2) + 1).padStart(3, "0")}.webp`
    : `../images/homeframes/d/f_${String(i + 1).padStart(3, "0")}.webp`;
  const imgs = new Array(FRAMES).fill(null);
  // tall screens: a tiny copy of the frame behind the canvas, blurred by CSS
  // (on the GPU), so the picture melts into its own colours
  // The background glow is painted into a small canvas and blurred by the
  // canvas itself, at most 4 times a second, so it costs nothing per scroll step.
  const glowCv = document.getElementById("storyGlow");
  const glowCtx = glowCv ? glowCv.getContext("2d") : null;
  const tinyCv = document.createElement("canvas"); tinyCv.width = 16; tinyCv.height = 9;
  const tinyCtx = tinyCv.getContext("2d");
  if (glowCv) { glowCv.width = 160; glowCv.height = 90; }
  let glowAt = 0, glowFrame = -1;
  const paintGlow = (im, k) => {
    const now = performance.now();
    if (!glowCtx || k === glowFrame || now - glowAt < 250) return;
    glowAt = now; glowFrame = k;
    tinyCtx.drawImage(im, 0, 0, 16, 9);                   // 16x9 = colours only
    glowCtx.imageSmoothingEnabled = true; glowCtx.imageSmoothingQuality = "high";
    glowCtx.drawImage(tinyCv, 0, 0, 160, 90);             // scaled up = smooth blur
  };
  const clamp01 = v => Math.min(1, Math.max(0, v));

  let target = reduced ? 1 : 0, shown = -1, needDraw = true, queued = false;

  // load: first frame, then every 8th, 4th, 2nd, then the rest (4 at a time)
  // Loader: the frame the scroll is on right now (and its neighbours) always
  // jumps the queue, so the picture matches the scroll even while loading.
  const requested = new Set();
  let wantIdx = START;
  const load = i => new Promise(res => {
    if (i < 0 || i >= FRAMES || requested.has(i)) return res();
    requested.add(i);
    const im = new Image();
    im.decoding = "async";
    im.src = src(i);
    // decode off the main thread before the frame is ever drawn, so drawing
    // it never stalls a paint (that was the stutter on phones)
    const ready = im.decode ? im.decode() : new Promise((ok, no) => { im.onload = ok; im.onerror = no; });
    ready.then(() => { imgs[i] = im; if (Math.abs(i - wantIdx) <= STEP * 2) { needDraw = true; schedule(); } res(); }, res);
  });
  const loopReady = () => { for (let i = LOOP_A; i <= LOOP_B; i += STEP) if (!imgs[i]) return false; return true; };
  const nextWanted = () => {
    if (atTop && !loopReady()) return -1;   // at the top the opening loop loads first

    for (let d = 0; d <= STEP * 6; d += STEP) {
      for (const k of [wantIdx + d, wantIdx - d]) {
        const kk = Math.min(FRAMES - 1, Math.max(0, k - (k % STEP)));
        if (!requested.has(kk)) return kk;
      }
    }
    return -1;
  };
  (async () => {
    await load(reduced ? FRAMES - 1 : scrollY - story.offsetTop <= 2 ? LOOP_A : START);
    const order = [];
    for (let i = LOOP_A; i <= LOOP_B; i += STEP) order.push(i);   // the opening loop first
    for (const step of [8, 4, 2, 1]) for (let i = 0; i < FRAMES; i += Math.max(step, STEP)) if (i && !order.includes(i)) order.push(i);
    const work = async () => {
      for (;;) {
        let k = nextWanted();
        if (k < 0) { while (order.length && requested.has(order[0])) order.shift(); if (!order.length) return; k = order.shift(); }
        await load(k);
      }
    };
    await Promise.all([work(), work(), work(), work()]);
  })();

  const nearestLoaded = i => {
    for (let d = 0; d < FRAMES; d++) {
      if (imgs[i - d]) return i - d;
      if (imgs[i + d]) return i + d;
    }
    return -1;
  };
  let shownBlend = "";
  // bIdx/alpha: optional second frame faded over the first (opening loop only)
  const draw = (idx, bIdx = -1, alpha = 0) => {
    const k = nearestLoaded(idx);
    if (k < 0) return;
    const imB = bIdx >= 0 && alpha > 0.02 ? imgs[bIdx] : null;
    const blendKey = imB ? bIdx + ":" + alpha.toFixed(2) : "";
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const cw = Math.round(canvas.clientWidth * dpr), ch = Math.round(canvas.clientHeight * dpr);
    if (k === shown && blendKey === shownBlend && !needDraw && canvas.width === cw) return;
    shownBlend = blendKey;
    if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
    const im = imgs[k];
    let w, h, x, y;
    if (cw / ch < 1 && !portrait) {
      // tall screens: fit the frame into the space between the top and the
      // text block (measured live, so it adapts to every screen size); show the
      // whole scene while the two men are apart, zoom onto the brain as it forms
      const t = k / (FRAMES - 1);
      const zoom = t < 0.3 ? 1 : t > 0.6 ? 1.75 : 1 + (t - 0.3) / 0.3 * 0.75;
      const top = ch * 0.05;
      // the text on screen now: the short scene lines, or the final block
      const cardTop = (firstCard ? firstCard.offsetTop : ch / dpr * 0.75) * dpr;
      const finTop = (finalBeat ? finalBeat.offsetTop : ch / dpr * 0.5) * dpr;
      const mix = Math.min(1, Math.max(0, (t - 0.74) / 0.08));
      const textTop = cardTop + (finTop - cardTop) * mix;
      const regionH = Math.max(ch * 0.25, textTop - top - 12 * dpr);
      const ratio = im.naturalHeight / im.naturalWidth;
      w = Math.min(cw * zoom, regionH / ratio); h = w * ratio;
      x = (cw - w) / 2; y = top + (regionH - h) / 2;
    } else {
      const s = Math.max(cw / im.naturalWidth, ch / im.naturalHeight);
      w = im.naturalWidth * s; h = im.naturalHeight * s; x = (cw - w) / 2; y = (ch - h) / 2;
    }
    const tall = cw / ch < 1 && !portrait;
    if (tall) {
      ctx.clearRect(0, 0, cw, ch);
      ctx.drawImage(im, x, y, w, h);
      if (imB) { ctx.globalAlpha = alpha; ctx.drawImage(imB, x, y, w, h); ctx.globalAlpha = 1; }
      paintGlow(im, k);
      // feather the frame's top and bottom (and sides when narrower than the screen)
      const pct = v => (v / ch * 100).toFixed(2) + "%";
      canvas.style.setProperty("--m0", pct(y));
      canvas.style.setProperty("--m1", pct(y + h * 0.22));
      canvas.style.setProperty("--m2", pct(y + h * 0.72));
      canvas.style.setProperty("--m3", pct(y + h));
      const side = x > 0 ? (x / cw * 100 + 4).toFixed(2) + "%" : "0%";
      canvas.style.setProperty("--s0", x > 0 ? (x / cw * 100).toFixed(2) + "%" : "0%");
      canvas.style.setProperty("--s1", side);
    } else {
      ctx.drawImage(im, x, y, w, h);
      if (imB) { ctx.globalAlpha = alpha; ctx.drawImage(imB, x, y, w, h); ctx.globalAlpha = 1; }
    }
    story.classList.toggle("is-tall", tall);
    shown = k; needDraw = k !== idx;   // keep trying until the exact frame is in
  };

  // Stable screen height: the same "vh" the CSS uses (it does not change while
  // the mobile address bar slides in and out, unlike innerHeight), so the
  // scroll maths never jumps on real phones.
  const vhProbe = document.createElement("div");
  vhProbe.style.cssText = "position:fixed;top:0;left:0;width:1px;height:100vh;visibility:hidden;pointer-events:none";
  document.body.appendChild(vhProbe);
  const VH = () => vhProbe.offsetHeight || innerHeight;
  // ---- Opening loop: frames LOOP_A..LOOP_B ping-pong at ~20 fps ----
  const openingEl = document.getElementById("opening");
  let atTop = true, loopOn = true, loopMix = 1, loopRaf = 0, loopT0 = 0;
  // Only frames that exist in the loaded set are used (every 2nd on phones),
  // at an even pace, with a soft cross-fade between neighbours so it plays
  // smoothly. It waits until the whole loop is loaded and decoded, and redraws
  // at most ~30 times a second to keep the CPU quiet.
  const LOOP_N = Math.floor((LOOP_B - LOOP_A) / STEP);
  let lastLoop = LOOP_A, loopDrawAt = 0;
  const loopTick = t => {
    if (!loopOn) { loopRaf = 0; return; }
    loopRaf = requestAnimationFrame(loopTick);
    if (t - loopDrawAt < 32) return;
    loopDrawAt = t;
    if (!loopReady()) { loopT0 = t; draw(imgs[LOOP_A] ? LOOP_A : START); return; }
    const m = ((t - loopT0) / (50 * STEP)) % (LOOP_N * 2);
    const f = m <= LOOP_N ? m : LOOP_N * 2 - m;
    const a = Math.min(LOOP_N - 1, Math.floor(f)), frac = f - a;
    lastLoop = LOOP_A + a * STEP;
    // while scrolling into the story, the loop dissolves straight into the
    // first story frame (no trip through black, which read as a flicker)
    if (loopMix < 1 && imgs[START]) draw(START, lastLoop, loopMix);
    else draw(lastLoop, lastLoop + STEP, frac);
  };
  const startLoop = () => { if (!loopRaf) { loopT0 = performance.now(); loopRaf = requestAnimationFrame(loopTick); } };
  const stopLoop = () => { if (loopRaf) { cancelAnimationFrame(loopRaf); loopRaf = 0; } };
  document.addEventListener("visibilitychange", () => { if (document.hidden) stopLoop(); else if (loopOn) startLoop(); });

  // split the title into letters for the write-in animation
  document.querySelectorAll("[data-split]").forEach(el => {
    const text = el.textContent; el.textContent = "";
    [...text].forEach((ch, i) => {
      const s = document.createElement("span");
      s.className = ch === " " ? "sp" : "ch";
      s.textContent = ch === " " ? "\u00a0" : ch;
      s.style.setProperty("--i", i);
      s.style.setProperty("--p", `${(i / Math.max(1, text.length - 1) * 100).toFixed(1)}%`);
      el.appendChild(s);
    });
  });

  const render = () => {
    queued = false;
    const vh = VH();
    const max = Math.max(1, story.offsetHeight - 1.35 * vh);
    const y = scrollY - story.offsetTop;
    const p = reduced ? 1 : clamp01(y / max);
    const cover = reduced ? 0 : clamp01((y - max) / (0.35 * vh));
    // at the very top: play the glowing loop behind the big title;
    // once scrolling starts, the scroll drives the video as before
    atTop = !reduced && y <= 2;
    // 0..B: the glowing loop keeps playing and dissolves into the first story
    // frame as you scroll; from B on, the story plays with the scroll
    const B = 0.08;
    let bridgeDim = 0;
    loopOn = !reduced && p < B;
    if (loopOn) {
      const t = p / B;
      loopMix = 1 - t * t * (3 - 2 * t);   // smoothstep: loop weight 1 to 0
      bridgeDim = 0.45 * loopMix;
      startLoop();
    } else {
      stopLoop();
      wantIdx = Math.round(START + clamp01((p - B) / (1 - B)) * (FRAMES - 1 - START)); wantIdx -= wantIdx % STEP;
      draw(wantIdx);
    }
    if (openingEl) {
      const o = reduced ? 0 : Math.max(0, 1 - p * 18);
      openingEl.style.opacity = o.toFixed(3);
      openingEl.style.transform = `translate3d(0, ${(-p * 260).toFixed(1)}px, 0) scale(${(1 + p * 0.6).toFixed(3)})`;
      openingEl.style.visibility = o > 0 ? "visible" : "hidden";
    }
    dimEl.style.opacity = Math.max(cover * 0.85, bridgeDim).toFixed(3);
    if (hintEl) hintEl.style.opacity = Math.max(0, 1 - p * 14).toFixed(3);
    story.classList.toggle("is-end", p > 0.74);
    document.body.classList.toggle("nav-on", p > 0.74 || y > max);
    beats.forEach(b => {
      const a = +b.dataset.in, z = +b.dataset.out;
      let o = clamp01((p - a) / 0.03);
      if (z <= 1) o = Math.min(o, clamp01((z - p) / 0.03));
      if (a === 0) o = z <= 1 ? clamp01((z - p) / 0.03) : 1;
      o *= 1 - cover;
      if (b._o === o) return;
      b._o = o;
      b.style.opacity = o;
      b.style.visibility = o > 0 ? "visible" : "hidden";
      b.style.transform = `translate3d(0, ${((1 - o) * (p < a + 0.03 && a > 0 ? 30 : -30)).toFixed(1)}px, 0)`;
      b.classList.toggle("is-live", o > 0.5);
    });
  };
  const schedule = () => { if (!queued) { queued = true; requestAnimationFrame(render); } };
  // "Skip intro" jumps to the last shot of the intro ("We build apps people use.")
  const skip = story.querySelector(".skip-story");
  if (skip) skip.addEventListener("click", e => {
    e.preventDefault();
    const max = Math.max(1, story.offsetHeight - 1.35 * VH());
    scrollTo({ top: story.offsetTop + max * 0.95, behavior: "auto" });
  });
  addEventListener("scroll", schedule, { passive: true });
  // ignore height-only resizes (the mobile address bar sliding in/out)
  let lastW = innerWidth;
  addEventListener("resize", () => { if (innerWidth === lastW) return; lastW = innerWidth; needDraw = true; schedule(); });
  schedule();
})();
