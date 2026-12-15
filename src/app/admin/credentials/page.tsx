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

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'VALID' | 'REVOKED' | 'FAILED'>('ALL');
  const [registryPage, setRegistryPage] = useState(1);

  // Manual issuance / rotation form state
  const [formCategory, setFormCategory] = useState<CredentialCategory>('WEBINAR');
  const [formEventId, setFormEventId] = useState('');
  const [formTitle, setFormTitle] = useState('');
  const [formName, setFormName] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formIssueDate, setFormIssueDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [formTemplateKey, setFormTemplateKey] = useState('');
  const [formExpectedCertId, setFormExpectedCertId] = useState('');
  const [formMode, setFormMode] = useState<'issue' | 'rotate' | 'retryPdf' | 'retryEmail'>('issue');
  const [lastOutcome, setLastOutcome] = useState<{
    ok: boolean;
    outcome: string;
    certificateId?: string;
    message: string;
  } | null>(null);

  // Quick ID recovery / revocation / failed delivery recovery modal state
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

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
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

  useEffect(() => {
    setRegistryPage(1);
  }, [searchQuery, statusFilter]);

  if (authLoading) {
    return (
      <div className="min-h-screen flex flex-col bg-[#FAFBFD]">
        <SiteHeader />
        <main className="flex-1 mx-auto w-full max-w-6xl px-4 py-12 space-y-4">
          <Skeleton className="h-10 w-72" />
          <Skeleton className="h-64 w-full" />
        </main>
        <SiteFooter />
      </div>
    );
  }

  if (!firebaseUser || !isAdmin) {
    return (
      <div className="min-h-screen flex flex-col bg-[#FAFBFD]">
        <SiteHeader />
        <main className="flex-1 flex items-center justify-center px-4 py-16">
          <div className="max-w-md w-full rounded-2xl border border-rose-200 bg-white p-8 text-center shadow-sm space-y-4">
            <ShieldAlert className="h-10 w-10 text-rose-600 mx-auto" />
            <h1 className="font-display text-xl font-bold text-[#0B1528]">Administrator Access Required</h1>
            <p className="text-sm text-slate-600">
              Only authorized EI House administrators can manage digital credentials.
            </p>
            <Button asChild variant="outline">
              <Link href="/admin">Return to Admin Panel</Link>
            </Button>
          </div>
        </main>
        <SiteFooter />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFBFD]">
      <SiteHeader />

      <main className="flex-1 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Top Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <Button asChild variant="ghost" size="sm" className="-ml-2 text-slate-600">
              <Link href="/admin">
                <ArrowLeft className="h-4 w-4 mr-1.5" />
                <span>Back to Admin Console</span>
              </Link>
            </Button>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0B1528] flex items-center gap-2.5">
              <Award className="h-7 w-7 text-[#F59E0B]" />
              <span>Universal Digital Credential Manager</span>
            </h1>
            <p className="text-xs sm:text-sm text-slate-600">
              Preview eligible participants, issue cryptographically verified credentials, recover failed deliveries, rotate tokens, or revoke access.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${
                systemStatus === 'ENABLED'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  : 'border-amber-200 bg-amber-50 text-amber-800'
              }`}
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Legacy System: {systemStatus}</span>
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void loadWorkspace(true)}
              disabled={loading}
            >
              <RefreshCw className={`h-4 w-4 mr-1.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </Button>
          </div>
        </div>

        {/* Configuration / Backend Notice */}
        {(eligibleError || statusError) && (
          <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs sm:text-sm text-amber-950 flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-bold">Google Apps Script Backend Notice</p>
              <p>{eligibleError || statusError}</p>
              <p className="text-xs text-amber-800">
                Ensure <code>GAS_CERT_VERIFY_URL</code> and <code>GAS_CERT_VERIFY_SECRET</code> are configured and <code>initCredentialPlatform()</code> has been run in Apps Script.
              </p>
            </div>
          </div>
        )}

        {/* Navigation Tabs */}
        <div role="tablist" aria-label="Credential management sections" className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
          <Button
            type="button"
            role="tab"
            aria-selected={activeTab === 'eligible'}
            variant={activeTab === 'eligible' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setActiveTab('eligible')}
            className={activeTab === 'eligible' ? 'bg-[#0B1528] text-white' : ''}
          >
            <UserCheck className="h-4 w-4 mr-1.5" />
            <span>Eligible Candidates ({eligible.length})</span>
          </Button>
          <Button
            type="button"
            role="tab"
            aria-selected={activeTab === 'issue'}
            variant={activeTab === 'issue' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setActiveTab('issue')}
            className={activeTab === 'issue' ? 'bg-[#0B1528] text-white' : ''}
          >
            <Send className="h-4 w-4 mr-1.5" />
            <span>Issue / Rotate Credential</span>
          </Button>
          <Button
            type="button"
            role="tab"
            aria-selected={activeTab === 'registry'}
            variant={activeTab === 'registry' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setActiveTab('registry')}
            className={activeTab === 'registry' ? 'bg-[#0B1528] text-white' : ''}
          >
            <ShieldCheck className="h-4 w-4 mr-1.5" />
            <span>Registry &amp; Recovery ({credentials.length})</span>
          </Button>
        </div>

        {/* Last Outcome Banner */}
        {lastOutcome && (
          <div
            className={`rounded-xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm ${
              lastOutcome.ok
                ? 'border-emerald-200 bg-emerald-50 text-emerald-950'
                : 'border-rose-200 bg-rose-50 text-rose-950'
            }`}
          >
            <div className="space-y-0.5">
              <p className="font-bold">
                Outcome: {lastOutcome.outcome}
                {lastOutcome.certificateId ? ` · ${lastOutcome.certificateId}` : ''}
              </p>
              <p className="text-xs opacity-90">{lastOutcome.message}</p>
            </div>
            {lastOutcome.outcome === 'SENT_STATUS_UPDATE_FAILED' && lastOutcome.certificateId && (
              <Button
                type="button"
                size="sm"
                onClick={() => void handleRetrySentStatus(lastOutcome.certificateId!)}
                disabled={busyKey === `sent:${lastOutcome.certificateId}`}
                className="bg-[#172D4D] text-white shrink-0"
              >
                <MailCheck className="h-4 w-4 mr-1.5" />
                <span>Retry SENT Status Only (No Resend)</span>
              </Button>
            )}
          </div>
        )}

        {/* TAB 1: ELIGIBLE CANDIDATES */}
        {activeTab === 'eligible' && (
          <section role="tabpanel" aria-label="Eligible Candidates" className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-bold text-[#0B1528]">
                  Eligible Webinar / Program Candidates
                </h2>
                <p className="text-xs text-slate-600">
                  Evaluated with existing eligibility rules (PRESENT, VERIFIED ATTENDANCE, Verified By non-empty, Attendance &ge; 75%). Scanned rows: {totalScanned}. Approved template:{' '}
                  {approvedTemplateConfigured ? 'Configured' : 'Default Copy'}.
                </p>
              </div>
            </div>

            {loading ? (
              <div className="space-y-2">
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
              </div>
            ) : eligibleCode === 'ELIGIBILITY_SCHEMA_NOT_VERIFIED' ? (
              <div className="rounded-xl border border-amber-300 bg-amber-50 p-5 space-y-2 text-xs sm:text-sm text-amber-950">
                <p className="font-bold">Legacy Webinar Eligibility Failed Closed (ELIGIBILITY_SCHEMA_NOT_VERIFIED)</p>
                <p>
                  Legacy webinar candidate preview is disabled until <code>Code.gs</code> is audited and <code>EIH_LEGACY_ELIGIBILITY_VERIFIED</code> is configured in Apps Script. Non-webinar universal credentials (Course, Internship, Workshop, Training, Achievement, Other) remain fully available in the <strong>Issue / Rotate Credential</strong> tab.
                </p>
                {unverifiedConditions.length > 0 && (
                  <ul className="list-disc pl-5 text-xs text-amber-900 space-y-0.5">
                    {unverifiedConditions.map((cond) => (
                      <li key={cond}>{cond}</li>
                    ))}
                  </ul>
                )}
              </div>
            ) : eligible.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">
                No eligible candidates found in the connected spreadsheet right now.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500 uppercase text-[11px]">
                      <th className="py-2.5 pr-4">Participant</th>
                      <th className="py-2.5 pr-4">Program / Event</th>
                      <th className="py-2.5 pr-4">Attendance</th>
                      <th className="py-2.5 pr-4">Registry Status</th>
                      <th className="py-2.5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {eligible.map((c) => {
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
                        <tr key={`${c.eventId}-${c.recipientEmail}`}>
                          <td className="py-3 pr-4">
                            <div className="font-semibold text-[#0B1528]">{c.participantName}</div>
                            <div className="text-xs text-slate-500">{c.recipientEmail}</div>
                          </td>
                          <td className="py-3 pr-4">
                            <div className="font-medium text-slate-800">{c.credentialTitle}</div>
                            <div className="text-xs text-slate-500">
                              {c.eventId} · {c.issueDate}
                            </div>
                          </td>
                          <td className="py-3 pr-4">
                            <div className="font-mono font-semibold text-emerald-700">
                              {c.attendancePercent}%
                            </div>
                            <div className="text-[11px] text-slate-500">By: {c.verifiedBy}</div>
                          </td>
                          <td className="py-3 pr-4">
                            <div className="flex flex-wrap items-center gap-1.5">
                              {c.existingCertificateId && (
                                <span className="font-mono text-xs text-slate-700">
                                  {c.existingCertificateId}
                                </span>
                              )}
                              <span
                                className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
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
                              <div className="text-[11px] text-rose-700 mt-0.5">
                                {c.adminDecisionReason}
                              </div>
                            )}
                            {c.legacyCertificateId && (
                              <div className="text-[11px] text-slate-500 mt-0.5">
                                Legacy: {c.legacyCertificateId}
                              </div>
                            )}
                          </td>
                          <td className="py-3 text-right">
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
                              >
                                <RotateCcw className="h-3.5 w-3.5 mr-1" />
                                <span>Restore Approval</span>
                              </Button>
                            ) : (
                              <div className="inline-flex items-center justify-end gap-2">
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  disabled={busyKey === `cand:${c.recipientEmail}:reject`}
                                  onClick={() => {
                                    setRejectCandidateTarget(c);
                                    setRejectCandidateReason('');
                                  }}
                                  className="text-rose-700 border-rose-200 hover:bg-rose-50"
                                >
                                  <Ban className="h-3.5 w-3.5 mr-1" />
                                  <span>Reject</span>
                                </Button>
                                <Button
                                  type="button"
                                  size="sm"
                                  disabled={busyKey === key}
                                  onClick={() => void handleCandidateIssue(c, actionType)}
                                  className="bg-[#172D4D] hover:bg-[#0B1528] text-white"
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
          </section>
        )}

        {/* TAB 2: ISSUE / ROTATE FORM */}
        {activeTab === 'issue' && (
          <section role="tabpanel" aria-label="Issue or Rotate Credential" className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs max-w-3xl space-y-5">
            <div>
              <h2 className="font-display text-lg font-bold text-[#0B1528]">
                Issue or Rotate Universal Credential
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                Supports Webinars, Courses, Internships, Workshops, Training, Achievements, and Other credentials. Token generation and SHA-256 hashing run strictly on the Node.js server.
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
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                  <strong>Token Rotation Notice:</strong> Rotating retains the same Credential ID (<code>EIH-CRED-...</code>) and immediately invalidates the previous verification URL &amp; QR code.
                </div>
              )}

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
            </form>
          </section>
        )}

        {/* TAB 3: REGISTRY STATUS & RECOVERY */}
        {activeTab === 'registry' && (
          <div role="tabpanel" aria-label="Registry and Recovery" className="space-y-6">
            {/* Quick By-ID Recovery / Revocation Card */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
              <h2 className="font-display text-base font-bold text-[#0B1528]">
                Direct Recovery &amp; Revocation by Credential ID
              </h2>
              <div className="flex flex-col sm:flex-row gap-3">
                <Input
                  aria-label="Credential ID for direct recovery or revocation"
                  value={manualCertId}
                  onChange={(e) => setManualCertId(e.target.value)}
                  placeholder="Enter Credential ID (e.g. EIH-CRED-2026-AB12CD)"
                  className="font-mono text-xs sm:text-sm max-w-md"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={!manualCertId.trim() || busyKey === `sent:${manualCertId.trim().toUpperCase()}`}
                  onClick={() => void handleRetrySentStatus(manualCertId)}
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
              <p className="text-[11px] text-slate-500">
                &ldquo;Retry SENT Status Only&rdquo; updates the registry state to SENT without rotating the verification token or resending email.
              </p>
            </section>

            {/* Registry Table */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-lg font-bold text-[#0B1528]">
                    Credential Registry Status
                  </h2>
                  <p className="text-xs text-slate-600">
                    Registry initialized: {registryInitialized ? 'Yes' : 'Not yet (run initCredentialPlatform in GAS)'}. Token hashes and raw tokens are never displayed.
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
                      className="pl-8 h-8 text-xs w-52"
                    />
                  </div>
                  <select
                    aria-label="Filter credential status"
                    value={statusFilter}
                    onChange={(e) =>
                      setStatusFilter(e.target.value as 'ALL' | 'VALID' | 'REVOKED' | 'FAILED')
                    }
                    className="h-8 rounded-md border border-slate-200 bg-white px-2.5 text-xs"
                  >
                    <option value="ALL">All</option>
                    <option value="VALID">VALID</option>
                    <option value="REVOKED">REVOKED</option>
                    <option value="FAILED">Needs Recovery</option>
                  </select>
                </div>
              </div>

              {filteredCredentials.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">
                  No credentials match the current filter.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs sm:text-sm border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500 uppercase text-[11px]">
                        <th className="py-2.5 pr-4">Credential ID</th>
                        <th className="py-2.5 pr-4">Recipient &amp; Program</th>
                        <th className="py-2.5 pr-4">Status</th>
                        <th className="py-2.5 pr-4">Delivery State</th>
                        <th className="py-2.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {paginatedCredentials.map((item) => (
                        <tr key={item.certificateId}>
                          <td className="py-3 pr-4 font-mono text-xs font-bold text-[#0B1528] whitespace-nowrap">
                            {item.certificateId}
                            <div className="text-[11px] font-sans font-normal text-slate-500">
                              {item.category} · {item.issueDate}
                            </div>
                          </td>
                          <td className="py-3 pr-4">
                            <div className="font-semibold text-[#0B1528]">{item.participantName}</div>
                            <div className="text-xs text-slate-600">{item.credentialTitle}</div>
                          </td>
                          <td className="py-3 pr-4">
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                                item.status === 'REVOKED'
                                  ? 'bg-rose-100 text-rose-800'
                                  : 'bg-emerald-100 text-emerald-800'
                              }`}
                            >
                              {item.status}
                            </span>
                          </td>
                          <td className="py-3 pr-4">
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                                item.deliveryState === 'SENT'
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  : item.deliveryState === 'PDF_FAILED' ||
                                      item.deliveryState === 'EMAIL_FAILED'
                                    ? 'bg-amber-100 text-amber-800'
                                    : 'bg-slate-100 text-slate-700'
                              }`}
                            >
                              {item.deliveryState || 'UNKNOWN'}
                            </span>
                          </td>
                          <td className="py-3 text-right">
                            <div className="inline-flex flex-wrap justify-end gap-1.5">
                              {item.status !== 'REVOKED' &&
                                (item.deliveryState === 'PDF_FAILED' ||
                                  item.deliveryState === 'EMAIL_FAILED' ||
                                  item.deliveryState === 'RESERVED') && (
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
                              {item.status !== 'REVOKED' && item.deliveryState !== 'SENT' && (
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  className="h-7 text-xs"
                                  disabled={busyKey === `sent:${item.certificateId}`}
                                  onClick={() => void handleRetrySentStatus(item.certificateId)}
                                >
                                  <MailCheck className="h-3 w-3 mr-1" />
                                  <span>Mark SENT</span>
                                </Button>
                              )}
                              {item.status !== 'REVOKED' && (
                                <>
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    className="h-7 text-xs"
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
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {filteredCredentials.length > REGISTRY_PAGE_SIZE && (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-t border-slate-200 pt-3 text-xs text-slate-600">
                  <span>
                    Showing {(safeRegistryPage - 1) * REGISTRY_PAGE_SIZE + 1}&ndash;
                    {Math.min(safeRegistryPage * REGISTRY_PAGE_SIZE, filteredCredentials.length)} of{' '}
                    {filteredCredentials.length} credentials (Page {safeRegistryPage} of{' '}
                    {totalRegistryPages})
                  </span>
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-7 text-xs"
                      disabled={safeRegistryPage <= 1}
                      onClick={() => setRegistryPage((p) => Math.max(1, p - 1))}
                    >
                      Previous
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-7 text-xs"
                      disabled={safeRegistryPage >= totalRegistryPages}
                      onClick={() => setRegistryPage((p) => Math.min(totalRegistryPages, p + 1))}
                    >
                      Next
                    </Button>
                  </div>
                </div>
              )}
            </section>
          </div>
        )}
      </main>

      {/* Failed PDF/Email Recovery Dialog */}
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
