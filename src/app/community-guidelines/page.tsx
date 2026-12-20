import type { Metadata } from 'next';
import Link from 'next/link';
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
  Users,
} from 'lucide-react';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { JsonLd } from '@/components/seo/JsonLd';
import { SITE_CONFIG } from '@/config/site';
import { buildPageSocialMetadata, buildWebPageJsonLd } from '@/lib/seo';
import {
  LegalBottomCrossNav,
  LegalContactBanner,
  LegalHero,
  LegalMobileToc,
  LegalRelatedPoliciesCard,
  LegalSectionBlock,
  type LegalTrustHighlight,
} from '@/components/legal/LegalShell';
import { LegalTocSidebar, type LegalSectionNavItem } from '@/components/legal/LegalTocSidebar';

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

const POLICY_SECTIONS: LegalSectionNavItem[] = [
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

const TRUST_HIGHLIGHTS: LegalTrustHighlight[] = [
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

function SidebarEditorialCard() {
  return (
    <div className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-xs space-y-2.5 print:hidden">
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
        <LegalHero
          currentPath="/community-guidelines"
          breadcrumbLabel="Community & Editorial Guidelines"
          badgeIcon={ShieldCheck}
          badgeLabel="Editorial Rigor & Community Standards"
          lastUpdatedLabel={LAST_UPDATED_LABEL}
          sectionCount={POLICY_SECTIONS.length}
          title="Community & Editorial Guidelines"
          description={
            <>
              Maintaining engineering rigor across every published article, datasheet guide, and technical thread on{' '}
              <strong className="text-white">{SITE_CONFIG.domain}</strong>.
            </>
          }
          trustHighlights={TRUST_HIGHLIGHTS}
        />

        {/* Main 2-Column Layout */}
        <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:py-12 sm:px-6 lg:px-8">
          <LegalMobileToc ariaLabel="Community guidelines sections" sections={POLICY_SECTIONS} />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
            <aside className="hidden lg:block lg:col-span-4 xl:col-span-3 lg:sticky lg:top-24 space-y-4">
              <LegalTocSidebar
                ariaLabel="Community guidelines table of contents"
                sections={POLICY_SECTIONS}
              />
              <SidebarEditorialCard />
              <LegalRelatedPoliciesCard currentPath="/community-guidelines" />
            </aside>

            <article className="lg:col-span-8 xl:col-span-9 min-w-0 rounded-2xl border border-slate-200/80 bg-white p-6 sm:p-8 shadow-xs divide-y divide-slate-200/75">
              {/* 1. Technical Accuracy & Reproducibility */}
              <LegalSectionBlock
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
              </LegalSectionBlock>

              {/* 2. Originality, Copyright & AI-Assisted Content */}
              <LegalSectionBlock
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
              </LegalSectionBlock>

              {/* 3. Editorial Submission & Review Workflow */}
              <LegalSectionBlock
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
              </LegalSectionBlock>

              {/* 4. Updates & Corrections to Published Content */}
              <LegalSectionBlock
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
              </LegalSectionBlock>

              {/* 5. Constructive Peer Discussion */}
              <LegalSectionBlock
                id="peer-discussion"
                icon={MessageSquare}
                title="5. Constructive Peer Discussion"
              >
                <p>
                  Critique circuits, architectures, code, and benchmarks—never individuals. Support technical
                  disagreements with official datasheets, bench measurements, or reproducible observations. Harassment,
                  personal attacks, hate speech, and disruptive behavior are not permitted.
                </p>
              </LegalSectionBlock>

              {/* 6. Prohibited Content & Activities */}
              <LegalSectionBlock id="prohibited" icon={Ban} title="6. Prohibited Content & Activities">
                <p>
                  The following are strictly prohibited across articles, comments, profiles, and community threads:
                  spam, repetitive posts, promotional link-stuffing, unauthorized commercial solicitation, scams,
                  phishing or malware, impersonation, plagiarism, fabricated benchmarks, unlawful or unsafe hardware
                  instructions, doxxing, and attempts to exploit site accounts or infrastructure.
                </p>
              </LegalSectionBlock>

              {/* 7. Engineering Safety & Responsible Knowledge Sharing */}
              <LegalSectionBlock
                id="safety"
                icon={Zap}
                title="7. Engineering Safety & Responsible Knowledge Sharing"
              >
                <div className="rounded-xl border border-amber-200/90 bg-amber-50/50 p-4 text-sm text-slate-700">
                  Flag hazardous voltage, current, thermal, chemical, and Li-ion battery conditions clearly in every
                  guide. Never imply a circuit is safe for physical mains or commercial deployment solely because it
                  passed a virtual simulation in the Engineering Lab.
                </div>
              </LegalSectionBlock>

              {/* 8. User Privacy & Personal Information */}
              <LegalSectionBlock id="privacy" icon={Lock} title="8. User Privacy & Personal Information">
                <p>
                  Do not post private phone numbers, residential addresses, passwords, API tokens, private messages, or
                  confidential employer/client intellectual property in articles or comments. See our{' '}
                  <Link href="/privacy-policy" className="text-[#1D4ED8] font-medium hover:underline">
                    Privacy Policy
                  </Link>{' '}
                  for personal data rules.
                </p>
              </LegalSectionBlock>

              {/* 9. Moderation & Enforcement */}
              <LegalSectionBlock id="moderation" icon={Gavel} title="9. Moderation & Enforcement">
                <p>
                  Moderation actions are proportionate to severity and frequency: revision requests, editorial safety
                  notices, comment or link removal, formal warnings, temporary publishing restrictions, or account
                  suspension/termination. Urgent safety, security, or legal violations may be acted upon immediately.
                </p>
              </LegalSectionBlock>

              {/* 10. Reporting Concerns & Requesting a Review */}
              <LegalSectionBlock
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
              </LegalSectionBlock>

              {/* 11. Editorial Independence & Community Participation */}
              <LegalSectionBlock
                id="independence"
                icon={Scale}
                title="11. Editorial Independence & Community Participation"
              >
                <p>
                  Good-faith technical debate and differing engineering approaches are encouraged; publication on{' '}
                  {SITE_CONFIG.shortName} does not mean EI House endorses every individual author opinion or product
                  recommendation.
                </p>
              </LegalSectionBlock>

              {/* 12. Changes to These Guidelines */}
              <LegalSectionBlock id="changes" icon={RefreshCw} title="12. Changes to These Guidelines">
                <p>
                  Updates are posted on this page with an updated &ldquo;Last Updated&rdquo; date; continued
                  participation on the Platform constitutes acceptance of the updated guidelines.
                </p>
              </LegalSectionBlock>

              {/* 13. Contact Information */}
              <LegalSectionBlock id="contact" icon={Mail} title="13. Contact Information">
                <LegalContactBanner
                  eyebrow="Editorial & Community Desk"
                  heading="Engineering Innovation House (EI House India)"
                  footerNote={
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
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
                  }
                >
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
                </LegalContactBanner>
              </LegalSectionBlock>

              <LegalBottomCrossNav currentPath="/community-guidelines" />
            </article>
          </div>

          <div className="lg:hidden grid grid-cols-1 sm:grid-cols-2 gap-4 mt-8">
            <SidebarEditorialCard />
            <LegalRelatedPoliciesCard currentPath="/community-guidelines" />
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
