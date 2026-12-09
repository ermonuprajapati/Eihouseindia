import { SITE_CONFIG } from '@/config/site';
import { getCanonicalBaseUrl } from '@/lib/seo';
import { getPublishedPosts } from '@/modules/posts/public-queries';

export const revalidate = 3600;

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export async function GET() {
  const baseUrl = getCanonicalBaseUrl();
  const feedUrl = `${baseUrl}/feed.xml`;
  let posts: Awaited<ReturnType<typeof getPublishedPosts>> = [];

  try {
    posts = await getPublishedPosts({ limitCount: 50 });
  } catch {
    posts = [];
  }

  const publishedItems = posts.filter((p) => p.status === 'PUBLISHED' && Boolean(p.slug));
  const lastBuildDate =
    publishedItems.length > 0
      ? new Date(
          publishedItems[0].updatedAt || publishedItems[0].publishedAt || publishedItems[0].createdAt
        ).toUTCString()
      : new Date().toUTCString();

  const itemsXml = publishedItems
    .map((post) => {
      const link = `${baseUrl}/blog/${post.slug}`;
      const pubDate = new Date(post.publishedAt || post.createdAt || Date.now()).toUTCString();
      const title = escapeXml(post.metaTitle || post.title || 'Engineering Article');
      const description = escapeXml(post.metaDescription || post.excerpt || post.title || '');
      const category = escapeXml(post.categoryName || 'Electronics & Engineering');
      const author = escapeXml(post.authorName || SITE_CONFIG.name);
      const imageTag = post.coverImage
        ? `<enclosure url="${escapeXml(
            post.coverImage.startsWith('http')
              ? post.coverImage
              : `${baseUrl}${post.coverImage.startsWith('/') ? '' : '/'}${post.coverImage}`
          )}" type="image/jpeg" />`
        : '';

      return [
        '    <item>',
        `      <title>${title}</title>`,
        `      <link>${escapeXml(link)}</link>`,
        `      <guid isPermaLink="true">${escapeXml(link)}</guid>`,
        `      <pubDate>${escapeXml(pubDate)}</pubDate>`,
        `      <category>${category}</category>`,
        `      <author>${escapeXml(SITE_CONFIG.contactEmail)} (${author})</author>`,
        `      <description>${description}</description>`,
        ...(imageTag ? [`      ${imageTag}`] : []),
        '    </item>',
      ].join('\n');
    })
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(SITE_CONFIG.name)} — Engineering &amp; Electronics Articles</title>
    <link>${escapeXml(baseUrl)}</link>
    <atom:link href="${escapeXml(feedUrl)}" rel="self" type="application/rss+xml" />
    <description>${escapeXml(SITE_CONFIG.description)}</description>
    <language>en</language>
    <lastBuildDate>${escapeXml(lastBuildDate)}</lastBuildDate>
    <copyright>${escapeXml(`Copyright ${new Date().getFullYear()} ${SITE_CONFIG.name}`)}</copyright>
    <image>
      <url>${escapeXml(`${baseUrl}/icon-512x512.png`)}</url>
      <title>${escapeXml(SITE_CONFIG.name)}</title>
      <link>${escapeXml(baseUrl)}</link>
    </image>
${itemsXml}
  </channel>
</rss>`;

  return new Response(xml, {
    status: 200,
    headers: {
      'Content-Type': 'application/rss+xml; charset=utf-8',
      'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
    },
  });
}
