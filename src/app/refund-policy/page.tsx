import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import Link from 'next/link';
import type { LucideIcon } from 'lucide-react';
import {
  RotateCcw,
  CreditCard,
  Clock,
  Scale,
  GraduationCap,
  Video,
  FileDown,
  Repeat,
  Package,
  Cpu,
  ExternalLink,
  AlertTriangle,
  Mail,
  RefreshCw,
  ArrowRight,
  FileText,
  ShieldCheck,
} from 'lucide-react';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { HeroBlueprintGrid } from '@/components/animations/HeroBlueprintGrid';
import { JsonLd } from '@/components/seo/JsonLd';
import { SITE_CONFIG } from '@/config/site';
import { buildPageSocialMetadata, buildWebPageJsonLd } from '@/lib/seo';

const PAGE_TITLE = 'Refund & Cancellation Policy | Engineering Innovation House (EI House)';
const PAGE_DESCRIPTION =
  'Read the official Refund, Return & Cancellation Policy for Engineering Innovation House (eihouseindia.in), covering digital courses, subscriptions, physical hardware kits, custom R&D services, and 5-7 business day refund timelines.';
const LAST_UPDATED_LABEL = 'Last Updated: 20 December 2026';
const DATE_MODIFIED_ISO = '2026-12-20';

export const metadata: Metadata = buildPageSocialMetadata({
  title: PAGE_TITLE,
  description: PAGE_DESCRIPTION,
  path: '/refund-policy',
  image: '/images/og/home-hero.png',
  imageAlt: 'Refund & Cancellation Policy | Engineering Innovation House (EI House)',
  keywords: [
    'EI House Refund Policy',
    'EI House Cancellation Policy',
    'Hardware Kit Return Policy India',
    'Course Refund Policy eihouseindia.in',
    'Engineering Innovation House Billing Support',
  ],
});

interface PolicySectionNavItem {
  id: string;
  number: string;
  label: string;
}

const POLICY_SECTIONS: PolicySectionNavItem[] = [
  { id: 'courses', number: '01', label: 'Digital Courses & Training' },
  { id: 'webinars', number: '02', label: 'Webinars & Live Sessions' },
  { id: 'digital-products', number: '03', label: 'Digital Products & Downloads' },
  { id: 'subscriptions', number: '04', label: 'Subscriptions & Memberships' },
  { id: 'hardware-kits', number: '05', label: 'Physical Products & Kits' },
  { id: 'custom-services', number: '06', label: 'Engineering Projects & R&D' },
  { id: 'third-party', number: '07', label: 'Third-Party Suppliers' },
  { id: 'billing-errors', number: '08', label: 'Duplicate & Billing Errors' },
  { id: 'timeline', number: '09', label: 'Refund Processing Timeline' },
  { id: 'how-to-request', number: '10', label: 'How to Request a Refund' },
  { id: 'consumer-rights', number: '11', label: 'Exceptions & Consumer Rights' },
  { id: 'changes', number: '12', label: 'Changes to This Policy' },
  { id: 'contact', number: '13', label: 'Contact Information' },
];

interface TrustHighlight {
  icon: LucideIcon;
  title: string;
  detail: string;
}

const TRUST_HIGHLIGHTS: TrustHighlight[] = [
  {
    icon: GraduationCap,
    title: 'Courses (7 Days)',
    detail: 'Refund if <20% accessed & no certificate claimed.',
  },
  {
    icon: Repeat,
    title: 'Subscriptions',
    detail: 'Cancel anytime before next billing cycle.',
  },
  {
    icon: Package,
    title: 'Hardware Kits (7 Days)',
    detail: 'Returns for damaged, defective or wrong items.',
  },
  {
    icon: CreditCard,
    title: '5–7 Business Days',
    detail: 'Original payment method refund processing.',
  },
];

const RELATED_POLICIES = [
  { label: 'Shipping & Delivery', href: '/shipping-policy' },
  { label: 'Terms & Conditions', href: '/terms' },
  { label: 'Privacy Policy', href: '/privacy-policy' },
  { label: 'Disclaimer', href: '/disclaimer' },
  { label: 'Cookie Policy', href: '/cookie-policy' },
  { label: 'Community Standards', href: '/community-guidelines' },
];

interface PolicySectionBlockProps {
  id: string;
  icon: LucideIcon;
  title: string;
  children: ReactNode;
}

function PolicySectionBlock({ id, icon: Icon, title, children }: PolicySectionBlockProps) {
  return (
    <section id={id} className="pt-8 first:pt-0 scroll-mt-24 space-y-4">
      <div className="flex items-center gap-3">
        <span
          aria-hidden="true"
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#05080F] text-[#F59E0B] border border-slate-800"
        >
          <Icon className="h-4 w-4" />
        </span>
        <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0B1528] tracking-[-0.015em]">
          {title}
        </h2>
      </div>
      <div className="space-y-4 text-sm sm:text-[15px] text-slate-700 leading-relaxed">
        {children}
      </div>
    </section>
  );
}

function SidebarBillingCard() {
  return (
    <div className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-xs space-y-2.5">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
        Billing &amp; Refund Desk
      </p>
      <div className="text-xs text-slate-600 space-y-1 leading-relaxed break-words">
        <p className="font-semibold text-[#0B1528]">Engineering Innovation House</p>
        <p>EI House India</p>
        <p>
          Billing:{' '}
          <a
            href={`mailto:${SITE_CONFIG.emails.admin}?subject=Refund%20Request`}
            className="text-[#1D4ED8] font-medium hover:underline break-all"
          >
            {SITE_CONFIG.emails.admin}
          </a>
        </p>
        <p>
          Support:{' '}
          <a
            href={`mailto:${SITE_CONFIG.emails.info}?subject=Order%20Cancellation`}
            className="text-[#1D4ED8] font-medium hover:underline break-all"
          >
            {SITE_CONFIG.emails.info}
          </a>
        </p>
      </div>
    </div>
  );
}

function RelatedPoliciesCard() {
  return (
    <div className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-xs space-y-2.5">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
        Related Legal Pages
      </p>
      <ul className="space-y-1 text-xs">
        {RELATED_POLICIES.map((item) => (
          <li key={item.href}>
            <Link
              href={item.href}
              className="inline-flex items-center gap-1.5 text-slate-700 hover:text-[#1D4ED8] hover:underline py-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] rounded"
            >
              <ArrowRight className="h-3 w-3 text-slate-400 shrink-0" />
              <span>{item.label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function RefundPolicyPage() {
  const baseJsonLd = buildWebPageJsonLd({
    name: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    path: '/refund-policy',
    breadcrumbName: 'Refund & Cancellation Policy',
  });

  const refundJsonLd = {
    ...baseJsonLd,
    '@graph': baseJsonLd['@graph'].map((node, index) =>
      index === 0 ? { ...node, dateModified: DATE_MODIFIED_ISO } : node
    ),
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFBFD]">
      <JsonLd data={refundJsonLd} />
      <SiteHeader />

      <main className="flex-1">
        {/* Obsidian Studio Editorial Legal Header */}
        <section className="relative overflow-hidden border-b border-white/10 bg-[#05080F] text-white py-10 sm:py-12">
          <HeroBlueprintGrid variant="dark" className="opacity-40" />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-[#F59E0B]/45 to-transparent"
          />

          <div className="relative z-10 mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8 space-y-7">
            <div className="max-w-3xl space-y-3.5">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 border border-white/15 px-3 py-1 text-xs font-semibold text-amber-300">
                  <RotateCcw className="h-3.5 w-3.5 text-[#F59E0B]" />
                  <span>Orders, Billing &amp; Consumer Protection</span>
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.06] border border-white/15 px-3 py-1 font-mono text-xs text-slate-200">
                  <Clock className="h-3.5 w-3.5 text-[#F59E0B]" />
                  {LAST_UPDATED_LABEL}
                </span>
              </div>

              <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-white tracking-[-0.025em]">
                Refund &amp; Cancellation Policy
              </h1>

              <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-2xl">
                Fair, payment-gateway-ready refund, return, and cancellation terms for digital courses,
                subscriptions, physical hardware kits, and R&amp;D services on{' '}
                <strong className="text-white">{SITE_CONFIG.domain}</strong>.
              </p>
            </div>

            {/* Compact 4-Card Quick Summary Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {TRUST_HIGHLIGHTS.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="rounded-xl border border-white/10 bg-white/[0.04] backdrop-blur-xs p-3.5 space-y-1"
                  >
                    <div className="flex items-center gap-2 text-xs font-semibold text-white">
                      <Icon className="h-4 w-4 text-[#F59E0B] shrink-0" />
                      <span>{item.title}</span>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">{item.detail}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Main 2-Column Layout */}
        <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:py-12 sm:px-6 lg:px-8">
          {/* Mobile Table of Contents */}
          <nav
            aria-label="Refund and cancellation policy sections"
            className="lg:hidden mb-8 rounded-xl border border-slate-200/90 bg-white p-4 shadow-xs"
          >
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-2.5">
              Table of Contents
            </p>
            <div className="flex flex-wrap gap-1.5">
              {POLICY_SECTIONS.map((sec) => (
                <a
                  key={sec.id}
                  href={`#${sec.id}`}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-[#0B1528] hover:border-[#1D4ED8] hover:text-[#1D4ED8] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
                >
                  <span className="font-mono text-[11px] text-slate-500">{sec.number}</span>
                  <span>{sec.label}</span>
                </a>
              ))}
            </div>
          </nav>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
            {/* Desktop Sticky Table of Contents */}
            <aside className="hidden lg:block lg:col-span-4 xl:col-span-3 lg:sticky lg:top-24 space-y-4">
              <nav
                aria-label="Refund and cancellation policy table of contents"
                className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-xs space-y-2.5"
              >
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 px-2">
                  Contents (13 Sections)
                </p>
                <ul className="space-y-0.5">
                  {POLICY_SECTIONS.map((sec) => (
                    <li key={sec.id}>
                      <a
                        href={`#${sec.id}`}
                        className="group flex items-center gap-2 rounded-lg px-2 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-[#1D4ED8] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
                      >
                        <span className="font-mono text-[11px] text-slate-400 group-hover:text-[#1D4ED8] shrink-0">
                          {sec.number}
                        </span>
                        <span className="truncate">{sec.label}</span>
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>

              <SidebarBillingCard />
              <RelatedPoliciesCard />
            </aside>

            {/* Right Clean Reading Column */}
            <article className="lg:col-span-8 xl:col-span-9 min-w-0 rounded-2xl border border-slate-200/90 bg-white p-6 sm:p-9 shadow-xs divide-y divide-slate-200/80 space-y-8">
              {/* 1. Digital Courses & Online Training Programs */}
              <PolicySectionBlock
                id="courses"
                icon={GraduationCap}
                title="1. Digital Courses & Online Training Programs"
              >
                <div className="space-y-3">
                  <div className="rounded-xl border border-slate-200/80 bg-[#FAFBFD] p-4 space-y-1.5">
                    <h3 className="font-display text-base font-semibold text-[#0B1528]">1.1 Eligibility</h3>
                    <p className="text-sm text-slate-600">
                      Refund requests are eligible within <strong>7 calendar days</strong> of purchase when{' '}
                      <strong>&lt;20%</strong> of course video content has been accessed (where tracked), no
                      completion certificate has been issued or claimed, and no restricted downloadable project bundle
                      has been downloaded.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="rounded-xl border border-slate-200/80 bg-[#FAFBFD] p-4 space-y-1.5">
                      <h3 className="font-display text-base font-semibold text-[#0B1528]">1.2 Exclusions</h3>
                      <p className="text-sm text-slate-600">
                        Substantial content consumed, a certificate issued, or restricted digital resources downloaded.
                      </p>
                    </div>
                    <div className="rounded-xl border border-slate-200/80 bg-[#FAFBFD] p-4 space-y-1.5">
                      <h3 className="font-display text-base font-semibold text-[#0B1528]">
                        1.3 Technical Access Issues
                      </h3>
                      <p className="text-sm text-slate-600">
                        If a verified platform issue blocks access and cannot reasonably be resolved, an appropriate
                        refund or alternative resolution may be considered.
                      </p>
                    </div>
                  </div>
                </div>
              </PolicySectionBlock>

              {/* 2. Webinars, Workshops & Live Training Sessions */}
              <PolicySectionBlock
                id="webinars"
                icon={Video}
                title="2. Webinars, Workshops & Live Training Sessions"
              >
                <p>
                  Free events carry no refundable fee. Paid event requests follow the terms disclosed on the relevant
                  registration page. If EI House cancels a paid event without providing an appropriate alternative,
                  eligible attendees may request a refund. Rescheduled events will be notified with available options.
                </p>
              </PolicySectionBlock>

              {/* 3. Digital Products, Downloads & Virtual Services */}
              <PolicySectionBlock
                id="digital-products"
                icon={FileDown}
                title="3. Digital Products, Downloads & Virtual Services"
              >
                <p>
                  Refund requests are evaluated based on whether the file was delivered or accessed, materially
                  differs from its published description, or is corrupted or unusable due to an EI House issue.
                  Change-of-mind refunds after download generally do not apply unless required by applicable law.
                </p>
              </PolicySectionBlock>

              {/* 4. Subscriptions & Pro Memberships */}
              <PolicySectionBlock id="subscriptions" icon={Repeat} title="4. Subscriptions & Pro Memberships">
                <ul className="list-disc pl-5 space-y-2 text-slate-700">
                  <li>
                    Cancel anytime via the account dashboard or by contacting support before the next billing cycle to
                    stop future recurring charges.
                  </li>
                  <li>
                    Partial-period refunds for already-started billing cycles are generally not issued unless required
                    by applicable law or due to a verified duplicate or erroneous charge.
                  </li>
                </ul>
              </PolicySectionBlock>

              {/* 5. Physical Products, Components & Hardware Kits */}
              <PolicySectionBlock
                id="hardware-kits"
                icon={Package}
                title="5. Physical Products, Components & Hardware Kits"
              >
                <div className="space-y-3">
                  <div className="rounded-xl border border-slate-200/80 bg-[#FAFBFD] p-4 space-y-1">
                    <h3 className="font-display text-base font-semibold text-[#0B1528]">
                      5.1 Pre-Dispatch Cancellation
                    </h3>
                    <p className="text-sm text-slate-600">
                      Eligible before dispatch; once dispatched, please follow the return and replacement rules below.
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-200/80 bg-[#FAFBFD] p-4 space-y-1">
                    <h3 className="font-display text-base font-semibold text-[#0B1528]">
                      5.2 Damaged, Defective or Incorrect Items
                    </h3>
                    <p className="text-sm text-slate-600">
                      Report within <strong>7 calendar days of delivery</strong> for physically damaged,
                      DOA/defective, incorrect, or missing items. Verified claims receive replacement, repair, or
                      refund as appropriate.
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-200/80 bg-[#FAFBFD] p-4 space-y-1">
                    <h3 className="font-display text-base font-semibold text-[#0B1528]">5.3 Evidence</h3>
                    <p className="text-sm text-slate-600">
                      Provide your Order ID, clear photos or videos of the issue, and packaging/shipping-label
                      details. An unboxing video is helpful supporting evidence, though its absence alone does not
                      automatically invalidate a legitimate claim.
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-200/80 bg-[#FAFBFD] p-4 space-y-1">
                    <h3 className="font-display text-base font-semibold text-[#0B1528]">5.4 Not Eligible</h3>
                    <p className="text-sm text-slate-600">
                      Damage resulting from misuse, wrong wiring or voltage, improper soldering or installation,
                      unauthorized modification, or normal wear after delivery.
                    </p>
                  </div>
                </div>
              </PolicySectionBlock>

              {/* 6. Engineering Projects, Prototyping & Customized Services */}
              <PolicySectionBlock
                id="custom-services"
                icon={Cpu}
                title="6. Engineering Projects, Prototyping & Customized Services"
              >
                <p>
                  Project-based engagements are governed by agreed scope, deliverables, and milestone terms.
                  Cancellations account for completed work and committed engineering resources. Separate written
                  agreements govern custom commercial R&amp;D work.
                </p>
              </PolicySectionBlock>

              {/* 7. Third-Party Supplier Purchases */}
              <PolicySectionBlock id="third-party" icon={ExternalLink} title="7. Third-Party Supplier Purchases">
                <p>
                  Purchases completed directly on external supplier, manufacturer, or marketplace sites are governed by
                  that seller&apos;s refund and return policy; EI House does not control or process external
                  third-party refunds.
                </p>
              </PolicySectionBlock>

              {/* 8. Duplicate Payments, Failed Transactions & Billing Errors */}
              <PolicySectionBlock
                id="billing-errors"
                icon={AlertTriangle}
                title="8. Duplicate Payments, Failed Transactions & Billing Errors"
              >
                <p>
                  Report duplicate deductions or failed-order charges with your transaction reference; verified
                  billing errors are reversed or refunded via the original payment channel.
                </p>
              </PolicySectionBlock>

              {/* 9. Refund Processing Timeline & Payment Method */}
              <PolicySectionBlock
                id="timeline"
                icon={CreditCard}
                title="9. Refund Processing Timeline & Payment Method"
              >
                <p>
                  Approved refunds are generally initiated to the original payment method (UPI, Credit/Debit Card,
                  NetBanking) within <strong>5&ndash;7 business days</strong> after approval. Final bank, card
                  issuer, or UPI credit timing depends on the respective financial institution.
                </p>
              </PolicySectionBlock>

              {/* 10. How to Request a Refund, Return or Cancellation */}
              <PolicySectionBlock
                id="how-to-request"
                icon={FileText}
                title="10. How to Request a Refund, Return or Cancellation"
              >
                <p>
                  Email{' '}
                  <a
                    href={`mailto:${SITE_CONFIG.emails.admin}?subject=Refund%20Request`}
                    className="text-[#1D4ED8] font-medium hover:underline"
                  >
                    {SITE_CONFIG.emails.admin}
                  </a>{' '}
                  (Billing &amp; Refunds) or{' '}
                  <a
                    href={`mailto:${SITE_CONFIG.emails.info}?subject=Order%20Cancellation`}
                    className="text-[#1D4ED8] font-medium hover:underline"
                  >
                    {SITE_CONFIG.emails.info}
                  </a>{' '}
                  (General Support) with:
                </p>
                <ul className="list-disc pl-5 space-y-1.5 text-slate-700">
                  <li>Full Name, Order ID / Transaction Reference, and registered email or mobile number.</li>
                  <li>Item, course, or service purchased and reason for the request.</li>
                  <li>Supporting photo or video evidence where applicable.</li>
                </ul>
                <p className="rounded-xl border border-slate-200 bg-[#FAFBFD] p-4 text-sm text-slate-700">
                  Recommended subject lines: <strong>&ldquo;Refund Request&rdquo;</strong>,{' '}
                  <strong>&ldquo;Order Cancellation&rdquo;</strong>, or{' '}
                  <strong>&ldquo;Damaged Product&rdquo;</strong>.
                </p>
              </PolicySectionBlock>

              {/* 11. Policy Exceptions & Statutory Consumer Rights */}
              <PolicySectionBlock
                id="consumer-rights"
                icon={Scale}
                title="11. Policy Exceptions & Statutory Consumer Rights"
              >
                <p>
                  Nothing in this policy excludes or limits statutory consumer rights or remedies available under
                  applicable Indian law (including the Consumer Protection Act, 2019 where applicable).
                </p>
              </PolicySectionBlock>

              {/* 12. Changes to This Policy */}
              <PolicySectionBlock id="changes" icon={RefreshCw} title="12. Changes to This Policy">
                <p>
                  Updates are published on this page with a revised &ldquo;Last Updated&rdquo; date. Purchase-time
                  terms apply to completed orders as required by applicable law.
                </p>
              </PolicySectionBlock>

              {/* 13. Contact Information */}
              <PolicySectionBlock id="contact" icon={Mail} title="13. Contact Information">
                <div className="rounded-2xl border border-slate-800 bg-[#05080F] text-white p-6 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div className="space-y-1">
                      <p className="font-mono text-[11px] uppercase tracking-wider text-[#F59E0B]">
                        Official Billing &amp; Refund Support
                      </p>
                      <h3 className="font-display text-lg font-bold text-white">
                        Engineering Innovation House (EI House India)
                      </h3>
                      <p className="text-xs text-slate-300">
                        Website:{' '}
                        <Link href="/" className="text-white underline break-all">
                          {SITE_CONFIG.canonicalUrl}
                        </Link>
                      </p>
                      <p className="text-xs text-slate-300">
                        Billing &amp; Refunds Email:{' '}
                        <a
                          href={`mailto:${SITE_CONFIG.emails.admin}?subject=Refund%20Request`}
                          className="font-mono text-white font-semibold hover:underline break-all"
                        >
                          {SITE_CONFIG.emails.admin}
                        </a>
                      </p>
                      <p className="text-xs text-slate-300">
                        General Support Email:{' '}
                        <a
                          href={`mailto:${SITE_CONFIG.emails.info}?subject=Refund%20Support`}
                          className="font-mono text-white font-semibold hover:underline break-all"
                        >
                          {SITE_CONFIG.emails.info}
                        </a>
                      </p>
                    </div>
                    <Link
                      href="/contact"
                      className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#F59E0B] px-4 py-2 text-xs font-semibold text-[#05080F] hover:bg-amber-400 transition-colors shrink-0"
                    >
                      <span>Contact Page</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>

                  <div className="rounded-xl border border-white/10 bg-white/5 p-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs sm:text-sm text-slate-200">
                    <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0" />
                    <span>Related policies:</span>
                    <Link href="/shipping-policy" className="text-amber-300 hover:underline font-medium">
                      Shipping &amp; Delivery
                    </Link>
                    <span className="text-slate-500">&middot;</span>
                    <Link href="/terms" className="text-amber-300 hover:underline font-medium">
                      Terms &amp; Conditions
                    </Link>
                    <span className="text-slate-500">&middot;</span>
                    <Link href="/privacy-policy" className="text-amber-300 hover:underline font-medium">
                      Privacy Policy
                    </Link>
                  </div>
                </div>
              </PolicySectionBlock>
            </article>
          </div>

          {/* Mobile & Tablet Contact + Related Legal Pages */}
          <div className="lg:hidden grid grid-cols-1 sm:grid-cols-2 gap-4 mt-8">
            <SidebarBillingCard />
            <RelatedPoliciesCard />
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
