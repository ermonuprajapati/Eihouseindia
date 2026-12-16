'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useOptionalAuth } from '@/modules/auth/auth-context';

export interface UseLabAuthGuardResult {
  isAuthenticated: boolean;
  userId: string | null;
  authModalOpen: boolean;
  pendingActionLabel: string;
  openAuthModal: (actionLabel?: string) => void;
  closeAuthModal: () => void;
  completeAuthModal: () => void;
  guardAction: (actionLabel: string, action: () => void) => boolean;
  requireAuthForAction: (actionLabel: string) => boolean;
  wasTriggeredByModal: () => boolean;
}

/**
 * Action-gated auth guard for the Virtual Engineering Lab.
 * Allows unauthenticated visitors to explore/simulate read-only workspaces freely,
 * while gating create/edit/wire/save/publish actions behind an in-place auth modal.
 */
export function useLabAuthGuard(): UseLabAuthGuardResult {
  const auth = useOptionalAuth();
  const isAuthenticated = Boolean(auth?.firebaseUser);
  const userId = auth?.firebaseUser?.uid || auth?.profile?.uid || null;

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [pendingActionLabel, setPendingActionLabel] = useState(
    'edit, wire, and save circuits'
  );
  const pendingActionRef = useRef<(() => void) | null>(null);
  const modalAuthActiveRef = useRef(false);

  useEffect(() => {
    if (!isAuthenticated) return;
    setAuthModalOpen(false);
    const pending = pendingActionRef.current;
    if (pending) {
      pendingActionRef.current = null;
      Promise.resolve().then(() => {
        pending();
      });
    }
  }, [isAuthenticated]);

  // Re-open LabAuthModal automatically after a full-page Google OAuth redirect return in /engineering-lab
  useEffect(() => {
    if (!isAuthenticated && (auth?.pendingGoogleRegistration || auth?.redirectError)) {
      setAuthModalOpen(true);
    }
  }, [isAuthenticated, auth?.pendingGoogleRegistration, auth?.redirectError]);

  const openAuthModal = useCallback((actionLabel?: string) => {
    modalAuthActiveRef.current = true;
    pendingActionRef.current = null;
    if (actionLabel) {
      setPendingActionLabel(actionLabel);
    }
    setAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    modalAuthActiveRef.current = false;
    pendingActionRef.current = null;
    setAuthModalOpen(false);
  }, []);

  const completeAuthModal = useCallback(() => {
    if (!modalAuthActiveRef.current) {
      pendingActionRef.current = null;
    }
    setAuthModalOpen(false);
  }, []);

  const guardAction = useCallback(
    (actionLabel: string, action: () => void): boolean => {
      if (isAuthenticated) {
        action();
        return true;
      }
      modalAuthActiveRef.current = true;
      pendingActionRef.current = action;
      setPendingActionLabel(actionLabel);
      setAuthModalOpen(true);
      return false;
    },
    [isAuthenticated]
  );

  const requireAuthForAction = useCallback(
    (actionLabel: string): boolean => {
      if (isAuthenticated) {
        return true;
      }
      modalAuthActiveRef.current = true;
      pendingActionRef.current = null;
      setPendingActionLabel(actionLabel);
      setAuthModalOpen(true);
      return false;
    },
    [isAuthenticated]
  );

  const wasTriggeredByModal = useCallback(() => modalAuthActiveRef.current, []);

  return {
    isAuthenticated,
    userId,
    authModalOpen,
    pendingActionLabel,
    openAuthModal,
    closeAuthModal,
    completeAuthModal,
    guardAction,
    requireAuthForAction,
    wasTriggeredByModal,
  };
}
