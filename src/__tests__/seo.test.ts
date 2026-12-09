import { describe, it, expect, vi } from 'vitest';
import { NextRequest } from 'next/server';
import {
  buildBlogPostingJsonLd,
  buildBreadcrumbJsonLd,
  buildContactPageJsonLd,
  buildOrganizationJsonLd,
  buildPageSocialMetadata,
  buildPersonJsonLd,
  buildWebPageJsonLd,
} from '@/lib/seo';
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

import sitemap from '@/app/sitemap';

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
    expect(first.some((e) => e.url.endsWith('/auth/login'))).toBe(false);
  });
});
