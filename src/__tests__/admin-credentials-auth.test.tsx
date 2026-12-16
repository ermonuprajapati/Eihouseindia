import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';

const mockReplace = vi.fn();
const mockPush = vi.fn();
const mockUseAuth = vi.fn();
const mockLoginWithEmail = vi.fn();
const mockLoginWithGoogle = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    replace: mockReplace,
    push: mockPush,
  }),
  useSearchParams: () =>
    new URLSearchParams(typeof window !== 'undefined' ? window.location.search : ''),
}));

vi.mock('next/link', () => ({
  default: ({
    href,
    children,
    ...rest
  }: {
    href: string;
    children: React.ReactNode;
    [key: string]: unknown;
  }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

vi.mock('next/image', () => ({
  default: ({ alt = '', src = '', ...rest }: { alt?: string; src?: string; [key: string]: unknown }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img alt={alt} src={typeof src === 'string' ? src : ''} {...rest} />
  ),
}));

vi.mock('@/components/layout/SiteHeader', () => ({
  SiteHeader: () => <header data-testid="site-header" />,
}));

vi.mock('@/components/layout/SiteFooter', () => ({
  SiteFooter: () => <footer data-testid="site-footer" />,
}));

vi.mock('@/modules/auth/auth-context', async () => {
  const actual = await vi.importActual<typeof import('@/modules/auth/auth-context')>(
    '@/modules/auth/auth-context'
  );
  return {
    ...actual,
    useAuth: () => mockUseAuth(),
  };
});

vi.mock('sonner', () => ({
  toast: {
    error: vi.fn(),
    success: vi.fn(),
    info: vi.fn(),
  },
}));

import AdminCredentialsPage from '@/app/admin/credentials/page';
import LoginPage from '@/app/auth/login/page';
import { clearStoredRedirectTarget, sanitizeRedirectPath } from '@/lib/redirect';

describe('Admin Credential Auth & Safe Login Redirect Flow', () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    vi.clearAllMocks();
    clearStoredRedirectTarget();
    window.history.replaceState({}, '', '/admin/credentials');
    globalThis.fetch = vi.fn();
    mockLoginWithEmail.mockResolvedValue(undefined);
    mockLoginWithGoogle.mockResolvedValue(undefined);
  });

  afterEach(() => {
    cleanup();
    clearStoredRedirectTarget();
    globalThis.fetch = originalFetch;
    window.history.replaceState({}, '', '/');
  });

  it('redirects unauthenticated /admin/credentials visitors to /auth/login preserving internal destination without exposing admin UI', async () => {
    mockUseAuth.mockReturnValue({
      firebaseUser: null,
      loading: false,
      isAdmin: false,
    });

    render(<AdminCredentialsPage />);

    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith(
        '/auth/login?redirect=%2Fadmin%2Fcredentials'
      );
    });
    expect(screen.getByText('Administrator Access Required')).toBeInTheDocument();
    expect(screen.queryByText('Universal Digital Credential Manager')).not.toBeInTheDocument();
    expect(screen.queryByText('Issue / Rotate Credential')).not.toBeInTheDocument();
    expect(globalThis.fetch).not.toHaveBeenCalled();
  });

  it('blocks authenticated non-admin users on /admin/credentials without redirecting or fetching admin data', async () => {
    mockUseAuth.mockReturnValue({
      firebaseUser: {
        uid: 'non-admin-uid',
        getIdToken: vi.fn().mockResolvedValue('user-token'),
      },
      loading: false,
      isAdmin: false,
    });

    render(<AdminCredentialsPage />);

    expect(screen.getByText('Administrator Access Required')).toBeInTheDocument();
    expect(screen.queryByText('Universal Digital Credential Manager')).not.toBeInTheDocument();
    expect(screen.queryByText('Issue / Rotate Credential')).not.toBeInTheDocument();
    expect(mockReplace).not.toHaveBeenCalled();
    expect(globalThis.fetch).not.toHaveBeenCalled();
  });

  it('loads admin credential workspace for authenticated ADMIN users', async () => {
    (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: async () => ({
        ok: true,
        systemStatus: 'DISABLED',
        approvedTemplateConfigured: true,
        totalScanned: 0,
        eligible: [],
        initialized: true,
        credentials: [],
      }),
    });

    mockUseAuth.mockReturnValue({
      firebaseUser: {
        uid: 'admin-uid',
        getIdToken: vi.fn().mockResolvedValue('admin-token'),
      },
      loading: false,
      isAdmin: true,
    });

    render(<AdminCredentialsPage />);

    await waitFor(() => {
      expect(screen.getByText('Universal Digital Credential Manager')).toBeInTheDocument();
    });
    expect(globalThis.fetch).toHaveBeenCalledWith(
      '/api/admin/credentials?view=all&limit=150',
      expect.objectContaining({
        headers: expect.objectContaining({
          Authorization: 'Bearer admin-token',
        }),
      })
    );
  });

  it('returns to /admin/credentials after successful login when safe internal redirect query exists', async () => {
    window.history.replaceState({}, '', '/auth/login?redirect=%2Fadmin%2Fcredentials');
    mockUseAuth.mockReturnValue({
      firebaseUser: null,
      loginWithEmail: mockLoginWithEmail,
      loginWithGoogle: mockLoginWithGoogle,
    });

    render(<LoginPage />);

    fireEvent.change(screen.getByLabelText('Mobile Number or Email'), {
      target: { value: 'admin@example.com' },
    });
    fireEvent.change(screen.getByLabelText('Password'), {
      target: { value: 'password-value-for-mock' },
    });
    fireEvent.submit(screen.getByRole('button', { name: 'Sign In' }).closest('form')!);

    await waitFor(() => {
      expect(mockLoginWithEmail).toHaveBeenCalledWith(
        'admin@example.com',
        'password-value-for-mock'
      );
      expect(mockPush).toHaveBeenCalledWith('/admin/credentials');
    });

    const registerLink = screen.getByRole('link', { name: 'Create an account' });
    expect(registerLink).toHaveAttribute('href', '/auth/register?redirect=%2Fadmin%2Fcredentials');
  });

  it('falls back to safe default / when /auth/login has no redirect query param', async () => {
    window.history.replaceState({}, '', '/auth/login');
    mockUseAuth.mockReturnValue({
      firebaseUser: null,
      loginWithEmail: mockLoginWithEmail,
      loginWithGoogle: mockLoginWithGoogle,
    });

    render(<LoginPage />);

    fireEvent.change(screen.getByLabelText('Mobile Number or Email'), {
      target: { value: 'user@example.com' },
    });
    fireEvent.change(screen.getByLabelText('Password'), {
      target: { value: 'password-value-for-mock' },
    });
    fireEvent.submit(screen.getByRole('button', { name: 'Sign In' }).closest('form')!);

    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith('/');
    });

    const registerLink = screen.getByRole('link', { name: 'Create an account' });
    expect(registerLink).toHaveAttribute('href', '/auth/register');
  });

  it.each([
    'https://evil.com/phish',
    'http://attacker.example/login',
    '//evil.com/credentials',
    '/\\evil.com',
    'javascript:alert(1)',
  ])(
    'rejects unsafe open redirect %s on /auth/login and falls back to /',
    async (unsafeTarget) => {
      window.history.replaceState(
        {},
        '',
        `/auth/login?redirect=${encodeURIComponent(unsafeTarget)}`
      );
      mockUseAuth.mockReturnValue({
        firebaseUser: { uid: 'signed-in-uid' },
        loginWithEmail: mockLoginWithEmail,
        loginWithGoogle: mockLoginWithGoogle,
      });

      render(<LoginPage />);

      await waitFor(() => {
        expect(mockReplace).toHaveBeenCalledWith('/');
      });

      const registerLink = screen.getByRole('link', { name: 'Create an account' });
      expect(registerLink).toHaveAttribute('href', '/auth/register');
      expect(sanitizeRedirectPath(unsafeTarget, '/')).toBe('/');
    }
  );

  it('supports accessible tab navigation, search/status filtering, and registry pagination on /admin/credentials', async () => {
    const mockCredentials = Array.from({ length: 23 }, (_, idx) => {
      const n = String(idx + 1).padStart(2, '0');
      return {
        certificateId: `EIH-CRED-2026-PG00${n}`,
        category: 'COURSE',
        credentialTitle: idx === 21 ? 'Special Robotics Capstone' : `Embedded Course Batch ${n}`,
        participantName: `Learner ${n}`,
        issueDate: '2026-12-15',
        status: idx === 22 ? 'REVOKED' : 'VALID',
        deliveryState: 'SENT',
        issuerName: 'Engineering Innovation House (EI House)',
        createdAt: '2026-12-15T10:00:00.000Z',
        updatedAt: '2026-12-15T10:00:00.000Z',
        revokedAt: idx === 22 ? '2026-12-15T11:00:00.000Z' : '',
      };
    });

    (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: async () => ({
        ok: true,
        systemStatus: 'DISABLED',
        approvedTemplateConfigured: true,
        totalScanned: 0,
        eligible: [],
        initialized: true,
        credentials: mockCredentials,
      }),
    });

    mockUseAuth.mockReturnValue({
      firebaseUser: {
        uid: 'admin-uid',
        getIdToken: vi.fn().mockResolvedValue('admin-token'),
      },
      loading: false,
      isAdmin: true,
    });

    render(<AdminCredentialsPage />);

    await waitFor(() => {
      expect(screen.getByRole('tab', { name: /Registry & Recovery \(23\)/i })).toBeInTheDocument();
    });

    const registryTab = screen.getByRole('tab', { name: /Registry & Recovery \(23\)/i });
    fireEvent.click(registryTab);
    expect(registryTab).toHaveAttribute('aria-selected', 'true');

    // Page 1 shows first 20 credentials
    expect(screen.getByText('EIH-CRED-2026-PG0001')).toBeInTheDocument();
    expect(screen.getByText('EIH-CRED-2026-PG0020')).toBeInTheDocument();
    expect(screen.queryByText('EIH-CRED-2026-PG0021')).not.toBeInTheDocument();
    expect(screen.getByText(/Page 1 of 2/i)).toBeInTheDocument();

    // Navigate to Page 2
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(screen.getByText('EIH-CRED-2026-PG0021')).toBeInTheDocument();
    expect(screen.getByText('EIH-CRED-2026-PG0023')).toBeInTheDocument();
    expect(screen.queryByText('EIH-CRED-2026-PG0001')).not.toBeInTheDocument();

    // Accessible labeled inputs + status filter & search reset pagination cleanly
    expect(
      screen.getByLabelText('Credential ID for direct recovery or revocation')
    ).toBeInTheDocument();
    const searchInput = screen.getByLabelText(
      'Search credentials by ID, recipient name, title, or category'
    );
    fireEvent.change(searchInput, { target: { value: 'Robotics Capstone' } });
    expect(screen.getByText('EIH-CRED-2026-PG0022')).toBeInTheDocument();
    expect(screen.queryByText('EIH-CRED-2026-PG0021')).not.toBeInTheDocument();

    fireEvent.change(searchInput, { target: { value: '' } });
    fireEvent.change(screen.getByLabelText('Filter credential status'), {
      target: { value: 'REVOKED' },
    });
    expect(screen.getByText('EIH-CRED-2026-PG0023')).toBeInTheDocument();
    expect(screen.queryByText('EIH-CRED-2026-PG0001')).not.toBeInTheDocument();
  });

  it('does not navigate prematurely when Google login switches to redirect mode', async () => {
    window.history.replaceState({}, '', '/auth/login?redirect=%2Fadmin%2Fcredentials');
    mockLoginWithGoogle.mockResolvedValue('redirecting');
    mockUseAuth.mockReturnValue({
      firebaseUser: null,
      loginWithEmail: mockLoginWithEmail,
      loginWithGoogle: mockLoginWithGoogle,
    });

    render(<LoginPage />);
    fireEvent.click(screen.getByRole('button', { name: /Continue with Google/i }));

    await waitFor(() => {
      expect(mockLoginWithGoogle).toHaveBeenCalledWith({ mode: 'popup' });
    });
    expect(mockPush).not.toHaveBeenCalled();
  });

  it('surfaces Google popup errors with an explicit redirect fallback trigger', async () => {
    window.history.replaceState({}, '', '/auth/login?redirect=%2Fadmin%2Fcredentials');
    mockLoginWithGoogle
      .mockRejectedValueOnce({ code: 'auth/popup-closed-by-user' })
      .mockResolvedValueOnce('redirecting');
    mockUseAuth.mockReturnValue({
      firebaseUser: null,
      loginWithEmail: mockLoginWithEmail,
      loginWithGoogle: mockLoginWithGoogle,
    });

    render(<LoginPage />);
    fireEvent.click(screen.getByRole('button', { name: /Continue with Google/i }));

    const fallbackBtn = await screen.findByRole('button', {
      name: /Try Google Sign-In via full-page redirect instead/i,
    });
    expect(screen.getByRole('alert')).toHaveTextContent(
      /Google sign-in popup was closed before completion/i
    );

    fireEvent.click(fallbackBtn);
    await waitFor(() => {
      expect(mockLoginWithGoogle).toHaveBeenLastCalledWith({ mode: 'redirect' });
    });
  });

  it('surfaces stored redirectError from OAuth redirect return and preserves stored admin redirect target', async () => {
    window.sessionStorage.setItem('eihouse_auth_redirect_target', '/admin/credentials');
    window.history.replaceState({}, '', '/auth/login');
    const mockClearRedirectError = vi.fn();
    mockUseAuth.mockReturnValue({
      firebaseUser: null,
      redirectError: 'Google redirect error test',
      clearRedirectError: mockClearRedirectError,
      loginWithEmail: mockLoginWithEmail,
      loginWithGoogle: mockLoginWithGoogle,
    });

    render(<LoginPage />);

    expect(await screen.findByRole('alert')).toHaveTextContent('Google redirect error test');
    expect(mockClearRedirectError).toHaveBeenCalled();
    expect(screen.getByRole('link', { name: 'Create an account' })).toHaveAttribute(
      'href',
      '/auth/register?redirect=%2Fadmin%2Fcredentials'
    );
    window.sessionStorage.clear();
  });

  it('renders Enterprise KPI summary, fail-closed technical details, candidate filtering, and 8 registry columns', async () => {
    (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: async () => ({
        ok: true,
        systemStatus: 'DISABLED',
        approvedTemplateConfigured: true,
        totalScanned: 2,
        eligibleCode: 'ELIGIBILITY_SCHEMA_NOT_VERIFIED',
        eligibleError: 'Legacy schema audit pending.',
        eligible: [
          {
            sourceRowNumber: 2,
            registrationId: 'REG-01',
            participantName: 'Aarav Sharma',
            email: 'aarav@example.com',
            webinarName: 'Embedded Firmware Bootcamp',
            category: 'WEBINAR',
            attendancePercentage: 92,
            verifiedBy: 'Monu',
            deliveryState: 'PENDING',
            adminDecision: 'APPROVED',
            sourceKeyHash: 'hash-1',
          },
          {
            sourceRowNumber: 3,
            registrationId: 'REG-02',
            participantName: 'Neha Verma',
            email: 'neha@example.com',
            webinarName: 'PCB Architecture Lab',
            category: 'WEBINAR',
            attendancePercentage: 85,
            verifiedBy: 'Monu',
            deliveryState: 'REJECTED',
            adminDecision: 'REJECTED',
            adminDecisionReason: 'Hold until review',
            sourceKeyHash: 'hash-2',
          },
        ],
        initialized: true,
        credentials: [
          {
            certificateId: 'EIH-CRED-2026-PG0099',
            category: 'COURSE',
            credentialTitle: 'Enterprise PCB Mastery',
            participantName: 'Rohan Mehta',
            issueDate: '2026-12-15',
            status: 'VALID',
            deliveryState: 'SENT',
            issuerName: 'Engineering Innovation House (EI House)',
            createdAt: '2026-12-15T10:00:00.000Z',
            updatedAt: '2026-12-15T10:00:00.000Z',
            revokedAt: '',
          },
        ],
      }),
    });

    mockUseAuth.mockReturnValue({
      firebaseUser: {
        uid: 'admin-uid',
        getIdToken: vi.fn().mockResolvedValue('admin-token'),
      },
      loading: false,
      isAdmin: true,
    });

    render(<AdminCredentialsPage />);

    await waitFor(() => {
      expect(screen.getByText('Candidates Scanned')).toBeInTheDocument();
    });
    expect(screen.getByText('Eligible Queue')).toBeInTheDocument();
    expect(screen.getByText('Registry Records')).toBeInTheDocument();
    expect(screen.getByText('Delivery Health')).toBeInTheDocument();
    expect(
      screen.getByText(/Legacy Webinar Eligibility Failed Closed \(ELIGIBILITY_SCHEMA_NOT_VERIFIED\)/i)
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: /Registry & Recovery \(1\)/i }));
    for (const header of [
      'Credential ID',
      'Participant',
      'Program',
      'Issue Date',
      'Credential Status',
      'Verification Status',
      'Delivery Status',
      'Actions',
    ]) {
      expect(screen.getByRole('columnheader', { name: header })).toBeInTheDocument();
    }
    expect(screen.getByText('EIH-CRED-2026-PG0099')).toBeInTheDocument();
  });
});
