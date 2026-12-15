'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  ArrowLeft,
  Award,
  Ban,
  CheckCircle2,
  ChevronRight,
  Clock,
  Info,
  KeyRound,
  Loader2,
  MailCheck,
  RefreshCw,
  RotateCcw,
  RotateCw,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  ShieldX,
  UserCheck,
  XCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useAuth } from '@/modules/auth/auth-context';
import {
  CREDENTIAL_CATEGORIES,
  CREDENTIAL_CATEGORY_LABELS,
  type CredentialCategory,
  type CredentialRegistryItem,
  type EligibleCandidate,
} from '@/modules/certificates/certificate-shared';

type AdminCredTab = 'eligible' | 'issue' | 'registry';

const REGISTRY_PAGE_SIZE = 20;

export default function AdminCredentialsPage() {
  const router = useRouter();
  const { firebaseUser, loading: authLoading, isAdmin } = useAuth();

  const [activeTab, setActiveTab] = useState<AdminCredTab>('eligible');
  const [loading, setLoading] = useState(true);
  const [busyKey, setBusyKey] = useState<string | null>(null);

  const [systemStatus, setSystemStatus] = useState<string>('DISABLED');
  const [approvedTemplateConfigured, setApprovedTemplateConfigured] = useState(false);
  const [totalScanned, setTotalScanned] = useState(0);
  const [eligible, setEligible] = useState<EligibleCandidate[]>([]);
  const [eligibleCode, setEligibleCode] = useState<string | null>(null);
  const [unverifiedConditions, setUnverifiedConditions] = useState<string[]>([]);
  const [eligibleError, setEligibleError] = useState<string | null>(null);

  const [registryInitialized, setRegistryInitialized] = useState(false);
  const [credentials, setCredentials] = useState<CredentialRegistryItem[]>([]);
  const [statusError, setStatusError] = useState<string | null>(null);

  // Eligible Candidates search & filter state
  const [candidateSearch, setCandidateSearch] = useState('');
  const [candidateFilter, setCandidateFilter] = useState<
    'ALL' | 'PENDING' | 'REJECTED' | 'FAILED' | 'SENT'
  >('ALL');

  // Registry search, filter & pagination state
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'VALID' | 'REVOKED' | 'FAILED'>('ALL');
  const [registryPage, setRegistryPage] = useState(1);

  // Issue / Rotate Form state
  const [formCategory, setFormCategory] = useState<CredentialCategory>('WEBINAR');
  const [formEventId, setFormEventId] = useState('');
  const [formTitle, setFormTitle] = useState('');
  const [formName, setFormName] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formIssueDate, setFormIssueDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [formTemplateKey, setFormTemplateKey] = useState('');
  const [formExpectedCertId, setFormExpectedCertId] = useState('');
  const [formMode, setFormMode] = useState<'issue' | 'rotate' | 'retryPdf' | 'retryEmail'>('issue');
  const [confirmRotateOpen, setConfirmRotateOpen] = useState(false);
  const [lastOutcome, setLastOutcome] = useState<{
    ok: boolean;
    outcome: string;
    certificateId?: string;
    message: string;
  } | null>(null);

  // Quick ID recovery / revocation / failed delivery recovery / candidate rejection modal state
  const [manualCertId, setManualCertId] = useState('');
  const [revokeTargetId, setRevokeTargetId] = useState<string | null>(null);
  const [revokeReason, setRevokeReason] = useState('');
  const [recoveryTarget, setRecoveryTarget] = useState<CredentialRegistryItem | null>(null);
  const [recoveryMode, setRecoveryMode] = useState<'retryPdf' | 'retryEmail'>('retryPdf');
  const [recoveryEventId, setRecoveryEventId] = useState('');
  const [recoveryEmail, setRecoveryEmail] = useState('');
  const [rejectCandidateTarget, setRejectCandidateTarget] = useState<EligibleCandidate | null>(null);
  const [rejectCandidateReason, setRejectCandidateReason] = useState('');

  const callAdminCredentialsApi = useCallback(
    async (init: RequestInit & { query?: string }) => {
      if (!firebaseUser) {
        throw new Error('Authentication required.');
      }
      const idToken = await firebaseUser.getIdToken();
      const url = init.query ? `/api/admin/credentials?${init.query}` : '/api/admin/credentials';
      const res = await fetch(url, {
        ...init,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
          ...(init.headers || {}),
        },
        cache: 'no-store',
      });
      const json = (await res.json().catch(() => null)) as Record<string, unknown> | null;
      return { res, json };
    },
    [firebaseUser]
  );

  const loadWorkspace = useCallback(
    async (showSuccessToast = false) => {
      if (!firebaseUser || !isAdmin) return;
      setLoading(true);
      try {
        const { res, json } = await callAdminCredentialsApi({ method: 'GET', query: 'view=all&limit=150' });
        if (!json) {
          toast.error('Could not load credential workspace.');
          return;
        }
        if (!res.ok && typeof json.error === 'string') {
          toast.error(json.error);
          return;
        }
        setSystemStatus(String(json.systemStatus || 'DISABLED'));
        setApprovedTemplateConfigured(Boolean(json.approvedTemplateConfigured));
        setTotalScanned(Number(json.totalScanned || 0));
        setEligible(Array.isArray(json.eligible) ? (json.eligible as EligibleCandidate[]) : []);
        setEligibleCode(typeof json.eligibleCode === 'string' ? json.eligibleCode : null);
        setUnverifiedConditions(
          Array.isArray(json.unverifiedConditions)
            ? (json.unverifiedConditions as unknown[]).filter((c): c is string => typeof c === 'string')
            : []
        );
        setEligibleError(typeof json.eligibleError === 'string' ? json.eligibleError : null);

        setRegistryInitialized(Boolean(json.initialized));
        setCredentials(
          Array.isArray(json.credentials) ? (json.credentials as CredentialRegistryItem[]) : []
        );
        setStatusError(typeof json.statusError === 'string' ? json.statusError : null);

        if (showSuccessToast) {
          toast.success('Credential workspace refreshed.');
        }
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to load credential workspace.');
      } finally {
        setLoading(false);
      }
    },
    [firebaseUser, isAdmin, callAdminCredentialsApi]
  );

  useEffect(() => {
    if (!authLoading && !firebaseUser) {
      router.replace(`/auth/login?redirect=${encodeURIComponent('/admin/credentials')}`);
    } else if (!authLoading && firebaseUser && isAdmin) {
      void loadWorkspace(false);
    }
  }, [authLoading, firebaseUser, isAdmin, router, loadWorkspace]);

  const executePostAction = async (
    key: string,
    payload: Record<string, unknown>,
    successLabel?: string
  ) => {
    setBusyKey(key);
    try {
      const { res, json } = await callAdminCredentialsApi({
        method: 'POST',
        body: JSON.stringify(payload),
      });

      const outcomeStr = String(json?.outcome || '');
      const message = String(
        json?.message || json?.error || (res.ok ? successLabel || 'Action completed.' : 'Request failed.')
      );
      const ok = Boolean(res.ok && (json?.ok === true || outcomeStr === 'ALREADY_SENT'));

      if (outcomeStr) {
        setLastOutcome({
          ok,
          outcome: outcomeStr,
          certificateId: typeof json?.certificateId === 'string' ? json.certificateId : undefined,
          message,
        });
      }

      if (ok) {
        toast.success(message);
        await loadWorkspace(false);
      } else {
        toast.error(message);
      }
      return { ok, json };
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Credential action failed.');
      return { ok: false, json: null };
    } finally {
      setBusyKey(null);
    }
  };

  const handleCandidateIssue = async (
    candidate: EligibleCandidate,
    action: 'issue' | 'retryPdf' | 'retryEmail'
  ) => {
    await executePostAction(`cand:${candidate.recipientEmail}:${action}`, {
      action,
      eventId: candidate.eventId,
      category: candidate.category,
      credentialTitle: candidate.credentialTitle,
      participantName: candidate.participantName,
      recipientEmail: candidate.recipientEmail,
      issueDate: candidate.issueDate,
      ...(candidate.category === 'WEBINAR' && Number.isFinite(candidate.attendancePercent)
        ? { attendanceText: `${candidate.attendancePercent}%` }
        : {}),
      ...(candidate.existingCertificateId
        ? { expectedCertificateId: candidate.existingCertificateId }
        : {}),
    });
  };

  const handleConfirmRejectCandidate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectCandidateTarget) return;
    const { ok } = await executePostAction(
      `cand:${rejectCandidateTarget.recipientEmail}:reject`,
      {
        action: 'rejectCandidate',
        eventId: rejectCandidateTarget.eventId,
        category: rejectCandidateTarget.category,
        recipientEmail: rejectCandidateTarget.recipientEmail,
        reason: rejectCandidateReason.trim(),
      },
      'Candidate issuance rejected.'
    );
    if (ok) {
      setRejectCandidateTarget(null);
      setRejectCandidateReason('');
    }
  };

  const handleRestoreCandidate = async (candidate: EligibleCandidate) => {
    await executePostAction(
      `cand:${candidate.recipientEmail}:restore`,
      {
        action: 'restoreCandidate',
        eventId: candidate.eventId,
        category: candidate.category,
        recipientEmail: candidate.recipientEmail,
      },
      'Candidate approval restored.'
    );
  };

  const submitManualIssuance = async () => {
    await executePostAction(`form:${formMode}`, {
      action: formMode,
      eventId: formEventId.trim(),
      category: formCategory,
      credentialTitle: formTitle.trim(),
      participantName: formName.trim(),
      recipientEmail: formEmail.trim(),
      issueDate: formIssueDate.trim(),
      ...(formExpectedCertId.trim() ? { expectedCertificateId: formExpectedCertId.trim() } : {}),
      ...(formTemplateKey.trim() ? { templateKey: formTemplateKey.trim() } : {}),
    });
  };

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (formMode === 'rotate') {
      setConfirmRotateOpen(true);
      return;
    }
    await submitManualIssuance();
  };

  const openRecoveryDialog = (item: CredentialRegistryItem, mode: 'retryPdf' | 'retryEmail') => {
    setRecoveryTarget(item);
    setRecoveryMode(mode);
    setRecoveryEventId('');
    setRecoveryEmail('');
  };

  const handleConfirmRecovery = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!recoveryTarget) return;
    const { ok } = await executePostAction(`recover:${recoveryTarget.certificateId}`, {
      action: recoveryMode,
      expectedCertificateId: recoveryTarget.certificateId,
      eventId: recoveryEventId.trim(),
      category: recoveryTarget.category,
      credentialTitle: recoveryTarget.credentialTitle,
      participantName: recoveryTarget.participantName,
      recipientEmail: recoveryEmail.trim(),
      issueDate: /^\d{4}-\d{2}-\d{2}$/.test(recoveryTarget.issueDate)
        ? recoveryTarget.issueDate
        : new Date().toISOString().slice(0, 10),
    });
    if (ok) {
      setRecoveryTarget(null);
      setRecoveryEventId('');
      setRecoveryEmail('');
    }
  };

  const handleRetrySentStatus = async (certId: string) => {
    const trimmed = certId.trim().toUpperCase();
    if (!trimmed) {
      toast.error('Enter a valid Certificate ID.');
      return;
    }
    await executePostAction(`sent:${trimmed}`, {
      action: 'retrySentStatus',
      certificateId: trimmed,
    });
  };

  const handleConfirmRevoke = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!revokeTargetId) return;
    const { ok } = await executePostAction(`revoke:${revokeTargetId}`, {
      action: 'revoke',
      certificateId: revokeTargetId,
      reason: revokeReason.trim(),
    });
    if (ok) {
      setRevokeTargetId(null);
      setRevokeReason('');
    }
  };

  const prefillRotateFromRegistry = (item: CredentialRegistryItem) => {
    setFormMode('rotate');
    setFormCategory(item.category);
    setFormTitle(item.credentialTitle);
    setFormName(item.participantName);
    setFormIssueDate(/^\d{4}-\d{2}-\d{2}$/.test(item.issueDate) ? item.issueDate : new Date().toISOString().slice(0, 10));
    setFormExpectedCertId(item.certificateId);
    setFormEventId('');
    setFormEmail('');
    setActiveTab('issue');
    toast.info(`Prefilled rotation form for ${item.certificateId}. Enter matching Event ID & Recipient Email to verify sourceKeyHash and rotate token.`);
  };

  const filteredCandidates = useMemo(() => {
    const q = candidateSearch.trim().toLowerCase();
    return eligible.filter((c) => {
      const delivery = c.registryDeliveryState || 'NOT_ISSUED';
      const isRejected = c.adminDecision === 'REJECTED';
      const isSent = delivery === 'SENT';
      const isFailed = delivery === 'PDF_FAILED' || delivery === 'EMAIL_FAILED' || delivery === 'RESERVED';

      if (candidateFilter === 'REJECTED' && !isRejected) return false;
      if (candidateFilter === 'SENT' && !isSent) return false;
      if (candidateFilter === 'FAILED' && !isFailed) return false;
      if (candidateFilter === 'PENDING' && (isRejected || isSent || isFailed || c.registryStatus === 'REVOKED')) {
        return false;
      }
      if (!q) return true;
      return (
        c.participantName.toLowerCase().includes(q) ||
        c.recipientEmail.toLowerCase().includes(q) ||
        c.credentialTitle.toLowerCase().includes(q) ||
        c.eventId.toLowerCase().includes(q) ||
        (c.existingCertificateId || '').toLowerCase().includes(q)
      );
    });
  }, [eligible, candidateSearch, candidateFilter]);

  const filteredCredentials = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return credentials.filter((item) => {
      if (statusFilter === 'VALID' && item.status !== 'VALID') return false;
      if (statusFilter === 'REVOKED' && item.status !== 'REVOKED') return false;
      if (
        statusFilter === 'FAILED' &&
        item.deliveryState !== 'PDF_FAILED' &&
        item.deliveryState !== 'EMAIL_FAILED' &&
        item.deliveryState !== 'RESERVED'
      ) {
        return false;
      }
      if (!q) return true;
      return (
        item.certificateId.toLowerCase().includes(q) ||
        item.participantName.toLowerCase().includes(q) ||
        item.credentialTitle.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    });
  }, [credentials, searchQuery, statusFilter]);

  const totalRegistryPages = Math.max(1, Math.ceil(filteredCredentials.length / REGISTRY_PAGE_SIZE));
  const safeRegistryPage = Math.min(registryPage, totalRegistryPages);
  const paginatedCredentials = useMemo(() => {
    const start = (safeRegistryPage - 1) * REGISTRY_PAGE_SIZE;
    return filteredCredentials.slice(start, start + REGISTRY_PAGE_SIZE);
  }, [filteredCredentials, safeRegistryPage]);

  const registryMetrics = useMemo(() => {
    let validCount = 0;
    let revokedCount = 0;
    let sentCount = 0;
    let attentionCount = 0;
    for (const item of credentials) {
      if (item.status === 'REVOKED') revokedCount += 1;
      else validCount += 1;
      if (item.deliveryState === 'SENT') sentCount += 1;
      if (
        item.status !== 'REVOKED' &&
        (item.deliveryState === 'PDF_FAILED' ||
          item.deliveryState === 'EMAIL_FAILED' ||
          item.deliveryState === 'RESERVED')
      ) {
        attentionCount += 1;
      }
    }
    return { validCount, revokedCount, sentCount, attentionCount };
  }, [credentials]);

  useEffect(() => {
    setRegistryPage(1);
  }, [searchQuery, statusFilter]);

  if (authLoading) {
    return (
      <div className="min-h-screen flex flex-col bg-[#F6F8FB]">
        <SiteHeader />
        <main className="flex-1 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 py-10 space-y-6">
          <div className="space-y-2">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-9 w-80" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Skeleton className="h-24 w-full rounded-xl" />
            <Skeleton className="h-24 w-full rounded-xl" />
            <Skeleton className="h-24 w-full rounded-xl" />
            <Skeleton className="h-24 w-full rounded-xl" />
          </div>
          <Skeleton className="h-72 w-full rounded-2xl" />
        </main>
        <SiteFooter />
      </div>
    );
  }

  if (!firebaseUser || !isAdmin) {
    return (
      <div className="min-h-screen flex flex-col bg-[#F6F8FB]">
        <SiteHeader />
        <main className="flex-1 flex items-center justify-center px-4 py-16">
          <div className="max-w-md w-full rounded-2xl border border-rose-200/90 bg-white p-8 text-center shadow-sm space-y-4">
            <div className="mx-auto h-12 w-12 rounded-xl bg-rose-50 border border-rose-200 flex items-center justify-center text-rose-600">
              <ShieldAlert className="h-6 w-6" />
            </div>
            <h1 className="font-display text-xl font-bold text-[#0B1528]">Administrator Access Required</h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              Only verified EI House administrators can inspect eligibility records, issue digital credentials, or manage revocation.
            </p>
            <Button asChild variant="outline" className="border-slate-300">
              <Link href="/admin">Return to Admin Panel</Link>
            </Button>
          </div>
        </main>
        <SiteFooter />
      </div>
    );
  }

  const systemEnabled = systemStatus === 'ENABLED';

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F8FB] text-[#0B1528]">
      <SiteHeader />

      {/* Enterprise Workspace Header */}
      <div className="border-b border-slate-200/90 bg-white">
        <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="space-y-2">
              <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                <Link
                  href="/admin"
                  className="inline-flex items-center gap-1 hover:text-[#172D4D] transition-colors"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>Admin Console</span>
                </Link>
                <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
                <span className="text-[#172D4D] font-semibold">Digital Credentials</span>
              </nav>

              <div className="flex items-start gap-3">
                <div className="mt-0.5 h-10 w-10 rounded-xl bg-[#0B1528] text-[#F59E0B] border border-[#172D4D] flex items-center justify-center shrink-0 shadow-xs">
                  <Award className="h-5 w-5" />
                </div>
                <div>
                  <h1 className="font-display text-2xl sm:text-[26px] font-bold tracking-tight text-[#0B1528]">
                    Universal Digital Credential Manager
                  </h1>
                  <p className="text-xs sm:text-sm text-slate-600 mt-0.5 max-w-2xl">
                    Review verified eligibility, issue cryptographically hashed credentials with QR/PDF delivery, recover failed dispatches, and audit revocations.
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 lg:justify-end">
              <span
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                  systemEnabled
                    ? 'border-emerald-200 bg-emerald-50/80 text-emerald-800'
                    : 'border-amber-200 bg-amber-50/80 text-amber-900'
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    systemEnabled ? 'bg-emerald-500' : 'bg-amber-500'
                  }`}
                />
                <span>Legacy System: {systemStatus}</span>
              </span>

              <span
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                  approvedTemplateConfigured
                    ? 'border-blue-200 bg-blue-50/70 text-[#172D4D]'
                    : 'border-slate-200 bg-slate-50 text-slate-700'
                }`}
              >
                <ShieldCheck className="h-3.5 w-3.5 text-[#1D4ED8]" />
                <span>Template: {approvedTemplateConfigured ? 'Configured' : 'Default Copy'}</span>
              </span>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void loadWorkspace(true)}
                disabled={loading}
                className="h-8 border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-[#0B1528] shadow-2xs"
              >
                <RefreshCw className={`h-3.5 w-3.5 mr-1.5 ${loading ? 'animate-spin' : ''}`} />
                <span>Refresh</span>
              </Button>
            </div>
          </div>

          {/* KPI Strip — strictly computed from real workspace state */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-6">
            <div className="rounded-xl border border-slate-200/90 bg-[#F9FAFC] px-4 py-3">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Candidates Scanned
              </p>
              <p className="mt-1 text-xl font-bold tabular-nums text-[#0B1528]">{totalScanned}</p>
              <p className="text-[11px] text-slate-500 mt-0.5">Legacy attendance records</p>
            </div>

            <div className="rounded-xl border border-slate-200/90 bg-[#F9FAFC] px-4 py-3">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Eligible Queue
              </p>
              <p className="mt-1 text-xl font-bold tabular-nums text-[#0B1528]">{eligible.length}</p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {eligibleCode === 'ELIGIBILITY_SCHEMA_NOT_VERIFIED'
                  ? 'Gate locked pending audit'
                  : 'Verified \u2265 threshold'}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200/90 bg-[#F9FAFC] px-4 py-3">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Registry Records
              </p>
              <p className="mt-1 text-xl font-bold tabular-nums text-[#0B1528]">{credentials.length}</p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {registryMetrics.validCount} valid · {registryMetrics.revokedCount} revoked
              </p>
            </div>

            <div className="rounded-xl border border-slate-200/90 bg-[#F9FAFC] px-4 py-3">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Delivery Health
              </p>
              <p className="mt-1 text-xl font-bold tabular-nums text-[#0B1528]">
                {registryMetrics.sentCount} <span className="text-xs font-medium text-slate-500">sent</span>
              </p>
              <p className={`text-[11px] mt-0.5 ${registryMetrics.attentionCount > 0 ? 'text-amber-700 font-semibold' : 'text-slate-500'}`}>
                {registryMetrics.attentionCount} needing recovery
              </p>
            </div>
          </div>
        </div>
      </div>

      <main className="flex-1 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 py-6 space-y-5">
        {/* Compact Enterprise System Notifications */}
        <div className="space-y-2.5" aria-live="polite">
          {lastOutcome && (
            <div
              role="status"
              className={`rounded-xl border border-l-4 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs sm:text-sm bg-white shadow-2xs ${
                lastOutcome.ok
                  ? 'border-emerald-200 border-l-emerald-600 text-emerald-950'
                  : 'border-rose-200 border-l-rose-600 text-rose-950'
              }`}
            >
              <div className="flex items-start gap-2.5">
                {lastOutcome.ok ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                ) : (
                  <XCircle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
                )}
                <div className="space-y-0.5">
                  <p className="font-semibold text-[#0B1528]">
                    {lastOutcome.outcome}
                    {lastOutcome.certificateId && (
                      <span className="ml-2 font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">
                        {lastOutcome.certificateId}
                      </span>
                    )}
                  </p>
                  <p className="text-xs text-slate-600">{lastOutcome.message}</p>
                </div>
              </div>
              {lastOutcome.outcome === 'SENT_STATUS_UPDATE_FAILED' && lastOutcome.certificateId && (
                <Button
                  type="button"
                  size="sm"
                  onClick={() => void handleRetrySentStatus(lastOutcome.certificateId!)}
                  disabled={busyKey === `sent:${lastOutcome.certificateId}`}
                  className="bg-[#172D4D] hover:bg-[#0B1528] text-white shrink-0 h-8 text-xs"
                >
                  <MailCheck className="h-3.5 w-3.5 mr-1.5" />
                  <span>Retry SENT Status Only (No Resend)</span>
                </Button>
              )}
            </div>
          )}

          {(eligibleError || statusError) && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 border-l-4 border-l-rose-600 bg-white px-4 py-3 flex items-start gap-2.5 text-xs shadow-2xs"
            >
              <AlertTriangle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
              <div className="space-y-1 text-slate-700">
                <p className="font-semibold text-rose-950">Backend Synchronization Notice</p>
                {eligibleError && <p>Eligibility scan: {eligibleError}</p>}
                {statusError && <p>Registry status: {statusError}</p>}
              </div>
            </div>
          )}

          {eligibleCode === 'ELIGIBILITY_SCHEMA_NOT_VERIFIED' && (
            <div className="rounded-xl border border-amber-200/90 border-l-4 border-l-[#F59E0B] bg-white px-4 py-3 shadow-2xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="h-4 w-4 text-[#D97706] shrink-0 mt-0.5" />
                  <div className="text-xs">
                    <p className="font-semibold text-[#0B1528]">
                      Legacy Webinar Eligibility Failed Closed (ELIGIBILITY_SCHEMA_NOT_VERIFIED)
                    </p>
                    <p className="text-slate-600 mt-0.5">
                      Legacy webinar candidate scanning remains protected until live spreadsheet headers are audited and <code>EIH_LEGACY_ELIGIBILITY_VERIFIED</code> is set in Apps Script. Non-webinar categories remain operational in Issue / Rotate Credential.
                    </p>
                  </div>
                </div>
              </div>
              {unverifiedConditions.length > 0 && (
                <details className="mt-2 ml-6 text-xs text-slate-600">
                  <summary className="cursor-pointer font-semibold text-[#172D4D] hover:underline select-none">
                    View verification requirements ({unverifiedConditions.length})
                  </summary>
                  <ul className="mt-1.5 list-disc pl-5 space-y-0.5 text-slate-600">
                    {unverifiedConditions.map((cond) => (
                      <li key={cond}>{cond}</li>
                    ))}
                  </ul>
                </details>
              )}
            </div>
          )}
        </div>

        {/* Segmented Enterprise Tab Bar */}
        <div
          role="tablist"
          aria-label="Credential management sections"
          className="inline-flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-200 bg-white p-1.5 shadow-2xs w-full sm:w-auto"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'eligible'}
            onClick={() => setActiveTab('eligible')}
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
              activeTab === 'eligible'
                ? 'bg-[#0B1528] text-white shadow-xs'
                : 'text-slate-600 hover:text-[#0B1528] hover:bg-slate-100/80'
            }`}
          >
            <UserCheck className="h-4 w-4 shrink-0" />
            <span>Eligible Candidates ({eligible.length})</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'issue'}
            onClick={() => setActiveTab('issue')}
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
              activeTab === 'issue'
                ? 'bg-[#0B1528] text-white shadow-xs'
                : 'text-slate-600 hover:text-[#0B1528] hover:bg-slate-100/80'
            }`}
          >
            <Send className="h-4 w-4 shrink-0" />
            <span>Issue / Rotate Credential</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'registry'}
            onClick={() => setActiveTab('registry')}
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
              activeTab === 'registry'
                ? 'bg-[#0B1528] text-white shadow-xs'
                : 'text-slate-600 hover:text-[#0B1528] hover:bg-slate-100/80'
            }`}
          >
            <ShieldCheck className="h-4 w-4 shrink-0" />
            <span>Registry &amp; Recovery ({credentials.length})</span>
          </button>
        </div>

        {/* TAB 1: ELIGIBLE CANDIDATES */}
        {activeTab === 'eligible' && (
          <section
            role="tabpanel"
            aria-label="Eligible Candidates"
            className="rounded-2xl border border-slate-200/90 bg-white shadow-xs overflow-hidden"
          >
            <div className="px-5 sm:px-6 py-4 border-b border-slate-200/80 flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-[#FAFBFD]">
              <div>
                <h2 className="font-display text-base sm:text-lg font-bold text-[#0B1528]">
                  Eligible Webinar / Program Candidates
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  Rules enforced: <code>PRESENT</code>, <code>VERIFIED ATTENDANCE</code>, non-empty <code>Verified By</code>, Attendance &ge; 75%. Scanned: <span className="font-semibold tabular-nums">{totalScanned}</span> · Approved template: <span className="font-semibold">{approvedTemplateConfigured ? 'Configured' : 'Default Copy'}</span>.
                </p>
              </div>

              {eligible.length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative">
                    <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
                    <Input
                      aria-label="Search eligible candidates"
                      value={candidateSearch}
                      onChange={(e) => setCandidateSearch(e.target.value)}
                      placeholder="Search participant, email, event..."
                      className="pl-8 h-8 text-xs w-56 bg-white"
                    />
                  </div>
                  <select
                    aria-label="Filter candidate status"
                    value={candidateFilter}
                    onChange={(e) =>
                      setCandidateFilter(
                        e.target.value as 'ALL' | 'PENDING' | 'REJECTED' | 'FAILED' | 'SENT'
                      )
                    }
                    className="h-8 rounded-md border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700"
                  >
                    <option value="ALL">All Candidates</option>
                    <option value="PENDING">Pending Approval</option>
                    <option value="REJECTED">Rejected</option>
                    <option value="FAILED">Needs Retry</option>
                    <option value="SENT">Delivered</option>
                  </select>
                </div>
              )}
            </div>

            <div className="p-5 sm:p-6">
              {loading ? (
                <div className="space-y-2.5">
                  <Skeleton className="h-12 w-full rounded-lg" />
                  <Skeleton className="h-12 w-full rounded-lg" />
                  <Skeleton className="h-12 w-full rounded-lg" />
                </div>
              ) : eligibleCode === 'ELIGIBILITY_SCHEMA_NOT_VERIFIED' ? (
                <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-8 text-center space-y-3">
                  <div className="mx-auto h-10 w-10 rounded-full bg-amber-100 text-[#D97706] flex items-center justify-center">
                    <Clock className="h-5 w-5" />
                  </div>
                  <div className="space-y-1 max-w-lg mx-auto">
                    <p className="text-sm font-semibold text-[#0B1528]">
                      Webinar Candidate Queue Held Safely Disabled
                    </p>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      Legacy spreadsheet header verification (<code>EIH_LEGACY_ELIGIBILITY_VERIFIED</code>) is pending audit. Switch to the{' '}
                      <button
                        type="button"
                        onClick={() => setActiveTab('issue')}
                        className="font-semibold text-[#1D4ED8] underline cursor-pointer"
                      >
                        Issue / Rotate Credential
                      </button>{' '}
                      tab to manage Course, Internship, Workshop, Training, Achievement, or Other credentials.
                    </p>
                  </div>
                </div>
              ) : filteredCandidates.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">
                  {eligible.length === 0
                    ? 'No eligible candidates found in the connected spreadsheet right now.'
                    : 'No eligible candidates match your search or filter criteria.'}
                </div>
              ) : (
                <div className="overflow-x-auto -mx-2 px-2">
                  <table className="w-full text-left text-xs sm:text-sm border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500 uppercase text-[11px] tracking-wider">
                        <th className="py-3 pr-4 font-semibold">Participant</th>
                        <th className="py-3 pr-4 font-semibold">Program / Event</th>
                        <th className="py-3 pr-4 font-semibold">Attendance</th>
                        <th className="py-3 pr-4 font-semibold">Approval &amp; Registry</th>
                        <th className="py-3 text-right font-semibold">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredCandidates.map((c) => {
                        const delivery = c.registryDeliveryState || 'NOT_ISSUED';
                        const isSent = delivery === 'SENT';
                        const isRevoked = c.registryStatus === 'REVOKED';
                        const isRejected = c.adminDecision === 'REJECTED';
                        const isPdfFailed = delivery === 'PDF_FAILED';
                        const isEmailFailed = delivery === 'EMAIL_FAILED';
                        const actionType = isPdfFailed
                          ? 'retryPdf'
                          : isEmailFailed
                            ? 'retryEmail'
                            : 'issue';
                        const key = `cand:${c.recipientEmail}:${actionType}`;

                        return (
                          <tr key={`${c.eventId}-${c.recipientEmail}`} className="hover:bg-slate-50/70 transition-colors">
                            <td className="py-3.5 pr-4 align-top">
                              <div className="font-semibold text-[#0B1528]">{c.participantName}</div>
                              <div className="text-xs text-slate-500">{c.recipientEmail}</div>
                            </td>
                            <td className="py-3.5 pr-4 align-top">
                              <div className="font-medium text-slate-800">{c.credentialTitle}</div>
                              <div className="text-xs text-slate-500 font-mono mt-0.5">
                                {c.eventId} · {c.issueDate}
                              </div>
                            </td>
                            <td className="py-3.5 pr-4 align-top">
                              <div className="inline-flex items-center gap-1.5 font-mono font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md text-xs tabular-nums">
                                {c.attendancePercent}%
                              </div>
                              <div className="text-[11px] text-slate-500 mt-1">Verified by: {c.verifiedBy}</div>
                            </td>
                            <td className="py-3.5 pr-4 align-top">
                              <div className="flex flex-wrap items-center gap-1.5">
                                {c.existingCertificateId && (
                                  <span className="font-mono text-xs text-[#0B1528] bg-slate-100 px-2 py-0.5 rounded">
                                    {c.existingCertificateId}
                                  </span>
                                )}
                                <span
                                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                                    isRevoked || isRejected
                                      ? 'bg-rose-100 text-rose-800'
                                      : isSent
                                        ? 'bg-emerald-100 text-emerald-800'
                                        : isPdfFailed || isEmailFailed
                                          ? 'bg-amber-100 text-amber-800'
                                          : 'bg-slate-100 text-slate-700'
                                  }`}
                                >
                                  {isRevoked ? 'REVOKED' : isRejected ? 'REJECTED' : delivery}
                                </span>
                              </div>
                              {isRejected && c.adminDecisionReason && (
                                <p className="text-[11px] text-rose-700 mt-1">{c.adminDecisionReason}</p>
                              )}
                              {c.legacyCertificateId && (
                                <p className="text-[11px] text-slate-500 mt-1 font-mono">
                                  Legacy: {c.legacyCertificateId}
                                </p>
                              )}
                            </td>
                            <td className="py-3.5 text-right align-top">
                              {isRevoked ? (
                                <span className="text-xs font-semibold text-rose-700">Revoked</span>
                              ) : isSent ? (
                                <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                  <span>Delivered</span>
                                </span>
                              ) : isRejected ? (
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  disabled={busyKey === `cand:${c.recipientEmail}:restore`}
                                  onClick={() => void handleRestoreCandidate(c)}
                                  className="h-8 text-xs border-slate-300"
                                >
                                  <RotateCcw className="h-3.5 w-3.5 mr-1" />
                                  <span>Restore Approval</span>
                                </Button>
                              ) : (
                                <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                                  <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    disabled={busyKey === `cand:${c.recipientEmail}:reject`}
                                    onClick={() => {
                                      setRejectCandidateTarget(c);
                                      setRejectCandidateReason('');
                                    }}
                                    className="h-8 text-xs text-rose-700 border-rose-200 hover:bg-rose-50"
                                  >
                                    <Ban className="h-3.5 w-3.5 mr-1" />
                                    <span>Reject</span>
                                  </Button>
                                  <Button
                                    type="button"
                                    size="sm"
                                    disabled={busyKey === key}
                                    onClick={() => void handleCandidateIssue(c, actionType)}
                                    className="h-8 text-xs bg-[#172D4D] hover:bg-[#0B1528] text-white"
                                  >
                                    {busyKey === key ? (
                                      <Loader2 className="h-3.5 w-3.5 animate-spin mr-1" />
                                    ) : (
                                      <Send className="h-3.5 w-3.5 mr-1" />
                                    )}
                                    <span>
                                      {isPdfFailed
                                        ? 'Retry PDF'
                                        : isEmailFailed
                                          ? 'Retry Email'
                                          : 'Approve & Issue'}
                                    </span>
                                  </Button>
                                </div>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </section>
        )}

        {/* TAB 2: ISSUE / ROTATE FORM */}
        {activeTab === 'issue' && (
          <section
            role="tabpanel"
            aria-label="Issue or Rotate Credential"
            className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start"
          >
            <div className="lg:col-span-2 rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-xs space-y-5">
              <div className="border-b border-slate-100 pb-4">
                <h2 className="font-display text-lg font-bold text-[#0B1528]">
                  Issue or Rotate Universal Credential
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  Generates a unique <code>EIH-CRED-YYYY-######</code> ID, 256-bit CSPRNG token, SHA-256 registry hash, QR PDF, and verified email dispatch.
                </p>
              </div>

              <form onSubmit={handleManualSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="cred-mode">Operation Mode</Label>
                    <select
                      id="cred-mode"
                      value={formMode}
                      onChange={(e) =>
                        setFormMode(e.target.value as 'issue' | 'rotate' | 'retryPdf' | 'retryEmail')
                      }
                      className="w-full h-9 rounded-md border border-slate-200 bg-white px-3 text-sm"
                    >
                      <option value="issue">Issue New (Idempotent)</option>
                      <option value="retryPdf">Retry Failed PDF</option>
                      <option value="retryEmail">Retry Failed Email</option>
                      <option value="rotate">Force Rotate Token (Invalidates Old QR/URL)</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="cred-category">Credential Category</Label>
                    <select
                      id="cred-category"
                      value={formCategory}
                      onChange={(e) => setFormCategory(e.target.value as CredentialCategory)}
                      className="w-full h-9 rounded-md border border-slate-200 bg-white px-3 text-sm"
                    >
                      {CREDENTIAL_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {CREDENTIAL_CATEGORY_LABELS[cat]} ({cat})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="cred-event-id">Event / Program ID</Label>
                    <Input
                      id="cred-event-id"
                      required
                      value={formEventId}
                      onChange={(e) => setFormEventId(e.target.value)}
                      placeholder="e.g. WEBINAR-2026-12"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="cred-issue-date">Issue Date (YYYY-MM-DD)</Label>
                    <Input
                      id="cred-issue-date"
                      type="date"
                      required
                      value={formIssueDate}
                      onChange={(e) => setFormIssueDate(e.target.value)}
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="cred-title">Credential / Program Title</Label>
                  <Input
                    id="cred-title"
                    required
                    value={formTitle}
                    onChange={(e) => setFormTitle(e.target.value)}
                    placeholder="e.g. Embedded PCB Design & Firmware Engineering Bootcamp"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="cred-participant">Participant Full Name</Label>
                    <Input
                      id="cred-participant"
                      required
                      value={formName}
                      onChange={(e) => setFormName(e.target.value)}
                      placeholder="e.g. Arjun Mehta"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="cred-email">Recipient Email Address</Label>
                    <Input
                      id="cred-email"
                      type="email"
                      required
                      value={formEmail}
                      onChange={(e) => setFormEmail(e.target.value)}
                      placeholder="participant@example.com"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="cred-template-key">Template Key (Optional)</Label>
                    <Input
                      id="cred-template-key"
                      value={formTemplateKey}
                      onChange={(e) => setFormTemplateKey(e.target.value)}
                      placeholder="Leave blank to use default category template"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="cred-expected-id">Target Credential ID (Optional Recovery/Rotate Check)</Label>
                    <Input
                      id="cred-expected-id"
                      value={formExpectedCertId}
                      onChange={(e) => setFormExpectedCertId(e.target.value)}
                      placeholder="e.g. EIH-CRED-2026-AB12CD"
                      className="font-mono text-xs sm:text-sm"
                    />
                  </div>
                </div>

                {formMode === 'rotate' && (
                  <div className="rounded-xl border border-amber-200 border-l-4 border-l-[#F59E0B] bg-amber-50/70 p-3 text-xs text-amber-950">
                    <strong>Token Rotation Warning:</strong> Retains the existing Credential ID while generating a new 256-bit verification token, immediately invalidating previously printed QR codes and links.
                  </div>
                )}

                <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100">
                  <p className="text-[11px] text-slate-500">
                    Idempotency key checks prevent duplicate issuance for the same category, event ID, and recipient.
                  </p>
                  <Button
                    type="submit"
                    disabled={busyKey === `form:${formMode}`}
                    className="bg-[#172D4D] hover:bg-[#0B1528] text-white font-semibold"
                  >
                    {busyKey === `form:${formMode}` ? (
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    ) : (
                      <Send className="h-4 w-4 mr-2" />
                    )}
                    <span>
                      {formMode === 'rotate'
                        ? 'Rotate Token & Re-deliver'
                        : formMode === 'retryPdf'
                          ? 'Retry Failed PDF & Deliver'
                          : formMode === 'retryEmail'
                            ? 'Retry Failed Email'
                            : 'Issue & Deliver Credential'}
                    </span>
                  </Button>
                </div>
              </form>
            </div>

            {/* Enterprise Guardrail & Security Summary Card */}
            <aside className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs space-y-4">
              <div className="flex items-center gap-2 text-sm font-bold text-[#0B1528]">
                <KeyRound className="h-4 w-4 text-[#D97706]" />
                <span>Issuance Security Pipeline</span>
              </div>
              <ul className="space-y-3 text-xs text-slate-600 leading-relaxed">
                <li className="flex items-start gap-2">
                  <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-[#0B1528]">256-bit Server Token:</strong> Generated solely in Node.js (`randomBytes(32)`); only SHA-256 hex is saved to <code>CredentialRegistry</code>.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-[#0B1528]">Template Isolation:</strong> Non-webinar categories require the validated category-neutral template (zero WEBINAR artwork leaks).
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <Info className="h-4 w-4 text-[#1D4ED8] shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-[#0B1528]">Mid-Flight Revocation Lock:</strong> Registry status is re-verified immediately before PDF export and email dispatch.
                  </span>
                </li>
              </ul>
              <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3 text-[11px] text-slate-600">
                <span className="font-semibold text-[#0B1528] block mb-0.5">Active Mode: {formMode.toUpperCase()}</span>
                {formName || 'Participant'} · {CREDENTIAL_CATEGORY_LABELS[formCategory]}
              </div>
            </aside>
          </section>
        )}

        {/* TAB 3: REGISTRY STATUS & RECOVERY */}
        {activeTab === 'registry' && (
          <div role="tabpanel" aria-label="Registry and Recovery" className="space-y-5">
            {/* Quick By-ID Recovery / Revocation Card */}
            <section className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-base font-bold text-[#0B1528]">
                    Direct Recovery &amp; Revocation by Credential ID
                  </h2>
                  <p className="text-xs text-slate-500">
                    Confirm SENT delivery without token rotation or immediately revoke a compromised or erroneous credential.
                  </p>
                </div>
              </div>
              <div className="flex flex-col sm:flex-row gap-2.5">
                <Input
                  aria-label="Credential ID for direct recovery or revocation"
                  value={manualCertId}
                  onChange={(e) => setManualCertId(e.target.value)}
                  placeholder="Enter Credential ID (e.g. EIH-CRED-2026-AB12CD)"
                  className="font-mono text-xs sm:text-sm max-w-md bg-white"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={!manualCertId.trim() || busyKey === `sent:${manualCertId.trim().toUpperCase()}`}
                  onClick={() => void handleRetrySentStatus(manualCertId)}
                  className="border-slate-300"
                >
                  <MailCheck className="h-4 w-4 mr-1.5" />
                  <span>Retry SENT Status Only</span>
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  disabled={!manualCertId.trim()}
                  onClick={() => {
                    setRevokeTargetId(manualCertId.trim().toUpperCase());
                    setRevokeReason('');
                  }}
                >
                  <ShieldX className="h-4 w-4 mr-1.5" />
                  <span>Revoke Credential</span>
                </Button>
              </div>
            </section>

            {/* Enterprise Registry Table */}
            <section className="rounded-2xl border border-slate-200/90 bg-white shadow-xs overflow-hidden">
              <div className="px-5 sm:px-6 py-4 border-b border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#FAFBFD]">
                <div>
                  <h2 className="font-display text-base sm:text-lg font-bold text-[#0B1528]">
                    Credential Registry Status
                  </h2>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Registry initialized: <span className="font-semibold">{registryInitialized ? 'Yes' : 'Not yet (run initCredentialPlatform in GAS)'}</span>. Raw tokens and SHA-256 hashes are withheld.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative">
                    <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
                    <Input
                      aria-label="Search credentials by ID, recipient name, title, or category"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search ID, name, title..."
                      className="pl-8 h-8 text-xs w-52 bg-white"
                    />
                  </div>
                  <select
                    aria-label="Filter credential status"
                    value={statusFilter}
                    onChange={(e) =>
                      setStatusFilter(e.target.value as 'ALL' | 'VALID' | 'REVOKED' | 'FAILED')
                    }
                    className="h-8 rounded-md border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700"
                  >
                    <option value="ALL">All</option>
                    <option value="VALID">VALID</option>
                    <option value="REVOKED">REVOKED</option>
                    <option value="FAILED">Needs Recovery</option>
                  </select>
                </div>
              </div>

              <div className="p-5 sm:p-6">
                {filteredCredentials.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">
                    No credentials match the current filter.
                  </div>
                ) : (
                  <div className="overflow-x-auto -mx-2 px-2">
                    <table className="w-full text-left text-xs sm:text-sm border-collapse">
                      <thead>
                        <tr className="border-b border-slate-200 text-slate-500 uppercase text-[11px] tracking-wider">
                          <th className="py-3 pr-4 font-semibold">Credential ID</th>
                          <th className="py-3 pr-4 font-semibold">Participant</th>
                          <th className="py-3 pr-4 font-semibold">Program</th>
                          <th className="py-3 pr-4 font-semibold">Issue Date</th>
                          <th className="py-3 pr-4 font-semibold">Credential Status</th>
                          <th className="py-3 pr-4 font-semibold">Verification Status</th>
                          <th className="py-3 pr-4 font-semibold">Delivery Status</th>
                          <th className="py-3 text-right font-semibold">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {paginatedCredentials.map((item) => {
                          const isRevoked = item.status === 'REVOKED';
                          const isSent = item.deliveryState === 'SENT';
                          const isNeedsRecovery =
                            item.deliveryState === 'PDF_FAILED' ||
                            item.deliveryState === 'EMAIL_FAILED' ||
                            item.deliveryState === 'RESERVED';

                          return (
                            <tr key={item.certificateId} className="hover:bg-slate-50/70 transition-colors">
                              <td className="py-3.5 pr-4 align-top whitespace-nowrap">
                                <div className="font-mono text-xs font-bold text-[#0B1528]">
                                  {item.certificateId}
                                </div>
                                <span className="mt-1 inline-block rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700">
                                  {item.category}
                                </span>
                              </td>
                              <td className="py-3.5 pr-4 align-top font-semibold text-[#0B1528]">
                                {item.participantName}
                              </td>
                              <td className="py-3.5 pr-4 align-top text-xs text-slate-700 max-w-[240px]">
                                {item.credentialTitle}
                              </td>
                              <td className="py-3.5 pr-4 align-top font-mono text-xs text-slate-600 whitespace-nowrap tabular-nums">
                                {item.issueDate}
                              </td>
                              <td className="py-3.5 pr-4 align-top">
                                <span
                                  className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                                    isRevoked
                                      ? 'bg-rose-100 text-rose-800'
                                      : 'bg-emerald-100 text-emerald-800'
                                  }`}
                                >
                                  {item.status}
                                </span>
                              </td>
                              <td className="py-3.5 pr-4 align-top">
                                <span
                                  className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                                    isRevoked
                                      ? 'bg-rose-50 text-rose-700 border border-rose-200'
                                      : 'bg-blue-50 text-[#172D4D] border border-blue-200'
                                  }`}
                                >
                                  {isRevoked ? 'Revoked / Blocked' : 'QR Active'}
                                </span>
                              </td>
                              <td className="py-3.5 pr-4 align-top">
                                <span
                                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                                    isSent
                                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                      : isNeedsRecovery
                                        ? 'bg-amber-100 text-amber-800'
                                        : 'bg-slate-100 text-slate-700'
                                  }`}
                                >
                                  {item.deliveryState || 'UNKNOWN'}
                                </span>
                              </td>
                              <td className="py-3.5 text-right align-top">
                                <div className="inline-flex flex-wrap justify-end gap-1.5">
                                  {!isRevoked && isNeedsRecovery && (
                                    <Button
                                      type="button"
                                      variant="outline"
                                      size="sm"
                                      className="h-7 text-xs border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100"
                                      onClick={() =>
                                        openRecoveryDialog(
                                          item,
                                          item.deliveryState === 'EMAIL_FAILED' ? 'retryEmail' : 'retryPdf'
                                        )
                                      }
                                    >
                                      <Send className="h-3 w-3 mr-1" />
                                      <span>
                                        {item.deliveryState === 'EMAIL_FAILED' ? 'Retry Email' : 'Retry PDF'}
                                      </span>
                                    </Button>
                                  )}
                                  {!isRevoked && !isSent && (
                                    <Button
                                      type="button"
                                      variant="outline"
                                      size="sm"
                                      className="h-7 text-xs border-slate-300"
                                      disabled={busyKey === `sent:${item.certificateId}`}
                                      onClick={() => void handleRetrySentStatus(item.certificateId)}
                                    >
                                      <MailCheck className="h-3 w-3 mr-1" />
                                      <span>Mark SENT</span>
                                    </Button>
                                  )}
                                  {!isRevoked && (
                                    <>
                                      <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        className="h-7 text-xs border-slate-300"
                                        onClick={() => prefillRotateFromRegistry(item)}
                                      >
                                        <RotateCw className="h-3 w-3 mr-1" />
                                        <span>Rotate</span>
                                      </Button>
                                      <Button
                                        type="button"
                                        variant="destructive"
                                        size="sm"
                                        className="h-7 text-xs"
                                        onClick={() => {
                                          setRevokeTargetId(item.certificateId);
                                          setRevokeReason('');
                                        }}
                                      >
                                        <ShieldX className="h-3 w-3 mr-1" />
                                        <span>Revoke</span>
                                      </Button>
                                    </>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}

                {filteredCredentials.length > REGISTRY_PAGE_SIZE && (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-4 mt-4 border-t border-slate-100 text-xs text-slate-600">
                    <span>
                      Showing {(safeRegistryPage - 1) * REGISTRY_PAGE_SIZE + 1}–
                      {Math.min(safeRegistryPage * REGISTRY_PAGE_SIZE, filteredCredentials.length)} of{' '}
                      {filteredCredentials.length} credentials (Page {safeRegistryPage} of {totalRegistryPages})
                    </span>
                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-7 text-xs border-slate-300"
                        disabled={safeRegistryPage <= 1}
                        onClick={() => setRegistryPage((p) => Math.max(1, p - 1))}
                      >
                        Previous
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-7 text-xs border-slate-300"
                        disabled={safeRegistryPage >= totalRegistryPages}
                        onClick={() => setRegistryPage((p) => Math.min(totalRegistryPages, p + 1))}
                      >
                        Next
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </section>
          </div>
        )}
      </main>

      {/* Token Rotation Confirmation Dialog */}
      <Dialog open={confirmRotateOpen} onOpenChange={setConfirmRotateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm Force Token Rotation</DialogTitle>
            <DialogDescription>
              Rotating issues a new 256-bit verification token for <strong>{formName || formEmail}</strong> and immediately invalidates any previously printed QR codes or URLs. Proceed only if replacing an undelivered or compromised credential.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setConfirmRotateOpen(false)}>
              Cancel
            </Button>
            <Button
              type="button"
              className="bg-[#172D4D] hover:bg-[#0B1528] text-white"
              disabled={busyKey === `form:${formMode}`}
              onClick={() => {
                setConfirmRotateOpen(false);
                void submitManualIssuance();
              }}
            >
              Confirm Rotation &amp; Re-deliver
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Safe Retry Recovery Dialog */}
      <Dialog open={Boolean(recoveryTarget)} onOpenChange={(open) => !open && setRecoveryTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {recoveryMode === 'retryEmail' ? 'Retry Failed Email' : 'Retry Failed PDF'} ·{' '}
              {recoveryTarget?.certificateId}
            </DialogTitle>
            <DialogDescription>
              For recipient privacy, CredentialRegistry stores only a SHA-256 sourceKeyHash and no emails. Enter the original Event ID and Recipient Email so the server can verify ownership against {recoveryTarget?.certificateId}, rotate the token safely, and complete delivery without creating a duplicate credential.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleConfirmRecovery} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="recovery-event-id">Original Event / Program ID</Label>
              <Input
                id="recovery-event-id"
                required
                value={recoveryEventId}
                onChange={(e) => setRecoveryEventId(e.target.value)}
                placeholder="e.g. COHORT-2026-12"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="recovery-email">Original Recipient Email</Label>
              <Input
                id="recovery-email"
                type="email"
                required
                value={recoveryEmail}
                onChange={(e) => setRecoveryEmail(e.target.value)}
                placeholder="participant@example.com"
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setRecoveryTarget(null)}>
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={
                  !recoveryTarget ||
                  busyKey === `recover:${recoveryTarget.certificateId}` ||
                  !recoveryEventId.trim() ||
                  !recoveryEmail.trim()
                }
                className="bg-[#172D4D] text-white"
              >
                {recoveryMode === 'retryEmail' ? 'Verify & Retry Email' : 'Verify & Retry PDF'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Revoke Dialog */}
      <Dialog open={Boolean(revokeTargetId)} onOpenChange={(open) => !open && setRevokeTargetId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Revoke Credential {revokeTargetId}</DialogTitle>
            <DialogDescription>
              Revocation takes effect immediately on all public verification checks. Private revocation reasons are stored internally and never shown publicly.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleConfirmRevoke} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="revoke-reason-input">Internal Revocation Reason</Label>
              <Input
                id="revoke-reason-input"
                required
                minLength={3}
                maxLength={300}
                value={revokeReason}
                onChange={(e) => setRevokeReason(e.target.value)}
                placeholder="e.g. Issued with incorrect participant record"
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setRevokeTargetId(null)}>
                Cancel
              </Button>
              <Button
                type="submit"
                variant="destructive"
                disabled={busyKey === `revoke:${revokeTargetId}` || revokeReason.trim().length < 3}
              >
                Confirm Revocation
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Reject Eligible Candidate Dialog */}
      <Dialog
        open={Boolean(rejectCandidateTarget)}
        onOpenChange={(open) => !open && setRejectCandidateTarget(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              Reject Issuance · {rejectCandidateTarget?.participantName}
            </DialogTitle>
            <DialogDescription>
              Blocks credential issuance for {rejectCandidateTarget?.recipientEmail} until an administrator explicitly restores approval.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleConfirmRejectCandidate} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="reject-candidate-reason">Rejection Reason</Label>
              <Input
                id="reject-candidate-reason"
                required
                minLength={3}
                maxLength={300}
                value={rejectCandidateReason}
                onChange={(e) => setRejectCandidateReason(e.target.value)}
                placeholder="e.g. Attendance discrepancy requires manual review"
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setRejectCandidateTarget(null)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="destructive"
                disabled={
                  !rejectCandidateTarget ||
                  busyKey === `cand:${rejectCandidateTarget.recipientEmail}:reject` ||
                  rejectCandidateReason.trim().length < 3
                }
              >
                Confirm Rejection
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <SiteFooter />
    </div>
  );
}
