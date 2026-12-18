import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { NextRequest } from 'next/server';
import {
  DEFAULT_WEBINAR_CONFIG,
  normalizeWebinarConfig,
  sanitizeGoogleFormUrl,
  toGoogleFormEmbedUrl,
} from '@/modules/webinar/webinar-config';
import { WebinarFormSection } from '@/components/webinar/WebinarFormSection';
import { middleware } from '@/middleware';

const mockVerifyIdToken = vi.fn();
const mockAdminAuth = {
  verifyIdToken: mockVerifyIdToken,
};

const mockGetDoc = vi.fn();
const mockBatchSet = vi.fn();
const mockBatchCommit = vi.fn().mockResolvedValue(undefined);

const mockAdminDb = {
  collection: vi.fn(() => ({
    doc: vi.fn(() => ({
      get: mockGetDoc,
    })),
  })),
  batch: vi.fn(() => ({
    set: mockBatchSet,
    commit: mockBatchCommit,
  })),
};

vi.mock('@/config/firebase-admin', () => ({
  getAdminAuth: vi.fn(() => mockAdminAuth),
  getAdminDb: vi.fn(() => mockAdminDb),
  isFirebaseAdminConfigured: vi.fn(() => true),
}));

import { POST as postAdminWebinar } from '@/app/api/admin/webinar/route';
import { GET as getPublicWebinar } from '@/app/api/webinar/route';
import { GET as getPublicWebinars, POST as postAdminWebinars } from '@/app/api/webinars/route';
import { POST as postWebinarRegister } from '@/app/api/webinars/register/route';
import { WebinarSymposiumHub } from '@/components/webinar/WebinarSymposiumHub';
import {
  DEFAULT_SYMPOSIUM_EVENTS,
  buildGoogleCalendarUrl,
  buildIcsContent,
} from '@/modules/webinar/symposium-catalog';

describe('Webinar Google Form Config & Validator', () => {
  it('accepts only https://docs.google.com/forms/... URLs and rejects unsafe/non-Google URLs', () => {
    expect(
      sanitizeGoogleFormUrl('https://docs.google.com/forms/d/e/1FAIpQLScExample/viewform')
    ).toBe('https://docs.google.com/forms/d/e/1FAIpQLScExample/viewform');

    expect(
      sanitizeGoogleFormUrl('https://docs.google.com/forms/d/e/1FAIpQLScExample/viewform?usp=sf_link')
    ).toBe('https://docs.google.com/forms/d/e/1FAIpQLScExample/viewform?usp=sf_link');

    expect(sanitizeGoogleFormUrl('http://docs.google.com/forms/d/e/123/viewform')).toBeNull();
    expect(sanitizeGoogleFormUrl('javascript:alert(1)')).toBeNull();
    expect(sanitizeGoogleFormUrl('data:text/html,<script>alert(1)</script>')).toBeNull();
    expect(sanitizeGoogleFormUrl('https://evil.com/forms/d/e/123/viewform')).toBeNull();
    expect(sanitizeGoogleFormUrl('https://forms.gle/short123')).toBeNull();
    expect(sanitizeGoogleFormUrl('https://docs.google.com/spreadsheets/d/123/edit')).toBeNull();
    expect(sanitizeGoogleFormUrl('https://user:pass@docs.google.com/forms/d/e/123/viewform')).toBeNull();
    expect(sanitizeGoogleFormUrl('https://docs.google.com:8443/forms/d/e/123/viewform')).toBeNull();
    expect(sanitizeGoogleFormUrl('not-a-valid-url')).toBeNull();
  });

  it('normalizes valid Google Form URLs with embedded=true without duplication', () => {
    expect(
      toGoogleFormEmbedUrl('https://docs.google.com/forms/d/e/1FAIpQLScDemo/viewform')
    ).toBe('https://docs.google.com/forms/d/e/1FAIpQLScDemo/viewform?embedded=true');

    expect(
      toGoogleFormEmbedUrl('https://docs.google.com/forms/d/e/1FAIpQLScDemo/viewform?embedded=true&usp=sf_link')
    ).toBe('https://docs.google.com/forms/d/e/1FAIpQLScDemo/viewform?embedded=true&usp=sf_link');

    expect(toGoogleFormEmbedUrl('https://evil.com/forms/1')).toBe('');
  });

  it('forces isActive=false in normalizeWebinarConfig when formUrl is invalid or empty', () => {
    const invalid = normalizeWebinarConfig({
      isActive: true,
      formUrl: 'https://evil.com/phish',
    });
    expect(invalid.isActive).toBe(false);
    expect(invalid.formUrl).toBe('');
  });
});

describe('Webinar API Security & Persistence (/api/admin/webinar & /api/webinar)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockBatchCommit.mockResolvedValue(undefined);
  });

  it('blocks unauthenticated POST /api/admin/webinar at middleware and route with 401 and noindex', async () => {
    const mwRes = middleware(
      new NextRequest('https://eihouseindia.in/api/admin/webinar', { method: 'POST' })
    );
    expect(mwRes.status).toBe(401);
    expect(mwRes.headers.get('X-Robots-Tag')).toBe('noindex, nofollow');

    const req = new Request('http://localhost:3000/api/admin/webinar', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        isActive: true,
        formUrl: 'https://docs.google.com/forms/d/e/1FAIpQLScDemo/viewform',
      }),
    });
    const res = await postAdminWebinar(req);
    expect(res.status).toBe(401);
    expect(res.headers.get('X-Robots-Tag')).toBe('noindex, nofollow');
  });

  it('rejects internal-secret-only bypass without a verified ADMIN Bearer token (401)', async () => {
    const req = new Request('http://localhost:3000/api/admin/webinar', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-internal-test-secret': 'eihouse-internal-dev-key',
      },
      body: JSON.stringify({
        isActive: true,
        formUrl: 'https://docs.google.com/forms/d/e/1FAIpQLScDemo/viewform',
      }),
    });
    const res = await postAdminWebinar(req);
    expect(res.status).toBe(401);
  });

  it('rejects non-ADMIN (USER and EDITOR) tokens with 403 Forbidden', async () => {
    mockVerifyIdToken.mockResolvedValueOnce({ uid: 'user_1', email: 'student@example.com', email_verified: true });
    mockGetDoc.mockResolvedValueOnce({ exists: true, data: () => ({ role: 'USER', phoneNormalized: '9876543210' }) });

    const userRes = await postAdminWebinar(
      new Request('http://localhost:3000/api/admin/webinar', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer valid-user-token',
        },
        body: JSON.stringify({
          isActive: true,
          formUrl: 'https://docs.google.com/forms/d/e/1FAIpQLScDemo/viewform',
        }),
      })
    );
    expect(userRes.status).toBe(403);

    mockVerifyIdToken.mockResolvedValueOnce({ uid: 'editor_1', email: 'editor@example.com', email_verified: true });
    mockGetDoc.mockResolvedValueOnce({ exists: true, data: () => ({ role: 'EDITOR', phoneNormalized: '9876543210' }) });

    const editorRes = await postAdminWebinar(
      new Request('http://localhost:3000/api/admin/webinar', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer valid-editor-token',
        },
        body: JSON.stringify({
          isActive: true,
          formUrl: 'https://docs.google.com/forms/d/e/1FAIpQLScDemo/viewform',
        }),
      })
    );
    expect(editorRes.status).toBe(403);
  });

  it('rejects invalid non-docs.google.com URLs from ADMIN with 400 Bad Request', async () => {
    mockVerifyIdToken.mockResolvedValueOnce({ uid: 'admin_1', email: 'admin@eihouseindia.in', email_verified: true });
    mockGetDoc.mockResolvedValueOnce({ exists: true, data: () => ({ role: 'ADMIN', phoneNormalized: '9876543210' }) });

    const res = await postAdminWebinar(
      new Request('http://localhost:3000/api/admin/webinar', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer valid-admin-token',
        },
        body: JSON.stringify({
          isActive: true,
          formUrl: 'https://evil.example.com/forms/123',
        }),
      })
    );
    expect(res.status).toBe(400);
    expect(mockBatchCommit).not.toHaveBeenCalled();
  });

  it('allows verified ADMIN to save and clear webinar form config', async () => {
    mockVerifyIdToken.mockResolvedValueOnce({ uid: 'admin_1', email: 'admin@eihouseindia.in', email_verified: true });
    mockGetDoc.mockResolvedValueOnce({ exists: true, data: () => ({ role: 'ADMIN', phoneNormalized: '9876543210' }) });

    const saveRes = await postAdminWebinar(
      new Request('http://localhost:3000/api/admin/webinar', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer valid-admin-token',
        },
        body: JSON.stringify({
          action: 'save',
          isActive: true,
          formUrl: 'https://docs.google.com/forms/d/e/1FAIpQLScDemo/viewform',
          title: 'Live Virtual Lab Webinar',
          dateBadge: 'Saturday · 5:00 PM IST',
          description: 'Hands-on circuit simulation & PCB walkthrough.',
        }),
      })
    );

    expect(saveRes.status).toBe(200);
    const saveData = await saveRes.json();
    expect(saveData.ok).toBe(true);
    expect(saveData.config.isActive).toBe(true);
    expect(saveData.config.formUrl).toBe(
      'https://docs.google.com/forms/d/e/1FAIpQLScDemo/viewform'
    );
    expect(mockBatchCommit).toHaveBeenCalledTimes(1);

    mockVerifyIdToken.mockResolvedValueOnce({ uid: 'admin_1', email: 'admin@eihouseindia.in', email_verified: true });
    mockGetDoc.mockResolvedValueOnce({ exists: true, data: () => ({ role: 'ADMIN', phoneNormalized: '9876543210' }) });

    const clearRes = await postAdminWebinar(
      new Request('http://localhost:3000/api/admin/webinar', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer valid-admin-token',
        },
        body: JSON.stringify({ action: 'clear' }),
      })
    );

    expect(clearRes.status).toBe(200);
    const clearData = await clearRes.json();
    expect(clearData.config.isActive).toBe(false);
    expect(clearData.config.formUrl).toBe('');
  });

  it('serves sanitized public config on GET /api/webinar with no PII', async () => {
    mockGetDoc.mockResolvedValueOnce({
      exists: true,
      data: () => ({
        isActive: true,
        formUrl: 'https://docs.google.com/forms/d/e/1FAIpQLScDemo/viewform',
        title: 'Embedded Lab Live',
        dateBadge: 'Dec 12 · 5 PM IST',
        description: 'Live circuit simulation Q&A',
        updatedBy: 'secret_admin_uid',
      }),
    });

    const res = await getPublicWebinar();
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.config.isActive).toBe(true);
    expect(json.config.formUrl).toBe('https://docs.google.com/forms/d/e/1FAIpQLScDemo/viewform');
    expect(json.config.updatedBy).toBeUndefined();
  });
});

describe('WebinarFormSection Component', () => {
  it('returns null when hidden or formUrl is invalid', () => {
    const { container: hidden } = render(
      <WebinarFormSection
        initialConfig={{
          ...DEFAULT_WEBINAR_CONFIG,
          isActive: false,
          formUrl: 'https://docs.google.com/forms/d/e/1FAIpQLScDemo/viewform',
        }}
        syncOnMount={false}
      />
    );
    expect(hidden.firstChild).toBeNull();

    const { container: badUrl } = render(
      <WebinarFormSection
        initialConfig={{
          ...DEFAULT_WEBINAR_CONFIG,
          isActive: true,
          formUrl: 'https://evil.com/forms/1',
        }}
        syncOnMount={false}
      />
    );
    expect(badUrl.firstChild).toBeNull();
  });

  it('renders thin strip on /learn and prominent hero-card on /community without iframes', () => {
    const { container: stripContainer } = render(
      <WebinarFormSection
        initialConfig={{
          isActive: true,
          formUrl: 'https://docs.google.com/forms/d/e/1FAIpQLScDemo/viewform',
          title: 'EI House Live Webinar',
          dateBadge: 'Sat · 5:00 PM IST',
          description: 'Register for free virtual lab workshop.',
        }}
        variant="strip"
        syncOnMount={false}
      />
    );

    expect(stripContainer.querySelector('iframe')).toBeNull();
    expect(screen.getByRole('heading', { name: 'EI House Live Webinar' })).toBeInTheDocument();
    expect(screen.getByText('Sat · 5:00 PM IST')).toBeInTheDocument();
    expect(screen.getByLabelText('Copy registration link')).toBeInTheDocument();

    const stripLink = screen.getByRole('link', { name: /Register Now/i });
    expect(stripLink).toHaveAttribute(
      'href',
      'https://docs.google.com/forms/d/e/1FAIpQLScDemo/viewform'
    );
    expect(stripLink).toHaveAttribute('target', '_blank');
    expect(stripLink).toHaveAttribute('rel', 'noopener noreferrer');

    const { container: highlightContainer } = render(
      <WebinarFormSection
        initialConfig={{
          isActive: true,
          formUrl: 'https://docs.google.com/forms/d/e/1FAIpQLScDemo/viewform',
          title: 'Community Highlight Webinar',
          dateBadge: 'Sun · 6:00 PM IST',
          description: 'Live Q&A & circuit teardown.',
        }}
        variant="hero-card"
        syncOnMount={false}
      />
    );

    expect(highlightContainer.querySelector('iframe')).toBeNull();
    expect(screen.getByRole('heading', { name: 'Community Highlight Webinar' })).toBeInTheDocument();
    expect(screen.getByText('Sun · 6:00 PM IST')).toBeInTheDocument();
    expect(screen.getByText('Free Registration')).toBeInTheDocument();
    const cardLink = screen.getByRole('link', { name: /Register on Google Form/i });
    expect(cardLink).toHaveAttribute(
      'href',
      'https://docs.google.com/forms/d/e/1FAIpQLScDemo/viewform'
    );
    expect(cardLink).toHaveAttribute('target', '_blank');
    expect(cardLink).toHaveAttribute('rel', 'noopener noreferrer');
  });
});

describe('Engineering Symposium Catalog, API & Interactive Hub', () => {
  it('generates valid RFC-5545 .ics and Google Calendar URLs for flagship PCB webinar', () => {
    const flagship = DEFAULT_SYMPOSIUM_EVENTS[0];
    expect(flagship.title).toContain('Live PCB Design & Simulation');
    expect(flagship.featured).toBe(true);

    const ics = buildIcsContent(flagship);
    expect(ics).toContain('BEGIN:VCALENDAR');
    expect(ics).toContain('BEGIN:VEVENT');
    expect(ics).toContain('SUMMARY:Live PCB Design & Simulation');
    expect(ics).toContain('END:VCALENDAR');

    const gcalUrl = buildGoogleCalendarUrl(flagship);
    expect(gcalUrl).toContain('https://calendar.google.com/calendar/render?');
    expect(gcalUrl).toContain('action=TEMPLATE');
  });

  it('serves GET /api/webinars with Edge cache headers and blocks unauthenticated POST', async () => {
    mockAdminDb.collection.mockImplementationOnce(() => ({
      get: vi.fn().mockResolvedValue({ docs: [] }),
    }) as never);

    const getRes = await getPublicWebinars(new Request('https://eihouseindia.in/api/webinars'));
    expect(getRes.status).toBe(200);
    expect(getRes.headers.get('Cache-Control')).toContain('s-maxage=120');
    const getData = await getRes.json();
    expect(getData.ok).toBe(true);
    expect(getData.events.length).toBeGreaterThanOrEqual(4);
    expect(getData.flagship.featured).toBe(true);

    const postUnauth = await postAdminWebinars(
      new Request('https://eihouseindia.in/api/webinars', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'upsert', title: 'Unauthorized Workshop' }),
      })
    );
    expect(postUnauth.status).toBe(401);
  });

  it('rejects malformed email on POST /api/webinars/register with 400', async () => {
    const res = await postWebinarRegister(
      new Request('https://eihouseindia.in/api/webinars/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '198.51.100.77' },
        body: JSON.stringify({
          webinarId: DEFAULT_SYMPOSIUM_EVENTS[0].id,
          name: 'Test Engineer',
          email: 'not-an-email',
          organization: 'IIT Delhi',
        }),
      })
    );
    expect(res.status).toBe(400);
  });

  it('renders WebinarSymposiumHub flagship countdown stage, calendar links, and track tabs', () => {
    const flagship = DEFAULT_SYMPOSIUM_EVENTS[0];
    render(
      <WebinarSymposiumHub
        initialEvents={DEFAULT_SYMPOSIUM_EVENTS}
        initialFlagship={flagship}
      />
    );

    expect(
      screen.getByRole('heading', { level: 1, name: flagship.title })
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Google Calendar/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Cohort Courses & Bootcamps/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Innovation & R&D Colloquiums/i })).toBeInTheDocument();
  });
});
