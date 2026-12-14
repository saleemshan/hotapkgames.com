#!/usr/bin/env node
/**
 * Live sitemap / robots / URL indexability validator.
 *
 * Usage:
 *   node scripts/validate-sitemap.mjs
 *   node scripts/validate-sitemap.mjs --base https://www.hotapkgames.com.pk
 *   node scripts/validate-sitemap.mjs --base http://localhost:3000 --skip-html
 *   node scripts/validate-sitemap.mjs --base http://localhost:3010 --fetch-origin http://localhost:3010
 *
 * Exit 1 on hard failures (non-200 sitemap/robots, bad locs, redirects, noindex in sitemap, etc.).
 */

const LIVE_ORIGIN = "https://www.hotapkgames.com.pk";
const DEFAULT_BASE = LIVE_ORIGIN;
const FETCH_CONCURRENCY = 4;
const FETCH_DELAY_MS = 80;
/** Flag lastmod timestamps within this window of "now" as suspicious (new Date() regression). */
const FAKE_LASTMOD_WINDOW_MS = 5 * 60 * 1000;

function parseArgs(argv) {
  const out = { base: DEFAULT_BASE, skipHtml: false, fetchOrigin: null };
  for (let i = 2; i < argv.length; i++) {
    if (argv[i] === "--base" && argv[i + 1]) {
      out.base = argv[++i].replace(/\/$/, "");
      continue;
    }
    if (argv[i] === "--fetch-origin" && argv[i + 1]) {
      out.fetchOrigin = argv[++i].replace(/\/$/, "");
      continue;
    }
    if (argv[i] === "--skip-html") {
      out.skipHtml = true;
      continue;
    }
  }
  return out;
}

/** Rewrite absolute loc to fetchOrigin when testing a local build that emits live canonicals. */
function toFetchUrl(loc, fetchOrigin) {
  if (!fetchOrigin) return loc;
  try {
    const u = new URL(loc);
    const f = new URL(fetchOrigin);
    return `${f.origin}${u.pathname}${u.search}`;
  } catch {
    return loc;
  }
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function fetchText(url, { redirect = "manual" } = {}) {
  const res = await fetch(url, {
    redirect,
    headers: {
      "user-agent":
        "hotapkgames-sitemap-validator/1.0 (+https://www.hotapkgames.com.pk)",
      accept: "*/*",
    },
  });
  const text = await res.text().catch(() => "");
  return { res, text, status: res.status };
}

function parseSitemap(xml) {
  const entries = [];
  const urlBlocks = xml.match(/<url\b[^>]*>[\s\S]*?<\/url>/gi) || [];
  for (const block of urlBlocks) {
    const loc = (block.match(/<loc>\s*([^<\s]+)\s*<\/loc>/i) || [])[1];
    const lastmod = (block.match(/<lastmod>\s*([^<\s]+)\s*<\/lastmod>/i) || [])[1];
    if (loc) entries.push({ loc: loc.trim(), lastmod: lastmod?.trim() || null });
  }
  // Fallback: loc-only if urlset uses different formatting
  if (entries.length === 0) {
    const locs = [...xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/gi)].map((m) =>
      m[1].trim(),
    );
    for (const loc of locs) entries.push({ loc, lastmod: null });
  }
  return entries;
}

function extractCanonical(html) {
  const m =
    html.match(
      /<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']+)["']/i,
    ) ||
    html.match(
      /<link[^>]+href=["']([^"']+)["'][^>]+rel=["']canonical["']/i,
    );
  return m ? m[1].trim() : null;
}

function extractRobotsMeta(html) {
  const metas = [
    ...html.matchAll(
      /<meta[^>]+name=["']robots["'][^>]+content=["']([^"']+)["']/gi,
    ),
    ...html.matchAll(
      /<meta[^>]+content=["']([^"']+)["'][^>]+name=["']robots["']/gi,
    ),
  ];
  return metas.map((m) => m[1].toLowerCase()).join(", ");
}

function normalizeUrl(u) {
  try {
    const parsed = new URL(u);
    const path = parsed.pathname.replace(/\/$/, "") || "";
    return `${parsed.origin}${path}`;
  } catch {
    return u;
  }
}

function isSoft404(html, status) {
  if (status !== 200) return false;
  // Next.js embeds the not-found template string inside RSC payloads on real
  // 200 pages — never scan the full HTML for "Page not found" / "404".
  const title = (html.match(/<title[^>]*>([^<]*)<\/title>/i) || [])[1] || "";
  const h1 = (html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i) || [])[1] || "";
  const h1Text = h1.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  const probe = `${title} ${h1Text}`.toLowerCase();
  return (
    /\b404\b/.test(probe) ||
    /page not found/.test(probe) ||
    /this page could not be found/.test(probe)
  );
}

async function mapPool(items, concurrency, fn) {
  const results = new Array(items.length);
  let next = 0;
  async function worker() {
    while (next < items.length) {
      const i = next++;
      results[i] = await fn(items[i], i);
      if (FETCH_DELAY_MS > 0) await sleep(FETCH_DELAY_MS);
    }
  }
  await Promise.all(
    Array.from({ length: Math.min(concurrency, items.length) }, () => worker()),
  );
  return results;
}

async function main() {
  const { base, skipHtml, fetchOrigin } = parseArgs(process.argv);
  const now = Date.now();
  const hard = [];
  const soft = [];

  console.log(`Validating sitemap against ${base}`);
  if (fetchOrigin) console.log(`Fetching page HTML via ${fetchOrigin}`);
  console.log("");

  // 1. robots.txt
  const robotsUrl = `${base}/robots.txt`;
  let robotsText = "";
  try {
    const { status, text } = await fetchText(robotsUrl, { redirect: "follow" });
    robotsText = text;
    if (status !== 200) {
      hard.push(`robots.txt HTTP ${status}`);
    } else {
      console.log(`robots.txt: HTTP ${status}`);
      const hasSitemap = /sitemap:\s*\S+/i.test(text);
      if (!hasSitemap) hard.push("robots.txt missing Sitemap: directive");
      else {
        const sm = (text.match(/sitemap:\s*(\S+)/i) || [])[1];
        console.log(`  Sitemap directive: ${sm}`);
        if (base === LIVE_ORIGIN && sm && !sm.includes(LIVE_ORIGIN)) {
          hard.push(`robots sitemap URL host mismatch: ${sm}`);
        }
      }
      if (/disallow:\s*\/$/im.test(text) && !/allow:\s*\//im.test(text)) {
        hard.push("robots.txt appears to disallow entire site");
      }
    }
  } catch (e) {
    hard.push(`robots.txt fetch failed: ${e.message}`);
  }

  // 2. sitemap.xml
  const sitemapUrl = `${base}/sitemap.xml`;
  let entries = [];
  try {
    const { status, text, res } = await fetchText(sitemapUrl, {
      redirect: "follow",
    });
    if (status !== 200) {
      hard.push(`sitemap.xml HTTP ${status}`);
    } else {
      console.log(`sitemap.xml: HTTP ${status} (${text.length} bytes)`);
      const ct = res.headers.get("content-type") || "";
      if (!/xml|text/i.test(ct)) {
        soft.push(`sitemap.xml unexpected content-type: ${ct}`);
      }
      entries = parseSitemap(text);
      console.log(`  Parsed ${entries.length} URL(s)\n`);
      if (entries.length === 0) hard.push("sitemap.xml has zero <loc> entries");
      if (entries.length > 50000) {
        hard.push(`sitemap exceeds 50,000 URLs (${entries.length}) — split into sitemap index`);
      }
    }
  } catch (e) {
    hard.push(`sitemap.xml fetch failed: ${e.message}`);
  }

  // 3. Structural checks on locs / lastmod
  const seen = new Set();
  for (const { loc, lastmod } of entries) {
    if (seen.has(loc)) hard.push(`duplicate loc: ${loc}`);
    seen.add(loc);

    let parsed;
    try {
      parsed = new URL(loc);
    } catch {
      hard.push(`invalid loc URL: ${loc}`);
      continue;
    }

    if (parsed.protocol !== "https:" && !base.startsWith("http://localhost")) {
      hard.push(`non-HTTPS loc: ${loc}`);
    }
    if (base === LIVE_ORIGIN && parsed.origin !== LIVE_ORIGIN) {
      hard.push(`loc host ≠ preferred www origin: ${loc}`);
    }
    if (parsed.search) hard.push(`loc has query string: ${loc}`);
    if (/\/games\/[^/]+-game\/?$/i.test(parsed.pathname)) {
      hard.push(`legacy /games/ article path in sitemap: ${loc}`);
    }
    if (/\/categories\//i.test(parsed.pathname)) {
      hard.push(`redirect-source /categories/ path in sitemap: ${loc}`);
    }

    if (!lastmod) {
      soft.push(`missing lastmod: ${loc}`);
    } else {
      const t = new Date(lastmod).getTime();
      if (Number.isNaN(t)) {
        hard.push(`invalid lastmod "${lastmod}": ${loc}`);
      } else if (Math.abs(now - t) < FAKE_LASTMOD_WINDOW_MS) {
        soft.push(
          `suspicious lastmod near fetch time (possible new Date() fallback): ${loc} (${lastmod})`,
        );
      }
    }
  }

  // 4. Per-URL HTTP + HTML checks
  if (!skipHtml && entries.length > 0) {
    console.log(
      `Checking ${entries.length} URL(s) (concurrency ${FETCH_CONCURRENCY})…`,
    );
    const results = await mapPool(entries, FETCH_CONCURRENCY, async ({ loc }) => {
      const fetchUrl = toFetchUrl(loc, fetchOrigin);
      try {
        const { status, text, res } = await fetchText(fetchUrl, {
          redirect: "manual",
        });
        const location = res.headers.get("location");
        return { loc, fetchUrl, status, text, location };
      } catch (e) {
        return {
          loc,
          fetchUrl,
          status: 0,
          text: "",
          location: null,
          error: e.message,
        };
      }
    });

    for (const r of results) {
      if (r.error) {
        hard.push(`fetch error ${r.loc}: ${r.error}`);
        continue;
      }
      if (r.status >= 300 && r.status < 400) {
        hard.push(`redirect HTTP ${r.status} → ${r.location || "?"}: ${r.loc}`);
        continue;
      }
      if (r.status !== 200) {
        hard.push(`HTTP ${r.status}: ${r.loc}`);
        continue;
      }
      if (isSoft404(r.text, r.status)) {
        hard.push(`soft 404: ${r.loc}`);
      }

      const canonical = extractCanonical(r.text);
      if (!canonical) {
        soft.push(`missing canonical: ${r.loc}`);
      } else if (normalizeUrl(canonical) !== normalizeUrl(r.loc)) {
        // When fetching via a local origin, compare against the sitemap loc (live canonical).
        hard.push(
          `canonical mismatch: loc=${r.loc} canonical=${canonical}`,
        );
      }

      const robots = extractRobotsMeta(r.text);
      if (robots.includes("noindex")) {
        hard.push(`noindex page listed in sitemap: ${r.loc} (robots="${robots}")`);
      }
    }
  } else if (skipHtml) {
    console.log("Skipping per-URL HTML checks (--skip-html)\n");
  }

  // Report
  console.log("\n========== Sitemap validation report ==========");
  console.log(`Base: ${base}`);
  console.log(`URLs in sitemap: ${entries.length}`);
  console.log(`Hard failures: ${hard.length}`);
  console.log(`Warnings: ${soft.length}`);

  if (hard.length) {
    console.log("\nHARD FAILURES:");
    hard.forEach((h) => console.log(`  ✗ ${h}`));
  }
  if (soft.length) {
    console.log("\nWARNINGS:");
    soft.forEach((s) => console.log(`  ! ${s}`));
  }
  if (!hard.length && !soft.length) {
    console.log("\nAll checks passed.");
  }
  console.log("================================================\n");

  if (hard.length) process.exit(1);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
