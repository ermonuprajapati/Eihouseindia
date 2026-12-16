import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import {
  buildAuthHref,
  isAuthRoutePath,
  sanitizeRedirectPath,
  sanitizeReturnUrl,
} from '@/lib/redirect';

const mockPush = vi.fn();
const mockRefresh = vi.fn();
let mockPathname = '/products';

vi.mock('next/navigation', () => ({
  usePathname: () => mockPathname,
  useRouter: () => ({
    push: mockPush,
    replace: vi.fn(),
    refresh: mockRefresh,
  }),
}));

vi.mock('next/image', () => ({
  default: (props: React.ImgHTMLAttributes<HTMLImageElement>) => {
    const { alt, src, className } = props;
    // eslint-disable-next-line @next/next/no-img-element
    return <img alt={alt || ''} src={typeof src === 'string' ? src : ''} className={className} />;
  },
}));

vi.mock('next/link', () => ({
  default: ({
    href,
    children,
    onClick,
    ...rest
  }: {
    href: string;
    children: React.ReactNode;
    onClick?: React.MouseEventHandler<HTMLAnchorElement>;
  }) => (
    <a href={href} onClick={onClick} {...rest}>
      {children}
    </a>
  ),
}));

const mockAuthState: {
  firebaseUser: { uid: string; email?: string; displayName?: string } | null;
  profile: { username: string; displayName: string } | null;
  loading: boolean;
  isEditor: boolean;
  loginWithEmail: ReturnType<typeof vi.fn>;
  registerWithEmail: ReturnType<typeof vi.fn>;
  loginWithGoogle: ReturnType<typeof vi.fn>;
  logout: ReturnType<typeof vi.fn>;
} = {
  firebaseUser: null,
  profile: null,
  loading: false,
  isEditor: false,
  loginWithEmail: vi.fn().mockResolvedValue(undefined),
  registerWithEmail: vi.fn().mockResolvedValue(undefined),
  loginWithGoogle: vi.fn().mockResolvedValue('signed_in'),
  logout: vi.fn().mockResolvedValue(undefined),
};

vi.mock('@/modules/auth/auth-context', async () => {
  const actual = await vi.importActual<typeof import('@/modules/auth/auth-context')>(
    '@/modules/auth/auth-context'
  );
  return {
    ...actual,
    useAuth: () => mockAuthState,
    useOptionalAuth: () => mockAuthState,
  };
});

vi.mock('@/components/engineering-lab/EngineeringLabApp', () => ({
  EngineeringLabApp: () => (
    <div data-testid="mock-engineering-lab-app">Public Engineering Lab Workspace</div>
  ),
}));

import { SiteHeader } from '@/components/layout/SiteHeader';
import { EngineeringLabClientWrapper } from '@/components/engineering-lab/EngineeringLabClientWrapper';
import { LabAuthModal } from '@/components/engineering-lab/Shared/LabAuthModal';
import { LabHeader } from '@/components/engineering-lab/Header/LabHeader';
import { useLabAuthGuard } from '@/hooks/useLabAuthGuard';
import {
  captureReturnUrl,
  clearStoredRedirectTarget,
  getStoredRedirectTarget,
} from '@/modules/auth/auth-context';

function LabGuardHarness({ onExecuted }: { onExecuted: () => void }) {
  const {
    isAuthenticated,
    authModalOpen,
    pendingActionLabel,
    closeAuthModal,
    completeAuthModal,
    guardAction,
  } = useLabAuthGuard();

  return (
    <div>
      <span data-testid="lab-auth-state">{isAuthenticated ? 'signed-in' : 'guest'}</span>
      <button
        type="button"
        onClick={() => guardAction('place components in the workspace', onExecuted)}
      >
        Add Component
      </button>
      <LabAuthModal
        open={authModalOpen}
        onClose={closeAuthModal}
        onAuthSuccess={completeAuthModal}
        actionLabel={pendingActionLabel}
      />
    </div>
  );
}

describe('Part A & Part B — Public Engineering Lab Explore Mode & Return URL Redirects', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    sessionStorage.clear();
    mockPathname = '/products';
    mockAuthState.firebaseUser = null;
    mockAuthState.profile = null;
    mockAuthState.loading = false;
    window.history.replaceState({}, '', '/products');
  });

  afterEach(() => {
    sessionStorage.clear();
  });

  describe('1. Centralized sanitizeReturnUrl & buildAuthHref', () => {
    it('preserves valid relative paths with query strings and fragments', () => {
      expect(sanitizeReturnUrl('/engineering-lab?tab=3d-studio')).toBe(
        '/engineering-lab?tab=3d-studio'
      );
      expect(sanitizeReturnUrl('/webinar#register')).toBe('/webinar#register');
      expect(sanitizeReturnUrl('/blog/stm32-dma?ref=nav')).toBe('/blog/stm32-dma?ref=nav');
    });

    it('rejects external URLs, protocol-relative URLs, backslashes, and auth loop paths', () => {
      expect(sanitizeReturnUrl('https://evil.com/steal')).toBe('/');
      expect(sanitizeReturnUrl('//evil.com')).toBe('/');
      expect(sanitizeReturnUrl('/\\evil.com')).toBe('/');
      expect(sanitizeReturnUrl('javascript:alert(1)')).toBe('/');
      expect(sanitizeReturnUrl('/auth/login')).toBe('/');
      expect(sanitizeReturnUrl('/auth/register?redirect=/x')).toBe('/');
      expect(sanitizeReturnUrl('/auth/forgot-password')).toBe('/');
      expect(sanitizeReturnUrl('/login')).toBe('/');
      expect(sanitizeReturnUrl('/signup')).toBe('/');
      expect(sanitizeRedirectPath('/auth/login', '/dashboard')).toBe('/dashboard');
      expect(isAuthRoutePath('/auth/login')).toBe(true);
      expect(isAuthRoutePath('/engineering-lab')).toBe(false);
    });

    it('builds safe auth hrefs with encoded return URLs and strips unsafe/auth loop targets', () => {
      expect(buildAuthHref('/auth/login', '/engineering-lab?tab=pcb-2d')).toBe(
        '/auth/login?redirect=%2Fengineering-lab%3Ftab%3Dpcb-2d'
      );
      expect(buildAuthHref('/auth/register', '/webinar')).toBe(
        '/auth/register?redirect=%2Fwebinar'
      );
      expect(buildAuthHref('/auth/login', '/auth/login')).toBe('/auth/login');
      expect(buildAuthHref('/auth/login', 'https://evil.com')).toBe('/auth/login');
    });
  });

  describe('2. SiteHeader Return URL Capture & Storage Fallback', () => {
    it('passes the current page path + query on desktop & mobile Sign In / Join links', () => {
      mockPathname = '/webinar';
      window.history.replaceState({}, '', '/webinar?track=embedded');

      render(<SiteHeader />);

      const signInLinks = screen.getAllByRole('link', { name: 'Sign In' });
      const joinLinks = screen.getAllByRole('link', { name: 'Join' });

      expect(signInLinks[0]).toHaveAttribute(
        'href',
        '/auth/login?redirect=%2Fwebinar%3Ftrack%3Dembedded'
      );
      expect(joinLinks[0]).toHaveAttribute(
        'href',
        '/auth/register?redirect=%2Fwebinar%3Ftrack%3Dembedded'
      );

      fireEvent.click(signInLinks[0]);
      expect(sessionStorage.getItem('eihouse_auth_redirect_target')).toBe(
        '/webinar?track=embedded'
      );
    });

    it('never appends an auth route as redirect when already on /auth/login', () => {
      mockPathname = '/auth/login';
      window.history.replaceState({}, '', '/auth/login');

      render(<SiteHeader />);

      const signInLinks = screen.getAllByRole('link', { name: 'Sign In' });
      expect(signInLinks[0]).toHaveAttribute('href', '/auth/login');
    });

    it('captures and restores safe return URLs via captureReturnUrl / getStoredRedirectTarget', () => {
      window.history.replaceState({}, '', '/blog/pcb-routing?page=2');
      expect(captureReturnUrl()).toBe('/blog/pcb-routing?page=2');

      window.history.replaceState({}, '', '/auth/login');
      expect(getStoredRedirectTarget('/dashboard')).toBe('/blog/pcb-routing?page=2');

      clearStoredRedirectTarget();
      expect(getStoredRedirectTarget('/dashboard')).toBe('/dashboard');
    });
  });

  describe('3. Virtual Engineering Lab Public Explore Mode & Action-Gated Auth Modal', () => {
    it('mounts EngineeringLabApp directly for unauthenticated visitors without an entry login wall', async () => {
      mockAuthState.firebaseUser = null;

      render(<EngineeringLabClientWrapper />);

      await waitFor(() => {
        expect(screen.getByTestId('mock-engineering-lab-app')).toBeInTheDocument();
      });
      expect(screen.queryByText('Authentication Required')).not.toBeInTheDocument();
    });

    it('opens in-place LabAuthModal on gated guest action, signs in without leaving Lab, and replays action', async () => {
      const onExecuted = vi.fn();
      const { rerender } = render(<LabGuardHarness onExecuted={onExecuted} />);

      expect(screen.getByTestId('lab-auth-state')).toHaveTextContent('guest');

      // Attempt a gated mutation as guest
      fireEvent.click(screen.getByRole('button', { name: 'Add Component' }));

      expect(onExecuted).not.toHaveBeenCalled();
      expect(
        screen.getByText('Sign in to place components in the workspace')
      ).toBeInTheDocument();

      // Submit in-place login inside LabAuthModal
      fireEvent.change(screen.getByLabelText('Mobile Number or Email'), {
        target: { value: 'engineer@eihouseindia.in' },
      });
      fireEvent.change(screen.getByLabelText('Password'), {
        target: { value: 'test-password-123' },
      });
      fireEvent.submit(
        screen.getByRole('button', { name: 'Sign In & Continue in Lab' }).closest('form')!
      );

      await waitFor(() => {
        expect(mockAuthState.loginWithEmail).toHaveBeenCalledWith(
          'engineer@eihouseindia.in',
          'test-password-123'
        );
      });
      expect(mockPush).not.toHaveBeenCalled();

      // Simulate Firebase auth state becoming signed-in
      mockAuthState.firebaseUser = { uid: 'lab_user_1', email: 'engineer@eihouseindia.in' };
      rerender(<LabGuardHarness onExecuted={onExecuted} />);

      await waitFor(() => {
        expect(onExecuted).toHaveBeenCalledTimes(1);
      });
      expect(
        screen.queryByText('Sign in to place components in the workspace')
      ).not.toBeInTheDocument();
    });

    it('executes gated actions immediately when already authenticated', () => {
      mockAuthState.firebaseUser = { uid: 'lab_user_1', email: 'engineer@eihouseindia.in' };
      const onExecuted = vi.fn();

      render(<LabGuardHarness onExecuted={onExecuted} />);
      fireEvent.click(screen.getByRole('button', { name: 'Add Component' }));

      expect(onExecuted).toHaveBeenCalledTimes(1);
      expect(
        screen.queryByText('Sign in to place components in the workspace')
      ).not.toBeInTheDocument();
    });

    it('displays Guest Preview Mode indicator and Sign In to Save & Edit trigger in LabHeader when unauthenticated', () => {
      const onRequireAuth = vi.fn();
      render(
        <LabHeader
          projectTitle="NE555 Astable"
          onTitleChange={vi.fn()}
          activeMode="schematic"
          onModeChange={vi.fn()}
          isSimulating={true}
          onToggleSimulation={vi.fn()}
          onResetSimulation={vi.fn()}
          onNewProject={vi.fn()}
          onSaveProject={vi.fn()}
          onLoadProject={vi.fn()}
          onExportProject={vi.fn()}
          onOpenExperiments={vi.fn()}
          hasUnsavedChanges={false}
          canUndo={false}
          canRedo={false}
          onUndo={vi.fn()}
          onRedo={vi.fn()}
          isAuthenticated={false}
          onRequireAuth={onRequireAuth}
        />
      );

      expect(screen.getByText('Guest Preview Mode')).toBeInTheDocument();
      fireEvent.click(screen.getByRole('button', { name: /Sign In to Save & Edit/i }));
      expect(onRequireAuth).toHaveBeenCalledWith('edit, wire, and save circuits');
    });
  });
});
