#!/usr/bin/env node
/**
 * Writes site/data/github-stats.json from a GitHub user's repositories and
 * profile metrics.
 *
 * - Strategy 1: GitHub REST API (uses GH_TOKEN / GITHUB_TOKEN if set, giving
 *   exact stars, forks, followers, languages, topics, and homepage URLs).
 * - Strategy 2: Public GitHub HTML fallback (github.com/<login> and
 *   github.com/<login>?tab=repositories) when the REST API rate-limits.
 *
 * If both fail, the existing snapshot is left untouched and the script exits 0
 * so deploys never break on a network hiccup.
 *
 * Env: GH_USERNAME (default KethineniVenkataAvinash), GH_TOKEN (optional),
 *      OUTPUT_PATH (default site/data/github-stats.json)
 */

import fs from "node:fs";
import path from "node:path";

const LOGIN = process.env.GH_USERNAME || "KethineniVenkataAvinash";
const TOKEN = process.env.GH_TOKEN || process.env.GITHUB_TOKEN;
const OUTPUT = process.env.OUTPUT_PATH || "site/data/github-stats.json";

// Known live deployment URLs keyed by repository name so live demo counts stay
// accurate even if a repo's GitHub "homepage" field isn't filled in yet.
// Adding a homepage URL to any new repo on GitHub automatically increments liveDemos.
const KNOWN_LIVE_DEMOS = {
  JeevRakshaVeterinaryIntelligence: "https://jeevraksha-veterinary-intelligence.vercel.app/",
  "Godavari-One": "https://godavari-one-six.vercel.app/",
  "Godavari-One-Pilgrim-App": "https://godavari-one-pilgrim-app.onrender.com/",
  "Smart-Hospital-Management-System": "https://smart-hospital-management-system-two.vercel.app/",
  "3D-Waterside-Construction-Island": "https://3d-waterside-construction-island.netlify.app/",
  "MiniMax-Algorithm-QuestWithAvinash": "https://mini-max-algorithm-quest-with-avina.vercel.app/",
  "BFS-vs-DFS-QuestWithAvinash": "https://bfs-vs-dfs-quest-with-avinash.vercel.app/",
  "Breadth-First-Search": "https://breadth-first-search-tpgb.vercel.app/",
};

// Flagship project order used to keep profile/terminal listings focused strictly
// on top projects rather than coursework, practice, or profile repos.
const FLAGSHIP_ORDER = [
  "JeevRakshaVeterinaryIntelligence",
  "Godavari-One",
  "Smart-Hospital-Management-System",
  "3D-Waterside-Construction-Island",
];
const EXCLUDED_FROM_TOP = new Set([
  "DSA-Problems",
  "Programming-Practice",
  "digital-literacy-project",
  "Kethineni-Venkata-Avinash",
  "JeevRaksha-Veterinary-Intelligence",
  "Student-Admission-System",
  "Intelligent-College-Admission-System",
]);

function selectTopRepos(repos) {
  const rank = (r) => {
    const i = FLAGSHIP_ORDER.indexOf(r.name);
    if (i !== -1) return i;
    return 100 - Math.min(90, r.stars * 5 + (normUrl(r.homepage) ? 20 : 0));
  };
  return repos
    .filter((r) => !r.fork && !EXCLUDED_FROM_TOP.has(r.name))
    .sort((a, b) => rank(a) - rank(b) || b.stars - a.stars || String(b.pushedAt).localeCompare(String(a.pushedAt)))
    .slice(0, 4);
}

const normUrl = (u) => {
  const s = String(u || "").trim();
  return /^https?:\/\//i.test(s) ? s : "";
};

const decodeHtml = (s) =>
  String(s || "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();

const parseCompactNum = (s) => {
  const clean = String(s || "").trim().replace(/,/g, "");
  if (!clean) return null;
  const m = clean.match(/^(\d+(?:\.\d+)?)([kKmM]?)$/);
  if (!m) return null;
  const n = Number(m[1]);
  const mult = m[2].toLowerCase() === "k" ? 1000 : m[2].toLowerCase() === "m" ? 1000000 : 1;
  return Math.round(n * mult);
};

function readExisting() {
  try {
    if (!fs.existsSync(OUTPUT)) return null;
    return JSON.parse(fs.readFileSync(OUTPUT, "utf8"));
  } catch {
    return null;
  }
}

async function viaRestApi() {
  const headers = {
    Accept: "application/vnd.github+json",
    "User-Agent": "portfolio-github-stats-snapshot",
    ...(TOKEN ? { Authorization: `Bearer ${TOKEN}` } : {}),
  };

  const userRes = await fetch(`https://api.github.com/users/${LOGIN}`, { headers });
  if (!userRes.ok) throw new Error(`REST user ${userRes.status}`);
  const user = await userRes.json();

  const rawRepos = [];
  for (let page = 1; page <= 10; page++) {
    const res = await fetch(
      `https://api.github.com/users/${LOGIN}/repos?per_page=100&type=owner&sort=pushed&page=${page}`,
      { headers }
    );
    if (!res.ok) throw new Error(`REST repos ${res.status}`);
    const batch = await res.json();
    rawRepos.push(...batch);
    if (batch.length < 100) break;
  }

  const repos = rawRepos.map((r) => ({
    name: r.name,
    htmlUrl: r.html_url,
    homepage: normUrl(r.homepage) || KNOWN_LIVE_DEMOS[r.name] || "",
    language: r.language || "",
    stars: Number(r.stargazers_count || 0),
    forks: Number(r.forks_count || 0),
    fork: Boolean(r.fork),
    pushedAt: r.pushed_at || r.updated_at || "",
    topics: Array.isArray(r.topics) ? r.topics : [],
  }));

  const apiLiveDemos = rawRepos.filter((r) => Boolean(normUrl(r.homepage))).length;
  return {
    method: "GitHub REST API",
    publicRepos: Number(user.public_repos ?? repos.length),
    followers: Number(user.followers ?? 0),
    following: Number(user.following ?? 0),
    apiLiveDemos,
    repos,
  };
}

async function viaPublicHtml(prev) {
  const headers = { "User-Agent": "portfolio-github-stats-snapshot" };
  const pRes = await fetch(`https://github.com/${LOGIN}`, { headers });
  if (!pRes.ok) throw new Error(`HTML profile ${pRes.status}`);
  const pHtml = await pRes.text();

  const repoTitle = pHtml.match(/Repositories[\s\S]{0,220}?title="([\d,]+)"/)?.[1];
  const repoCounter = pHtml.match(/data-tab-item="repositories"[\s\S]{0,400}?class="Counter[^"]*"[^>]*>\s*([\d,kKmM.]+)/)?.[1];
  const followersRaw = pHtml.match(/href="[^"]*\?tab=followers"[\s\S]{0,240}?class="text-bold[^"]*"[^>]*>\s*([\d,kKmM.]+)/)?.[1];
  const followingRaw = pHtml.match(/href="[^"]*\?tab=following"[\s\S]{0,240}?class="text-bold[^"]*"[^>]*>\s*([\d,kKmM.]+)/)?.[1];

  const prevByName = new Map((prev?.repos || []).map((r) => [r.name, r]));
  const repos = [];
  const seen = new Set();

  for (let page = 1; page <= 10; page++) {
    const url = page === 1
      ? `https://github.com/${LOGIN}?tab=repositories`
      : `https://github.com/${LOGIN}?tab=repositories&page=${page}`;
    const rRes = await fetch(url, { headers });
    if (!rRes.ok) throw new Error(`HTML repos p${page} ${rRes.status}`);
    const html = await rRes.text();

    const blocks = html.split(/<li[^>]*itemprop="owns"[^>]*>/i).slice(1);
    if (!blocks.length) break;

    for (const block of blocks) {
      const name = block.match(/itemprop="name codeRepository"[^>]*>\s*([^<\s]+)\s*</)?.[1];
      if (!name || seen.has(name)) continue;
      seen.add(name);
      const old = prevByName.get(name);
      const language = decodeHtml(block.match(/itemprop="programmingLanguage"[^>]*>([\s\S]*?)<\/span>/)?.[1] || "");
      const fork = /Forked from/i.test(block);
      const starsRaw = block.match(/href="[^"]*\/stargazers"[^>]*>[\s\S]*?<\/svg>\s*([\d,kKmM.]+)/)?.[1];
      const forksRaw = block.match(/href="[^"]*\/forks"[^>]*>[\s\S]*?<\/svg>\s*([\d,kKmM.]+)/)?.[1];
      const pushedAt = block.match(/<relative-time[^>]*datetime="([^"]+)"/)?.[1] || old?.pushedAt || "";

      repos.push({
        name,
        htmlUrl: `https://github.com/${LOGIN}/${name}`,
        homepage: normUrl(old?.homepage) || KNOWN_LIVE_DEMOS[name] || "",
        language,
        stars: parseCompactNum(starsRaw) ?? old?.stars ?? 0,
        forks: parseCompactNum(forksRaw) ?? old?.forks ?? 0,
        fork,
        pushedAt,
        topics: old?.topics || [],
      });
    }

    if (!/rel="next"/i.test(html)) break;
  }

  if (!repos.length) throw new Error("HTML parser found 0 repositories");
  const parsedPublicRepos = parseCompactNum(repoTitle) ?? parseCompactNum(repoCounter) ?? repos.length;
  return {
    method: "public GitHub repositories page",
    publicRepos: Math.max(parsedPublicRepos, repos.length),
    followers: parseCompactNum(followersRaw) ?? prev?.followers ?? 0,
    following: parseCompactNum(followingRaw) ?? prev?.following ?? 0,
    apiLiveDemos: prev?.apiLiveDemos ?? 0,
    repos,
  };
}

function summarizeLanguages(repos) {
  const counts = new Map();
  for (const r of repos) {
    if (r.fork || !r.language) continue;
    counts.set(r.language, (counts.get(r.language) || 0) + 1);
  }
  return [...counts.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

async function main() {
  const prev = readExisting();
  let raw;
  try {
    raw = await viaRestApi();
  } catch (err) {
    console.warn(`GitHub REST API failed (${err.message}); trying public HTML`);
    try {
      raw = await viaPublicHtml(prev);
    } catch (err2) {
      console.warn(`Could not refresh GitHub stats (${err2.message}); keeping existing snapshot.`);
      return;
    }
  }

  raw.repos.sort((a, b) => String(b.pushedAt).localeCompare(String(a.pushedAt)));
  const uniqueDemos = new Set(
    raw.repos
      .filter((r) => !r.fork && Boolean(normUrl(r.homepage)))
      .map((r) => normUrl(r.homepage).replace(/\/+$/, ""))
  );

  const topRepos = selectTopRepos(raw.repos);
  const out = {
    source: `github.com/${LOGIN}`,
    method: raw.method,
    login: LOGIN,
    fetchedAt: new Date().toISOString(),
    publicRepos: raw.publicRepos,
    nonForkRepos: raw.repos.filter((r) => !r.fork).length,
    liveDemos: uniqueDemos.size,
    apiLiveDemos: raw.apiLiveDemos,
    totalStars: raw.repos.reduce((s, r) => s + r.stars, 0),
    totalForks: raw.repos.reduce((s, r) => s + r.forks, 0),
    followers: raw.followers,
    following: raw.following,
    topLanguages: summarizeLanguages(raw.repos),
    topRepos,
    repos: raw.repos,
  };

  const file = path.resolve(OUTPUT);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(out, null, 2) + "\n", "utf8");
  console.log(
    `Wrote ${out.publicRepos} repos (${out.liveDemos} live demos, ${out.totalStars} stars, ${out.followers} followers) via ${out.method} → ${OUTPUT}`
  );
}

main();
