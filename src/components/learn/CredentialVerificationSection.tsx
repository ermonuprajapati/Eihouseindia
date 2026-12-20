'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  AlertCircle,
  ArrowRight,
  Award,
  CheckCircle2,
  KeyRound,
  Loader2,
  ShieldAlert,
  ShieldCheck,
  ShieldX,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  CREDENTIAL_CATEGORY_LABELS,
  DEFAULT_ISSUER_NAME,
  extractVerificationToken,
  isValidCertificateId,
  normalizeCertificateId,
  type CertificateVerificationResponse,
} from '@/modules/certificates/certificate-shared';
import { formatCredentialDisplayDate } from '@/modules/certificates/credential-sharing';

export function CredentialVerificationSection() {
  const searchParams = useSearchParams();
  const sectionRef = useRef<HTMLElement | null>(null);
  const autoVerifiedTokenRef = useRef<string | null>(null);

  const [inputValue, setInputValue] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorNotice, setErrorNotice] = useState<string | null>(null);
  const [verifiedToken, setVerifiedToken] = useState<string | null>(null);
  const [result, setResult] = useState<CertificateVerificationResponse | null>(null);

  const verifyWithToken = useCallback(async (rawToken: string) => {
    setLoading(true);
    setErrorNotice(null);
    setResult(null);
    setVerifiedToken(null);

    try {
      const res = await fetch('/api/certificates/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: rawToken }),
        cache: 'no-store',
      });

      const data = (await res.json().catch(() => null)) as
        | (CertificateVerificationResponse & { error?: string })
        | null;

      if (!res.ok) {
        setErrorNotice(
          data?.error || 'Unable to verify credential right now. Please try again shortly.'
        );
        return;
      }

      if (data) {
        setResult(data);
        if (data.status === 'VALID' || data.status === 'REVOKED') {
          setVerifiedToken(rawToken);
        }
      }
    } catch {
      setErrorNotice('Network error while verifying credential. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const rawVerifyParam = searchParams.get('verify') || searchParams.get('token');
    if (!rawVerifyParam) return;

    const extractedToken = extractVerificationToken(rawVerifyParam);
    if (extractedToken) {
      if (autoVerifiedTokenRef.current === extractedToken) return;
      autoVerifiedTokenRef.current = extractedToken;
      setInputValue(extractedToken);
      if (typeof sectionRef.current?.scrollIntoView === 'function') {
        sectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
      void verifyWithToken(extractedToken);
      return;
    }

    const normalizedId = normalizeCertificateId(rawVerifyParam);
    if (typeof sectionRef.current?.scrollIntoView === 'function') {
      sectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    if (isValidCertificateId(normalizedId)) {
      setErrorNotice(
        'Public verification requires the credential’s unique QR verification link or 256-bit verification token. Verification by Certificate ID alone is not permitted.'
      );
    } else {
      setErrorNotice(
        'Invalid verification link or token. Please scan the official QR code on your certificate.'
      );
    }
  }, [searchParams, verifyWithToken]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = inputValue.trim();
    if (!trimmed) {
      setErrorNotice('Please paste your credential verification link or 256-bit token.');
      setResult(null);
      return;
    }

    const extractedToken = extractVerificationToken(trimmed);
    if (!extractedToken) {
      setResult(null);
      const normalized = normalizeCertificateId(trimmed);
      if (isValidCertificateId(normalized)) {
        setErrorNotice(
          'Verification by Certificate ID alone is disabled for privacy. Please paste the full credential verification URL (e.g. https://eihouseindia.in/credentials/...) or scan the QR code.'
        );
      } else {
        setErrorNotice(
          'Please enter a valid EI House credential verification URL or 256-bit verification token.'
        );
      }
      return;
    }

    await verifyWithToken(extractedToken);
  };

  return (
    <section
      id="verify-certificate"
      ref={sectionRef}
      aria-label="Verify EI House Digital Credential"
      className="scroll-mt-20 py-14 sm:py-16 border-b border-slate-200 bg-slate-50 ei-grid-surface"
    >
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="text-center space-y-2.5">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 border border-amber-300/80 px-3 py-0.5 text-xs font-bold text-[#B45309]">
            <Award className="h-3.5 w-3.5" />
            <span>Universal Digital Credential Verification</span>
          </span>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0B1528]">
            Verify an EI House Certificate or Credential
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 max-w-2xl mx-auto leading-relaxed">
            Scan the QR code on an official EI House certificate or paste the permanent verification
            link below to confirm authenticity across Webinars, Courses, Internships, Workshops, and Training programs.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-2 shadow-sm focus-within:border-[#1D4ED8]/50 focus-within:ring-2 focus-within:ring-[#1D4ED8]/10 transition-all">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <div className="relative flex-1 min-w-0">
                <KeyRound
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
                />
                <Input
                  type="text"
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  placeholder="Paste verification link or Certificate ID"
                  aria-label="Credential verification link or token"
                  className="h-11 w-full border-0 bg-transparent pl-10 pr-9 font-mono placeholder:font-sans text-xs sm:text-sm shadow-none focus-visible:ring-0 focus-visible:ring-offset-0"
                />
                {inputValue && (
                  <button
                    type="button"
                    onClick={() => {
                      setInputValue('');
                      setErrorNotice(null);
                      setResult(null);
                      setVerifiedToken(null);
                    }}
                    aria-label="Clear verification input"
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
              <Button
                type="submit"
                disabled={loading}
                className="h-11 w-full sm:w-auto rounded-xl bg-[#05080F] hover:bg-[#172D4D] text-white font-semibold px-5 shrink-0 ei-btn-glow"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />
                    <span>Verifying...</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck className="h-4 w-4 mr-1.5 text-[#F59E0B]" />
                    <span>Verify Credential</span>
                  </>
                )}
              </Button>
            </div>
          </div>

          {errorNotice && (
            <div
              role="alert"
              className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs sm:text-sm text-amber-900 flex items-start gap-2.5 shadow-2xs"
            >
              <AlertCircle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
              <span>{errorNotice}</span>
            </div>
          )}

          {result && result.status === 'INVALID' && (
            <div
              role="status"
              className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3.5 text-xs sm:text-sm text-rose-900 flex items-start gap-2.5 shadow-2xs"
            >
              <ShieldX className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Invalid Credential</p>
                <p className="text-rose-800 mt-0.5">
                  No active or revoked credential matches this verification token.
                </p>
              </div>
            </div>
          )}

          {result && result.status === 'REVOKED' && (
            <div
              role="status"
              className="rounded-xl border border-amber-300 bg-amber-50 p-4 sm:p-5 space-y-3 shadow-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-amber-900 font-bold text-sm">
                  <ShieldAlert className="h-5 w-5 text-amber-600" />
                  <span>Credential Revoked</span>
                </div>
                <span className="rounded-full bg-rose-600 text-white text-[11px] font-bold px-2.5 py-0.5 uppercase">
                  REVOKED
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-700">
                {result.certificateId && (
                  <div>
                    <strong>Credential ID:</strong>{' '}
                    <span className="font-mono break-all">{result.certificateId}</span>
                  </div>
                )}
                {result.participantName && (
                  <div>
                    <strong>Recipient:</strong> {result.participantName}
                  </div>
                )}
                <div>
                  <strong>Program:</strong> {result.credentialTitle || result.webinarTitle || '—'}
                </div>
                <div>
                  <strong>Issuer:</strong> {result.issuerName || DEFAULT_ISSUER_NAME}
                </div>
              </div>
            </div>
          )}

          {result && result.status === 'VALID' && result.valid && (
            <div
              role="status"
              className="rounded-2xl border border-emerald-200 bg-white overflow-hidden shadow-sm"
            >
              <div className="bg-emerald-50/90 border-b border-emerald-200 px-4 py-3 sm:px-5 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-emerald-900 font-bold text-sm">
                  <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                  <span>Verified Authentic Credential</span>
                </div>
                <span className="rounded-full bg-emerald-700 text-white text-[11px] font-bold px-2.5 py-0.5 uppercase">
                  VALID
                </span>
              </div>

              <div className="p-4 sm:p-5 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm text-slate-800">
                  <div>
                    <span className="text-slate-500 block text-[11px] uppercase font-semibold">
                      Recipient
                    </span>
                    <span className="font-bold text-[#0B1528]">{result.participantName}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[11px] uppercase font-semibold">
                      Credential ID
                    </span>
                    <span className="font-mono font-bold text-[#0B1528] break-all">
                      {result.certificateId}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[11px] uppercase font-semibold">
                      Program / Category
                    </span>
                    <span className="font-semibold text-[#0B1528]">
                      {result.credentialTitle || result.webinarTitle}
                      {result.category
                        ? ` (${CREDENTIAL_CATEGORY_LABELS[result.category]})`
                        : ''}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[11px] uppercase font-semibold">
                      Issued By &amp; Date
                    </span>
                    <span className="font-medium text-slate-700">
                      {result.issuerName || DEFAULT_ISSUER_NAME} &middot;{' '}
                      {formatCredentialDisplayDate(result.issueDate)}
                    </span>
                  </div>
                </div>

                {verifiedToken && (
                  <div className="pt-1">
                    <Button asChild size="sm" className="bg-[#172D4D] hover:bg-[#0B1528] text-white">
                      <Link href={`/credentials/${verifiedToken}`}>
                        <span>Open Branded Credential &amp; Share Options</span>
                        <ArrowRight className="h-3.5 w-3.5 ml-1.5" />
                      </Link>
                    </Button>
                  </div>
                )}
              </div>
            </div>
          )}
        </form>
      </div>
    </section>
  );
}
