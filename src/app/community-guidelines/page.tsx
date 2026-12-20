import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import Link from 'next/link';
import type { LucideIcon } from 'lucide-react';
import {
  ShieldCheck,
  CheckCircle2,
  FileText,
  Workflow,
  RefreshCw,
  MessageSquare,
  Ban,
  Zap,
  Lock,
  Gavel,
  Flag,
  Scale,
  Mail,
  Clock,
  ArrowRight,
  Users,
} from 'lucide-react';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { HeroBlueprintGrid } from '@/components/animations/HeroBlueprintGrid';
import { JsonLd } from '@/components/seo/JsonLd';
import { SITE_CONFIG } from '@/config/site';
import { buildPageSocialMetadata, buildWebPageJsonLd } from '@/lib/seo';

const PAGE_TITLE = 'Community & Editorial Guidelines | Engineering Innovation House (EI House)';
const PAGE_DESCRIPTION =
  'Review the official Community Standards and Editorial Guidelines for Engineering Innovation House (eihouseindia.in), covering technical accuracy, originality, AI-content rules, hardware safety, peer conduct, and editorial review.';
const LAST_UPDATED_LABEL = 'Last Updated: 20 December 2026';
const DATE_MODIFIED_ISO = '2026-12-20';

export const metadata: Metadata = buildPageSocialMetadata({
  title: PAGE_TITLE,
  description: PAGE_DESCRIPTION,
  path: '/community-guidelines',
  image: '/images/og/community.png',
  imageAlt: 'Community & Editorial Guidelines | Engineering Innovation House (EI House)',
  keywords: [
    'EI House Community Guidelines',
    'Engineering Editorial Standards',
    'Technical Publishing Rules eihouseindia.in',
    'AI Assisted Content Disclosure Engineering',
    'Hardware Safety Community Rules',
  ],
});

interface PolicySectionNavItem {
  id: string;
  number: string;
  label: string;
}

const POLICY_SECTIONS: PolicySectionNavItem[] = [
  { id: 'accuracy', number: '01', label: 'Technical Accuracy' },
  { id: 'originality', number: '02', label: 'Originality & AI Rules' },
  { id: 'review-workflow', number: '03', label: 'Editorial Review Workflow' },
  { id: 'updates-corrections', number: '04', label: 'Updates & Corrections' },
  { id: 'peer-discussion', number: '05', label: 'Peer Discussion' },
  { id: 'prohibited', number: '06', label: 'Prohibited Content' },
  { id: 'safety', number: '07', label: 'Engineering Safety' },
  { id: 'privacy', number: '08', label: 'User Privacy' },
  { id: 'moderation', number: '09', label: 'Moderation & Enforcement' },
  { id: 'reporting', number: '10', label: 'Reporting Concerns' },
  { id: 'independence', number: '11', label: 'Editorial Independence' },
  { id: 'changes', number: '12', label: 'Changes to Guidelines' },
  { id: 'contact', number: '13', label: 'Contact Information' },
];

interface TrustHighlight {
  icon: LucideIcon;
  title: string;
  detail: string;
}

const TRUST_HIGHLIGHTS: TrustHighlight[] = [
  {
    icon: CheckCircle2,
    title: 'Technical Rigor',
    detail: 'Cite part numbers, datasheet revisions & silicon errata accurately.',
  },
  {
    icon: FileText,
    title: 'Originality First',
    detail: 'Zero plagiarism; transparent AI-assistance verification rules.',
  },
  {
    icon: Workflow,
    title: 'Editorial Review',
    detail: 'Structured 6-step draft review & substantive re-verification workflow.',
  },
  {
    icon: Users,
    title: 'Safe & Respectful',
    detail: 'Constructive technical critique & zero spam or harassment.',
  },
];

const REVIEW_STEPS = [
  { step: '01', title: 'Submission', detail: 'Author submits technical draft, schematics & citations.' },
  { step: '02', title: 'Initial Check', detail: 'Editorial screening for scope, originality & formatting.' },
  { step: '03', title: 'Technical Review', detail: 'Verification of calculations, schematics & safety notes.' },
  { step: '04', title: 'Revision Request', detail: 'Constructive feedback shared if clarifications are needed.' },
  { step: '05', title: 'Editorial Decision', detail: 'Approve, return for edits, or reject with written reasons.' },
  { step: '06', title: 'Publication', detail: 'Published live with verified author profile attribution.' },
];

const RELATED_POLICIES = [
  { label: 'Terms & Conditions', href: '/terms' },
  { label: 'Privacy Policy', href: '/privacy-policy' },
  { label: 'Disclaimer', href: '/disclaimer' },
  { label: 'Cookie Policy', href: '/cookie-policy' },
  { label: 'Refund Policy', href: '/refund-policy' },
  { label: 'Shipping & Delivery', href: '/shipping-policy' },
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

function SidebarEditorialCard() {
  return (
    <div className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-xs space-y-2.5">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
        Editorial Desk
      </p>
      <div className="text-xs text-slate-600 space-y-1 leading-relaxed break-words">
        <p className="font-semibold text-[#0B1528]">Engineering Innovation House</p>
        <p>EI House India</p>
        <p>
          Email:{' '}
          <a
            href={`mailto:${SITE_CONFIG.emails.info}?subject=Editorial%20or%20Community%20Review`}
            className="text-[#1D4ED8] font-medium hover:underline break-all"
          >
            {SITE_CONFIG.emails.info}
          </a>
        </p>
        <p>
          Website:{' '}
          <Link href="/" className="text-[#1D4ED8] hover:underline break-all">
            {SITE_CONFIG.canonicalUrl}
          </Link>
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

export default function CommunityGuidelinesPage() {
  const baseJsonLd = buildWebPageJsonLd({
    name: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    path: '/community-guidelines',
    breadcrumbName: 'Community & Editorial Guidelines',
  });

  const guidelinesJsonLd = {
    ...baseJsonLd,
    '@graph': baseJsonLd['@graph'].map((node, index) =>
      index === 0 ? { ...node, dateModified: DATE_MODIFIED_ISO } : node
    ),
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFBFD]">
      <JsonLd data={guidelinesJsonLd} />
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
                  <ShieldCheck className="h-3.5 w-3.5 text-[#F59E0B]" />
                  <span>Editorial Rigor &amp; Community Standards</span>
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.06] border border-white/15 px-3 py-1 font-mono text-xs text-slate-200">
                  <Clock className="h-3.5 w-3.5 text-[#F59E0B]" />
                  {LAST_UPDATED_LABEL}
                </span>
              </div>

              <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-white tracking-[-0.025em]">
                Community &amp; Editorial Guidelines
              </h1>

              <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-2xl">
                Maintaining engineering rigor across every published article, datasheet guide, and technical thread on{' '}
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
            aria-label="Community guidelines sections"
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
                aria-label="Community guidelines table of contents"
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

              <SidebarEditorialCard />
              <RelatedPoliciesCard />
            </aside>

            {/* Right Clean Reading Column */}
            <article className="lg:col-span-8 xl:col-span-9 min-w-0 rounded-2xl border border-slate-200/90 bg-white p-6 sm:p-9 shadow-xs divide-y divide-slate-200/80 space-y-8">
              {/* 1. Technical Accuracy & Reproducibility */}
              <PolicySectionBlock
                id="accuracy"
                icon={CheckCircle2}
                title="1. Technical Accuracy & Reproducibility"
              >
                <ul className="list-disc pl-5 space-y-2 text-slate-700">
                  <li>
                    Cite component part numbers, manufacturer details, datasheet revisions, silicon errata, firmware
                    versions, and toolchains accurately.
                  </li>
                  <li>
                    Clearly distinguish experimentally verified bench results from theoretical calculations,
                    estimates, or virtual simulations.
                  </li>
                  <li>
                    Include circuit diagrams, test conditions, measurement methods, known limitations, and explicit
                    hardware safety warnings for mains AC, high-voltage DC buses, high-current circuits, Li-ion cells,
                    and mechanical systems.
                  </li>
                </ul>
              </PolicySectionBlock>

              {/* 2. Originality, Copyright & AI-Assisted Content */}
              <PolicySectionBlock
                id="originality"
                icon={FileText}
                title="2. Originality, Copyright & AI-Assisted Content"
              >
                <ul className="list-disc pl-5 space-y-2 text-slate-700">
                  <li>
                    Submit only original engineering writing authored by you or properly licensed and attributed
                    material.
                  </li>
                  <li>
                    Properly credit third-party datasheets, research papers, code repositories, schematics, images,
                    and benchmarks.
                  </li>
                  <li>
                    <strong>AI Disclosure &amp; Verification:</strong> If AI tools assist in drafting or formatting,
                    authors must independently verify every technical claim, calculation, and pinout. Unverified
                    AI-generated text must not be submitted as experimentally tested engineering work.
                  </li>
                  <li>
                    Contributors retain ownership of original work subject to the publication license in our{' '}
                    <Link href="/terms" className="text-[#1D4ED8] font-medium hover:underline">
                      Terms &amp; Conditions
                    </Link>
                    .
                  </li>
                </ul>
              </PolicySectionBlock>

              {/* 3. Editorial Submission & Review Workflow */}
              <PolicySectionBlock
                id="review-workflow"
                icon={Workflow}
                title="3. Editorial Submission & Review Workflow"
              >
                <p>Every technical submission passes through a structured 6-step editorial review pipeline:</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {REVIEW_STEPS.map((item) => (
                    <div
                      key={item.step}
                      className="rounded-xl border border-slate-200/80 bg-[#FAFBFD] p-4 space-y-1"
                    >
                      <span className="font-mono text-xs font-semibold text-[#1D4ED8]">Step {item.step}</span>
                      <h3 className="font-display text-sm font-bold text-[#0B1528]">{item.title}</h3>
                      <p className="text-xs text-slate-600 leading-relaxed">{item.detail}</p>
                    </div>
                  ))}
                </div>
              </PolicySectionBlock>

              {/* 4. Updates & Corrections to Published Content */}
              <PolicySectionBlock
                id="updates-corrections"
                icon={RefreshCw}
                title="4. Updates & Corrections to Published Content"
              >
                <ul className="list-disc pl-5 space-y-2 text-slate-700">
                  <li>
                    Authors should report factual errors or outdated specifications promptly as components, silicon
                    revisions, or firmware evolve.
                  </li>
                  <li>
                    Substantive edits to published articles require editorial re-verification; minor spelling or
                    formatting fixes may be made without altering technical meaning.
                  </li>
                </ul>
              </PolicySectionBlock>

              {/* 5. Constructive Peer Discussion */}
              <PolicySectionBlock
                id="peer-discussion"
                icon={MessageSquare}
                title="5. Constructive Peer Discussion"
              >
                <p>
                  Critique circuits, architectures, code, and benchmarks—never individuals. Support technical
                  disagreements with official datasheets, bench measurements, or reproducible observations. Harassment,
                  personal attacks, hate speech, and disruptive behavior are not permitted.
                </p>
              </PolicySectionBlock>

              {/* 6. Prohibited Content & Activities */}
              <PolicySectionBlock id="prohibited" icon={Ban} title="6. Prohibited Content & Activities">
                <p>
                  The following are strictly prohibited across articles, comments, profiles, and community threads:
                  spam, repetitive posts, promotional link-stuffing, unauthorized commercial solicitation, scams,
                  phishing or malware, impersonation, plagiarism, fabricated benchmarks, unlawful or unsafe hardware
                  instructions, doxxing, and attempts to exploit site accounts or infrastructure.
                </p>
              </PolicySectionBlock>

              {/* 7. Engineering Safety & Responsible Knowledge Sharing */}
              <PolicySectionBlock
                id="safety"
                icon={Zap}
                title="7. Engineering Safety & Responsible Knowledge Sharing"
              >
                <div className="rounded-xl border border-amber-200/90 bg-amber-50/50 p-4 text-sm text-slate-700">
                  Flag hazardous voltage, current, thermal, chemical, and Li-ion battery conditions clearly in every
                  guide. Never imply a circuit is safe for physical mains or commercial deployment solely because it
                  passed a virtual simulation in the Engineering Lab.
                </div>
              </PolicySectionBlock>

              {/* 8. User Privacy & Personal Information */}
              <PolicySectionBlock id="privacy" icon={Lock} title="8. User Privacy & Personal Information">
                <p>
                  Do not post private phone numbers, residential addresses, passwords, API tokens, private messages, or
                  confidential employer/client intellectual property in articles or comments. See our{' '}
                  <Link href="/privacy-policy" className="text-[#1D4ED8] font-medium hover:underline">
                    Privacy Policy
                  </Link>{' '}
                  for personal data rules.
                </p>
              </PolicySectionBlock>

              {/* 9. Moderation & Enforcement */}
              <PolicySectionBlock id="moderation" icon={Gavel} title="9. Moderation & Enforcement">
                <p>
                  Moderation actions are proportionate to severity and frequency: revision requests, editorial safety
                  notices, comment or link removal, formal warnings, temporary publishing restrictions, or account
                  suspension/termination. Urgent safety, security, or legal violations may be acted upon immediately.
                </p>
              </PolicySectionBlock>

              {/* 10. Reporting Concerns & Requesting a Review */}
              <PolicySectionBlock
                id="reporting"
                icon={Flag}
                title="10. Reporting Concerns & Requesting a Review"
              >
                <p>
                  To report inaccurate schematics, unsafe instructions, policy violations, or copyright issues, email{' '}
                  <a
                    href={`mailto:${SITE_CONFIG.emails.info}?subject=Editorial%20Concern%20or%20Review`}
                    className="text-[#1D4ED8] font-medium hover:underline"
                  >
                    {SITE_CONFIG.emails.info}
                  </a>{' '}
                  with the page URL, clear description, reason, and supporting evidence (or proof of original ownership
                  for copyright claims).
                </p>
              </PolicySectionBlock>

              {/* 11. Editorial Independence & Community Participation */}
              <PolicySectionBlock
                id="independence"
                icon={Scale}
                title="11. Editorial Independence & Community Participation"
              >
                <p>
                  Good-faith technical debate and differing engineering approaches are encouraged; publication on{' '}
                  {SITE_CONFIG.shortName} does not mean EI House endorses every individual author opinion or product
                  recommendation.
                </p>
              </PolicySectionBlock>

              {/* 12. Changes to These Guidelines */}
              <PolicySectionBlock id="changes" icon={RefreshCw} title="12. Changes to These Guidelines">
                <p>
                  Updates are posted on this page with an updated &ldquo;Last Updated&rdquo; date; continued
                  participation on the Platform constitutes acceptance of the updated guidelines.
                </p>
              </PolicySectionBlock>

              {/* 13. Contact Information */}
              <PolicySectionBlock id="contact" icon={Mail} title="13. Contact Information">
                <div className="rounded-2xl border border-slate-800 bg-[#05080F] text-white p-6 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div className="space-y-1">
                      <p className="font-mono text-[11px] uppercase tracking-wider text-[#F59E0B]">
                        Editorial &amp; Community Desk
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
                          href={`mailto:${SITE_CONFIG.emails.info}?subject=Community%20%26%20Editorial%20Guidelines`}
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
                    <span>Related governance:</span>
                    <Link href="/terms" className="text-amber-300 hover:underline font-medium">
                      Terms &amp; Conditions
                    </Link>
                    <span className="text-slate-500">&middot;</span>
                    <Link href="/privacy-policy" className="text-amber-300 hover:underline font-medium">
                      Privacy Policy
                    </Link>
                    <span className="text-slate-500">&middot;</span>
                    <Link href="/disclaimer" className="text-amber-300 hover:underline font-medium">
                      Disclaimer
                    </Link>
                  </div>
                </div>
              </PolicySectionBlock>
            </article>
          </div>

          {/* Mobile & Tablet Contact + Related Legal Pages */}
          <div className="lg:hidden grid grid-cols-1 sm:grid-cols-2 gap-4 mt-8">
            <SidebarEditorialCard />
            <RelatedPoliciesCard />
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
