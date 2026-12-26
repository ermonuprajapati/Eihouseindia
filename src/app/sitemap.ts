import type { MetadataRoute } from 'next';
import { getCanonicalBaseUrl, normalizeCanonicalUrl } from '@/lib/seo';
import { getPublicCategories, getPublishedPosts } from '@/modules/posts/public-queries';
import catalogSitemapPaths from '@/modules/datasheets/catalog-sitemap-paths.json';

let cachedDatasheetPaths: string[] | null = null;
function getCatalogDatasheetPaths(): string[] {
  if (cachedDatasheetPaths) return cachedDatasheetPaths;
  cachedDatasheetPaths = Array.isArray(catalogSitemapPaths)
    ? catalogSitemapPaths.filter((item): item is string => typeof item === 'string' && item.length > 0)
    : [];
  return cachedDatasheetPaths;
}

export const revalidate = 604800; // Revalidate at most weekly (also purged on-demand via /api/revalidate)

const STATIC_LAST_MODIFIED = new Date('2026-12-20T00:00:00.000Z');

let cachedDatasheetRoutes: MetadataRoute.Sitemap | null = null;
function getStaticDatasheetRoutes(baseUrl: string): MetadataRoute.Sitemap {
  if (cachedDatasheetRoutes) return cachedDatasheetRoutes;
  cachedDatasheetRoutes = getCatalogDatasheetPaths().map((urlPath, index) => ({
    url: `${baseUrl}${urlPath.startsWith('/') ? '' : '/'}${urlPath}`,
    lastModified: STATIC_LAST_MODIFIED,
    changeFrequency: 'monthly' as const,
    priority: index < 22 ? 0.75 : 0.7,
    ...(index < 22 ? { images: [`${baseUrl}/images/og/datasheets.png`] } : {}),
  }));
  return cachedDatasheetRoutes;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = getCanonicalBaseUrl();

  // 1. High-value Core Static Landing & Hub Pages
  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: baseUrl,
      lastModified: STATIC_LAST_MODIFIED,
      changeFrequency: 'daily',
      priority: 1.0,
      images: [
        `${baseUrl}/images/og/home-hero.png`,
        `${baseUrl}/icon.png`,
      ],
    },
    {
      url: `${baseUrl}/engineering-lab`,
      lastModified: STATIC_LAST_MODIFIED,
      changeFrequency: 'daily',
      priority: 1.0,
      images: [
        `${baseUrl}/images/og/engineering-lab.png`,
      ],
    },
    {
      url: `${baseUrl}/articles`,
      lastModified: STATIC_LAST_MODIFIED,
      changeFrequency: 'daily',
      priority: 0.95,
    },
    {
      url: `${baseUrl}/products`,
      lastModified: STATIC_LAST_MODIFIED,
      changeFrequency: 'daily',
      priority: 0.90,
    },
    {
      url: `${baseUrl}/tools`,
      lastModified: STATIC_LAST_MODIFIED,
      changeFrequency: 'weekly',
      priority: 0.90,
      images: [
        `${baseUrl}/images/og/tools.png`,
      ],
    },
    {
      url: `${baseUrl}/datasheets`,
      lastModified: STATIC_LAST_MODIFIED,
      changeFrequency: 'daily',
      priority: 0.90,
      images: [
        `${baseUrl}/images/og/datasheets.png`,
      ],
    },
    {
      url: `${baseUrl}/learn`,
      lastModified: STATIC_LAST_MODIFIED,
      changeFrequency: 'weekly',
      priority: 0.90,
      images: [
        `${baseUrl}/images/learn/embedded-systems-dev.jpg`,
      ],
    },
    {
      url: `${baseUrl}/projects`,
      lastModified: STATIC_LAST_MODIFIED,
      changeFrequency: 'weekly',
      priority: 0.90,
    },
    {
      url: `${baseUrl}/library`,
      lastModified: STATIC_LAST_MODIFIED,
      changeFrequency: 'weekly',
      priority: 0.85,
      images: [
        `${baseUrl}/images/og/library.png`,
      ],
    },
    {
      url: `${baseUrl}/services`,
      lastModified: STATIC_LAST_MODIFIED,
      changeFrequency: 'weekly',
      priority: 0.85,
    },
    {
      url: `${baseUrl}/about`,
      lastModified: STATIC_LAST_MODIFIED,
      changeFrequency: 'weekly',
      priority: 0.85,
      images: [
        `${baseUrl}/images/founder/dpp.jpeg`,
      ],
    },
    {
      url: `${baseUrl}/community`,
      lastModified: STATIC_LAST_MODIFIED,
      changeFrequency: 'daily',
      priority: 0.80,
      images: [
        `${baseUrl}/images/og/community.png`,
      ],
    },
    {
      url: `${baseUrl}/webinar`,
      lastModified: STATIC_LAST_MODIFIED,
      changeFrequency: 'weekly',
      priority: 0.80,
      images: [
        `${baseUrl}/images/og/community.png`,
      ],
    },
    {
      url: `${baseUrl}/components`,
      lastModified: STATIC_LAST_MODIFIED,
      changeFrequency: 'weekly',
      priority: 0.80,
      images: [
        `${baseUrl}/images/og/components.png`,
      ],
    },
    {
      url: `${baseUrl}/contact`,
      lastModified: STATIC_LAST_MODIFIED,
      changeFrequency: 'monthly',
      priority: 0.75,
      images: [
        `${baseUrl}/images/og/contact.png`,
      ],
    },
    {
      url: `${baseUrl}/partnerships`,
      lastModified: STATIC_LAST_MODIFIED,
      changeFrequency: 'monthly',
      priority: 0.75,
      images: [
        `${baseUrl}/images/og/partnerships.png`,
      ],
    },
    {
      url: `${baseUrl}/community-guidelines`,
      lastModified: STATIC_LAST_MODIFIED,
      changeFrequency: 'monthly',
      priority: 0.70,
    },
    {
      url: `${baseUrl}/privacy-policy`,
      lastModified: STATIC_LAST_MODIFIED,
      changeFrequency: 'monthly',
      priority: 0.70,
    },
    {
      url: `${baseUrl}/terms`,
      lastModified: STATIC_LAST_MODIFIED,
      changeFrequency: 'monthly',
      priority: 0.70,
    },
    {
      url: `${baseUrl}/disclaimer`,
      lastModified: STATIC_LAST_MODIFIED,
      changeFrequency: 'monthly',
      priority: 0.70,
    },
    {
      url: `${baseUrl}/cookie-policy`,
      lastModified: STATIC_LAST_MODIFIED,
      changeFrequency: 'monthly',
      priority: 0.70,
    },
    {
      url: `${baseUrl}/refund-policy`,
      lastModified: STATIC_LAST_MODIFIED,
      changeFrequency: 'monthly',
      priority: 0.70,
    },
    {
      url: `${baseUrl}/shipping-policy`,
      lastModified: STATIC_LAST_MODIFIED,
      changeFrequency: 'monthly',
      priority: 0.70,
    },
  ];

  // 2. Fetch categories and all published posts
  const [categories, publishedPosts] = await Promise.all([
    getPublicCategories(),
    getPublishedPosts({ limitCount: 2500 }),
  ]);

  // 3. Category Routes: Strictly include ONLY categories with >= 1 published article
  // Prevents Google Search Console "Crawled - currently not indexed" on empty taxonomy archives
  const categoryRoutes: MetadataRoute.Sitemap = categories
    .map((cat) => {
      const postsInCat = publishedPosts.filter(
        (p) => p.categoryId === cat.id || p.categorySlug === cat.slug
      );
      if (postsInCat.length === 0) return null;

      const latestPost = postsInCat.reduce((latest, p) => {
        const pDate = new Date(p.updatedAt || p.publishedAt || p.createdAt).getTime();
        const lDate = new Date(latest.updatedAt || latest.publishedAt || latest.createdAt).getTime();
        return pDate > lDate ? p : latest;
      }, postsInCat[0]);

      return {
        url: `${baseUrl}/category/${cat.slug}`,
        lastModified: new Date(latestPost.updatedAt || latestPost.publishedAt || latestPost.createdAt),
        changeFrequency: 'daily' as const,
        priority: 0.85,
      };
    })
    .filter((entry): entry is NonNullable<typeof entry> => entry !== null);

  // 4. Article Routes: Strictly include ONLY published canonical posts with actual dates and image URLs
  const articleRoutes: MetadataRoute.Sitemap = publishedPosts
    .filter((post) => post.status === 'PUBLISHED' && Boolean(post.slug))
    .map((post) => {
      const canonicalUrl = normalizeCanonicalUrl(post.canonicalUrl, `/blog/${post.slug}`);
      if (!canonicalUrl.startsWith(baseUrl)) {
        return null;
      }
      const images: string[] = [];
      if (post.coverImage) {
        if (post.coverImage.startsWith('http')) {
          images.push(post.coverImage);
        } else {
          images.push(`${baseUrl}${post.coverImage.startsWith('/') ? '' : '/'}${post.coverImage}`);
        }
      }

      return {
        url: canonicalUrl,
        lastModified: new Date(post.updatedAt || post.publishedAt || post.createdAt),
        changeFrequency: 'weekly' as const,
        priority: 0.85,
        ...(images.length > 0 ? { images } : {}),
      };
    })
    .filter((entry): entry is NonNullable<typeof entry> => entry !== null);

  // 5. Author Profile Routes for active contributors with published articles
  const authorMap = new Map<string, Date>();
  publishedPosts
    .filter((post) => post.status === 'PUBLISHED' && Boolean(post.authorUsername))
    .forEach((post) => {
      const u = String(post.authorUsername).toLowerCase();
      const pDate = new Date(post.updatedAt || post.publishedAt || post.createdAt);
      const existing = authorMap.get(u);
      if (!existing || pDate > existing) {
        authorMap.set(u, pDate);
      }
    });

  const authorRoutes: MetadataRoute.Sitemap = Array.from(authorMap.entries()).map(
    ([username, lastMod]) => ({
      url: `${baseUrl}/author/${username}`,
      lastModified: lastMod,
      changeFrequency: 'weekly',
      priority: 0.75,
    })
  );

  // 6. High-Value Electronic Component Datasheet Pages (8,899 Curated + Catalog Index URLs)
  const datasheetRoutes = getStaticDatasheetRoutes(baseUrl);

  return [...staticRoutes, ...categoryRoutes, ...articleRoutes, ...authorRoutes, ...datasheetRoutes];
}
