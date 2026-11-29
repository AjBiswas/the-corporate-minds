/* =========================================================
   CAMPAIGN SETTINGS — edit these values, the whole page updates.
   ========================================================= */
const CONFIG = {
  appName: "The Corporate Minds", // brand name
  studio: "The Corporate Minds", // shown in the intro credit + footer
  poolAmount: 1500,               // total fixed reward pool
  currency: "USD",                // ISO code: USD, EUR, INR, GBP...
  locale: "en-US",                // number formatting, e.g. "en-IN" for ₹
  totalSlots: 15,                 // tester seats
  claimedSlots: 4,                // update as people join (or load from your backend)
  testDays: 7,                    // length of the test
  signupDeadline: "2026-12-31T23:59:59", // countdown target (local time)

  // Where sign-ups go. Paste a Formspree / Getform / Google Apps Script URL
  // that accepts a JSON POST. Empty = demo mode (nothing is sent).
  formEndpoint: "",


};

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
  const share = CONFIG.poolAmount / total;

  // ---- Bind text values ----
  const values = {
    appName: CONFIG.appName,
    studio: CONFIG.studio,
    totalSlots: total,
    claimedSlots: claimed,
    slotsLeft: left,
    testDays: CONFIG.testDays,
    poolFormatted: money(CONFIG.poolAmount),
    shareFormatted: money(share, Number.isInteger(share) ? 0 : 2)
  };
  $$("[data-bind]").forEach(el => { el.textContent = values[el.dataset.bind] ?? ""; });
  $("#year").textContent = new Date().getFullYear();
  $("#dossierNo").textContent = String(claimed + 1).padStart(3, "0");

  // ---- Intro / load ----
  const start = () => requestAnimationFrame(() => document.body.classList.add("is-loaded"));
  if (document.readyState === "complete") start(); else addEventListener("load", start);
  setTimeout(start, 2500); // never wait forever on slow images

  addEventListener("scroll", () => {
    document.body.classList.toggle("is-scrolled", scrollY > 40);
  }, { passive: true });

  // ---- Count-up numbers ----
  const countUp = el => {
    const target = CONFIG.poolAmount;
    if (reduced) { el.textContent = money(target); return; }
    const dur = 1800, t0 = performance.now();
    const tick = t => {
      const p = Math.min((t - t0) / dur, 1);
      const eased = 1 - Math.pow(1 - p, 4);
      el.textContent = money(Math.round(target * eased));
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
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

  // ---- Scroll reveals ----
  const io = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      e.target.classList.add("is-in");
      e.target.querySelectorAll?.("[data-countup]").forEach(countUp);
      if (e.target.matches("[data-countup]")) countUp(e.target);
      if (e.target === slotsEl) $(".progress__fill").style.width = `${(claimed / total) * 100}%`;
      io.unobserve(e.target);
    });
  }, { threshold: 0.2 });
  $$(".reveal-up, .slots").forEach(el => io.observe(el));
  // Fully clipped elements never report as visible, so watch their parent instead
  const clipIo = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      e.target.querySelectorAll(":scope > .clip-reveal").forEach(c => c.classList.add("is-in"));
      clipIo.unobserve(e.target);
    });
  }, { threshold: 0.15 });
  new Set($$(".clip-reveal").map(el => el.parentElement)).forEach(p => clipIo.observe(p));
  // ---- Scroll story: scroll position seeks the video ----
  // The video is decoded by the device's hardware decoder (GPU), so scrubbing
  // costs almost no CPU. The loop below only runs while the page is moving.
  const story = $("#story");
  const beats = $$(".beat", story);
  const sparks = $("#sparks");
  const video = $("#storyVideo");
  const cam = $("#storyCam");
  const dimEl = $("#storyDim");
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
  const PHONE_X = [[0, 0.6], [0.05, 0.52], [0.15, 0.52], [0.18, 0.56], [0.27, 0.48], [0.33, 0.58], [0.4, 0.55], [0.47, 0.62], [0.56, 0.62], [0.63, 0.52], [1, 0.48]];
  // Phones: vertical centre of the video band (fraction of screen height)
  const PHONE_Y = [[0, 0.5], [0.74, 0.5], [0.86, 0.72], [1, 0.72]];
  // Wide screens: slide right at the end so the text has room on the left
  const WIDE_X = [[0, 0], [0.74, 0], [0.9, 0.17], [1, 0.17]];

  const phoneMq = matchMedia("(max-aspect-ratio: 1/1)");

  // ---- Seeking: never queue seeks, always jump to the latest wanted time ----
  let wantTime = 0, ready = false;
  const seek = () => {
    if (!ready || video.seeking) return;
    if (Math.abs(video.currentTime - wantTime) > 1 / 96) video.currentTime = wantTime;
  };
  video.addEventListener("seeked", () => { seek(); paintGlow(); });
  video.addEventListener("loadedmetadata", () => { ready = true; render(current, current === target); });
  // Load the whole file into memory first: a blob is seekable on any server
  // (some static servers cannot serve parts of a file, which breaks seeking).
  const videoSrc = video.dataset.src;
  fetch(videoSrc)
    .then(r => { if (!r.ok) throw new Error(r.status); return r.blob(); })
    .then(b => { video.src = URL.createObjectURL(b); })
    .catch(() => { video.src = videoSrc; });
  // iOS Safari only allows seeking after the video has been started once
  const unlock = () => {
    video.play().then(() => { video.pause(); kick(); }).catch(() => {});
    removeEventListener("touchstart", unlock);
  };
  addEventListener("touchstart", unlock, { passive: true });

  // Tiny copy of the frame, blurred by CSS, fills the space around the video
  let glowAt = 0;
  const paintGlow = () => {
    const now = performance.now();
    if (now - glowAt < 120 || video.readyState < 2) return;
    glowAt = now;
    try { gctx.drawImage(video, 0, 0, glow.width, glow.height); } catch (e) { /* not ready */ }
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
  // Frames of the original video (24 fps). The file has 48 fps for smooth
  // motion; the in-between frames are blends, so when scrolling stops the
  // page settles on the nearest original frame, which is the sharpest.
  const SOURCE_FPS = 24;
  const render = (p, rest = false) => {
    // video time
    const dur = video.duration || 10;
    wantTime = Math.min(dur - 0.03, p * dur);
    if (rest) wantTime = Math.min(dur - 0.03, Math.round(wantTime * SOURCE_FPS) / SOURCE_FPS + 0.001);
    seek();

    // camera
    const W = innerWidth, H = innerHeight;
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

    let dim = 0;
    beats.forEach(b => {
      const a = +b.dataset.in, z = +b.dataset.out;
      let o = clamp01((p - a) / 0.03);
      if (z <= 1) o = Math.min(o, clamp01((z - p) / 0.03));
      if (a === 0) o = z <= 1 ? clamp01((z - p) / 0.03) : 1; // first line shows at rest
      if (b.dataset.dim) dim = Math.max(dim, o * +b.dataset.dim);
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
    if (dimEl._d !== dim) { dimEl._d = dim; dimEl.style.opacity = dim.toFixed(3); }
    paintGlow();
  };

  // ---- Smoothing loop: frame-rate independent, sleeps when settled ----
  let target = 0, current = 0, running = false, last = 0;
  const readScroll = () => {
    const max = story.offsetHeight - innerHeight;
    target = reduced ? 1 : clamp01((scrollY - story.offsetTop) / max);
  };
  const tick = now => {
    const dt = Math.min(64, now - (last || now));
    last = now;
    current += (target - current) * (1 - Math.exp(-dt / 110));
    if (Math.abs(target - current) < 0.0002) current = target;
    render(current, current === target);
    if (current !== target) requestAnimationFrame(tick);
    else { running = false; last = 0; }
  };
  const kick = () => {
    readScroll();
    if (!running) { running = true; requestAnimationFrame(tick); }
  };
  addEventListener("scroll", kick, { passive: true });
  addEventListener("resize", () => { readScroll(); render(current); });
  phoneMq.addEventListener("change", () => render(current));
  readScroll(); current = target; render(current, true);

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
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email || "")) { setErr("email", "Enter a valid email address."); ok = false; }
    if (!data.device) { setErr("device", "Pick your phone."); ok = false; }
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
