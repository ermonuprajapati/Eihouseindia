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

vi.mock('@/modules/auth/auth-context', () => ({
  useAuth: () => mockUseAuth(),
}));

vi.mock('sonner', () => ({
  toast: {
    error: vi.fn(),
    success: vi.fn(),
    info: vi.fn(),
  },
}));

import AdminCredentialsPage from '@/app/admin/credentials/page';
import LoginPage from '@/app/auth/login/page';
import { sanitizeRedirectPath } from '@/lib/redirect';

describe('Admin Credential Auth & Safe Login Redirect Flow', () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    vi.clearAllMocks();
    window.history.replaceState({}, '', '/admin/credentials');
    globalThis.fetch = vi.fn();
    mockLoginWithEmail.mockResolvedValue(undefined);
    mockLoginWithGoogle.mockResolvedValue(undefined);
  });

  afterEach(() => {
    cleanup();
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

  it('preserves default /dashboard redirect when /auth/login has no redirect query param', async () => {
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
      expect(mockPush).toHaveBeenCalledWith('/dashboard');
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
    'rejects unsafe open redirect %s on /auth/login and falls back to /dashboard',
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
        expect(mockReplace).toHaveBeenCalledWith('/dashboard');
      });

      const registerLink = screen.getByRole('link', { name: 'Create an account' });
      expect(registerLink).toHaveAttribute('href', '/auth/register');
      expect(sanitizeRedirectPath(unsafeTarget, '/dashboard')).toBe('/dashboard');
    }
  );
});
