import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render } from '@testing-library/react';
import { NextRequest } from 'next/server';
import { findCatalogEntryByDatasheetSlugAsync } from '@/modules/datasheets/catalog-runtime';
import { JsonLd } from '@/components/seo/JsonLd';
import {
  buildBlogPostingJsonLd,
  buildBreadcrumbJsonLd,
  buildCollectionPageJsonLd,
  buildContactPageJsonLd,
  buildCourseListJsonLd,
  buildDatasheetCatalogJsonLd,
  buildDatasheetDetailJsonLd,
  buildOrganizationJsonLd,
  buildPageSocialMetadata,
  buildPersonJsonLd,
  buildWebPageJsonLd,
  buildWebinarEventJsonLd,
  buildWebsiteJsonLd,
} from '@/lib/seo';
import { GET as getRssFeed } from '@/app/feed.xml/route';
import { SITE_CONFIG } from '@/config/site';
import { getBootstrapAdminEmail } from '@/lib/server-secrets';
import robots from '@/app/robots';
import { middleware } from '@/middleware';
import type { Post, PublicAuthorProfile } from '@/types';

vi.mock('@/modules/posts/public-queries', () => ({
  getPublicCategories: vi.fn(async () => [
    {
      id: 'electronics-components',
      name: 'Electronics Components',
      slug: 'electronics-components',
      description: 'Components',
      order: 1,
    },
  ]),
  getPublishedPosts: vi.fn(async () => [
    {
      id: 'post_1',
      title: 'Test Post',
      slug: 'test-post',
      status: 'PUBLISHED',
      categoryId: 'electronics-components',
      categorySlug: 'electronics-components',
      authorUsername: 'monu',
      coverImage: '/images/hero-semiconductor.jpg',
      createdAt: '2026-11-01T00:00:00.000Z',
      updatedAt: '2026-11-02T00:00:00.000Z',
      publishedAt: '2026-11-02T00:00:00.000Z',
    },
  ]),
}));

vi.mock('@/components/engineering-lab/EngineeringLabClientWrapper', () => ({
  EngineeringLabClientWrapper: () => null,
}));

import sitemap from '@/app/sitemap';
import EngineeringLabPage, {
  generateMetadata as generateLabMetadata,
} from '@/app/engineering-lab/page';
import { generateMetadata as generateDatasheetDetailMetadata } from '@/app/datasheets/[...slug]/page';
import { generateMetadata as generateDatasheetsListMetadata } from '@/app/datasheets/page';

describe('SEO Structured Data Builders', () => {
  const samplePost: Post = {
    id: 'post_123',
    authorId: 'user_1',
    authorName: 'Arjun Mehta',
    authorUsername: 'arjun_mehta',
    authorAvatar: '',
    title: 'Wide-Bandgap GaN FET Switching Losses Explained',
    slug: 'wide-bandgap-gan-fet-switching-losses',
    excerpt: 'An analytical guide to parasitic inductance and ZVS transitions in GaN half-bridges.',
    content: { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Analysis' }] }] },
    coverImage: '/images/pcb-workbench.jpg',
    categoryId: 'semiconductor-technology',
    categoryName: 'Semiconductor Technology',
    categorySlug: 'semiconductor-technology',
    tags: ['GaN', 'Power Electronics'],
    status: 'PUBLISHED',
    metaTitle: 'GaN FET Switching Losses Explained',
    metaDescription: 'Analytical guide to GaN half-bridge layout and switching optimization.',
    canonicalUrl: 'https://eihouseindia.in/blog/wide-bandgap-gan-fet-switching-losses',
    locale: 'en-IN',
    readingTime: 6,
    wordCount: 1200,
    featured: true,
    viewCount: 42,
    reviewerId: 'admin_1',
    rejectionReason: null,
    createdAt: '2026-11-01T00:00:00.000Z',
    updatedAt: '2026-11-02T00:00:00.000Z',
    submittedAt: '2026-11-01T12:00:00.000Z',
    publishedAt: '2026-11-02T08:00:00.000Z',
  };

  it('builds valid BlogPosting JSON-LD schema', () => {
    const jsonLd = buildBlogPostingJsonLd(samplePost);
    expect(jsonLd['@type']).toBe('BlogPosting');
    expect(jsonLd.headline).toBe('GaN FET Switching Losses Explained');
    expect(jsonLd.wordCount).toBe(1200);
    expect(jsonLd.author.name).toBe('Arjun Mehta');
  });

  it('builds valid BreadcrumbList JSON-LD', () => {
    const crumbs = buildBreadcrumbJsonLd([
      { name: 'Home', url: 'https://eihouseindia.in' },
      { name: 'Semiconductor Technology', url: 'https://eihouseindia.in/category/semiconductor-technology' },
    ]);
    expect(crumbs['@type']).toBe('BreadcrumbList');
    expect(crumbs.itemListElement).toHaveLength(2);
    expect(crumbs.itemListElement[1].position).toBe(2);
  });

  it('builds valid Person JSON-LD schema', () => {
    const author: PublicAuthorProfile = {
      uid: 'user_1',
      username: 'arjun_mehta',
      displayName: 'Arjun Mehta',
      avatar: '',
      bio: 'Power electronics engineer',
      website: 'https://arjunmehta.dev',
      role: 'USER',
      status: 'ACTIVE',
      createdAt: '2026-10-01T00:00:00.000Z',
    };
    const person = buildPersonJsonLd(author);
    expect(person['@type']).toBe('Person');
    expect(person.name).toBe('Arjun Mehta');
    expect(person.sameAs).toEqual(['https://arjunmehta.dev']);
  });

  it('builds page-specific OpenGraph and Twitter image metadata', () => {
    const meta = buildPageSocialMetadata({
      title: '3D Virtual Breadboard & Circuit Studio',
      description: 'Interactive 3D studio preview',
      path: '/engineering-lab?tab=3d-studio',
      image: '/images/og/engineering-lab-3d-studio.png',
    });
    expect(meta.alternates?.canonical).toContain('/engineering-lab?tab=3d-studio');
    expect(meta.openGraph?.images).toEqual([
      {
        url: '/images/og/engineering-lab-3d-studio.png',
        width: 1200,
        height: 630,
        alt: '3D Virtual Breadboard & Circuit Studio',
      },
    ]);
    expect(meta.twitter?.images).toEqual(['/images/og/engineering-lab-3d-studio.png']);
    expect(meta.robots).toMatchObject({ index: true, follow: true });
  });

  it('builds valid WebPage + BreadcrumbList JSON-LD', () => {
    const schema = buildWebPageJsonLd({
      name: 'Privacy Policy — EI House',
      description: 'Privacy details',
      path: '/privacy-policy',
      breadcrumbName: 'Privacy Policy',
    });
    expect(schema['@graph']).toHaveLength(2);
    expect(schema['@graph'][0]['@type']).toBe('WebPage');
    expect(schema['@graph'][1]['@type']).toBe('BreadcrumbList');
  });

  it('keeps admin, dashboard, auth/login, and private api disallowed while allowing /author/, /api/media/, and public pages in robots.txt', () => {
    const config = robots();
    const rules = Array.isArray(config.rules) ? config.rules : [config.rules];
    const mainRule = rules.find((r) => r.userAgent === '*');
    expect(mainRule).toBeDefined();
    const allows = Array.isArray(mainRule!.allow) ? mainRule!.allow : [mainRule!.allow];
    const disallows = Array.isArray(mainRule!.disallow) ? mainRule!.disallow : [mainRule!.disallow];
    expect(allows).toContain('/');
    expect(allows).toContain('/author/');
    expect(allows).toContain('/api/media/');
    expect(disallows).toContain('/admin/');
    expect(disallows).toContain('/dashboard/');
    expect(disallows).toContain('/auth$');
    expect(disallows).toContain('/auth/');
    expect(disallows).not.toContain('/auth');
    expect(disallows).toContain('/login/');
    expect(disallows).toContain('/api/admin/*');
    expect(disallows).not.toContain('/api/*');
    expect(config.sitemap).toMatch(/\/sitemap\.xml$/);
  });

  it('does not expose private bootstrapAdminEmail in SITE_CONFIG or public Organization or ContactPage JSON-LD', () => {
    const bootstrapEmail = getBootstrapAdminEmail();
    const orgJson = JSON.stringify(buildOrganizationJsonLd());
    const contactJson = JSON.stringify(buildContactPageJsonLd());
    expect('bootstrapAdminEmail' in SITE_CONFIG).toBe(false);
    expect(orgJson).not.toContain(bootstrapEmail);
    expect(contactJson).not.toContain(bootstrapEmail);
    expect(orgJson).toContain(SITE_CONFIG.founder.email);
    expect(contactJson).toContain(SITE_CONFIG.founder.email);
  });

  it('sets X-Robots-Tag noindex headers on auth, dashboard, admin, private api, and search routes, protects /api/admin/mail, and spares /author/* & /api/media/', () => {
    const noindexNoFollowPaths = ['/auth/login', '/auth/register', '/dashboard', '/dashboard/editor', '/admin', '/api/health'];
    for (const p of noindexNoFollowPaths) {
      const req = new NextRequest(`https://eihouseindia.in${p}`);
      const res = middleware(req);
      expect(res.headers.get('X-Robots-Tag')).toBe('noindex, nofollow');
    }

    const adminMailUnauth = middleware(new NextRequest('https://eihouseindia.in/api/admin/mail'));
    expect(adminMailUnauth.status).toBe(401);
    expect(adminMailUnauth.headers.get('X-Robots-Tag')).toBe('noindex, nofollow');

    const searchRes = middleware(new NextRequest('https://eihouseindia.in/search?q=esp32'));
    expect(searchRes.headers.get('X-Robots-Tag')).toBe('noindex, follow');

    const authorRes = middleware(new NextRequest('https://eihouseindia.in/author/er_monuprajapati_2024'));
    expect(authorRes.headers.get('X-Robots-Tag')).toBeNull();

    const publicRes = middleware(new NextRequest('https://eihouseindia.in/privacy-policy'));
    expect(publicRes.headers.get('X-Robots-Tag')).toBeNull();

    const mediaRes = middleware(new NextRequest('https://eihouseindia.in/api/media/med_123'));
    expect(mediaRes.headers.get('X-Robots-Tag')).toBeNull();
  });

  it('generates stable static lastModified timestamps in sitemap.xml', async () => {
    const first = await sitemap();
    await new Promise((r) => setTimeout(r, 15));
    const second = await sitemap();

    const firstPrivacy = first.find((e) => e.url.endsWith('/privacy-policy'));
    const secondPrivacy = second.find((e) => e.url.endsWith('/privacy-policy'));
    expect(firstPrivacy).toBeDefined();
    expect(firstPrivacy?.lastModified?.toString()).toBe(secondPrivacy?.lastModified?.toString());
    expect(first.some((e) => e.url.endsWith('/components'))).toBe(true);
    expect(first.some((e) => e.url.endsWith('/webinar'))).toBe(true);
    expect(first.some((e) => e.url.endsWith('/auth/login'))).toBe(false);
    const datasheetUrls = first.filter((e) => e.url.includes('/datasheets/'));
    expect(datasheetUrls.length).toBeGreaterThan(100);
  });

  it('configures worldwide discoverability in Organization, WebSite, hreflang, Datasheet, Webinar & Course schemas', () => {
    const org = buildOrganizationJsonLd();
    expect(org.areaServed).toContain('Worldwide');
    expect(org.areaServed).toContain('US');
    expect(org.contactPoint.every((c) => Array.isArray(c.areaServed) && c.areaServed.includes('Worldwide'))).toBe(true);

    const website = buildWebsiteJsonLd();
    expect(website.inLanguage).toBe('en');

    const meta = buildPageSocialMetadata({
      title: 'Global Engineering Platform',
      description: 'World-class engineering guides',
      path: '/tools',
      image: '/images/og/tools.png',
    });
    expect(meta.alternates?.languages).toEqual({
      en: 'https://eihouseindia.in/tools',
      'x-default': 'https://eihouseindia.in/tools',
    });
    expect(meta.openGraph).toMatchObject({
      locale: 'en_US',
      alternateLocale: ['en_IN', 'en_GB'],
    });

    const dsCatalog = buildDatasheetCatalogJsonLd({ totalComponents: 8880, categoryCount: 25 });
    expect(dsCatalog['@graph']).toHaveLength(3);
    expect(dsCatalog['@graph'][1]['@type']).toBe('Dataset');
    const datasetNodes = dsCatalog['@graph'].filter((node) => node['@type'] === 'Dataset');
    expect(datasetNodes).toHaveLength(1);
    for (const datasetNode of datasetNodes) {
      expect(datasetNode).toMatchObject({
        '@type': 'Dataset',
        license: expect.stringMatching(/^https:\/\/eihouseindia\.in\/terms$/),
      });
    }

    const dsDetail = buildDatasheetDetailJsonLd({
      partNumber: 'LM358',
      manufacturer: 'Texas Instruments',
      description: 'Dual Op-Amp',
      path: '/datasheets/lm358',
      familyType: 'Op-Amps',
      subType: 'Dual',
      subSubType: 'LM358',
      footprint: 'DIP-8',
      pinCount: 8,
      ratings: { Supply: '3V to 32V' },
    });
    expect(dsDetail['@graph']).toHaveLength(4);
    expect(dsDetail['@graph'][0]['@type']).toBe('WebPage');
    expect(dsDetail['@graph'][1]['@type']).toBe('TechArticle');
    expect(dsDetail['@graph'][2]['@type']).toBe('Thing');
    expect(dsDetail['@graph'][3]['@type']).toBe('BreadcrumbList');

    const webinarEvent = buildWebinarEventJsonLd({
      title: 'STM32 & PCB Design Live Bootcamp',
      description: 'Hands-on session',
      dateBadge: 'Sat 7 PM UTC',
      formUrl: 'https://docs.google.com/forms/d/e/123/viewform',
    });
    expect(webinarEvent['@type']).toBe('EducationEvent');
    expect(webinarEvent.eventAttendanceMode).toBe('https://schema.org/OnlineEventAttendanceMode');
    expect(webinarEvent.isAccessibleForFree).toBe(true);
    expect(webinarEvent.location['@type']).toBe('VirtualLocation');
    expect(webinarEvent.offers.priceCurrency).toBe('USD');
    expect(webinarEvent.offers.price).toBe('0');

    const courses = buildCourseListJsonLd([
      { id: 'embedded', title: 'Embedded Systems', description: 'STM32 & FreeRTOS', duration: '45 Days' },
    ]);
    expect(courses['@graph'][0]['@type']).toBe('ItemList');
    expect(courses['@graph'][0].itemListElement[0].item.offers).toMatchObject({
      '@type': 'Offer',
      availability: 'https://schema.org/OnlineOnly',
    });

    const collection = buildCollectionPageJsonLd({
      name: 'Articles',
      description: 'Technical articles',
      path: '/articles',
      breadcrumbName: 'Articles',
      items: [{ name: 'Test Post', url: '/blog/test-post' }],
    });
    expect(collection['@graph'][0]['@type']).toBe('CollectionPage');
  });

  it('serves valid XML RSS 2.0 feed at /feed.xml with escaped entities and cache headers', async () => {
    const res = await getRssFeed();
    expect(res.status).toBe(200);
    expect(res.headers.get('Content-Type')).toContain('application/rss+xml');
    expect(res.headers.get('Cache-Control')).toContain('s-maxage=3600');
    const body = await res.text();
    expect(body).toContain('<rss version="2.0"');
    expect(body).toContain('https://eihouseindia.in/feed.xml');
    expect(body).toContain('https://eihouseindia.in/blog/test-post');
    expect(body).toContain('<title>Test Post</title>');
  });
});

describe('JsonLd Security & Regression Suite (SEC-09)', () => {
  function renderJsonLdAndInspect(data: Record<string, unknown>) {
    const { container } = render(React.createElement(JsonLd, { data }));
    const scripts = container.querySelectorAll('script');
    expect(scripts).toHaveLength(1);
    const script = scripts[0];
    expect(script.getAttribute('type')).toBe('application/ld+json');

    const rawHtml = container.innerHTML;
    const openEnd = rawHtml.indexOf('>');
    const closeStart = rawHtml.lastIndexOf('</script>');
    expect(openEnd).toBeGreaterThan(-1);
    expect(closeStart).toBeGreaterThan(openEnd);
    expect(rawHtml.toLowerCase().indexOf('</script>')).toBe(closeStart);

    const serializedPayload = rawHtml.slice(openEnd + 1, closeStart);
    expect(serializedPayload).not.toContain('<');

    const parsed = JSON.parse(script.textContent || '');
    return { script, serializedPayload, parsed };
  }

  it('A & G: prevents </script><script>alert(1)</script> breakout and preserves single script DOM element', () => {
    const payload = {
      '@context': 'https://schema.org',
      '@type': 'Person',
      name: 'Contributor',
      description: '</script><script>alert(1)</script>',
    };

    const { serializedPayload, parsed } = renderJsonLdAndInspect(payload);
    expect(serializedPayload).toContain('\\u003c/script>\\u003cscript>alert(1)\\u003c/script>');
    expect(parsed).toEqual(payload);
  });

  it('B: escapes mixed-case, whitespace/tab closing sequences and HTML comments', () => {
    const payload = {
      '@type': 'Article',
      mixed: '</ScRiPt>',
      spaced: '</SCRIPT >',
      tabbed: '</SCRIPT\t>',
      comment: '<!-- hidden -->',
    };

    const { serializedPayload, parsed } = renderJsonLdAndInspect(payload);
    expect(serializedPayload).not.toMatch(/<\/script/i);
    expect(serializedPayload).not.toContain('<!--');
    expect(parsed).toEqual(payload);
  });

  it('C: escapes U+2028 and U+2029 separators while preserving exact parsed values', () => {
    const payload = {
      '@type': 'Thing',
      text: 'LineA\u2028LineB\u2029LineC',
    };

    const { script, serializedPayload, parsed } = renderJsonLdAndInspect(payload);
    expect(serializedPayload).toContain('\\u2028');
    expect(serializedPayload).toContain('\\u2029');
    expect(script.textContent).not.toContain('\u2028');
    expect(script.textContent).not.toContain('\u2029');
    expect(parsed).toEqual(payload);
  });

  it('D & E: preserves quotes, backslashes, Unicode (Ω, ±, μ), 5V < 12V, and existing literal \\u003c without double escaping', () => {
    const payload = {
      '@type': 'TechArticle',
      quote: 'Gain "Av" \\ nominal',
      symbols: '10kΩ ± 1%, 100μF',
      comparison: '5V < 12V',
      literalEscape: '\\u003c',
    };

    const { serializedPayload, parsed } = renderJsonLdAndInspect(payload);
    expect(serializedPayload).not.toContain('&lt;');
    expect(serializedPayload).toContain('5V \\u003c 12V');
    expect(serializedPayload).toContain('\\\\u003c');
    expect(parsed).toEqual(payload);
  });

  it('F: preserves normal structured data output from buildBlogPostingJsonLd', () => {
    const blogJsonLd = buildBlogPostingJsonLd({
      id: 'post_sec_09',
      authorId: 'user_1',
      authorName: 'Arjun Mehta',
      authorUsername: 'arjun_mehta',
      authorAvatar: '',
      title: 'MOSFET Gate Drive < 10ns Analysis',
      slug: 'mosfet-gate-drive',
      excerpt: 'Detailed switching waveform study.',
      content: { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Body' }] }] },
      coverImage: '/images/pcb-workbench.jpg',
      categoryId: 'power-electronics',
      categoryName: 'Power Electronics',
      categorySlug: 'power-electronics',
      tags: ['MOSFET'],
      status: 'PUBLISHED',
      metaTitle: 'MOSFET Gate Drive < 10ns Analysis',
      metaDescription: 'Detailed switching waveform study.',
      canonicalUrl: 'https://eihouseindia.in/blog/mosfet-gate-drive',
      locale: 'en-IN',
      readingTime: 5,
      wordCount: 900,
      featured: false,
      viewCount: 10,
      reviewerId: 'admin_1',
      rejectionReason: null,
      createdAt: '2026-11-01T00:00:00.000Z',
      updatedAt: '2026-11-02T00:00:00.000Z',
      submittedAt: '2026-11-01T12:00:00.000Z',
      publishedAt: '2026-11-02T08:00:00.000Z',
    });

    const { parsed } = renderJsonLdAndInspect(blogJsonLd);
    expect(parsed['@context']).toBe('https://schema.org');
    expect(parsed['@type']).toBe('BlogPosting');
    expect(parsed.headline).toBe('MOSFET Gate Drive < 10ns Analysis');
    expect(parsed.author).toEqual(blogJsonLd.author);
    expect(parsed.publisher).toEqual(blogJsonLd.publisher);
    expect(parsed.url).toBe('https://eihouseindia.in/blog/mosfet-gate-drive');
  });

  it('Engineering Lab page emits valid WebApplication, BreadcrumbList, and FAQPage JSON-LD via shared JsonLd', () => {
    const { container } = render(EngineeringLabPage());
    const scripts = container.querySelectorAll('script[type="application/ld+json"]');
    expect(scripts).toHaveLength(1);

    const parsed = JSON.parse(scripts[0].textContent || '') as {
      '@context': string;
      '@graph': Array<{ '@type': string }>;
    };
    expect(parsed['@context']).toBe('https://schema.org');
    const types = parsed['@graph'].map((node) => node['@type']);
    expect(types).toEqual(['WebApplication', 'BreadcrumbList', 'FAQPage']);
  });

  it('GSC indexing invariants: consolidates ?tab= canonical on Engineering Lab, stabilizes datasheet canonical + noindex aliases, and noindexes ?q= datasheet search', async () => {
    const labTabMeta = await generateLabMetadata({
      searchParams: Promise.resolve({ tab: 'pcb' }),
    });
    expect(labTabMeta.alternates?.canonical).toBe('https://eihouseindia.in/engineering-lab');
    expect(labTabMeta.alternates?.languages).toEqual({
      en: 'https://eihouseindia.in/engineering-lab',
      'x-default': 'https://eihouseindia.in/engineering-lab',
    });

    const canonicalDsMeta = await generateDatasheetDetailMetadata({
      params: Promise.resolve({ slug: ['ds-lm358'] }),
    });
    expect(canonicalDsMeta.alternates?.canonical).toBe('https://eihouseindia.in/datasheets/ds-lm358');
    expect(canonicalDsMeta.robots).toMatchObject({ index: true, follow: true });

    const aliasDsMeta = await generateDatasheetDetailMetadata({
      params: Promise.resolve({ slug: ['magnetics', 'ind_ww_axial_al0307_1u.pdf'] }),
    });
    expect(aliasDsMeta.alternates?.canonical).toBe(
      'https://eihouseindia.in/datasheets/ind_ww_axial_al0307_1u'
    );
    expect(aliasDsMeta.robots).toMatchObject({ index: false, follow: true });

    const searchDsMeta = await generateDatasheetsListMetadata({
      searchParams: Promise.resolve({ q: 'lm358' }),
    });
    expect(searchDsMeta.alternates?.canonical).toBe('https://eihouseindia.in/datasheets');
    expect(searchDsMeta.robots).toMatchObject({ index: false, follow: true });

    const page2DsMeta = await generateDatasheetsListMetadata({
      searchParams: Promise.resolve({ page: '2' }),
    });
    expect(page2DsMeta.alternates?.canonical).toBe('https://eihouseindia.in/datasheets?page=2');
    expect(page2DsMeta.robots).toMatchObject({ index: true, follow: true });
  });

  it('unblocks public JS-rendered read APIs in robots.txt while enforcing X-Robots-Tag noindex and keeping private routes locked', async () => {
    const config = robots();
    const rules = Array.isArray(config.rules) ? config.rules : [config.rules];
    const googlebotRule = rules.find((r) => r.userAgent === 'Googlebot');
    expect(googlebotRule).toBeDefined();
    const disallows = Array.isArray(googlebotRule!.disallow)
      ? googlebotRule!.disallow
      : [googlebotRule!.disallow];

    expect(disallows).toContain('/credentials/*');
    expect(disallows).toContain('/cdn-cgi/');
    expect(disallows).not.toContain('/api/datasheets/*');
    expect(disallows).not.toContain('/api/webinars/*');
    expect(disallows).not.toContain('/api/articles');
    expect(disallows).not.toContain('/api/engineering-lab/*');

    for (const apiPath of ['/api/datasheets/catalog', '/api/webinars', '/api/articles', '/api/engineering-lab/projects']) {
      const res = middleware(new NextRequest(`https://eihouseindia.in${apiPath}`));
      expect(res.headers.get('X-Robots-Tag')).toBe('noindex, nofollow');
    }

    const entry = await findCatalogEntryByDatasheetSlugAsync(['ind_ww_axial_al0307_1u']);
    expect(entry).toBeDefined();
    expect(entry?.templateId).toBe('ind_ww_axial_al0307_1u');

    const footerSrc = fs.readFileSync(
      path.resolve(process.cwd(), 'src/components/layout/SiteFooter.tsx'),
      'utf8'
    );
    expect(footerSrc).not.toContain("href: '/dashboard/editor'");
    expect(footerSrc).toContain('href="/search" rel="nofollow"');
  });
});
