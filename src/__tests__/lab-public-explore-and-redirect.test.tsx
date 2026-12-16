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
const mockReplace = vi.fn();
const mockRefresh = vi.fn();
let mockPathname = '/products';

vi.mock('next/navigation', () => ({
  usePathname: () => mockPathname,
  useSearchParams: () =>
    new URLSearchParams(typeof window !== 'undefined' ? window.location.search : ''),
  useRouter: () => ({
    push: mockPush,
    replace: mockReplace,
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

vi.mock('@/modules/engineering-lab/studio-3d/Studio3DCanvas', () => ({
  Studio3DCanvas: () => <div data-testid="mock-studio-3d-canvas" />,
}));

import { SiteHeader } from '@/components/layout/SiteHeader';
import LoginPage from '@/app/auth/login/page';
import RegisterPage from '@/app/auth/register/page';
import { EngineeringLabClientWrapper } from '@/components/engineering-lab/EngineeringLabClientWrapper';
import { LabAuthModal } from '@/components/engineering-lab/Shared/LabAuthModal';
import { LabHeader } from '@/components/engineering-lab/Header/LabHeader';
import { FirmwareEditor } from '@/components/engineering-lab/Panels/FirmwareEditor';
import { SchematicEditorPanel } from '@/components/engineering-lab/Panels/SchematicEditorPanel';
import { SchematicCanvas } from '@/components/engineering-lab/Canvas/SchematicCanvas';
import { Virtual3dStudio } from '@/components/engineering-lab/Panels/Virtual3dStudio';
import { Pcb2dEditor } from '@/components/engineering-lab/Panels/Pcb2dEditor';
import { PropertiesInspector } from '@/components/engineering-lab/Panels/PropertiesInspector';
import { useLabAuthGuard } from '@/hooks/useLabAuthGuard';
import { TEMPLATE_555_ASTABLE } from '@/modules/engineering-lab/templates/starter-templates';
import {
  captureReturnUrl,
  clearStoredRedirectTarget,
  getStoredRedirectTarget,
  peekStoredRedirectTarget,
  recordNonAuthVisitedUrl,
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
    clearStoredRedirectTarget();
    mockPathname = '/products';
    mockAuthState.firebaseUser = null;
    mockAuthState.profile = null;
    mockAuthState.loading = false;
    window.history.replaceState({}, '', '/products');
  });

  afterEach(() => {
    sessionStorage.clear();
    clearStoredRedirectTarget();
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

    it('captures and restores safe return URLs via captureReturnUrl / getStoredRedirectTarget and defaults to /', () => {
      window.history.replaceState({}, '', '/blog/pcb-routing?page=2');
      expect(captureReturnUrl()).toBe('/blog/pcb-routing?page=2');

      window.history.replaceState({}, '', '/auth/login');
      expect(getStoredRedirectTarget()).toBe('/blog/pcb-routing?page=2');

      clearStoredRedirectTarget();
      expect(getStoredRedirectTarget()).toBe('/');
    });

    it('stores return URLs in dual sessionStorage + 15-min localStorage backup and reads non-destructively via peekStoredRedirectTarget', () => {
      window.history.replaceState({}, '', '/store?category=kits');
      expect(captureReturnUrl()).toBe('/store?category=kits');

      window.history.replaceState({}, '', '/auth/login');
      expect(peekStoredRedirectTarget()).toBe('/store?category=kits');
      // Non-destructive read must preserve stored route across repeated reads
      expect(peekStoredRedirectTarget()).toBe('/store?category=kits');
      if (typeof window.localStorage?.getItem === 'function') {
        const backupRaw = window.localStorage.getItem('eihouse_auth_redirect_backup');
        expect(backupRaw).toContain('/store?category=kits');
      }

      clearStoredRedirectTarget();
      expect(peekStoredRedirectTarget()).toBe('/');
    });

    it.each([
      '/store',
      '/store?category=kits',
    ])(
      'navigates from %s through SiteHeader -> Login (Email & Google + multi-render) and returns strictly to %s',
      async (storeRoute) => {
        const [pathOnly] = storeRoute.split('?');
        mockPathname = pathOnly;
        window.history.replaceState({}, '', storeRoute);

        const { unmount } = render(<SiteHeader />);
        const signInLink = screen.getAllByRole('link', { name: 'Sign In' })[0];
        expect(signInLink).toHaveAttribute(
          'href',
          `/auth/login?redirect=${encodeURIComponent(storeRoute)}`
        );
        fireEvent.mouseDown(signInLink);
        fireEvent.click(signInLink);
        unmount();

        // Simulate arriving on /auth/login?redirect=... with synchronous searchParams
        mockPathname = '/auth/login';
        window.history.replaceState({}, '', signInLink.getAttribute('href')!);
        const { rerender, unmount: unmountLogin } = render(<LoginPage />);

        expect(screen.getByRole('link', { name: 'Create an account' })).toHaveAttribute(
          'href',
          `/auth/register?redirect=${encodeURIComponent(storeRoute)}`
        );

        fireEvent.change(screen.getByLabelText('Mobile Number or Email'), {
          target: { value: 'storeuser@eihouseindia.in' },
        });
        fireEvent.change(screen.getByLabelText('Password'), {
          target: { value: 'password-1234' },
        });
        fireEvent.submit(screen.getByRole('button', { name: 'Sign In' }).closest('form')!);

        await waitFor(() => {
          expect(mockPush).toHaveBeenCalledWith(storeRoute);
        });

        // Simulate multi-render onAuthStateChanged update while component is unmounting
        mockAuthState.firebaseUser = { uid: 'store_u1', email: 'storeuser@eihouseindia.in' };
        rerender(<LoginPage />);
        await Promise.resolve();
        expect(mockReplace).not.toHaveBeenCalledWith('/');
        expect(mockReplace).not.toHaveBeenCalledWith('/dashboard');
        unmountLogin();

        // Also test Google login flow from the same route
        vi.clearAllMocks();
        mockAuthState.firebaseUser = null;
        window.history.replaceState({}, '', `/auth/login?redirect=${encodeURIComponent(storeRoute)}`);
        const googleRender = render(<LoginPage />);
        fireEvent.click(screen.getByRole('button', { name: /Continue with Google/i }));
        await waitFor(() => {
          expect(mockPush).toHaveBeenCalledWith(storeRoute);
        });
        mockAuthState.firebaseUser = { uid: 'store_u2', email: 'storeuser2@eihouseindia.in' };
        googleRender.rerender(<LoginPage />);
        await Promise.resolve();
        expect(mockReplace).not.toHaveBeenCalledWith('/');
        expect(mockReplace).not.toHaveBeenCalledWith('/dashboard');
      }
    );

    it.each([
      ['/store', ''],
      ['/learn', '?track=stm32'],
      ['/projects', '?category=iot'],
      ['/blog/test-post', '?ref=newsletter'],
      ['/webinar', '?cohort=winter'],
      ['/engineering-lab', '?tab=3d-studio'],
    ])(
      'preserves exact originating page %s%s across SiteHeader -> Login and resolves back without /dashboard fallback',
      (pagePath, queryStr) => {
        const expected = `${pagePath}${queryStr}`;
        mockPathname = pagePath;
        window.history.replaceState({}, '', expected);

        render(<SiteHeader />);
        const signInLink = screen.getAllByRole('link', { name: 'Sign In' })[0];
        expect(signInLink).toHaveAttribute(
          'href',
          `/auth/login?redirect=${encodeURIComponent(expected)}`
        );
        fireEvent.click(signInLink);

        // Simulate arriving on /auth/login?redirect=...
        window.history.replaceState({}, '', signInLink.getAttribute('href')!);
        expect(getStoredRedirectTarget()).toBe(expected);
        expect(getStoredRedirectTarget()).not.toBe('/dashboard');
      }
    );

    it.each([
      '/store',
      '/products?category=mcus',
      '/learn?module=rtos',
      '/projects',
      '/blog/stm32-dma',
      '/webinar',
      '/community',
      '/engineering-lab?tab=pcb-2d',
      '/tools?calc=ohms',
      '/contact?subject=Lab',
    ])(
      'restores tracked non-auth route %s even when /auth/login has no redirect param and prevents / or /dashboard race overwrite',
      async (originRoute) => {
        window.history.replaceState({}, '', originRoute);
        recordNonAuthVisitedUrl();

        // Simulate navigating to /auth/login directly without ?redirect=
        mockPathname = '/auth/login';
        window.history.replaceState({}, '', '/auth/login');
        expect(recordNonAuthVisitedUrl()).toBe('');
        expect(getStoredRedirectTarget()).toBe(originRoute);

        const { rerender } = render(<LoginPage />);

        fireEvent.change(screen.getByLabelText('Mobile Number or Email'), {
          target: { value: 'engineer@eihouseindia.in' },
        });
        fireEvent.change(screen.getByLabelText('Password'), {
          target: { value: 'password-1234' },
        });
        fireEvent.submit(screen.getByRole('button', { name: 'Sign In' }).closest('form')!);

        await waitFor(() => {
          expect(mockPush).toHaveBeenCalledWith(originRoute);
        });

        // Simulate AuthContext setting firebaseUser right after login resolves while component is still mounted
        mockAuthState.firebaseUser = { uid: 'u1', email: 'engineer@eihouseindia.in' };
        rerender(<LoginPage />);
        await Promise.resolve();

        expect(mockReplace).not.toHaveBeenCalledWith('/');
        expect(mockReplace).not.toHaveBeenCalledWith('/dashboard');
        expect(mockPush).not.toHaveBeenCalledWith('/');
        expect(mockPush).not.toHaveBeenCalledWith('/dashboard');
      }
    );

    it('restores originating page after RegisterPage signup without falling back to / or /dashboard', async () => {
      window.history.replaceState({}, '', '/tools?calc=divider');
      recordNonAuthVisitedUrl();

      mockPathname = '/auth/register';
      window.history.replaceState({}, '', '/auth/register');

      const { rerender } = render(<RegisterPage />);

      fireEvent.change(screen.getByLabelText('Mobile Number'), {
        target: { value: '9876543210' },
      });
      fireEvent.change(screen.getByLabelText('Email Address'), {
        target: { value: 'neweng@eihouseindia.in' },
      });
      fireEvent.change(screen.getByLabelText('Create Password'), {
        target: { value: 'password-1234' },
      });
      fireEvent.submit(screen.getByRole('button', { name: 'Create Account' }).closest('form')!);

      await waitFor(() => {
        expect(mockPush).toHaveBeenCalledWith('/tools?calc=divider');
      });

      mockAuthState.firebaseUser = { uid: 'u2', email: 'neweng@eihouseindia.in' };
      rerender(<RegisterPage />);
      await Promise.resolve();

      expect(mockReplace).not.toHaveBeenCalledWith('/');
      expect(mockReplace).not.toHaveBeenCalledWith('/dashboard');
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

    it('locks LabHeader project title input and gates rename clicks for guests', () => {
      const onTitleChange = vi.fn();
      const onRequireAuth = vi.fn();
      render(
        <LabHeader
          projectTitle="NE555 Astable"
          onTitleChange={onTitleChange}
          activeMode="schematic"
          onModeChange={vi.fn()}
          isSimulating={false}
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

      const titleInput = screen.getByDisplayValue('NE555 Astable') as HTMLInputElement;
      expect(titleInput.readOnly).toBe(true);

      fireEvent.click(titleInput);
      fireEvent.change(titleInput, { target: { value: 'Hacked Title' } });

      expect(onTitleChange).not.toHaveBeenCalled();
      expect(onRequireAuth).toHaveBeenCalledWith('rename this project');
    });

    it('locks FirmwareEditor editing/compile/serial actions for unauthenticated guests', () => {
      Element.prototype.scrollIntoView = vi.fn();
      const onUpdateFirmware = vi.fn();
      const onFlashFirmware = vi.fn();
      const onSendSerialCommand = vi.fn();
      const onRequireAuth = vi.fn();

      render(
        <FirmwareEditor
          firmware={TEMPLATE_555_ASTABLE.firmware}
          onUpdateFirmware={onUpdateFirmware}
          onFlashFirmware={onFlashFirmware}
          isFlashing={false}
          onSendSerialCommand={onSendSerialCommand}
          onClearSerial={vi.fn()}
          isAuthenticated={false}
          onRequireAuth={onRequireAuth}
        />
      );

      const editorTextarea = document.querySelector('textarea') as HTMLTextAreaElement;
      expect(editorTextarea).not.toBeNull();
      expect(editorTextarea.readOnly).toBe(true);
      fireEvent.click(editorTextarea);
      expect(onRequireAuth).toHaveBeenCalledWith('edit embedded firmware code');

      fireEvent.click(screen.getByRole('button', { name: /Verify/i }));
      expect(onRequireAuth).toHaveBeenCalledWith('compile firmware code');
      expect(onUpdateFirmware).not.toHaveBeenCalled();
      expect(onFlashFirmware).not.toHaveBeenCalled();

      const serialInput = screen.getByPlaceholderText('Send Serial command...');
      fireEvent.change(serialInput, { target: { value: 'STATUS' } });
      fireEvent.submit(serialInput.closest('form')!);
      expect(onRequireAuth).toHaveBeenCalledWith('send serial commands to the MCU');
      expect(onSendSerialCommand).not.toHaveBeenCalled();
    });

    it('prevents SchematicEditorPanel from persisting viewport or mutating on Auto-Tidy for guests', () => {
      const onUpdateComponents = vi.fn();
      const onUpdateWires = vi.fn();
      const onRequireAuth = vi.fn();
      sessionStorage.clear();

      render(
        <SchematicEditorPanel
          project={TEMPLATE_555_ASTABLE}
          components={TEMPLATE_555_ASTABLE.components}
          wires={TEMPLATE_555_ASTABLE.wires}
          selectedCompId={TEMPLATE_555_ASTABLE.components[0].id}
          onSelectComponent={vi.fn()}
          onUpdateComponentPosition={vi.fn()}
          onRotateComponent={vi.fn()}
          onDeleteComponent={vi.fn()}
          onAddWire={vi.fn()}
          onDeleteWire={vi.fn()}
          onUpdateComponents={onUpdateComponents}
          onUpdateWires={onUpdateWires}
          isAuthenticated={false}
          onRequireAuth={onRequireAuth}
        />
      );

      // Should not write sessionStorage viewport cache while browsing as guest
      expect(sessionStorage.getItem(`ei_lab_sch_viewport_${TEMPLATE_555_ASTABLE.id}`)).toBeNull();

      // Clicking Auto-Tidy must open auth modal without mutating components
      fireEvent.click(screen.getByTestId('action-autotidy'));
      expect(onRequireAuth).toHaveBeenCalledWith('auto-tidy schematic layout');
      expect(onUpdateComponents).not.toHaveBeenCalled();
      expect(onUpdateWires).not.toHaveBeenCalled();
    });

    it('prevents Virtual3dStudio from writing localStorage or resetting workspace for guests', () => {
      const onRequireAuth = vi.fn();
      const setItemSpy = vi.spyOn(Storage.prototype, 'setItem');
      if (typeof window.localStorage?.removeItem === 'function') {
        window.localStorage.removeItem('ei_house_virtual3d_project');
      }

      try {
        render(
          <Virtual3dStudio
            project={TEMPLATE_555_ASTABLE}
            components={TEMPLATE_555_ASTABLE.components}
            wires={TEMPLATE_555_ASTABLE.wires}
            selectedCompId={null}
            onAddComponent={vi.fn()}
            onUpdateComponent={vi.fn()}
            onDeleteComponent={vi.fn()}
            onAddWire={vi.fn()}
            isSimulating={false}
            simulationStates={{}}
            isAuthenticated={false}
            onRequireAuth={onRequireAuth}
          />
        );

        expect(setItemSpy).not.toHaveBeenCalledWith(
          'ei_house_virtual3d_project',
          expect.anything()
        );

        fireEvent.click(screen.getByRole('button', { name: /New Blank 3D/i }));
        expect(onRequireAuth).toHaveBeenCalled();
        expect(setItemSpy).not.toHaveBeenCalledWith(
          'ei_house_virtual3d_project',
          expect.anything()
        );
      } finally {
        setItemSpy.mockRestore();
      }
    });

    it('gates Pcb2dEditor Auto-Route and Stackup mutations when unauthenticated', () => {
      const origGetContext = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = vi.fn(() => null) as unknown as typeof HTMLCanvasElement.prototype.getContext;

      const onUpdatePcb = vi.fn();
      const onRequireAuth = vi.fn();

      try {
        render(
          <Pcb2dEditor
            pcb={TEMPLATE_555_ASTABLE.pcb}
            components={TEMPLATE_555_ASTABLE.components}
            wires={TEMPLATE_555_ASTABLE.wires}
            onUpdatePcb={onUpdatePcb}
            isAuthenticated={false}
            onRequireAuth={onRequireAuth}
          />
        );

        fireEvent.click(screen.getByRole('button', { name: /Auto-Route/i }));
        expect(onRequireAuth).toHaveBeenCalledWith('auto-route PCB traces');
        expect(onUpdatePcb).not.toHaveBeenCalled();

        const stackupTabs = screen.getAllByRole('button', { name: 'Stackup' });
        fireEvent.click(stackupTabs[stackupTabs.length - 1]);
        fireEvent.click(screen.getByRole('button', { name: '4L' }));
        expect(onRequireAuth).toHaveBeenCalledWith('change PCB copper layer stackup');
        expect(onUpdatePcb).not.toHaveBeenCalled();
      } finally {
        HTMLCanvasElement.prototype.getContext = origGetContext;
      }
    });

    it('discards queued action completely when LabAuthModal is dismissed via X, Escape, or Read-Only button', async () => {
      const onExecuted = vi.fn();
      const { rerender } = render(<LabGuardHarness onExecuted={onExecuted} />);

      // Trigger action as guest -> modal opens, action has NOT executed
      fireEvent.click(screen.getByRole('button', { name: 'Add Component' }));
      expect(screen.getByText('Sign in to place components in the workspace')).toBeInTheDocument();
      expect(onExecuted).not.toHaveBeenCalled();

      // Dismiss via Read-Only button
      fireEvent.click(screen.getByRole('button', { name: /Continue exploring in Read-Only Mode/i }));
      expect(
        screen.queryByText('Sign in to place components in the workspace')
      ).not.toBeInTheDocument();
      expect(onExecuted).not.toHaveBeenCalled();

      // Trigger again and dismiss with Escape key
      fireEvent.click(screen.getByRole('button', { name: 'Add Component' }));
      expect(screen.getByText('Sign in to place components in the workspace')).toBeInTheDocument();
      fireEvent.keyDown(document.body, { key: 'Escape', code: 'Escape' });
      await waitFor(() => {
        expect(
          screen.queryByText('Sign in to place components in the workspace')
        ).not.toBeInTheDocument();
      });
      expect(onExecuted).not.toHaveBeenCalled();

      // Trigger again and dismiss with dialog X button
      fireEvent.click(screen.getByRole('button', { name: 'Add Component' }));
      fireEvent.click(screen.getByRole('button', { name: 'Close' }));
      await waitFor(() => {
        expect(
          screen.queryByText('Sign in to place components in the workspace')
        ).not.toBeInTheDocument();
      });
      expect(onExecuted).not.toHaveBeenCalled();

      // Even if user signs in afterward, previously dismissed actions must stay discarded
      mockAuthState.firebaseUser = { uid: 'lab_user_later', email: 'later@eihouseindia.in' };
      rerender(<LabGuardHarness onExecuted={onExecuted} />);
      await Promise.resolve();
      expect(onExecuted).not.toHaveBeenCalled();
    });

    it('blocks SchematicCanvas delete, wire tool switch, and rotation for guests without losing selection', () => {
      const onDeleteComponent = vi.fn();
      const onRotateComponent = vi.fn();
      const onAddWire = vi.fn();
      const onRequireAuth = vi.fn();
      const compId = TEMPLATE_555_ASTABLE.components[0].id;

      render(
        <SchematicCanvas
          components={TEMPLATE_555_ASTABLE.components}
          wires={TEMPLATE_555_ASTABLE.wires}
          selectedCompId={compId}
          selectedWireId={null}
          onSelectComponent={vi.fn()}
          onSelectWire={vi.fn()}
          onUpdateComponentPosition={vi.fn()}
          onRotateComponent={onRotateComponent}
          onDeleteComponent={onDeleteComponent}
          onAddWire={onAddWire}
          onDeleteWire={vi.fn()}
          isSimulating={false}
          simulationStates={{}}
          isAuthenticated={false}
          onRequireAuth={onRequireAuth}
        />
      );

      // Select component first via click, then press Delete/Wire/Rotate
      fireEvent.click(screen.getByTestId(`canvas-comp-${compId}`));
      fireEvent.keyDown(window, { key: 'Delete', code: 'Delete' });
      expect(onRequireAuth).toHaveBeenCalledWith('delete selected items');
      expect(onDeleteComponent).not.toHaveBeenCalled();

      fireEvent.click(screen.getByRole('button', { name: /Wire \(W\)/i }));
      expect(onRequireAuth).toHaveBeenCalledWith('wire components together');
      expect(screen.getByText('Mode: SELECT')).toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: /Rotate \(R\)/i }));
      expect(onRequireAuth).toHaveBeenCalledWith('rotate components');
      expect(onRotateComponent).not.toHaveBeenCalled();
      expect(onAddWire).not.toHaveBeenCalled();
    });

    it('gates PropertiesInspector edits and buttons for guests while preserving read-only inspection', () => {
      const onUpdateComponent = vi.fn();
      const onDeleteComponent = vi.fn();
      const onRotateComponent = vi.fn();
      const onRequireAuth = vi.fn();

      render(
        <PropertiesInspector
          component={TEMPLATE_555_ASTABLE.components[0]}
          components={TEMPLATE_555_ASTABLE.components}
          wires={TEMPLATE_555_ASTABLE.wires}
          onUpdateComponent={onUpdateComponent}
          onRotateComponent={onRotateComponent}
          onDeleteComponent={onDeleteComponent}
          onClose={vi.fn()}
          isOpen={true}
          isAuthenticated={false}
          onRequireAuth={onRequireAuth}
        />
      );

      fireEvent.change(screen.getByPlaceholderText('e.g. Pullup'), {
        target: { value: 'Unauthorized Note' },
      });
      expect(onRequireAuth).toHaveBeenCalledWith('modify component parameters');
      expect(onUpdateComponent).not.toHaveBeenCalled();
      expect(onDeleteComponent).not.toHaveBeenCalled();
      expect(onRotateComponent).not.toHaveBeenCalled();
    });
  });
});
