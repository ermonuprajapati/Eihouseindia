import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import Link from 'next/link';
import type { LucideIcon } from 'lucide-react';
import {
  Scale,
  ShieldCheck,
  UserCheck,
  Cpu,
  BookOpen,
  GraduationCap,
  CreditCard,
  FileText,
  Copyright,
  Megaphone,
  Lock,
  AlertTriangle,
  ShieldAlert,
  Ban,
  Gavel,
  RefreshCw,
  Clock,
  ArrowRight,
  Mail,
  Package,
  Server,
  Users,
  CheckCircle2,
} from 'lucide-react';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { HeroBlueprintGrid } from '@/components/animations/HeroBlueprintGrid';
import { JsonLd } from '@/components/seo/JsonLd';
import { SITE_CONFIG } from '@/config/site';
import { buildPageSocialMetadata, buildWebPageJsonLd } from '@/lib/seo';

const PAGE_TITLE = 'Terms & Conditions | Engineering Innovation House (EI House)';
const PAGE_DESCRIPTION =
  'Read the official Terms & Conditions for Engineering Innovation House (eihouseindia.in), covering user accounts, Engineering Lab virtual simulator, contributor rights, store orders, IP protection, engineering disclaimers, and Indian governing law.';
const LAST_UPDATED_LABEL = 'Last Updated: 20 December 2026';
const DATE_MODIFIED_ISO = '2026-12-20';

export const metadata: Metadata = buildPageSocialMetadata({
  title: PAGE_TITLE,
  description: PAGE_DESCRIPTION,
  path: '/terms',
  image: '/images/og/home-hero.png',
  imageAlt: 'Terms & Conditions | Engineering Innovation House (EI House)',
  keywords: [
    'EI House Terms and Conditions',
    'Engineering Innovation House Terms of Service',
    'eihouseindia.in Legal Terms',
    'Engineering Lab Terms',
    'Contributor Content Rights EI House',
  ],
});

interface PolicySectionNavItem {
  id: string;
  number: string;
  label: string;
}

const POLICY_SECTIONS: PolicySectionNavItem[] = [
  { id: 'about', number: '01', label: 'About EI House India' },
  { id: 'accounts', number: '02', label: 'Eligibility & Accounts' },
  { id: 'conduct', number: '03', label: 'Usage & Acceptable Conduct' },
  { id: 'ip', number: '04', label: 'Intellectual Property Rights' },
  { id: 'contributor-content', number: '05', label: 'Contributor Content & Rights' },
  { id: 'moderation', number: '06', label: 'Editorial Review & Moderation' },
  { id: 'engineering-lab', number: '07', label: 'Engineering Lab & Disclaimer' },
  { id: 'products-orders', number: '08', label: 'Products, Orders & Suppliers' },
  { id: 'payments-refunds', number: '09', label: 'Payments & Refunds' },
  { id: 'courses-events', number: '10', label: 'Courses, Webinars & Events' },
  { id: 'third-party', number: '11', label: 'Third-Party & Advertising' },
  { id: 'availability', number: '12', label: 'Availability & Maintenance' },
  { id: 'liability', number: '13', label: 'Limitation of Liability' },
  { id: 'indemnification', number: '14', label: 'Indemnification' },
  { id: 'privacy', number: '15', label: 'Privacy & Data Protection' },
  { id: 'community', number: '16', label: 'Community Standards' },
  { id: 'changes', number: '17', label: 'Changes to These Terms' },
  { id: 'governing-law', number: '18', label: 'Governing Law & Jurisdiction' },
  { id: 'contact', number: '19', label: 'Contact Information' },
];

interface TrustHighlight {
  icon: LucideIcon;
  title: string;
  detail: string;
}

const TRUST_HIGHLIGHTS: TrustHighlight[] = [
  {
    icon: UserCheck,
    title: 'Dual-Identifier Accounts',
    detail: 'Unique email + mobile integrity checks protect accounts and prevent duplicate abuse.',
  },
  {
    icon: Copyright,
    title: 'Original IP Protection',
    detail: 'Authors retain ownership of original work; curated platform assets remain protected.',
  },
  {
    icon: Cpu,
    title: 'Educational Lab Reference',
    detail: 'Always verify component ratings, thermal margins, and safety before physical builds.',
  },
  {
    icon: Gavel,
    title: 'Indian Law & Clarity',
    detail: 'Transparent orders, PCI-DSS payments, refunds, and clear dispute resolution in India.',
  },
];

const RELATED_POLICIES = [
  { label: 'Privacy Policy', href: '/privacy-policy' },
  { label: 'Refund Policy', href: '/refund-policy' },
  { label: 'Shipping & Delivery', href: '/shipping-policy' },
  { label: 'Cookie Policy', href: '/cookie-policy' },
  { label: 'Disclaimer', href: '/disclaimer' },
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

function SidebarContactCard() {
  return (
    <div className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-xs space-y-2.5">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
        Legal Contact
      </p>
      <div className="text-xs text-slate-600 space-y-1 leading-relaxed break-words">
        <p className="font-semibold text-[#0B1528]">Engineering Innovation House</p>
        <p>EI House India</p>
        <p>
          Email:{' '}
          <a
            href={`mailto:${SITE_CONFIG.emails.info}?subject=Terms%20Inquiry`}
            className="text-[#1D4ED8] font-medium hover:underline break-all"
          >
            {SITE_CONFIG.emails.info}
          </a>
        </p>
        <p>Jurisdiction: {SITE_CONFIG.entity.country}</p>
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

export default function TermsPage() {
  const baseJsonLd = buildWebPageJsonLd({
    name: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    path: '/terms',
    breadcrumbName: 'Terms & Conditions',
  });

  const termsJsonLd = {
    ...baseJsonLd,
    '@graph': baseJsonLd['@graph'].map((node, index) =>
      index === 0 ? { ...node, dateModified: DATE_MODIFIED_ISO } : node
    ),
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFBFD]">
      <JsonLd data={termsJsonLd} />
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
                  <Scale className="h-3.5 w-3.5 text-[#F59E0B]" />
                  <span>Terms of Service &amp; Compliance</span>
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.06] border border-white/15 px-3 py-1 font-mono text-xs text-slate-200">
                  <Clock className="h-3.5 w-3.5 text-[#F59E0B]" />
                  {LAST_UPDATED_LABEL}
                </span>
              </div>

              <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-white tracking-[-0.025em]">
                Terms &amp; Conditions
              </h1>

              <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-2xl">
                Official terms governing <strong className="text-white">{SITE_CONFIG.name}</strong> (
                {SITE_CONFIG.domain}), our virtual Engineering Lab, 8,880+ datasheets, contributor submissions,
                courses, store orders, and Indian legal compliance.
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
            aria-label="Terms and conditions sections"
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
                aria-label="Terms and conditions table of contents"
                className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-xs space-y-2.5"
              >
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 px-2">
                  Contents (19 Sections)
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

              <SidebarContactCard />
              <RelatedPoliciesCard />
            </aside>

            {/* Right Clean Reading Column */}
            <article className="lg:col-span-8 xl:col-span-9 min-w-0 rounded-2xl border border-slate-200/90 bg-white p-6 sm:p-9 shadow-xs divide-y divide-slate-200/80 space-y-8">
              {/* 1. About EI House India */}
              <PolicySectionBlock id="about" icon={BookOpen} title="1. About EI House India">
                <p>
                  <strong>{SITE_CONFIG.name}</strong> (&ldquo;EI House&rdquo;, &ldquo;we&rdquo;, &ldquo;our&rdquo;,
                  or &ldquo;us&rdquo;) operates{' '}
                  <Link href="/" className="text-[#1D4ED8] font-medium hover:underline break-all">
                    {SITE_CONFIG.canonicalUrl}
                  </Link>
                  , providing engineering education, tutorials, technical articles, the virtual Engineering Lab
                  (online EDA and 3D CAD simulation), 8,880+ component datasheets, engineering calculators and tools,
                  hardware products and kits, R&amp;D/prototyping services, courses/webinars, and community features.
                </p>
                <p>
                  By accessing or using the Platform, you agree to be bound by these Terms &amp; Conditions. Feature
                  availability and platform scope may evolve over time as we add or refine engineering capabilities.
                </p>
              </PolicySectionBlock>

              {/* 2. Eligibility & User Accounts (Dual-Identifier Integrity) */}
              <PolicySectionBlock
                id="accounts"
                icon={UserCheck}
                title="2. Eligibility & User Accounts (Dual-Identifier Integrity)"
              >
                <ul className="list-disc pl-5 space-y-2 text-slate-700">
                  <li>
                    Certain features require registration. Users must provide accurate, current information—including
                    a <strong>unique email address and a unique mobile number</strong> where required to protect
                    account integrity and prevent duplicate or subscription-bypass accounts.
                  </li>
                  <li>
                    Direct Google OAuth sign-in may be restricted to registered accounts only.
                  </li>
                  <li>
                    Users are responsible for credential confidentiality and all account activity, must not impersonate
                    others or share accounts without authorization, and must notify us promptly of suspected
                    unauthorized access at{' '}
                    <a
                      href={`mailto:${SITE_CONFIG.emails.info}`}
                      className="text-[#1D4ED8] font-medium hover:underline"
                    >
                      {SITE_CONFIG.emails.info}
                    </a>
                    .
                  </li>
                  <li>
                    Accounts engaged in fraud, abuse, or subscription bypass may be suspended or terminated.
                  </li>
                </ul>
              </PolicySectionBlock>

              {/* 3. Website Usage & Acceptable Conduct */}
              <PolicySectionBlock id="conduct" icon={Ban} title="3. Website Usage & Acceptable Conduct">
                <p>You agree to use {SITE_CONFIG.domain} for lawful purposes only. The following are strictly prohibited:</p>
                <ul className="list-disc pl-5 space-y-1.5 text-slate-700">
                  <li>Introducing malicious code, viruses, trojans, or harmful scripts.</li>
                  <li>Attempting unauthorized access to servers, databases, APIs, or administrative interfaces.</li>
                  <li>Interfering with site security, rate limits, authentication gates, or infrastructure.</li>
                  <li>
                    Automated scraping or bulk extraction of datasheets, articles, or proprietary compilations without
                    prior written permission.
                  </li>
                  <li>
                    Infringing third-party intellectual property or privacy rights, or misusing contact forms,
                    comments, or editorial submissions.
                  </li>
                </ul>
              </PolicySectionBlock>

              {/* 4. Intellectual Property Rights */}
              <PolicySectionBlock id="ip" icon={Copyright} title="4. Intellectual Property Rights">
                <p>
                  EI House branding, logos, UI design, source code, original articles, curated datasheet
                  compilations, graphics, and platform assets belong to Engineering Innovation House or are used
                  under license.
                </p>
                <p>
                  Personal, educational, and lawful reference use is permitted. Substantial reproduction, commercial
                  redistribution, platform cloning, unauthorized branding use, or removing copyright notices requires
                  prior written permission. Third-party component names, trademarks, and manufacturer datasheets remain
                  the property of their respective owners.
                </p>
              </PolicySectionBlock>

              {/* 5. Contributor Content & Ownership Rights */}
              <PolicySectionBlock
                id="contributor-content"
                icon={FileText}
                title="5. Contributor Content & Ownership Rights"
              >
                <div className="space-y-3">
                  <div className="rounded-xl border border-slate-200/80 bg-[#FAFBFD] p-4 space-y-1.5">
                    <h3 className="font-display text-base font-semibold text-[#0B1528]">5.1 Ownership</h3>
                    <p className="text-sm text-slate-600">
                      Contributors retain ownership of original writing, schematics, and diagrams they create and
                      submit. Submitters confirm originality or valid permission, non-infringement, proper attribution
                      of third-party material, and lawful content.
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200/80 bg-[#FAFBFD] p-4 space-y-1.5">
                    <h3 className="font-display text-base font-semibold text-[#0B1528]">
                      5.2 Publication License
                    </h3>
                    <p className="text-sm text-slate-600">
                      Submitting content for review and publication grants EI House a non-exclusive, worldwide,
                      royalty-free license to review, edit, format, publish, display, and distribute the approved work
                      on <span className="font-mono text-xs">eihouseindia.in</span> and official channels with
                      attribution to the contributor&apos;s profile (making reasonable editorial or formatting
                      adjustments without altering essential meaning).
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200/80 bg-[#FAFBFD] p-4 space-y-1.5">
                    <h3 className="font-display text-base font-semibold text-[#0B1528]">
                      5.3 Removal &amp; No Automatic Transfer
                    </h3>
                    <p className="text-sm text-slate-600">
                      Submitting content does not transfer copyright. Contributors may request removal by contacting{' '}
                      <a
                        href={`mailto:${SITE_CONFIG.emails.info}`}
                        className="text-[#1D4ED8] font-medium hover:underline"
                      >
                        {SITE_CONFIG.emails.info}
                      </a>{' '}
                      (reviewed subject to legal, operational, and archival requirements).
                    </p>
                  </div>
                </div>
              </PolicySectionBlock>

              {/* 6. Editorial Review & Content Moderation */}
              <PolicySectionBlock
                id="moderation"
                icon={ShieldCheck}
                title="6. Editorial Review & Content Moderation"
              >
                <p>
                  The editorial board may approve, reject, request revisions, format, remove violating content,
                  moderate comments, or restrict publishing privileges at its discretion to uphold technical quality
                  and community standards.
                </p>
                <p>
                  Publication on {SITE_CONFIG.shortName} does not constitute independent engineering certification of
                  every user-submitted claim, calculation, or schematic.
                </p>
              </PolicySectionBlock>

              {/* 7. Engineering Resources, Virtual Laboratory & Technical Disclaimer */}
              <PolicySectionBlock
                id="engineering-lab"
                icon={Cpu}
                title="7. Engineering Resources, Virtual Laboratory & Technical Disclaimer"
              >
                <p>
                  Tutorials, schematics, firmware, calculators, 8,880+ datasheets, and EI House Engineering Lab
                  simulations are provided for educational and reference purposes. Simulations may not capture
                  real-world parasitics, thermal drift, manufacturing tolerances, or environmental factors.
                </p>
                <div className="rounded-xl border border-amber-200/90 bg-amber-50/50 p-4 text-sm text-slate-700 space-y-2">
                  <p className="font-semibold text-[#0B1528]">Independent Verification &amp; Safety Responsibility:</p>
                  <p>
                    Users are solely responsible for independently verifying voltage, current, and power ratings,
                    component specifications, thermal margins, grounding/insulation, safety standards, and firmware
                    behavior before fabricating or powering hardware. Do not rely solely on platform examples for
                    safety-critical, medical, automotive, aviation, or high-risk industrial applications without
                    qualified engineering validation.
                  </p>
                </div>
              </PolicySectionBlock>

              {/* 8. Products, Orders & Third-Party Suppliers */}
              <PolicySectionBlock
                id="products-orders"
                icon={Package}
                title="8. Products, Orders & Third-Party Suppliers"
              >
                <p>
                  Availability, pricing (in INR where listed), specifications, and delivery conditions for components,
                  development boards, kits, and hardware may vary. Direct EI House purchases are governed by our{' '}
                  <Link href="/refund-policy" className="text-[#1D4ED8] font-medium hover:underline">
                    Refund, Return &amp; Cancellation Policy
                  </Link>{' '}
                  and{' '}
                  <Link href="/shipping-policy" className="text-[#1D4ED8] font-medium hover:underline">
                    Shipping &amp; Digital Delivery Policy
                  </Link>
                  .
                </p>
                <p>
                  External supplier links and purchases are controlled by the respective supplier&apos;s terms,
                  shipping, return, and warranty policies; EI House is not automatically the seller or warranty
                  provider for third-party listings.
                </p>
              </PolicySectionBlock>

              {/* 9. Payments, Refunds & Cancellations */}
              <PolicySectionBlock
                id="payments-refunds"
                icon={CreditCard}
                title="9. Payments, Refunds & Cancellations"
              >
                <p>
                  Paid courses, subscriptions, services, and store orders are processed via authorized PCI-DSS
                  compliant third-party payment gateways; EI House does <strong>not</strong> store full card
                  numbers, CVV codes, or UPI PINs.
                </p>
                <p>
                  Refunds and cancellations follow our{' '}
                  <Link href="/refund-policy" className="text-[#1D4ED8] font-medium hover:underline">
                    Refund Policy
                  </Link>{' '}
                  and any order-specific terms disclosed at checkout. Mandatory consumer rights under applicable
                  Indian law remain unaffected.
                </p>
              </PolicySectionBlock>

              {/* 10. Educational Courses, Webinars & Events */}
              <PolicySectionBlock
                id="courses-events"
                icon={GraduationCap}
                title="10. Educational Courses, Webinars & Events"
              >
                <ul className="list-disc pl-5 space-y-1.5 text-slate-700">
                  <li>
                    Dates, formats, topics, eligibility, and joining instructions are shared on the relevant page or
                    official onboarding email.
                  </li>
                  <li>
                    Certificates (where offered) require fulfilling stated attendance, participation, or assessment
                    criteria; registration alone does not automatically guarantee a certificate.
                  </li>
                  <li>
                    Schedules, speakers, or delivery formats may be reasonably adjusted when necessary.
                  </li>
                </ul>
              </PolicySectionBlock>

              {/* 11. Third-Party Websites, Advertising & External Links */}
              <PolicySectionBlock
                id="third-party"
                icon={Megaphone}
                title="11. Third-Party Websites, Advertising & External Links"
              >
                <p>
                  <span className="font-mono text-xs">{SITE_CONFIG.domain}</span> integrates third-party services
                  (including Firebase/Google, Vercel, Cloudinary, payment gateways, Google AdSense, and analytics) and
                  external manufacturer or partner links. External websites operate under their own terms and privacy
                  policies; EI House is not responsible for independent third-party operations or content.
                </p>
              </PolicySectionBlock>

              {/* 12. Website Availability & Technical Maintenance */}
              <PolicySectionBlock
                id="availability"
                icon={Server}
                title="12. Website Availability & Technical Maintenance"
              >
                <p>
                  We strive for high availability across our learning portal and virtual Engineering Lab, but cannot
                  guarantee uninterrupted uptime due to scheduled maintenance, hosting or cloud outages, security
                  updates, third-party service failures, or events beyond reasonable control.
                </p>
              </PolicySectionBlock>

              {/* 13. Limitation of Liability */}
              <PolicySectionBlock id="liability" icon={AlertTriangle} title="13. Limitation of Liability">
                <p>
                  To the extent permitted by applicable law, EI House is not liable for indirect, incidental,
                  special, or consequential losses arising from use of the site, unverified technical content,
                  hardware damage or project failures, temporary outages, or third-party failures.
                </p>
                <p>
                  Where liability applies to a paid direct transaction, total liability is capped at the amount paid
                  for that specific transaction (except where prohibited by applicable law).
                </p>
              </PolicySectionBlock>

              {/* 14. Indemnification */}
              <PolicySectionBlock id="indemnification" icon={ShieldAlert} title="14. Indemnification">
                <p>
                  To the extent permitted by law, users agree to be responsible for claims, losses, and reasonable
                  costs arising directly from their unlawful use, breach of these Terms, third-party intellectual
                  property infringement, or misuse of accounts or systems.
                </p>
              </PolicySectionBlock>

              {/* 15. Privacy & Data Protection */}
              <PolicySectionBlock id="privacy" icon={Lock} title="15. Privacy & Data Protection">
                <p>
                  Use of the site is also governed by our{' '}
                  <Link href="/privacy-policy" className="text-[#1D4ED8] font-medium hover:underline">
                    Privacy Policy
                  </Link>{' '}
                  and{' '}
                  <Link href="/cookie-policy" className="text-[#1D4ED8] font-medium hover:underline">
                    Cookie Policy
                  </Link>{' '}
                  (including Google AdSense advertising disclosures and Digital Personal Data Protection Act, 2023
                  rights).
                </p>
              </PolicySectionBlock>

              {/* 16. Community Standards */}
              <PolicySectionBlock id="community" icon={Users} title="16. Community Standards">
                <p>
                  Users participating in comments, discussions, and editorial submissions must follow our{' '}
                  <Link href="/community-guidelines" className="text-[#1D4ED8] font-medium hover:underline">
                    Community &amp; Editorial Guidelines
                  </Link>
                  . Harassment, hate speech, spam, impersonation, unlawful content, and abusive conduct are strictly
                  prohibited.
                </p>
              </PolicySectionBlock>

              {/* 17. Changes to These Terms */}
              <PolicySectionBlock id="changes" icon={RefreshCw} title="17. Changes to These Terms">
                <p>
                  Revisions to these Terms &amp; Conditions will be published on this page with an updated &ldquo;Last
                  Updated&rdquo; date. Continued use of the Platform constitutes acknowledgment and acceptance of the
                  revised Terms to the extent permitted by law.
                </p>
              </PolicySectionBlock>

              {/* 18. Governing Law & Jurisdiction */}
              <PolicySectionBlock id="governing-law" icon={Gavel} title="18. Governing Law & Jurisdiction">
                <p>
                  These Terms are governed by the laws of the <strong>Republic of India</strong>. Users agree to seek
                  amicable resolution first by contacting{' '}
                  <a
                    href={`mailto:${SITE_CONFIG.emails.info}`}
                    className="text-[#1D4ED8] font-medium hover:underline"
                  >
                    {SITE_CONFIG.emails.info}
                  </a>
                  . Any unresolved dispute is subject to the jurisdiction of competent courts in India under
                  applicable law, without limiting mandatory consumer rights.
                </p>
              </PolicySectionBlock>

              {/* 19. Contact Information */}
              <PolicySectionBlock id="contact" icon={Mail} title="19. Contact Information">
                <div className="rounded-2xl border border-slate-800 bg-[#05080F] text-white p-6 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div className="space-y-1">
                      <p className="font-mono text-[11px] uppercase tracking-wider text-[#F59E0B]">
                        Official Legal &amp; Terms Inquiries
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
                        Email:{' '}
                        <a
                          href={`mailto:${SITE_CONFIG.emails.info}?subject=Terms%20%26%20Conditions%20Inquiry`}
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

                  <div className="rounded-xl border border-white/10 bg-white/5 p-4 flex items-start gap-2.5 text-xs sm:text-sm text-slate-200">
                    <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                    <p>
                      Please include the relevant page URL and a clear description of your request so our team can
                      review and respond promptly.
                    </p>
                  </div>
                </div>
              </PolicySectionBlock>
            </article>
          </div>

          {/* Mobile & Tablet Contact + Related Legal Pages */}
          <div className="lg:hidden grid grid-cols-1 sm:grid-cols-2 gap-4 mt-8">
            <SidebarContactCard />
            <RelatedPoliciesCard />
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
