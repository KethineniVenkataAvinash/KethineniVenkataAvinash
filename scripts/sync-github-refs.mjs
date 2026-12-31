#!/usr/bin/env node
/**
 * Syncs verified GitHub repository & live-deployment counts from
 * site/data/github-stats.json into every static file across the repository:
 *   - assets/achievement-motif-v2.svg
 *   - README.md
 *   - site/index.html
 *   - site/resume.html
 *
 * Idempotent: exits 0 cleanly if the snapshot file does not exist and only
 * writes files whose content actually changes.
 *
 * Env: INPUT_PATH (default site/data/github-stats.json)
 */

import fs from "node:fs";
import path from "node:path";

const INPUT = process.env.INPUT_PATH || "site/data/github-stats.json";

if (!fs.existsSync(INPUT)) {
  console.warn(`No GitHub stats snapshot at ${INPUT}; leaving static references unchanged.`);
  process.exit(0);
}

const stats = JSON.parse(fs.readFileSync(INPUT, "utf8"));
const repos = Number(stats.publicRepos);
const demos = Number(stats.liveDemos);

if (!Number.isFinite(repos) || repos < 0 || !Number.isFinite(demos) || demos < 0) {
  console.warn(`Invalid counts in ${INPUT} (repos=${repos}, demos=${demos}); skipping sync.`);
  process.exit(0);
}

const changed = [];

function updateFile(relPath, transform) {
  const full = path.resolve(relPath);
  if (!fs.existsSync(full)) return;
  const before = fs.readFileSync(full, "utf8");
  const after = transform(before);
  if (after !== before) {
    fs.writeFileSync(full, after, "utf8");
    changed.push(relPath);
  }
}

// 1. assets/achievement-motif-v2.svg
updateFile("assets/achievement-motif-v2.svg", (src) =>
  src
    .replace(/\b\d+\s+public GitHub repositories\./g, `${repos} public GitHub repositories.`)
    .replace(/\b\d+\s+live deployments across Vercel, Netlify and Render\./g, `${demos} live deployments across Vercel, Netlify and Render.`)
    .replace(/(>GITHUB REPOS<\/text>\s*<text[^>]*>)\d+(<\/text>)/g, `$1${repos}$2`)
    .replace(/(>LIVE DEMOS<\/text>\s*<text[^>]*>)\d+(<\/text>)/g, `$1${demos}$2`)
);

// 2. README.md (achievement-motif alt text)
updateFile("README.md", (src) =>
  src.replace(/\b\d+\s+GitHub repositories;\s*\d+\s+live demos\./g, `${repos} GitHub repositories; ${demos} live demos.`)
);

// 3. site/index.html (data-gh hooks + fallback text safety)
updateFile("site/index.html", (src) =>
  src
    .replace(/(<[^>]*\bdata-gh="repos"[^>]*>)\d+(<\/[^>]+>)/g, `$1${repos}$2`)
    .replace(/(<[^>]*\bdata-gh="demos"[^>]*>)\d+(<\/[^>]+>)/g, `$1${demos}$2`)
);

// 4. site/resume.html (data-gh hooks)
updateFile("site/resume.html", (src) =>
  src
    .replace(/(<[^>]*\bdata-gh="repos"[^>]*>)\d+(<\/[^>]+>)/g, `$1${repos}$2`)
    .replace(/(<[^>]*\bdata-gh="demos"[^>]*>)\d+(<\/[^>]+>)/g, `$1${demos}$2`)
);

if (changed.length) {
  console.log(`Synced GitHub counts (${repos} repos, ${demos} live demos) → ${changed.join(", ")}`);
} else {
  console.log(`GitHub counts already up to date (${repos} repos, ${demos} live demos).`);
}
