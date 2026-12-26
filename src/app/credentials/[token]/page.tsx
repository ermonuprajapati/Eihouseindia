import { cache } from 'react';
import type { Metadata } from 'next';
import { headers } from 'next/headers';
import Link from 'next/link';
import Image from 'next/image';
import {
  AlertTriangle,
  ArrowLeft,
  Award,
  Building2,
  Calendar,
  ShieldAlert,
  ShieldCheck,
  ShieldX,
  UserCheck,
} from 'lucide-react';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { Button } from '@/components/ui/button';
import { CredentialSharePanel } from '@/components/credentials/CredentialSharePanel';
import { HeroBlueprintGrid } from '@/components/animations/HeroBlueprintGrid';
import { checkDistributedRateLimit } from '@/lib/rate-limit';
import { getCanonicalBaseUrl } from '@/lib/seo';
import {
  CREDENTIAL_CATEGORY_LABELS,
  DEFAULT_ISSUER_NAME,
  isValidVerificationToken,
  verifyCredentialByToken,
} from '@/modules/certificates/certificate-verify';
import { formatCredentialDisplayDate } from '@/modules/certificates/credential-sharing';

export const dynamic = 'force-dynamic';
export const maxDuration = 30;

const verifyCredentialForRequest = cache(async (rawToken: string) =>
  verifyCredentialByToken(rawToken)
);

const NEUTRAL_METADATA: Metadata = {
  title: 'Credential Verification',
  description:
    'Verify official digital credentials issued by Engineering Innovation House (EI House).',
  robots: {
    index: false,
    follow: false,
    nocache: true,
  },
  openGraph: {
    type: 'website',
    siteName: 'Engineering Innovation House',
    title: 'Credential Verification | Engineering Innovation House (EI House)',
    description:
      'Official digital credential verification desk for Engineering Innovation House (EI House).',
    images: [
      {
        url: '/images/learn/learn-hero.jpg',
        width: 1536,
        height: 1024,
        alt: 'Engineering Innovation House Credential Verification',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Credential Verification | Engineering Innovation House (EI House)',
    description:
      'Official digital credential verification desk for Engineering Innovation House (EI House).',
    images: ['/images/learn/learn-hero.jpg'],
  },
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ token: string }>;
}): Promise<Metadata> {
  const { token } = await params;
  if (!isValidVerificationToken(token)) {
    return NEUTRAL_METADATA;
  }

  const outcome = await verifyCredentialForRequest(token);
  if (!outcome.ok || outcome.data.status !== 'VALID' || !outcome.data.valid) {
    return NEUTRAL_METADATA;
  }

  const cred = outcome.data;
  const baseUrl = getCanonicalBaseUrl();
  const credentialUrl = `${baseUrl}/credentials/${token.trim()}`;
  const programTitle = cred.credentialTitle || cred.webinarTitle || 'Verified Engineering Credential';
  const holderName = cred.participantName || 'EI House Learner';
  const issuer = cred.issuerName || DEFAULT_ISSUER_NAME;
  const categoryLabel = cred.category
    ? CREDENTIAL_CATEGORY_LABELS[cred.category]
    : 'Verified Credential';

  const ogTitle = `Verified Credential: ${holderName} — ${programTitle}`;
  const ogDescription = `${holderName} earned a verified ${categoryLabel} credential for "${programTitle}" issued by ${issuer}${
    cred.certificateId ? ` (${cred.certificateId})` : ''
  }.`;

  return {
    title: `${holderName} — ${programTitle}`,
    description: ogDescription,
    robots: {
      index: false,
      follow: false,
      nocache: true,
    },
    openGraph: {
      type: 'website',
      url: credentialUrl,
      siteName: 'Engineering Innovation House',
      title: ogTitle,
      description: ogDescription,
      images: [
        {
          url: '/images/learn/learn-hero.jpg',
          width: 1536,
          height: 1024,
          alt: `${programTitle} — ${issuer} Verified Digital Credential`,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: ogTitle,
      description: ogDescription,
      images: ['/images/learn/learn-hero.jpg'],
    },
  };
}

const PAGE_RATE_LIMIT_MAX_REQUESTS = 30;
const PAGE_RATE_LIMIT_WINDOW_MS = 60 * 1000;

async function getPageClientIp(): Promise<string> {
  try {
    const hdrs = await headers();
    const cfIp = hdrs.get('cf-connecting-ip')?.trim();
    if (cfIp) return cfIp.slice(0, 64);
    const forwardedFor = hdrs.get('x-forwarded-for');
    if (forwardedFor) {
      const first = forwardedFor.split(',')[0]?.trim();
      if (first) return first.slice(0, 64);
    }
    const realIp = hdrs.get('x-real-ip')?.trim();
    if (realIp) return realIp.slice(0, 64);
  } catch {
    // Non-request context (e.g. unit test render)
  }
  return 'unknown';
}

export default async function BrandedCredentialPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const trimmedToken = typeof token === 'string' ? token.trim() : '';
  const baseUrl = getCanonicalBaseUrl();
  const credentialUrl = `${baseUrl}/credentials/${trimmedToken}`;

  const clientIp = await getPageClientIp();
  const rate =
    clientIp === 'unknown'
      ? { allowed: true }
      : await checkDistributedRateLimit(
          `cert-page:${clientIp}`,
          PAGE_RATE_LIMIT_MAX_REQUESTS,
          PAGE_RATE_LIMIT_WINDOW_MS
        );

  const outcome = rate.allowed
    ? await verifyCredentialForRequest(trimmedToken)
    : {
        ok: false as const,
        statusCode: 429,
        message: 'Too many verification requests. Please wait a moment and try again.',
      };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFBFD]">
      <SiteHeader />

      <main className="flex-1 py-12 sm:py-16">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <Button asChild variant="ghost" size="sm" className="text-slate-600 hover:text-[#0B1528] -ml-2">
              <Link href="/learn#verify-certificate">
                <ArrowLeft className="h-4 w-4 mr-1.5" />
                <span>Back to EI House Learn</span>
              </Link>
            </Button>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-[11px] font-mono uppercase tracking-wider text-slate-600 shadow-2xs">
              <ShieldCheck className="h-3.5 w-3.5 text-[#1D4ED8]" />
              <span>Official Credential Verification</span>
            </span>
          </div>

          {!outcome.ok ? (
            <section className="rounded-2xl border border-amber-200 bg-white p-8 text-center shadow-sm space-y-4">
              <div className="mx-auto h-14 w-14 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600">
                <AlertTriangle className="h-7 w-7" />
              </div>
              <h1 className="font-display text-2xl font-bold tracking-tight text-[#0B1528]">
                Verification Service Temporarily Unavailable
              </h1>
              <p className="text-sm text-slate-600 max-w-md mx-auto leading-relaxed">
                {outcome.message}
              </p>
              <Button asChild variant="outline" size="sm">
                <Link href="/learn">Return to Learn</Link>
              </Button>
            </section>
          ) : outcome.data.status === 'INVALID' ? (
            <section className="rounded-2xl border border-rose-200 bg-white p-8 sm:p-10 text-center shadow-sm space-y-4">
              <div className="mx-auto h-14 w-14 rounded-2xl bg-rose-50 border border-rose-200 flex items-center justify-center text-rose-600">
                <ShieldX className="h-7 w-7" />
              </div>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-rose-100 border border-rose-200 px-3 py-1 text-xs font-bold text-rose-800 uppercase tracking-wider">
                <span>Invalid Credential</span>
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0B1528]">
                Credential Could Not Be Verified
              </h1>
              <p className="text-sm text-slate-600 max-w-lg mx-auto leading-relaxed">
                This verification link is invalid, malformed, or has been rotated. Please scan the
                official QR code on the issued certificate or contact{' '}
                <Link href="/contact" className="text-[#1D4ED8] underline font-medium">
                  EI House Support
                </Link>
                .
              </p>
            </section>
          ) : outcome.data.status === 'REVOKED' ? (
            <section className="rounded-2xl border-2 border-amber-300 bg-white overflow-hidden shadow-md">
              <div className="bg-amber-950 text-white px-6 py-5 flex flex-wrap items-center justify-between gap-4 border-b border-amber-800">
                <div className="flex items-center gap-3">
                  <div className="h-11 w-11 rounded-xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-amber-300">
                    <ShieldAlert className="h-6 w-6" />
                  </div>
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-amber-300">
                      Credential Revoked
                    </p>
                    <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-white">
                      {outcome.data.credentialTitle || outcome.data.webinarTitle || 'EI House Credential'}
                    </h1>
                  </div>
                </div>
                <span className="rounded-full bg-rose-600 text-white text-xs font-bold px-3.5 py-1 uppercase tracking-wider">
                  REVOKED
                </span>
              </div>

              <div className="p-6 sm:p-8 space-y-5">
                <p className="text-sm text-slate-700 leading-relaxed">
                  This digital credential has been revoked by{' '}
                  <strong>{outcome.data.issuerName || DEFAULT_ISSUER_NAME}</strong> and is no longer valid.
                </p>

                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm">
                  {outcome.data.certificateId && (
                    <div>
                      <dt className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                        Credential ID
                      </dt>
                      <dd className="font-mono font-bold text-[#0B1528] mt-1 break-all">
                        {outcome.data.certificateId}
                      </dd>
                    </div>
                  )}
                  {outcome.data.participantName && (
                    <div>
                      <dt className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                        Recipient
                      </dt>
                      <dd className="font-semibold text-[#0B1528] mt-1">
                        {outcome.data.participantName}
                      </dd>
                    </div>
                  )}
                  <div>
                    <dt className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Original Issue Date
                    </dt>
                    <dd className="font-medium text-slate-700 mt-1">
                      {formatCredentialDisplayDate(outcome.data.issueDate)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Issuing Authority
                    </dt>
                    <dd className="font-medium text-slate-700 mt-1">
                      {outcome.data.issuerName || DEFAULT_ISSUER_NAME}
                    </dd>
                  </div>
                </dl>
              </div>
            </section>
          ) : (
            <>
              {/* Branded Verified Credential Card */}
              <section className="rounded-2xl border border-slate-200/80 bg-white overflow-hidden shadow-lg">
                <div className="relative overflow-hidden bg-[#05080F] text-white px-6 py-6 sm:px-8 sm:py-7 border-b border-[#F59E0B]/70">
                  <HeroBlueprintGrid variant="dark" className="opacity-35" />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-20 -right-20 h-60 w-60 rounded-full bg-[radial-gradient(circle,rgba(29,78,216,0.20)_0%,transparent_70%)] blur-2xl"
                  />
                  <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="h-12 w-12 rounded-xl bg-white p-1.5 shrink-0 shadow-sm ring-1 ring-white/20">
                        <Image
                          src="/images/logo.png"
                          alt="EI HOUSE Logo"
                          width={40}
                          height={40}
                          className="h-full w-full object-contain"
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-[#F59E0B]">
                          {outcome.data.issuerName || DEFAULT_ISSUER_NAME}
                        </p>
                        <p className="text-xs text-slate-300 mt-0.5">
                          {outcome.data.category
                            ? CREDENTIAL_CATEGORY_LABELS[outcome.data.category]
                            : 'Verified Digital Credential'}
                        </p>
                      </div>
                    </div>

                    <div className="inline-flex items-center gap-2 self-start sm:self-auto shrink-0 rounded-full bg-emerald-500/15 border border-emerald-400/50 px-3.5 py-1.5 text-xs font-bold text-emerald-200 backdrop-blur-xs">
                      <span aria-hidden="true" className="h-2 w-2 rounded-full bg-emerald-400 shrink-0" />
                      <ShieldCheck className="h-4 w-4 text-emerald-300 shrink-0" />
                      <span>VERIFIED &amp; VALID</span>
                    </div>
                  </div>
                </div>

                <div className="p-6 sm:p-8 space-y-6">
                  <div className="space-y-2">
                    <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B45309] bg-amber-50 border border-amber-200 rounded-full px-3 py-0.5">
                      <Award className="h-3.5 w-3.5 text-[#F59E0B]" />
                      <span>
                        {outcome.data.category
                          ? CREDENTIAL_CATEGORY_LABELS[outcome.data.category]
                          : 'Verified Credential'}
                      </span>
                    </div>
                    <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0B1528] leading-tight">
                      {outcome.data.credentialTitle ||
                        outcome.data.webinarTitle ||
                        'EI House Verified Credential'}
                    </h1>
                  </div>

                  <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-xl border border-slate-200/80 bg-slate-50/80 p-5">
                    <div className="space-y-1 min-w-0">
                      <dt className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                        <UserCheck className="h-3.5 w-3.5 text-[#172D4D] shrink-0" />
                        <span>Awarded To</span>
                      </dt>
                      <dd className="text-base font-bold text-[#0B1528] break-words">
                        {outcome.data.participantName || 'Verified Recipient'}
                      </dd>
                    </div>

                    <div className="space-y-1 min-w-0">
                      <dt className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 text-[#172D4D] shrink-0" />
                        <span>Issue Date</span>
                      </dt>
                      <dd className="text-base font-semibold text-[#0B1528]">
                        {formatCredentialDisplayDate(outcome.data.issueDate)}
                      </dd>
                    </div>

                    <div className="space-y-1 min-w-0">
                      <dt className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                        <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                        <span>Credential ID</span>
                      </dt>
                      <dd className="text-sm font-mono font-bold tracking-wide text-slate-900 break-all">
                        {outcome.data.certificateId || 'Verified'}
                      </dd>
                    </div>

                    <div className="space-y-1 min-w-0">
                      <dt className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                        <Building2 className="h-3.5 w-3.5 text-[#172D4D] shrink-0" />
                        <span>Issuing Organization</span>
                      </dt>
                      <dd className="text-sm font-semibold text-[#0B1528] break-words">
                        {outcome.data.issuerName || DEFAULT_ISSUER_NAME}
                      </dd>
                    </div>
                  </dl>
                </div>
              </section>

              <CredentialSharePanel credential={outcome.data} credentialUrl={credentialUrl} />
            </>
          )}
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
