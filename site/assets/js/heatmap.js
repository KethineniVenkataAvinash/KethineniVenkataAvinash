// Contribution heatmap.
// Reads data/contributions.json — a snapshot of the public GitHub
// contribution calendar written by scripts/fetch-contributions.mjs (and
// refreshed by the Pages workflow). If that file can't be loaded, the map
// falls back to clearly labelled illustrative data.

const DAY_MS = 86_400_000;
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const fmtLong = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const fmtShort = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const fmtMonth = new Intl.DateTimeFormat("en-GB", { month: "short", timeZone: "UTC" });

const toDate = (iso) => new Date(`${iso}T00:00:00Z`);
const plural = (n, word) => `${n.toLocaleString("en-GB")} ${word}${n === 1 ? "" : "s"}`;

function demoData() {
  // Deterministic pseudo-random series — used only when real data is unavailable.
  const end = new Date(Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth(), new Date().getUTCDate()));
  const start = new Date(end.getTime() - 364 * DAY_MS);
  start.setUTCDate(start.getUTCDate() - start.getUTCDay());
  let seed = 7;
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const days = [];
  for (let t = start.getTime(); t <= end.getTime(); t += DAY_MS) {
    const r = rand();
    const count = r < 0.45 ? 0 : Math.round(r * r * 14);
    days.push({ date: new Date(t).toISOString().slice(0, 10), count, level: count === 0 ? 0 : Math.min(4, Math.ceil(count / 3.5)) });
  }
  return { demo: true, days };
}

async function loadData() {
  try {
    const res = await fetch("data/contributions.json", { cache: "no-cache" });
    if (!res.ok) throw new Error(res.status);
    const json = await res.json();
    if (!Array.isArray(json.days) || json.days.length === 0) throw new Error("empty");
    return { demo: false, ...json };
  } catch {
    return demoData();
  }
}

const fmtDayMonth = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });

function computeStats(days) {
  let total = 0, active = 0, run = 0, best = 0, peakCount = 0, peaks = [];
  for (const d of days) {
    total += d.count;
    if (d.count > 0) {
      active++;
      run++;
      best = Math.max(best, run);
      if (d.count > peakCount) { peakCount = d.count; peaks = [d]; }
      else if (d.count === peakCount) peaks.push(d);
    } else run = 0;
  }
  return { total, active, best, peakCount, peaks };
}

function formatPeaks(peaks) {
  if (!peaks.length) return "no activity";
  if (peaks.length === 1) return fmtShort.format(toDate(peaks[0].date));
  if (peaks.length === 2) {
    const a = toDate(peaks[0].date);
    const b = toDate(peaks[1].date);
    return a.getUTCFullYear() === b.getUTCFullYear()
      ? `${fmtDayMonth.format(a)} & ${fmtShort.format(b)}`
      : `${fmtShort.format(a)} & ${fmtShort.format(b)}`;
  }
  return `${fmtShort.format(toDate(peaks[0].date))} (+${peaks.length - 1} tied)`;
}

export async function initHeatmap(root) {
  if (!root) return;
  const grid = root.querySelector("[data-heatmap-grid]");
  const months = root.querySelector("[data-heatmap-months]");
  const tip = root.querySelector("[data-heatmap-tip]");
  const readout = root.querySelector("[data-heatmap-readout]");
  const source = root.querySelector("[data-heatmap-source]");
  const scroller = root.querySelector("[data-heatmap-scroller]");
  const stat = (k) => root.querySelector(`[data-stat="${k}"]`);

  const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const data = await loadData();
  const days = data.days;
  const sourceLabel = data.demo ? "illustrative sample data" : (data.method || "public GitHub contribution calendar");

  /* ---- Source line ---- */
  if (data.demo) {
    source.innerHTML = `<span class="badge badge--demo">Demo</span>Illustrative sample — not real activity. Live data could not be loaded.`;
  } else {
    const when = data.fetchedAt ? fmtShort.format(new Date(data.fetchedAt)) : "unknown date";
    const login = esc(data.login || "KethineniVenkataAvinash");
    source.innerHTML = `<span class="badge">Real data</span>${esc(sourceLabel)} for <a class="link-u" href="https://github.com/${login}" target="_blank" rel="noopener">@${login}</a> · snapshot ${when}`;
  }

  /* ---- Build grid: one row element per weekday, cells placed explicitly ---- */
  const offset = toDate(days[0].date).getUTCDay();
  const rows = Array.from({ length: 7 }, () => {
    const r = document.createElement("div");
    r.setAttribute("role", "row");
    return r;
  });
  const cells = days.map((d, i) => {
    const idx = i + offset;
    const week = Math.floor(idx / 7);
    const dow = idx % 7;
    const el = document.createElement("span");
    el.className = "cell";
    el.setAttribute("role", "gridcell");
    el.tabIndex = -1;
    el.dataset.l = d.level;
    el.dataset.i = i;
    el.style.gridColumn = week + 1;
    el.style.gridRow = dow + 1;
    el.style.setProperty("--w", week);
    const date = toDate(d.date);
    el.setAttribute("aria-label", `${d.count === 0 ? "No" : d.count} contribution${d.count === 1 ? "" : "s"} on ${WEEKDAYS[dow]}, ${fmtLong.format(date)}`);
    rows[dow].append(el);
    return el;
  });
  grid.replaceChildren(...rows);

  /* ---- Month labels ---- */
  const labels = [];
  let lastMonth = -1;
  days.forEach((d, i) => {
    const date = toDate(d.date);
    if (date.getUTCMonth() === lastMonth) return;
    lastMonth = date.getUTCMonth();
    labels.push({ col: Math.floor((i + offset) / 7), text: fmtMonth.format(date) });
  });
  // a partial first month would collide with the next label — drop it
  if (labels.length > 1 && labels[1].col - labels[0].col < 3) labels.shift();
  months.replaceChildren(...labels.map(({ col, text }) => {
    const s = document.createElement("span");
    s.textContent = text;
    s.style.left = `calc(${col} * (var(--cell) + var(--gap)))`;
    return s;
  }));

  /* ---- Ranges & stats ---- */
  const lastTime = toDate(days[days.length - 1].date).getTime();
  let range = "all";
  const inRange = (d) => range === "all" || lastTime - toDate(d.date).getTime() < Number(range) * DAY_MS;

  function renderStats() {
    const subset = days.filter(inRange);
    const s = computeStats(subset);
    cells.forEach((c, i) => c.classList.toggle("is-dim", !inRange(days[i])));
    const from = fmtShort.format(toDate(subset[0].date));
    const to = fmtShort.format(toDate(subset[subset.length - 1].date));
    stat("total").innerHTML = `${s.total.toLocaleString("en-GB")}<small>${from} – ${to}</small>`;
    stat("active").innerHTML = `${s.active}<small>of ${subset.length} days</small>`;
    stat("streak").innerHTML = `${s.best}<small>consecutive days</small>`;
    stat("peak").innerHTML = `${s.peakCount}<small>${formatPeaks(s.peaks)}</small>`;
  }

  root.querySelectorAll("[data-range]").forEach((btn) => {
    btn.addEventListener("click", () => {
      range = btn.dataset.range;
      root.querySelectorAll("[data-range]").forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
      renderStats();
      resetSnake();
    });
  });
  renderStats();

  /* ---- Gold Serpentine Snake Effect (auto-runs while in view) ---- */
  const SNAKE_LEN = 9;
  const SNAKE_STEP_MS = 62;
  const SNAKE_PAUSE_MS = 2200;
  let inView = false;
  let snakeTimer = 0;
  let snakeIdx = 0;
  let snakeActive = [];
  let snakeRoute = [];

  const cellByCoord = new Map();
  days.forEach((d, i) => {
    const idx = i + offset;
    const week = Math.floor(idx / 7);
    const dow = idx % 7;
    cellByCoord.set(`${week},${dow}`, { el: cells[i], day: d });
  });
  const totalWeeks = Math.floor((days.length - 1 + offset) / 7) + 1;

  function buildSnakeRoute() {
    const list = [];
    for (let w = 0; w < totalWeeks; w++) {
      for (let r = 0; r < 7; r++) {
        const dow = w % 2 === 0 ? r : 6 - r;
        const entry = cellByCoord.get(`${w},${dow}`);
        if (entry && inRange(entry.day)) list.push(entry);
      }
    }
    return list;
  }

  function clearSnakeTail() {
    snakeActive.forEach((el) => el.removeAttribute("data-snake"));
    snakeActive = [];
  }

  function clearEaten() {
    cells.forEach((c) => c.classList.remove("is-eaten", "is-bite"));
  }

  function stopSnakeLoop() {
    clearTimeout(snakeTimer);
    snakeTimer = 0;
  }

  function stepSnake() {
    stopSnakeLoop();
    if (!inView) return;
    if (!snakeRoute.length) snakeRoute = buildSnakeRoute();
    if (!snakeRoute.length) return;

    clearSnakeTail();

    if (snakeIdx >= snakeRoute.length + SNAKE_LEN) {
      clearEaten();
      snakeIdx = 0;
      snakeTimer = setTimeout(stepSnake, SNAKE_PAUSE_MS);
      return;
    }

    for (let seg = 0; seg < SNAKE_LEN; seg++) {
      const pos = snakeIdx - seg;
      if (pos < 0 || pos >= snakeRoute.length) continue;
      const { el, day } = snakeRoute[pos];
      el.dataset.snake = String(seg);
      snakeActive.push(el);
      if (seg === 0 && day.count > 0) {
        el.classList.add("is-bite");
        setTimeout(() => el.classList.remove("is-bite"), 380);
      }
    }

    const tailDone = snakeIdx - SNAKE_LEN;
    if (tailDone >= 0 && tailDone < snakeRoute.length && snakeRoute[tailDone].day.count > 0) {
      snakeRoute[tailDone].el.classList.add("is-eaten");
    }

    snakeIdx++;
    snakeTimer = setTimeout(stepSnake, SNAKE_STEP_MS);
  }

  function resetSnake() {
    stopSnakeLoop();
    clearSnakeTail();
    clearEaten();
    snakeIdx = 0;
    snakeRoute = buildSnakeRoute();
    if (inView) snakeTimer = setTimeout(stepSnake, 400);
  }

  /* ---- Tooltip + readout ---- */
  function describe(i) {
    const d = days[i];
    const date = toDate(d.date);
    return {
      title: d.count === 0 ? "No contributions" : plural(d.count, "contribution"),
      when: `${WEEKDAYS[date.getUTCDay()]}, ${fmtLong.format(date)}`,
    };
  }
  function show(cell) {
    const { title, when } = describe(Number(cell.dataset.i));
    tip.innerHTML = `<b>${title}</b><span>${when}</span><br><span>Source: ${sourceLabel}</span>`;
    tip.hidden = false;
    const r = cell.getBoundingClientRect();
    const host = root.getBoundingClientRect();
    const half = tip.offsetWidth / 2;
    const x = Math.min(Math.max(r.left + r.width / 2 - host.left, half + 8), host.width - half - 8);
    tip.style.left = `${x}px`;
    tip.style.top = `${r.top - host.top}px`;
    readout.innerHTML = `<b>${title}</b> · ${when}`;
  }
  const hide = () => { tip.hidden = true; };

  grid.addEventListener("pointerover", (e) => { const c = e.target.closest(".cell"); if (c) show(c); });
  grid.addEventListener("pointerleave", hide);
  grid.addEventListener("focusin", (e) => { const c = e.target.closest(".cell"); if (c) show(c); });
  grid.addEventListener("focusout", hide);
  scroller.addEventListener("scroll", hide, { passive: true });

  /* ---- Keyboard: roving tabindex across the grid ---- */
  let current = cells.length - 1;
  cells[current].tabIndex = 0;
  const moveTo = (i) => {
    if (i < 0 || i >= cells.length) return;
    cells[current].tabIndex = -1;
    cells[current].removeAttribute("aria-selected");
    current = i;
    cells[current].tabIndex = 0;
    cells[current].setAttribute("aria-selected", "true");
    cells[current].focus({ preventScroll: false });
  };
  grid.addEventListener("keydown", (e) => {
    const step = { ArrowRight: 7, ArrowLeft: -7, ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (step) { e.preventDefault(); moveTo(current + step); }
    else if (e.key === "Home") { e.preventDefault(); moveTo(0); }
    else if (e.key === "End") { e.preventDefault(); moveTo(cells.length - 1); }
  });
  grid.addEventListener("click", (e) => {
    const c = e.target.closest(".cell");
    if (c) moveTo(Number(c.dataset.i));
  });

  // Start scrolled to the most recent weeks on narrow screens
  scroller.scrollLeft = scroller.scrollWidth;

  /* ---- Entrance + Snake Visibility ---- */
  if ("IntersectionObserver" in window) {
    const enterIo = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { grid.classList.add("is-live"); enterIo.disconnect(); }
    }, { threshold: 0.25 });
    enterIo.observe(grid);

    const snakeIo = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      if (inView) {
        if (!snakeTimer) snakeTimer = setTimeout(stepSnake, snakeIdx === 0 ? 1100 : 120);
      } else {
        stopSnakeLoop();
      }
    }, { threshold: 0.15 });
    snakeIo.observe(grid);
  } else {
    grid.classList.add("is-live");
    inView = true;
    snakeTimer = setTimeout(stepSnake, 1100);
  }
}
