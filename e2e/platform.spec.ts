import { test, expect } from '@playwright/test';

test.describe('EIHOUSE INDIA Public & Protected Routes', () => {
  test('homepage renders masthead, navigation, categories, and newsletter', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('link', { name: 'EIHOUSE INDIA' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Articles' })).toBeVisible();
    await expect(page.getByPlaceholder(/search semiconductors/i)).toBeVisible();
  });

  test('unauthenticated visitor is redirected from /dashboard to /auth/login', async ({ page }) => {
    await page.goto('/dashboard');
    await expect(page).toHaveURL(/\/auth\/login/);
  });

  test('static legal & component roadmap pages load cleanly', async ({ page }) => {
    for (const path of ['/about', '/contact', '/community-guidelines', '/privacy-policy', '/terms', '/components']) {
      const response = await page.goto(path);
      expect(response?.status()).toBe(200);
    }
  });

  test('robots.txt and sitemap.xml respond with valid SEO directives', async ({ request }) => {
    const robots = await request.get('/robots.txt');
    expect(robots.status()).toBe(200);
    const robotsText = await robots.text();
    expect(robotsText).toContain('Disallow: /admin');

    const sitemap = await request.get('/sitemap.xml');
    expect(sitemap.status()).toBe(200);
    const sitemapText = await sitemap.text();
    expect(sitemapText).toContain('<urlset');
  });

  test('learn page renders credential verification and rejects ID-only lookups', async ({ page }) => {
    await page.goto('/learn');
    await expect(page.getByRole('heading', { name: /Verify an EI House Certificate or Credential/i })).toBeVisible();

    const input = page.getByLabel(/Credential verification link or token/i);
    await input.fill('EIH-PCB-20261212-0001');
    await page.getByRole('button', { name: /Verify Credential/i }).click();

    await expect(page.getByRole('alert')).toContainText(/Certificate ID alone is disabled/i);
  });

  test('credential page enforces privacy headers, OG tags, and mobile responsiveness', async ({ page, request }) => {
    const fakeToken = 'x9K7mP2qR8vL4nW6yZ1cB5fH3jD0sA9gT2uE8wQ4rY4';
    const res = await request.get(`/credentials/${fakeToken}`);
    expect(res.headers()['referrer-policy']).toBe('no-referrer');
    expect(res.headers()['x-robots-tag']).toBe('noindex, nofollow');
    expect(res.headers()['cache-control']).toContain('no-store');

    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto(`/credentials/${fakeToken}`);
    const ogTitle = await page.locator('meta[property="og:title"]').getAttribute('content');
    expect(ogTitle).toBeTruthy();

    // Verify no third-party GTM or AdSense scripts are loaded on credential verification pages
    const thirdPartyCount = await page
      .locator('script[src*="googletagmanager.com"], script[src*="pagead2.googlesyndication.com"], iframe[src*="googletagmanager.com"]')
      .count();
    expect(thirdPartyCount).toBe(0);

    const hasHorizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(hasHorizontalOverflow).toBe(false);
  });

  test('admin credential route redirects unauthenticated visitors and rejects open redirects', async ({ page, request }) => {
    const apiRes = await request.get('/api/admin/credentials');
    expect(apiRes.status()).toBe(401);

    await page.goto('/admin/credentials');
    await expect(page).toHaveURL(/\/auth\/login\?redirect=%2Fadmin%2Fcredentials/);

    await page.goto('/auth/login?redirect=https%3A%2F%2Fevil.example.com%2Fphish');
    await expect(page.getByRole('heading', { name: /Sign In to EIHOUSE INDIA/i })).toBeVisible();
    const registerHref = await page.getByRole('link', { name: 'Create an account' }).getAttribute('href');
    expect(registerHref).toBe('/auth/register');
  });
});
