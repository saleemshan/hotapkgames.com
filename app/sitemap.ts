import type { MetadataRoute } from "next";

import {
  getAllGames,
  getAllGuides,
  getAllApps,
  getGamesByCategory,
  getTagSlugMap,
  getItemsByTagSlug,
  isTagPageIndexable,
} from "@/lib/content";
import { getSiteUrl } from "@/lib/seo";

/** Must match `ITEMS_PER_PAGE` in `app/(site)/category/[category]/page.tsx`. */
const EARNING_CATEGORY_PAGE_SIZE = 12;

/** Slugs for `/category/[category]` (EarningGames-style hubs). Keep in sync with that route’s VALID_CATEGORIES. */
const EARNING_CATEGORY_SLUGS = [
  "casino-games",
  "color-prediction",
  "card-games",
  "sports-betting",
] as const;

/**
 * Max of valid dates, or `undefined` when none exist.
 * Never falls back to `new Date()` — fake lastmod on every build misleads Google.
 */
function latestModified(
  ...dates: (string | Date | null | undefined)[]
): Date | undefined {
  const times = dates
    .filter((d): d is string | Date => d != null)
    .map((d) => new Date(d).getTime())
    .filter((t) => !Number.isNaN(t));
  return times.length ? new Date(Math.max(...times)) : undefined;
}

function withLastModified(
  entry: Omit<MetadataRoute.Sitemap[number], "lastModified"> & {
    lastModified?: Date | undefined;
  },
): MetadataRoute.Sitemap[number] {
  if (entry.lastModified == null) {
    const { lastModified: _omit, ...rest } = entry;
    return rest;
  }
  return entry as MetadataRoute.Sitemap[number];
}

/** Deduplicate by absolute URL; later entries win (more specific lastmod). */
function dedupeByUrl(entries: MetadataRoute.Sitemap): MetadataRoute.Sitemap {
  const map = new Map<string, MetadataRoute.Sitemap[number]>();
  for (const entry of entries) {
    map.set(entry.url, entry);
  }
  return [...map.values()];
}

/** Stable last-modified date for legal / static pages that rarely change. Update when content is edited. */
const LEGAL_LAST_MODIFIED = new Date("2026-01-15");

/** ISR refresh for CDN; Contentlayer MDX still only updates on deploy. */
export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = getSiteUrl();

  const games = getAllGames();
  const guides = getAllGuides();
  const apps = getAllApps();

  // Lookup maps for tag lastmod (SearchableItem has no updatedAt).
  const updatedAtByHref = new Map<string, string>();
  for (const g of games) updatedAtByHref.set(g.url, g.updatedAt);
  for (const g of guides) updatedAtByHref.set(g.url, g.updatedAt);
  for (const a of apps) updatedAtByHref.set(a.url, a.updatedAt);

  const homeLastModified = latestModified(
    ...games.map((g) => g.updatedAt),
    ...guides.map((g) => g.updatedAt),
    ...apps.map((a) => a.updatedAt),
  );
  const gamesHubLastModified = latestModified(...games.map((g) => g.updatedAt));
  const guidesHubLastModified = latestModified(
    ...guides.map((g) => g.updatedAt),
  );

  const staticRoutes: MetadataRoute.Sitemap = [
    withLastModified({
      url: base,
      lastModified: homeLastModified,
      changeFrequency: "daily",
      priority: 1,
    }),
    withLastModified({
      url: `${base}/games`,
      lastModified: gamesHubLastModified,
      changeFrequency: "daily",
      priority: 0.9,
    }),
    withLastModified({
      url: `${base}/guides`,
      lastModified: guidesHubLastModified,
      changeFrequency: "weekly",
      priority: 0.85,
    }),
    {
      url: `${base}/about`,
      lastModified: LEGAL_LAST_MODIFIED,
      changeFrequency: "yearly",
      priority: 0.55,
    },
    {
      url: `${base}/contact`,
      lastModified: LEGAL_LAST_MODIFIED,
      changeFrequency: "yearly",
      priority: 0.6,
    },
    {
      url: `${base}/disclaimer`,
      lastModified: LEGAL_LAST_MODIFIED,
      changeFrequency: "yearly",
      priority: 0.3,
    },
    {
      url: `${base}/privacy-policy`,
      lastModified: LEGAL_LAST_MODIFIED,
      changeFrequency: "yearly",
      priority: 0.3,
    },
    {
      url: `${base}/terms`,
      lastModified: LEGAL_LAST_MODIFIED,
      changeFrequency: "yearly",
      priority: 0.3,
    },
  ];

  const earningCategoryRoutes: MetadataRoute.Sitemap = [];
  for (const slug of EARNING_CATEGORY_SLUGS) {
    // All games in category (not page-1 only) so lastmod tracks genuine updates.
    const allInCategory = getGamesByCategory(slug);
    // Empty hubs are noindex (`generateCategoryMetadata`); keep them out too.
    if (allInCategory.length === 0) continue;
    const categoryLastModified = latestModified(
      ...allInCategory.map((g) => g.updatedAt),
    );
    const total = allInCategory.length;
    const totalPages = Math.max(1, Math.ceil(total / EARNING_CATEGORY_PAGE_SIZE));

    earningCategoryRoutes.push(
      withLastModified({
        url: `${base}/category/${slug}`,
        lastModified: categoryLastModified,
        changeFrequency: "weekly",
        priority: 0.72,
      }),
    );
    // Page 2 is indexable (`generateCategoryMetadata` noindex only for page > 2).
    if (totalPages >= 2) {
      earningCategoryRoutes.push(
        withLastModified({
          url: `${base}/category/${slug}/page/2`,
          lastModified: categoryLastModified,
          changeFrequency: "weekly",
          priority: 0.58,
        }),
      );
    }
  }

  const appRoutes: MetadataRoute.Sitemap = apps.map((a) =>
    withLastModified({
      url: `${base}${a.url}`,
      lastModified: new Date(a.updatedAt),
      changeFrequency: "weekly" as const,
      priority: 0.85,
    }),
  );

  const gameRoutes = games.map((g) =>
    withLastModified({
      url: `${base}${g.url}`,
      lastModified: new Date(g.updatedAt),
      changeFrequency: "weekly" as const,
      priority: 0.9,
    }),
  );

  const guideRoutes = guides.map((g) =>
    withLastModified({
      url: `${base}${g.url}`,
      lastModified: new Date(g.updatedAt),
      changeFrequency: "monthly" as const,
      priority: 0.7,
    }),
  );

  // Only the 4 VALID_CATEGORIES hubs exist at `/category/[category]` (see
  // app/(site)/category/[category]/page.tsx). Other Contentlayer category
  // values (e.g. earning-games) 404 there — never put them in the sitemap.

  // Omit thin tags (noindex); include lastmod from tagged content when indexable.
  const tags = [...getTagSlugMap().keys()]
    .filter((t) => isTagPageIndexable(t))
    .map((t) => {
      const items = getItemsByTagSlug(t);
      const dates = items.map((item) => updatedAtByHref.get(item.href));
      return withLastModified({
        url: `${base}/tags/${t}`,
        lastModified: latestModified(...dates),
        changeFrequency: "weekly" as const,
        priority: 0.55,
      });
    });

  return dedupeByUrl([
    ...staticRoutes,
    ...earningCategoryRoutes,
    ...appRoutes,
    ...gameRoutes,
    ...guideRoutes,
    ...tags,
  ]);
}
