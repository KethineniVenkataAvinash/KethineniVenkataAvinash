// Interactive Micro-Playgrounds, Annotated Heatmap, 4K Video & Visual Archive Lightbox.
// Pure Obsidian & Gold experience — zero external dependencies.

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

/* ------------------------------------------- 1. JeevRaksha 6-Lang Toggle */
function initJeevRakshaLang() {
  const box = $("[data-pg-jeev]");
  if (!box) return;
  const qEl = $("[data-jeev-q]", box);
  const aEl = $("[data-jeev-a]", box);

  const COPY = {
    en: ["SCAN · skin lesion + cough audio?", "OUT · FMD alert · vet triage + PDF"],
    te: ["స్కాన్ · చర్మ గాయం + దగ్గు శబ్దం?", "ఫలితం · FMD అనుమానం · వైద్య సలహా + PDF"],
    hi: ["स्कैन · त्वचा घाव + खांसी ऑडियो?", "परिणाम · FMD संभावित · पशुचिकित्सक + PDF"],
    ta: ["ஸ்கேன் · தோல் புண் + இருமல் ஒலி?", "முடிவு · FMD எச்சரிக்கை · மருத்துவர் + PDF"],
    kn: ["ಸ್ಕ್ಯಾನ್ · ಚರ್ಮದ ಗಾಯ + ಕೆಮ್ಮಿನ ಶಬ್ದ?", "ಫಲಿತಾಂಶ · FMD ಎಚ್ಚರಿಕೆ · ವೈದ್ಯಕೀಯ + PDF"],
    ml: ["സ്കാൻ · ത്വക്ക് മുറിവ് + ചുമ ശബ്ദം?", "ഫലം · FMD സൂചന · ഡോക്ടർ ഉപദേശം + PDF"],
  };

  $$("[data-lang]", box).forEach((btn) => {
    btn.addEventListener("click", () => {
      const code = btn.dataset.lang;
      const [q, a] = COPY[code] || COPY.en;
      qEl.textContent = q;
      aEl.textContent = a;
      $$("[data-lang]", box).forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
    });
  });
}

/* -------------------------------------------- 2. Godavari One SOS Sim -- */
function initGodavariSOS() {
  const box = $("[data-pg-godavari]");
  if (!box) return;
  const status = $("[data-sos-status]", box);
  const fireBtn = $("[data-sos-fire]", box);
  const pulse = $("[data-sos-pulse]", box);
  let mode = "sse";
  let queued = 0;
  let ticket = 108;

  const LIVE_PATH = "M30 150 H 120 C 170 150, 180 90, 250 90 H 305";
  const OFFLINE_PATH = "M30 150 H 120 C 170 150, 180 210, 250 210 H 305";
  const restartPulse = () => {
    if (pulse?.beginElement) {
      try { pulse.beginElement(); } catch { /* SMIL unsupported */ }
    }
  };

  $$("[data-sos-mode]", box).forEach((btn) => {
    btn.addEventListener("click", () => {
      mode = btn.dataset.sosMode;
      $$("[data-sos-mode]", box).forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
      if (mode === "sse") {
        pulse?.setAttribute("path", LIVE_PATH);
        if (queued > 0) {
          status.textContent = `Flushed ${queued} queued alert${queued === 1 ? "" : "s"} → Command Centre`;
          queued = 0;
          restartPulse();
        } else {
          status.textContent = "SSE stream live · ready";
        }
      } else {
        pulse?.setAttribute("path", OFFLINE_PATH);
        status.textContent = "Offline mode · queue armed";
      }
    });
  });

  fireBtn?.addEventListener("click", () => {
    const id = ticket++;
    if (mode === "sse") {
      pulse?.setAttribute("path", LIVE_PATH);
      status.textContent = `SOS #${id} dispatched → Command Centre`;
    } else {
      queued++;
      pulse?.setAttribute("path", OFFLINE_PATH);
      status.textContent = `SOS #${id} queued offline (${queued} waiting)`;
    }
    restartPulse();
  });
}

/* -------------------------------- 3. Smart Hospital REAL A* vs BFS Grid */
function initHospitalPathfinder() {
  const box = $("[data-pg-hospital]");
  if (!box) return;
  const gridEl = $("[data-astar-grid]", box);
  const statEl = $("[data-astar-stat]", box);
  const labelEl = $("[data-astar-label]", box);
  if (!gridEl) return;

  const COLS = 10;
  const ROWS = 6;
  const START = [4, 0];
  const GOAL = [1, 9];
  // Carefully placed hospital walls so BFS expands widely while Manhattan A* heads straight toward ER
  const WALLS = new Set([
    "0,4", "1,4", "2,4", "3,4",
    "2,6", "3,6", "4,6", "5,6",
    "4,2", "5,2",
  ]);
  const key = (r, c) => `${r},${c}`;
  const isWall = (r, c) => WALLS.has(key(r, c));
  const DIRS = [[-1, 0], [1, 0], [0, -1], [0, 1]];

  const cells = new Map();
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const el = document.createElement("span");
      el.className = "astar-cell";
      const k = key(r, c);
      if (isWall(r, c)) el.classList.add("is-wall");
      if (r === START[0] && c === START[1]) { el.classList.add("is-start"); el.textContent = "A"; }
      if (r === GOAL[0] && c === GOAL[1]) { el.classList.add("is-goal"); el.textContent = "ER"; }
      cells.set(k, el);
      gridEl.append(el);
    }
  }

  function solve(algo) {
    const startK = key(START[0], START[1]);
    const goalK = key(GOAL[0], GOAL[1]);
    const h = (r, c) => Math.abs(r - GOAL[0]) + Math.abs(c - GOAL[1]);
    const open = [{ r: START[0], c: START[1], g: 0, f: algo === "astar" ? h(START[0], START[1]) : 0 }];
    const came = new Map();
    const gScore = new Map([[startK, 0]]);
    const closed = new Set();
    const order = [];

    while (open.length) {
      if (algo === "astar") open.sort((a, b) => a.f - b.f || h(a.r, a.c) - h(b.r, b.c));
      const cur = open.shift();
      const ck = key(cur.r, cur.c);
      if (closed.has(ck)) continue;
      closed.add(ck);
      order.push(ck);
      if (ck === goalK) break;
      for (const [dr, dc] of DIRS) {
        const nr = cur.r + dr, nc = cur.c + dc;
        const nk = key(nr, nc);
        if (nr < 0 || nr >= ROWS || nc < 0 || nc >= COLS || isWall(nr, nc) || closed.has(nk)) continue;
        const ng = cur.g + 1;
        if (ng < (gScore.get(nk) ?? Infinity)) {
          came.set(nk, ck);
          gScore.set(nk, ng);
          open.push({ r: nr, c: nc, g: ng, f: algo === "astar" ? ng + h(nr, nc) : ng });
        }
      }
    }

    const path = [];
    let p = goalK;
    while (p) { path.unshift(p); p = came.get(p); }
    return { order, path };
  }

  let timers = [];
  const clearVisual = () => {
    timers.forEach(clearTimeout);
    timers = [];
    cells.forEach((el) => el.classList.remove("is-explored", "is-path"));
  };

  function run(algo) {
    clearVisual();
    const { order, path } = solve(algo);
    labelEl.textContent = algo === "astar" ? "A* (Manhattan)" : "BFS (Uninformed)";
    statEl.textContent = `${order.length} explored · ${path.length - 1} hops`;
    $$("[data-algo]", box).forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.algo === algo)));
    order.forEach((k, i) => {
      timers.push(setTimeout(() => cells.get(k)?.classList.add("is-explored"), i * 18));
    });
    const base = order.length * 18 + 80;
    path.forEach((k, i) => {
      timers.push(setTimeout(() => cells.get(k)?.classList.add("is-path"), base + i * 32));
    });
  }

  $$("[data-algo]", box).forEach((btn) => btn.addEventListener("click", () => run(btn.dataset.algo)));
  run("astar");
}

/* ------------------------------------ 4. Waterside Island 4K Video Card */
function initIslandVideo() {
  const box = $("[data-pg-island]");
  if (!box) return;
  const video = $("video", box);
  const slider = $("[data-sun-slider]", box);
  const readout = $("[data-sun-readout]", box);
  const toggleBtn = $("[data-vid-toggle]", box);
  if (!video) return;

  const updateSun = () => {
    const v = Number(slider.value); // 0 = Dawn, 50 = Noon, 100 = Dusk
    const b = v < 50 ? 0.78 + (v / 50) * 0.28 : 1.06 - ((v - 50) / 50) * 0.3;
    const w = Math.abs(v - 50) / 50 * 0.35;
    const s = 1 + Math.abs(v - 50) / 50 * 0.16;
    video.style.setProperty("--sun-b", b.toFixed(2));
    video.style.setProperty("--sun-w", w.toFixed(2));
    video.style.setProperty("--sun-s", s.toFixed(2));
    const phase = v < 30 ? "Dawn" : v > 70 ? "Dusk" : "Noon";
    const deg = Math.round(v * 1.8);
    readout.textContent = `${phase} · ${deg}°`;
  };
  slider?.addEventListener("input", updateSun);
  if (slider) updateSun();

  const syncToggle = () => {
    if (toggleBtn) toggleBtn.textContent = video.paused ? "Play" : "Pause";
  };
  video.addEventListener("play", syncToggle);
  video.addEventListener("pause", syncToggle);
  syncToggle();

  toggleBtn?.addEventListener("click", () => {
    if (video.paused) video.play().catch(() => {});
    else video.pause();
  });
}

/* ---------------------------------------- 5. Annotated Heatmap Sprints -- */
function initHeatmapSprints() {
  const note = $("[data-sprint-note]");
  const chips = $$("[data-sprint-dates]");
  if (!chips.length) return;

  chips.forEach((chip) => {
    chip.addEventListener("click", () => {
      const active = chip.getAttribute("aria-pressed") === "true";
      chips.forEach((c) => c.setAttribute("aria-pressed", "false"));
      $$(".cell.is-sprint").forEach((c) => c.classList.remove("is-sprint"));
      if (active) {
        if (note) note.textContent = "Select a sprint pill above to highlight those commits on the grid.";
        return;
      }
      chip.setAttribute("aria-pressed", "true");
      if (note) note.textContent = chip.dataset.sprintNote;
      const targets = chip.dataset.sprintDates.split(",");
      $$(".cell").forEach((cell) => {
        const lbl = cell.getAttribute("aria-label") || "";
        if (targets.some((t) => lbl.endsWith(`, ${t}`))) cell.classList.add("is-sprint");
      });
    });
  });
}

/* ------------------------------------- 6. Visual Archive & Lightbox ---- */
function initLightbox() {
  const box = $("[data-lightbox]");
  const triggers = $$("[data-gallery-item]");
  if (!box || !triggers.length) return;

  const img = $("[data-lb-img]", box);
  const cap = $("[data-lb-cap]", box);
  const count = $("[data-lb-count]", box);
  const closeBtn = $("[data-lb-close]", box);
  let idx = 0;
  let lastFocus = null;

  const show = (i) => {
    const wasHidden = box.hidden;
    if (wasHidden) lastFocus = document.activeElement;
    idx = (i + triggers.length) % triggers.length;
    const t = triggers[idx];
    img.src = t.dataset.src;
    img.alt = t.dataset.alt || "";
    cap.textContent = t.dataset.caption || "";
    count.textContent = `${idx + 1} / ${triggers.length}`;
    box.hidden = false;
    document.body.style.overflow = "hidden";
    if (wasHidden) closeBtn?.focus();
  };
  const close = () => {
    box.hidden = true;
    document.body.style.overflow = "";
    lastFocus?.focus?.();
    lastFocus = null;
  };

  triggers.forEach((t, i) => t.addEventListener("click", () => show(i)));
  $("[data-lb-prev]", box)?.addEventListener("click", () => show(idx - 1));
  $("[data-lb-next]", box)?.addEventListener("click", () => show(idx + 1));
  closeBtn?.addEventListener("click", close);
  box.addEventListener("click", (e) => { if (e.target === box) close(); });
  document.addEventListener("keydown", (e) => {
    if (box.hidden) return;
    if (e.key === "Escape") close();
    else if (e.key === "ArrowLeft") show(idx - 1);
    else if (e.key === "ArrowRight") show(idx + 1);
    else if (e.key === "Tab") {
      const items = $$("button", box);
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
}

/* ------------------------------------- 7. Short Film Click-to-Play ---- */
function initFilmPlayer() {
  document.addEventListener("click", (e) => {
    const btn = e.target.closest?.("[data-film-play]");
    if (!btn) return;
    const id = btn.dataset.filmPlay;
    const host = btn.closest("[data-film-player]");
    if (!id || !host) return;
    const iframe = document.createElement("iframe");
    iframe.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1&rel=0&modestbranding=1&playsinline=1`;
    iframe.title = btn.getAttribute("aria-label") || "Video player";
    iframe.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
    iframe.referrerPolicy = "strict-origin-when-cross-origin";
    iframe.allowFullscreen = true;
    host.replaceChildren(iframe);
    host.dispatchEvent(new CustomEvent("film:play", { bubbles: true }));
  });
}

function initVideoReel() {
  $$("[data-reel]").forEach((reel) => {
    const track = $("[data-reel-track]", reel);
    if (!track) return;

    // Duplicate items once for a seamless infinite loop
    const originals = [...track.children];
    originals.forEach((card) => {
      const clone = card.cloneNode(true);
      clone.setAttribute("aria-hidden", "true");
      clone.querySelectorAll("a, button").forEach((el) => { el.tabIndex = -1; });
      track.append(clone);
    });

    let hovered = false;
    let videoPlaying = false;
    let pos = 0;
    let lastTs = 0;
    let inView = false;
    let raf = 0;
    const SPEED = 90; // px per second

    const halfWidth = () => track.scrollWidth / 2;

    const tick = (ts) => {
      if (!lastTs) lastTs = ts;
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;

      if (inView && !hovered && !videoPlaying) {
        pos += SPEED * dt;
        const wrap = halfWidth();
        if (wrap > 0 && pos >= wrap) pos -= wrap;
        track.scrollLeft = pos;
      } else {
        pos = track.scrollLeft;
      }
      raf = inView ? requestAnimationFrame(tick) : 0;
    };

    const start = () => {
      if (!raf && inView) {
        lastTs = 0;
        pos = track.scrollLeft;
        raf = requestAnimationFrame(tick);
      }
    };

    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver(([entry]) => {
        inView = entry.isIntersecting;
        if (inView) start();
        else { cancelAnimationFrame(raf); raf = 0; }
      }, { threshold: 0.05 });
      io.observe(track);
    } else {
      inView = true;
      start();
    }

    reel.addEventListener("pointerenter", () => { hovered = true; });
    reel.addEventListener("pointerleave", () => { hovered = false; pos = track.scrollLeft; });
    reel.addEventListener("focusin", () => { hovered = true; });
    reel.addEventListener("focusout", () => { hovered = false; pos = track.scrollLeft; });
    reel.addEventListener("film:play", () => { videoPlaying = true; });
  });
}

initJeevRakshaLang();
initGodavariSOS();
initHospitalPathfinder();
initIslandVideo();
initHeatmapSprints();
initLightbox();
initFilmPlayer();
initVideoReel();
