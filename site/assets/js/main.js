// Portfolio interactions for Kethineni Venkata Avinash. Plain ES modules, zero dependencies.
import { initHeatmap } from "./heatmap.js";

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");

/* --------------------------------------------------------------- Intro --- */
try {
  if (sessionStorage.getItem("ka-intro")) document.documentElement.classList.add("no-intro");
  sessionStorage.setItem("ka-intro", "1");
} catch { /* storage blocked — intro just plays */ }

const introDelay = document.documentElement.classList.contains("no-intro") || reduceMotion.matches ? 0 : 900;
setTimeout(() => {
  $("[data-hero]")?.classList.add("is-ready");
}, introDelay);

/* -------------------------------------------------- Gold Cursor Sparks --- */
let fireSparkBurst = () => {};
let fireSparkShower = () => {};

function initCursorSparks() {
  const canvas = $("[data-sparks]");
  const aura = $("[data-cursor-aura]");
  const dot = $("[data-cursor-dot]");
  if (!canvas || !finePointer.matches || reduceMotion.matches) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  if (aura && dot) document.documentElement.classList.add("has-reticle");

  let w = 0, h = 0, dpr = 1, raf = 0;
  const particles = [];
  const rings = [];
  const palette = ["#fff7e6", "#ffe9ae", "#f2d17c", "#c9a24a", "#d9b96e"];

  const resize = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = Math.max(1, Math.floor(w * dpr));
    canvas.height = Math.max(1, Math.floor(h * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize();
  window.addEventListener("resize", resize, { passive: true });

  const startLoop = () => { if (!raf) raf = requestAnimationFrame(tick); };

  const spawn = (x, y, vx, vy, size, life, star = false) => {
    if (particles.length > 260) particles.shift();
    particles.push({
      x, y, vx, vy, size, life, maxLife: life, star,
      rot: Math.random() * Math.PI,
      vRot: (Math.random() - 0.5) * 0.14,
      color: palette[Math.floor(Math.random() * palette.length)],
    });
  };

  fireSparkBurst = (x, y, count = 20) => {
    rings.push({ x, y, r: 4, maxR: 48 + Math.random() * 18, life: 0.45, maxLife: 0.45 });
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
      const sp = 1.6 + Math.random() * 4.4;
      spawn(x, y, Math.cos(a) * sp, Math.sin(a) * sp - 0.4, 2 + Math.random() * 2.8, 0.55 + Math.random() * 0.4, i % 3 === 0);
    }
    startLoop();
  };

  fireSparkShower = () => {
    for (let k = 0; k < 5; k++) {
      setTimeout(() => {
        fireSparkBurst(w * (0.18 + Math.random() * 0.64), h * (0.2 + Math.random() * 0.45), 24);
      }, k * 140);
    }
  };

  const drawStar = (x, y, r, rot) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      ctx.lineTo(Math.cos(a + Math.PI / 4) * (r * 0.28), Math.sin(a + Math.PI / 4) * (r * 0.28));
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };

  let lastX = -999, lastY = -999;
  let ax = -100, ay = -100, tx = -100, ty = -100, auraRaf = 0;
  let lastTarget = null, curMode = "";

  const resolveCursorMode = (el) => {
    if (!el || typeof el.closest !== "function") return "default";
    if (el.closest('input:not([type="range"]), textarea, [contenteditable="true"], iframe')) return "text";
    if (el.closest(".reel-card__trigger, .film-poster__trigger")) return "play";
    if (el.closest(".vis-video, .gcard, .portrait__frame, [data-lb-img]")) return "viewfinder";
    if (el.closest('a, button, .hm-sprint, .pg-btn, .term__chip, input[type="range"]')) return "action";
    if (el.closest(".cell, .astar-grid, .term")) return "lab";
    return "default";
  };

  const applyCursorState = (el) => {
    if (!aura) return;
    const mode = resolveCursorMode(el);
    if (mode !== curMode) {
      curMode = mode;
      aura.dataset.mode = mode;
      dot?.classList.toggle("is-hidden", mode === "text" || mode === "play");
    }
  };

  const hideReticle = () => {
    aura?.classList.remove("is-visible");
    dot?.classList.remove("is-visible");
  };

  const tickAura = () => {
    ax += (tx - ax) * 0.2;
    ay += (ty - ay) * 0.2;
    if (aura) aura.style.transform = `translate3d(${ax.toFixed(1)}px, ${ay.toFixed(1)}px, 0)`;
    if (Math.hypot(tx - ax, ty - ay) > 0.25) auraRaf = requestAnimationFrame(tickAura);
    else auraRaf = 0;
  };

  window.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    tx = e.clientX; ty = e.clientY;
    if (dot) {
      dot.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0)`;
      dot.classList.add("is-visible");
    }
    if (aura) {
      aura.classList.add("is-visible");
      if (e.target !== lastTarget) {
        lastTarget = e.target;
        applyCursorState(e.target);
      }
      if (!auraRaf) auraRaf = requestAnimationFrame(tickAura);
    }
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    const dist = Math.hypot(dx, dy);
    if (lastX > -900 && dist > 6) {
      const n = Math.min(4, Math.ceil(dist / 14));
      for (let i = 0; i < n; i++) {
        const t = i / n;
        const px = lastX + dx * t + (Math.random() - 0.5) * 6;
        const py = lastY + dy * t + (Math.random() - 0.5) * 6;
        spawn(
          px, py,
          -dx * 0.03 + (Math.random() - 0.5) * 1.1,
          -dy * 0.03 + (Math.random() - 0.5) * 1.1 - 0.35,
          1.4 + Math.random() * 2.2,
          0.42 + Math.random() * 0.36,
          Math.random() < 0.35
        );
      }
      startLoop();
    }
    lastX = e.clientX; lastY = e.clientY;
  }, { passive: true });

  window.addEventListener("pointerdown", (e) => {
    if (e.pointerType !== "mouse") return;
    aura?.classList.add("is-down");
    fireSparkBurst(e.clientX, e.clientY, 18);
  }, { passive: true });

  window.addEventListener("pointerup", () => {
    aura?.classList.remove("is-down");
    if (tx > -50 && ty > -50) {
      requestAnimationFrame(() => {
        const under = document.elementFromPoint(tx, ty);
        if (under) {
          lastTarget = under;
          applyCursorState(under);
        }
      });
    }
  }, { passive: true });
  document.addEventListener("pointerleave", hideReticle);
  window.addEventListener("blur", hideReticle);

  document.addEventListener("pointerover", (e) => {
    if (e.pointerType !== "mouse") return;
    lastTarget = e.target;
    applyCursorState(e.target);
  });
  document.addEventListener("pointerout", (e) => {
    if (e.pointerType !== "mouse") return;
    if (!e.relatedTarget) hideReticle();
  });

  const tick = () => {
    ctx.clearRect(0, 0, w, h);
    for (let i = rings.length - 1; i >= 0; i--) {
      const rg = rings[i];
      rg.life -= 0.016;
      if (rg.life <= 0) { rings.splice(i, 1); continue; }
      const p = 1 - rg.life / rg.maxLife;
      const r = rg.r + (rg.maxR - rg.r) * (1 - Math.pow(1 - p, 3));
      ctx.beginPath();
      ctx.arc(rg.x, rg.y, r, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(242, 209, 124, ${((1 - p) * 0.55).toFixed(3)})`;
      ctx.lineWidth = 1.4 * (1 - p);
      ctx.stroke();
    }
    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.life -= 0.016;
      if (pt.life <= 0) { particles.splice(i, 1); continue; }
      pt.x += pt.vx;
      pt.y += pt.vy;
      pt.vx *= 0.96;
      pt.vy = pt.vy * 0.96 + 0.045;
      pt.rot += pt.vRot;
      const a = Math.max(0, pt.life / pt.maxLife);
      ctx.save();
      ctx.globalAlpha = a * a;
      ctx.fillStyle = pt.color;
      ctx.shadowColor = "#f2d17c";
      ctx.shadowBlur = pt.star ? 10 : 6;
      if (pt.star) drawStar(pt.x, pt.y, pt.size * 1.9 * (0.5 + a * 0.5), pt.rot);
      else {
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size * (0.4 + a * 0.6), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    if (particles.length || rings.length) raf = requestAnimationFrame(tick);
    else raf = 0;
  };
}

/* ----------------------------------------------------- Hero Role Cycle --- */
function initRoleCycle() {
  const el = $("[data-role-cycle]");
  if (!el || reduceMotion.matches) return;
  const roles = [
    "AI · Computer Vision · Intelligent Systems",
    "Multimodal AI · Social Good",
    "3D WebGL · Custom GLSL Shaders",
    "AI × Hardware Security · Research",
    "Design · BI · Creative Technology",
  ];
  let idx = 0;
  setInterval(() => {
    el.classList.add("is-swap");
    setTimeout(() => {
      idx = (idx + 1) % roles.length;
      el.textContent = roles[idx];
      el.classList.remove("is-swap");
    }, 290);
  }, 3400);
}

/* --------------------------------------------------- Neural Constellation */
function initConstellation() {
  const canvas = $("[data-constellation]");
  if (!canvas || reduceMotion.matches) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  let w = 0, h = 0, raf = 0;
  const mouse = { x: -9999, y: -9999 };
  const N = window.innerWidth < 760 ? 28 : 54;
  let nodes = [];

  const resize = () => {
    const r = canvas.parentElement.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = r.width; h = r.height;
    canvas.width = Math.max(1, Math.floor(w * dpr));
    canvas.height = Math.max(1, Math.floor(h * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (!nodes.length) {
      nodes = Array.from({ length: N }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.28,
        vy: (Math.random() - 0.5) * 0.28,
        r: 1 + Math.random() * 1.4,
      }));
    }
  };
  resize();
  window.addEventListener("resize", resize, { passive: true });
  canvas.parentElement.addEventListener("pointermove", (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.x = e.clientX - r.left;
    mouse.y = e.clientY - r.top;
  }, { passive: true });
  canvas.parentElement.addEventListener("pointerleave", () => { mouse.x = -9999; mouse.y = -9999; });

  const step = () => {
    ctx.clearRect(0, 0, w, h);
    for (const p of nodes) {
      p.x += p.vx; p.y += p.vy;
      if (p.x < 0 || p.x > w) p.vx *= -1;
      if (p.y < 0 || p.y > h) p.vy *= -1;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(242, 209, 124, 0.55)";
      ctx.fill();
    }
    const maxDist = 128;
    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i];
      for (let j = i + 1; j < nodes.length; j++) {
        const b = nodes[j];
        const dx = a.x - b.x, dy = a.y - b.y;
        const d = Math.hypot(dx, dy);
        if (d < maxDist) {
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.strokeStyle = `rgba(201, 162, 74, ${((1 - d / maxDist) * 0.22).toFixed(3)})`;
          ctx.lineWidth = 0.7;
          ctx.stroke();
        }
      }
      const md = Math.hypot(a.x - mouse.x, a.y - mouse.y);
      if (md < 160) {
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(mouse.x, mouse.y);
        ctx.strokeStyle = `rgba(242, 209, 124, ${((1 - md / 160) * 0.35).toFixed(3)})`;
        ctx.lineWidth = 0.9;
        ctx.stroke();
      }
    }
    raf = requestAnimationFrame(step);
  };
  const io = new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting) { if (!raf) raf = requestAnimationFrame(step); }
    else { cancelAnimationFrame(raf); raf = 0; }
  });
  io.observe(canvas);
}

/* ---------------------------------------------------------- Navigation --- */
function initNav() {
  const nav = $("[data-nav]");
  const toggle = $("[data-menu-toggle]");
  const menu = $("[data-menu]");
  if (!nav || !toggle || !menu) return;

  let lastY = window.scrollY;
  let ticking = false;
  const onScroll = () => {
    const y = window.scrollY;
    const dy = y - lastY;
    nav.classList.toggle("is-scrolled", y > 24);
    if (y <= 120) {
      nav.classList.remove("is-hidden");
    } else if (dy > 0) {
      nav.classList.add("is-hidden");
    } else if (dy < 0) {
      nav.classList.remove("is-hidden");
    }
    lastY = y;
    ticking = false;
  };
  nav.addEventListener("focusin", () => nav.classList.remove("is-hidden"));
  window.addEventListener("scroll", () => {
    if (!ticking) { requestAnimationFrame(onScroll); ticking = true; }
  }, { passive: true });
  onScroll();

  const label = $(".visually-hidden", toggle);
  const focusables = () => $$("a, button", menu).concat(toggle);

  const open = () => {
    menu.hidden = false;
    requestAnimationFrame(() => menu.classList.add("is-open"));
    nav.classList.add("is-open");
    toggle.setAttribute("aria-expanded", "true");
    label.textContent = "Close menu";
    document.body.style.overflow = "hidden";
    $("a", menu)?.focus();
  };
  const close = (returnFocus = true) => {
    menu.classList.remove("is-open");
    nav.classList.remove("is-open");
    toggle.setAttribute("aria-expanded", "false");
    label.textContent = "Open menu";
    document.body.style.overflow = "";
    const done = () => { if (!menu.classList.contains("is-open")) menu.hidden = true; };
    reduceMotion.matches ? done() : setTimeout(done, 700);
    if (returnFocus) toggle.focus();
  };

  toggle.addEventListener("click", () => (menu.classList.contains("is-open") ? close() : open()));
  menu.addEventListener("click", (e) => { if (e.target.closest("a")) close(false); });
  document.addEventListener("keydown", (e) => {
    if (!menu.classList.contains("is-open")) return;
    if (e.key === "Escape") { e.preventDefault(); close(); }
    if (e.key === "Tab") {
      const items = focusables();
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
  window.matchMedia("(min-width: 961px)").addEventListener("change", (e) => {
    if (e.matches && menu.classList.contains("is-open")) close(false);
  });

  const links = $$("[data-navlink]");
  const navLinksWrap = $(".nav__links");
  const indicator = $("[data-nav-indicator]");
  let activeLink = links[0] || null;
  let hoveredLink = null;

  const moveIndicator = (target) => {
    if (!indicator || !navLinksWrap || !target || navLinksWrap.offsetParent === null) return;
    const hostRect = navLinksWrap.getBoundingClientRect();
    const r = target.getBoundingClientRect();
    if (!r.width) return;
    indicator.style.width = `${r.width.toFixed(1)}px`;
    indicator.style.transform = `translateX(${(r.left - hostRect.left).toFixed(1)}px)`;
    indicator.classList.add("is-ready");
  };

  links.forEach((a) => {
    a.addEventListener("pointerenter", () => { hoveredLink = a; moveIndicator(a); });
    a.addEventListener("focus", () => { hoveredLink = a; moveIndicator(a); });
  });
  navLinksWrap?.addEventListener("pointerleave", () => {
    hoveredLink = null;
    if (activeLink) moveIndicator(activeLink);
    else indicator?.classList.remove("is-ready");
  });
  window.addEventListener("resize", () => moveIndicator(hoveredLink || activeLink), { passive: true });
  document.fonts?.ready?.then(() => moveIndicator(hoveredLink || activeLink));

  const byId = new Map(links.map((a) => [a.hash.slice(1), a]));
  const spy = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      links.forEach((a) => a.removeAttribute("aria-current"));
      const hit = byId.get(entry.target.id);
      if (hit) {
        hit.setAttribute("aria-current", "true");
        activeLink = hit;
        if (!hoveredLink) moveIndicator(hit);
      } else {
        activeLink = null;
        if (!hoveredLink) indicator?.classList.remove("is-ready");
      }
    });
  }, { rootMargin: "-45% 0px -54% 0px" });
  $$("main > section").forEach((s) => spy.observe(s));
}

/* --------------------------------------------------- Interactive Terminal */
let liveGitHubLines = [
  'GitHub snapshot loading… visit <a href="https://github.com/KethineniVenkataAvinash" target="_blank" rel="noopener">@KethineniVenkataAvinash</a>',
];

function initTerminal() {
  const root = $("[data-terminal]");
  if (!root) return;
  const out = $("[data-term-out]", root);
  const form = $("[data-term-form]", root);
  const input = $("[data-term-input]", root);

  const COMMANDS = {
    help: [
      "Available: whoami · education · research · stack · projects · github · hackathons · certs · roles · links · contact · sparks · sudo hire · clear",
    ],
    whoami: [
      "Kethineni Venkata Avinash — B.Tech CSE (AI & ML) @ VIT Bhopal University (2025–2029)",
      "AI Builder · ML Engineer · VITERA Club Design Team Core Member",
    ],
    education: [
      "B.Tech AI & ML · VIT Bhopal University (SCAI) · Aug 2025 – Aug 2029 · CGPA 9.10",
      "Intermediate (BIEAP, MPC) · Bhashyam Junior College · 2023 – 2025",
    ],
    research: [
      "Focus: Intersection of Artificial Intelligence & Hardware Security",
      "Secondary focus: Multimodal AI for Social Good",
      'ResearchGate → <a href="https://www.researchgate.net/profile/Kethineni-Venkata-Avinash" target="_blank" rel="noopener">researchgate.net/profile/Kethineni-Venkata-Avinash</a>',
    ],
    stack: [
      "Languages: Python (primary), Java, C++, C, TypeScript, JavaScript",
      "AI / Vision / Audio: PyTorch, TensorFlow, YOLOv8n-seg, EfficientNetV2, OpenCV, TF.js, librosa, SWI-Prolog",
      "Web / 3D / Mobile: Next.js 16, React 19, Three.js, GLSL, Express, Flask, Capacitor 8",
      "Data: Supabase, MySQL, PostgreSQL · UI/UX · Video · BI: Figma, Canva, Video Editing, Adobe Premiere Pro, CapCut, Alight Motion, KineMaster, Power BI",
    ],
    projects: [
      '01. JeevRaksha Veterinary AI → <a href="https://jeevraksha-veterinary-intelligence.vercel.app/" target="_blank" rel="noopener">live demo</a>',
      '02. Godavari One (Web + Android v1.0.0) → <a href="https://godavari-one-six.vercel.app/" target="_blank" rel="noopener">live demo</a>',
      '03. Smart Hospital AI Triage → <a href="https://smart-hospital-management-system-two.vercel.app/" target="_blank" rel="noopener">live demo</a>',
      '04. 3D Waterside Construction Island → <a href="https://3d-waterside-construction-island.netlify.app/" target="_blank" rel="noopener">live demo</a>',
    ],
    hackathons: [
      "★ Quantumard National Hackathon 2026 — Top 15 Finalist (JeevRaksha AI)",
      "★ Design for Good — First Place (VIT Bhopal, led to VITERA Club Core Member)",
      "→ Quantumard National Hackathon 2027 (QNH 2027) — Team Bytewise · Healthcare Tech",
      "→ Godavari Pushkaralu 2027 Innovation Challenge · TH01 Open Innovation (VarunaLink)",
    ],
    certs: [
      "★ NPTEL Cloud Computing — Elite Silver Medal (86% · 25/25 assignments · 60.75/75 exam · 46,098 candidates · IIT Kharagpur, Jul–Oct 2026)",
      "  Roll No: NPTEL26CS150MANUAL0015951 · 4 credits recommended",
      "★ HackerRank Verified: Problem Solving (Intermediate), Problem Solving (Basic), Python (Basic)",
      "★ Badges: HackerRank 5★ Python · 2★ PS · 1★ C · 4 Kaggle badges",
    ],
    roles: [
      "Core Member (Design Team) · VITERA Club, VIT Bhopal (Jan 2026 – Present)",
      "Insurance Advisor · SBI Life Insurance Co. Ltd. (Dec 2025 – Present)",
    ],
    links: [
      '<a href="https://github.com/KethineniVenkataAvinash" target="_blank" rel="noopener">GitHub</a> · <a href="https://www.linkedin.com/in/kethinenivenkataavinash/" target="_blank" rel="noopener">LinkedIn</a> · <a href="https://leetcode.com/u/kethinenivenkataavinash/" target="_blank" rel="noopener">LeetCode</a> · <a href="https://www.kaggle.com/venkataavinash4" target="_blank" rel="noopener">Kaggle</a> · <a href="https://www.hackerrank.com/profile/venkata4avinash4" target="_blank" rel="noopener">HackerRank</a> · <a href="https://www.researchgate.net/profile/Kethineni-Venkata-Avinash" target="_blank" rel="noopener">ResearchGate</a> · <a href="https://stackoverflow.com/users/32536341/kethineni-venkata-avinash" target="_blank" rel="noopener">Stack Overflow</a> · <a href="https://www.instagram.com/avinash_kethineni/" target="_blank" rel="noopener">Instagram</a>',
    ],
    contact: [
      'Email: <a href="https://mail.google.com/mail/?view=cm&amp;fs=1&amp;to=kvavinash18@gmail.com" target="_blank" rel="noopener">kvavinash18@gmail.com</a>',
      'Printable Resume: <a href="resume.html">resume.html</a>',
    ],
    "sudo hire": [
      "Permission granted. Let's build something intelligent and ship it.",
      'Start here → <a href="https://mail.google.com/mail/?view=cm&amp;fs=1&amp;to=kvavinash18@gmail.com" target="_blank" rel="noopener">kvavinash18@gmail.com</a>',
    ],
    sparks: [
      "✨ Launching golden spark shower...",
    ],
    gold: [
      "✨ Obsidian & Gold mode engaged.",
    ],
    party: [
      "✨ Fireworks across the viewport — click anywhere for more sparks.",
    ],
    ls: [
      "jeevraksha/  godavari-one/  smart-hospital/  waterside-island-3d/  quest-labs/  resume.pdf",
    ],
  };

  const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

  const printLine = (cmd, lines) => {
    const c = document.createElement("div");
    c.className = "term__line--cmd";
    c.innerHTML = `<b>$</b>${esc(cmd)}`;
    out.append(c);
    lines.forEach((html, i) => {
      const r = document.createElement("div");
      r.className = `term__line--res${cmd === "sudo hire" && i === 0 ? " term__line--accent" : ""}`;
      r.innerHTML = html;
      out.append(r);
    });
    out.scrollTop = out.scrollHeight;
  };

  const run = (raw) => {
    const cmd = raw.trim().toLowerCase();
    if (!cmd) return;
    if (cmd === "clear") { out.replaceChildren(); return; }
    if (cmd === "sparks" || cmd === "gold" || cmd === "sudo hire" || cmd === "party") fireSparkShower();
    const res = cmd === "github" || cmd === "repos"
      ? liveGitHubLines
      : (COMMANDS[cmd] || [`command not found: ${esc(cmd)} — try "help"`]);
    printLine(raw.trim(), res);
  };

  $$("[data-term-cmd]", root).forEach((btn) => {
    btn.addEventListener("click", () => run(btn.dataset.termCmd));
  });
  form?.addEventListener("submit", (e) => {
    e.preventDefault();
    run(input.value);
    input.value = "";
  });

  // Initial welcome lines
  printLine("whoami", COMMANDS.whoami);
}

/* ------------------------------------------------------- Command Palette */
function initCommandPalette() {
  const modal = $("[data-cmdk]");
  const input = $("[data-cmdk-input]");
  const list = $("[data-cmdk-list]");
  if (!modal || !input || !list) return;

  const ACTIONS = [
    { label: "Jump to About & Terminal", hint: "01", run: () => { location.hash = "#about"; } },
    { label: "Jump to Commit Log", hint: "02", run: () => { location.hash = "#activity"; } },
    { label: "Jump to Projects & Labs", hint: "03", run: () => { location.hash = "#projects"; } },
    { label: "Jump to Skills Toolkit", hint: "04", run: () => { location.hash = "#skills"; } },
    { label: "Jump to Recognition", hint: "05", run: () => { location.hash = "#achievements"; } },
    { label: "Jump to Experience & Certs", hint: "06", run: () => { location.hash = "#experience"; } },
    { label: "Jump to Contact", hint: "07", run: () => { location.hash = "#contact"; } },
    { label: "Open Printable Resume", hint: "PDF", run: () => { location.href = "resume.html"; } },
    { label: "Copy Email (kvavinash18@gmail.com)", hint: "COPY", run: () => { const copyBtn = $("[data-copy]"); if (copyBtn) copyBtn.click(); else navigator.clipboard?.writeText("kvavinash18@gmail.com"); } },
    { label: "Live Demo — JeevRaksha AI", hint: "VERCEL", run: () => window.open("https://jeevraksha-veterinary-intelligence.vercel.app/", "_blank", "noopener") },
    { label: "Live Demo — Godavari One", hint: "VERCEL", run: () => window.open("https://godavari-one-six.vercel.app/", "_blank", "noopener") },
    { label: "Live Demo — 3D Waterside Island", hint: "NETLIFY", run: () => window.open("https://3d-waterside-construction-island.netlify.app/", "_blank", "noopener") },
    { label: "Live Demo — Smart Hospital AI", hint: "VERCEL", run: () => window.open("https://smart-hospital-management-system-two.vercel.app/", "_blank", "noopener") },
    { label: "Open GitHub (@KethineniVenkataAvinash)", hint: "EXT", run: () => window.open("https://github.com/KethineniVenkataAvinash", "_blank", "noopener") },
    { label: "Open LinkedIn", hint: "EXT", run: () => window.open("https://www.linkedin.com/in/kethinenivenkataavinash/", "_blank", "noopener") },
    { label: "Open Kaggle (@venkataavinash4)", hint: "EXT", run: () => window.open("https://www.kaggle.com/venkataavinash4", "_blank", "noopener") },
    { label: "Open HackerRank (@venkata4avinash4)", hint: "EXT", run: () => window.open("https://www.hackerrank.com/profile/venkata4avinash4", "_blank", "noopener") },
    { label: "Open ResearchGate", hint: "EXT", run: () => window.open("https://www.researchgate.net/profile/Kethineni-Venkata-Avinash", "_blank", "noopener") },
    { label: "Open LeetCode (@kethinenivenkataavinash)", hint: "EXT", run: () => window.open("https://leetcode.com/u/kethinenivenkataavinash/", "_blank", "noopener") },
    { label: "Open Instagram (@avinash_kethineni)", hint: "EXT", run: () => window.open("https://www.instagram.com/avinash_kethineni/", "_blank", "noopener") },
  ];

  let active = 0;
  let visible = ACTIONS;

  const render = () => {
    const q = input.value.trim().toLowerCase();
    visible = ACTIONS.filter((a) => a.label.toLowerCase().includes(q) || a.hint.toLowerCase().includes(q));
    active = 0;
    if (!visible.length) {
      list.innerHTML = `<li class="cmdk__empty">No matching actions.</li>`;
      return;
    }
    list.replaceChildren(...visible.map((a, i) => {
      const li = document.createElement("li");
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `cmdk__item${i === active ? " is-active" : ""}`;
      btn.innerHTML = `<strong>${a.label}</strong><small>${a.hint}</small>`;
      btn.addEventListener("click", () => { close(); a.run(); });
      btn.addEventListener("mouseenter", () => {
        active = i;
        $$(".cmdk__item", list).forEach((el, idx) => el.classList.toggle("is-active", idx === active));
      });
      li.append(btn);
      return li;
    }));
  };

  const open = () => {
    modal.hidden = false;
    input.value = "";
    render();
    setTimeout(() => input.focus(), 10);
  };
  const close = () => { modal.hidden = true; };

  $$("[data-cmdk-open]").forEach((btn) => btn.addEventListener("click", open));
  modal.addEventListener("click", (e) => { if (e.target === modal) close(); });
  input.addEventListener("input", render);
  document.addEventListener("keydown", (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      modal.hidden ? open() : close();
      return;
    }
    if (modal.hidden) return;
    if (e.key === "Escape") { e.preventDefault(); close(); }
    else if (e.key === "ArrowDown" && visible.length) {
      e.preventDefault();
      active = (active + 1) % visible.length;
      $$(".cmdk__item", list).forEach((el, idx) => el.classList.toggle("is-active", idx === active));
    } else if (e.key === "ArrowUp" && visible.length) {
      e.preventDefault();
      active = (active - 1 + visible.length) % visible.length;
      $$(".cmdk__item", list).forEach((el, idx) => el.classList.toggle("is-active", idx === active));
    } else if (e.key === "Enter" && visible[active]) {
      e.preventDefault();
      const act = visible[active];
      close();
      act.run();
    }
  });
}

/* -------------------------------------------------------------- Reveals --- */
function initReveals() {
  const targets = $$("[data-reveal], .contact__title, .signature, .case, .principle");
  if (!("IntersectionObserver" in window)) {
    targets.forEach((el) => el.classList.add("is-in"));
    $(".contact")?.classList.add("is-ready");
    return;
  }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-in");
      if (entry.target.classList.contains("contact__title")) entry.target.parentElement.classList.add("is-ready");
      io.unobserve(entry.target);
    });
  }, { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });
  targets.forEach((el) => io.observe(el));
}

/* ---------------------------------------------------- Scroll fallbacks --- */
function initScrollFallbacks() {
  if (CSS.supports("animation-timeline: scroll()")) return;
  const bar = $(".scroll-progress");
  const timeline = $("[data-timeline]");
  let ticking = false;
  const update = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    bar?.style.setProperty("--progress", max > 0 ? (scrollY / max).toFixed(4) : 0);
    if (timeline) {
      const r = timeline.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, (innerHeight * 0.6 - r.top) / r.height));
      timeline.style.setProperty("--tl", p.toFixed(3));
    }
    ticking = false;
  };
  addEventListener("scroll", () => { if (!ticking) { requestAnimationFrame(update); ticking = true; } }, { passive: true });
  update();
}

/* ------------------------------------------------------ Pointer effects --- */
function initPointer() {
  if (!finePointer.matches || reduceMotion.matches) return;
  const hero = $("[data-hero]");
  if (hero) {
    let raf = 0;
    hero.addEventListener("pointermove", (e) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const r = hero.getBoundingClientRect();
        hero.style.setProperty("--mx", `${((e.clientX - r.left) / r.width) * 100}%`);
        hero.style.setProperty("--my", `${((e.clientY - r.top) / r.height) * 100}%`);
      });
    });
  }
  $$("[data-magnetic]").forEach((el) => {
    const strength = 0.22;
    el.addEventListener("pointermove", (e) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty("--mag-x", `${(e.clientX - (r.left + r.width / 2)) * strength}px`);
      el.style.setProperty("--mag-y", `${(e.clientY - (r.top + r.height / 2)) * strength}px`);
      el.style.setProperty("--bx", `${((e.clientX - r.left) / r.width) * 100}%`);
    });
    el.addEventListener("pointerleave", () => {
      el.style.setProperty("--mag-x", "0px");
      el.style.setProperty("--mag-y", "0px");
    });
  });
  $$("[data-tilt]").forEach((el) => {
    const target = el.classList.contains("portrait") ? $(".portrait__frame", el) : el;
    const max = el.classList.contains("portrait") ? 6 : 7;
    el.addEventListener("pointermove", (e) => {
      const r = el.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width;
      const py = (e.clientY - r.top) / r.height;
      target.style.setProperty("--ry", `${(px - 0.5) * max * 2}deg`);
      target.style.setProperty("--rx", `${(0.5 - py) * max * 2}deg`);
      target.style.setProperty("--sx", `${px * 100}%`);
      target.style.setProperty("--sy", `${py * 100}%`);
    });
    el.addEventListener("pointerleave", () => {
      target.style.setProperty("--rx", "0deg");
      target.style.setProperty("--ry", "0deg");
    });
  });
  $$(".lab, .honor, .contact__links a, .facts > div").forEach((card) => {
    card.addEventListener("pointermove", (e) => {
      const r = card.getBoundingClientRect();
      card.style.setProperty("--cx", `${e.clientX - r.left}px`);
      card.style.setProperty("--cy", `${e.clientY - r.top}px`);
    });
  });
  $$(".panel").forEach((panel) => {
    panel.addEventListener("pointermove", (e) => {
      const r = panel.getBoundingClientRect();
      panel.style.setProperty("--px", `${e.clientX - r.left}px`);
      panel.style.setProperty("--py", `${e.clientY - r.top}px`);
    });
  });
}

/* ------------------------------------------------------- Case studies --- */
function initCaseStudies() {
  $$(".case__toggle").forEach((btn) => {
    const panel = document.getElementById(btn.getAttribute("aria-controls"));
    if (!panel) return;
    const label = btn.lastChild;
    btn.addEventListener("click", () => {
      const open = btn.getAttribute("aria-expanded") !== "true";
      btn.setAttribute("aria-expanded", String(open));
      panel.classList.toggle("is-open", open);
      label.textContent = open ? " Close case study" : " Case study";
    });
  });
}

/* ----------------------------------------- Skill Notes & Proof Links --- */
function initSkills() {
  const skillsRoot = $("#skills");
  const tray = $("[data-skill-tray]");
  const proofNodes = $$("[data-skills]");
  const allButtons = $$("button.skill", skillsRoot || document);
  const panelMeta = new Map();

  $$(".panel", skillsRoot || document).forEach((panel) => {
    const note = $(".panel__note", panel);
    if (note) panelMeta.set(panel, { note, fallback: note.textContent });
  });

  let pinned = null;

  const findMatches = (key) =>
    key ? proofNodes.filter((el) => (el.dataset.skills || "").split(/\s+/).includes(key)) : [];

  const renderTray = (btn, matches) => {
    if (!tray) return;
    if (!btn) {
      tray.hidden = true;
      tray.replaceChildren();
      return;
    }
    const name = btn.textContent.trim();
    const meta = document.createElement("div");
    meta.className = "skill-tray__meta";
    meta.innerHTML = `<span class="skill-tray__name"></span><span class="skill-tray__count"></span>`;
    meta.querySelector(".skill-tray__name").textContent = name;
    meta.querySelector(".skill-tray__count").textContent =
      matches.length === 1 ? "1 proof" : `${matches.length} proofs`;

    const chips = document.createElement("div");
    chips.className = "skill-tray__chips";
    matches.forEach((node) => {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "skill-tray__chip";
      chip.textContent = `${node.dataset.proofLabel || "Proof"} ↗`;
      chip.addEventListener("click", () => {
        node.scrollIntoView({ behavior: "smooth", block: "center" });
        node.classList.remove("is-skill-pulse");
        void node.offsetWidth;
        node.classList.add("is-skill-pulse");
        setTimeout(() => node.classList.remove("is-skill-pulse"), 1000);
      });
      chips.append(chip);
    });

    const clearBtn = document.createElement("button");
    clearBtn.type = "button";
    clearBtn.className = "skill-tray__clear";
    clearBtn.textContent = "Clear";
    clearBtn.addEventListener("click", () => clearPin());

    tray.replaceChildren(meta, chips, clearBtn);
    tray.hidden = false;
  };

  const applyProofs = (btn) => {
    const key = btn?.dataset.skill || "";
    const label = btn?.textContent.trim() || "";
    const matches = btn ? findMatches(key) : [];
    const matchSet = new Set(matches);

    document.documentElement.classList.toggle("has-skill-filter", Boolean(btn && matches.length));
    proofNodes.forEach((node) => {
      if (!btn || !matches.length) {
        node.classList.remove("is-skill-match", "is-skill-dim", "is-skill-pulse");
        node.removeAttribute("data-match-badge");
        return;
      }
      if (matchSet.has(node)) {
        node.classList.add("is-skill-match");
        node.classList.remove("is-skill-dim");
        node.setAttribute("data-match-badge", label);
      } else {
        node.classList.remove("is-skill-match");
        node.classList.add("is-skill-dim");
        node.removeAttribute("data-match-badge");
      }
    });
    renderTray(btn && matches.length ? btn : null, matches);
    return matches;
  };

  const showPanelNote = (btn, countText = "") => {
    const info = panelMeta.get(btn.closest(".panel"));
    if (!info) return;
    info.note.textContent = `${btn.dataset.note || ""}${countText}`;
    info.note.classList.add("is-context");
  };

  const restoreAllNotes = () => {
    panelMeta.forEach(({ note, fallback }) => {
      note.textContent = fallback;
      note.classList.remove("is-context");
    });
    if (pinned) {
      const m = findMatches(pinned.dataset.skill || "");
      const suffix = m.length ? ` · ${m.length} proof${m.length === 1 ? "" : "s"} highlighted` : "";
      showPanelNote(pinned, suffix);
    }
  };

  const clearPin = () => {
    if (!pinned) return;
    pinned = null;
    allButtons.forEach((b) => b.setAttribute("aria-pressed", "false"));
    applyProofs(null);
    restoreAllNotes();
  };

  allButtons.forEach((btn) => {
    btn.setAttribute("aria-pressed", "false");
    btn.addEventListener("mouseenter", () => {
      const m = findMatches(btn.dataset.skill || "");
      const suffix = m.length ? ` · Click to highlight ${m.length} proof${m.length === 1 ? "" : "s"}` : "";
      showPanelNote(btn, suffix);
    });
    btn.addEventListener("focus", () => {
      const m = findMatches(btn.dataset.skill || "");
      const suffix = m.length ? ` · Press Enter to highlight ${m.length} proof${m.length === 1 ? "" : "s"}` : "";
      showPanelNote(btn, suffix);
    });
    btn.addEventListener("mouseleave", restoreAllNotes);
    btn.addEventListener("blur", restoreAllNotes);
    btn.addEventListener("click", () => {
      if (pinned === btn) {
        clearPin();
        return;
      }
      allButtons.forEach((b) => b.setAttribute("aria-pressed", "false"));
      pinned = btn;
      btn.setAttribute("aria-pressed", "true");
      const matches = applyProofs(btn);
      const suffix = matches.length ? ` · ${matches.length} proof${matches.length === 1 ? "" : "s"} highlighted` : "";
      restoreAllNotes();
      showPanelNote(btn, suffix);
    });
  });

  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || !pinned) return;
    const lb = $("[data-lightbox]");
    const cmdk = $("[data-cmdk]");
    if ((lb && !lb.hidden) || (cmdk && !cmdk.hidden)) return;
    clearPin();
  });
}

/* ---------------------------------------------------------- Copy email --- */
function initCopy() {
  const btn = $("[data-copy]");
  if (!btn) return;
  const label = $("[data-copy-label]", btn);
  const icon = $("[data-copy-icon] use", btn);
  const status = $("[data-copy-status]");
  let timer;
  btn.addEventListener("click", async () => {
    const text = btn.dataset.copy;
    let ok = false;
    try {
      await navigator.clipboard.writeText(text);
      ok = true;
    } catch {
      const ta = Object.assign(document.createElement("textarea"), { value: text });
      ta.setAttribute("readonly", "");
      ta.style.cssText = "position:fixed;opacity:0";
      document.body.append(ta);
      ta.select();
      try { ok = document.execCommand("copy"); } catch { ok = false; }
      ta.remove();
    }
    label.textContent = ok ? "Copied" : "Press ⌘/Ctrl+C";
    icon?.setAttribute("href", ok ? "#i-check" : "#i-copy");
    status.textContent = ok ? "Email address copied to clipboard" : "Copy failed — the address is " + text;
    clearTimeout(timer);
    timer = setTimeout(() => {
      label.textContent = "Copy email";
      icon?.setAttribute("href", "#i-copy");
    }, 2200);
  });
}

/* ------------------------------------------------------------- Ticker --- */
function initTicker() {
  const track = $(".ticker__track");
  if (!track || reduceMotion.matches) return;
  [...track.children].forEach((li) => {
    const clone = li.cloneNode(true);
    clone.setAttribute("aria-hidden", "true");
    track.append(clone);
  });
}

/* -------------------------------------------------- Live GitHub Stats --- */
async function initGitHubStats() {
  const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  try {
    const res = await fetch("data/github-stats.json", { cache: "no-cache" });
    if (!res.ok) return;
    const data = await res.json();
    const map = {
      repos: data.publicRepos,
      demos: data.liveDemos,
      stars: data.totalStars,
      forks: data.totalForks,
      followers: data.followers,
    };
    Object.entries(map).forEach(([key, val]) => {
      if (val == null || Number.isNaN(Number(val))) return;
      $$(`[data-gh="${key}"]`).forEach((el) => { el.textContent = String(val); });
    });
    const when = data.fetchedAt
      ? new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" }).format(new Date(data.fetchedAt))
      : "latest snapshot";
    const langs = (data.topLanguages || []).slice(0, 5).map((l) => `${esc(l.name)} (${l.count})`).join(" · ");
    const sourceRepos = Array.isArray(data.topRepos) && data.topRepos.length
      ? data.topRepos.slice(0, 4)
      : (data.repos || []).filter((r) => !r.fork).slice(0, 4);
    const featured = sourceRepos.map((r) => {
      const url = /^https?:\/\//i.test(r.htmlUrl || "") ? r.htmlUrl : `https://github.com/${encodeURIComponent(data.login || "KethineniVenkataAvinash")}`;
      const meta = [r.language, r.stars ? `${r.stars}★` : ""].filter(Boolean).join(" · ");
      const live = /^https?:\/\//i.test(r.homepage || "") ? ` · <a href="${esc(r.homepage)}" target="_blank" rel="noopener">live ↗</a>` : "";
      return `→ <a href="${esc(url)}" target="_blank" rel="noopener">${esc(r.name)}</a>${meta ? ` <span style="opacity:.72">(${esc(meta)})</span>` : ""}${live}`;
    });
    liveGitHubLines = [
      `@${esc(data.login || "KethineniVenkataAvinash")} · ${data.publicRepos} public repos · ${data.liveDemos} live demos · ${data.totalStars || 0} stars · ${data.followers || 0} followers`,
      langs ? `Top languages: ${langs}` : "",
      "Top projects:",
      ...featured,
      `Source: ${esc(data.method || "GitHub snapshot")} · updated ${esc(when)} (daily 8:00 PM IST)`,
    ].filter(Boolean);
  } catch { /* keep static HTML numbers already synced by github-actions[bot] */ }
}

/* --------------------------------------------------- Cinema Scroll Rail --- */
function initScrollRail() {
  const rail = $("[data-scroll-rail]");
  const topProgress = $("[data-scroll-progress]");
  const topPipsHost = $("[data-progress-pips]");
  const heroOrbits = $(".hero__orbits");
  const heroPortrait = $(".portrait");
  if (!rail && !topProgress) return;
  const track = rail ? $("[data-rail-track]", rail) : null;
  const stopsHost = rail ? $("[data-rail-stops]", rail) : null;

  const chapters = [
    { id: "top", code: "00", label: "Intro" },
    { id: "about", code: "01", label: "About" },
    { id: "activity", code: "02", label: "Commits" },
    { id: "projects", code: "03", label: "Projects" },
    { id: "skills", code: "04", label: "Toolkit" },
    { id: "achievements", code: "05", label: "Recognition" },
    { id: "experience", code: "06", label: "Experience" },
    { id: "contact", code: "07", label: "Contact" },
  ]
    .map((c) => ({ ...c, el: document.getElementById(c.id) }))
    .filter((c) => c.el);

  const stopBtns = stopsHost
    ? chapters.map((ch) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "scroll-rail__stop";
        btn.setAttribute("aria-label", `Jump to ${ch.code} ${ch.label}`);
        btn.innerHTML = `<i></i>`;
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          ch.el.scrollIntoView({ behavior: reduceMotion.matches ? "auto" : "smooth", block: "start" });
        });
        stopsHost.append(btn);
        return btn;
      })
    : [];

  const topPips = topPipsHost
    ? chapters.slice(1).map((ch) => {
        const pip = document.createElement("span");
        pip.className = "scroll-progress__pip";
        topPipsHost.append(pip);
        return { pip, id: ch.id };
      })
    : [];

  let maxScroll = 1;
  let stopFracs = [];
  let idleTimer = 0;
  let raf = 0;
  let dragging = false;

  const measure = () => {
    maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    stopFracs = chapters.map((ch, i) => {
      if (i === 0) return 0;
      const top = ch.el.getBoundingClientRect().top + window.scrollY;
      return Math.min(1, Math.max(0, top / maxScroll));
    });
    stopBtns.forEach((btn, i) => btn.style.setProperty("--stop-y", `${(stopFracs[i] * 100).toFixed(2)}%`));
    topPips.forEach(({ pip }, i) => pip.style.setProperty("--pip-x", `${(stopFracs[i + 1] * 100).toFixed(2)}%`));
  };

  const render = () => {
    raf = 0;
    const y = window.scrollY;
    const p = Math.min(1, Math.max(0, y / maxScroll));
    const pStr = p.toFixed(4);
    rail?.style.setProperty("--sr-p", pStr);
    topProgress?.style.setProperty("--progress", pStr);

    let activeIdx = 0;
    for (let i = 0; i < stopFracs.length; i++) {
      if (p >= stopFracs[i] - 0.03) activeIdx = i;
    }
    stopBtns.forEach((btn, i) => {
      btn.classList.toggle("is-active", i === activeIdx);
      btn.classList.toggle("is-past", p >= stopFracs[i] - 0.01);
    });
    topPips.forEach(({ pip }, i) => {
      pip.classList.toggle("is-lit", p >= stopFracs[i + 1] - 0.008);
    });
    if (!reduceMotion.matches && y < window.innerHeight * 1.45) {
      const t = Math.min(1, y / Math.max(1, window.innerHeight));
      heroOrbits?.style.setProperty("--hero-py", `${(t * 92).toFixed(1)}px`);
      heroPortrait?.style.setProperty("--port-py", `${(t * -28).toFixed(1)}px`);
    }
  };

  const schedule = () => {
    if (!raf) raf = requestAnimationFrame(render);
  };

  const markScrolling = () => {
    if (!rail) return;
    rail.classList.add("is-scrolling");
    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => rail.classList.remove("is-scrolling"), 1100);
  };

  const scrubToClientY = (clientY, instant = false) => {
    if (!track) return;
    const r = track.getBoundingClientRect();
    const frac = Math.min(1, Math.max(0, (clientY - r.top) / Math.max(1, r.height)));
    window.scrollTo({ top: frac * maxScroll, behavior: instant || reduceMotion.matches ? "auto" : "smooth" });
  };

  if (track) {
    track.addEventListener("pointerdown", (e) => {
      if (e.target.closest(".scroll-rail__stop")) return;
      dragging = true;
      rail?.classList.add("is-dragging");
      track.setPointerCapture?.(e.pointerId);
      scrubToClientY(e.clientY, true);
    });
    track.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      scrubToClientY(e.clientY, true);
    });
    const endDrag = () => {
      if (!dragging) return;
      dragging = false;
      rail?.classList.remove("is-dragging");
    };
    track.addEventListener("pointerup", endDrag);
    track.addEventListener("pointercancel", endDrag);
  }

  window.addEventListener("scroll", () => { markScrolling(); schedule(); }, { passive: true });
  window.addEventListener("resize", () => { measure(); schedule(); }, { passive: true });
  window.addEventListener("load", () => { measure(); schedule(); }, { passive: true });
  if ("ResizeObserver" in window) {
    new ResizeObserver(() => { measure(); schedule(); }).observe(document.body);
  }

  measure();
  render();
}

/* --------------------------------------------------------------- Boot --- */
initNav();
initCursorSparks();
initScrollRail();
initRoleCycle();
initConstellation();
initTerminal();
initCommandPalette();
initReveals();
initScrollFallbacks();
initPointer();
initCaseStudies();
initSkills();
initCopy();
initTicker();
initHeatmap($("[data-heatmap]"));
initGitHubStats();

$$("[data-year]").forEach((el) => (el.textContent = Math.max(2027, new Date().getFullYear())));
