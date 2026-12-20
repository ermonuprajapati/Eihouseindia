import type { Metadata } from 'next';
import Link from 'next/link';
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
  Mail,
  Package,
  Server,
  Users,
  CheckCircle2,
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

const POLICY_SECTIONS: LegalSectionNavItem[] = [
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

const TRUST_HIGHLIGHTS: LegalTrustHighlight[] = [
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

function SidebarContactCard() {
  return (
    <div className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-xs space-y-2.5 print:hidden">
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
        <LegalHero
          currentPath="/terms"
          breadcrumbLabel="Terms & Conditions"
          badgeIcon={Scale}
          badgeLabel="Terms of Service & Compliance"
          lastUpdatedLabel={LAST_UPDATED_LABEL}
          sectionCount={POLICY_SECTIONS.length}
          title="Terms & Conditions"
          description={
            <>
              Official terms governing <strong className="text-white">{SITE_CONFIG.name}</strong> (
              {SITE_CONFIG.domain}), our virtual Engineering Lab, 8,880+ datasheets, contributor submissions,
              courses, store orders, and Indian legal compliance.
            </>
          }
          trustHighlights={TRUST_HIGHLIGHTS}
        />

        {/* Main 2-Column Layout */}
        <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:py-12 sm:px-6 lg:px-8">
          <LegalMobileToc ariaLabel="Terms and conditions sections" sections={POLICY_SECTIONS} />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
            <aside className="hidden lg:block lg:col-span-4 xl:col-span-3 lg:sticky lg:top-24 space-y-4">
              <LegalTocSidebar
                ariaLabel="Terms and conditions table of contents"
                sections={POLICY_SECTIONS}
              />
              <SidebarContactCard />
              <LegalRelatedPoliciesCard currentPath="/terms" />
            </aside>

            <article className="lg:col-span-8 xl:col-span-9 min-w-0 rounded-2xl border border-slate-200/80 bg-white p-6 sm:p-8 shadow-xs divide-y divide-slate-200/75">
              {/* 1. About EI House India */}
              <LegalSectionBlock id="about" icon={BookOpen} title="1. About EI House India">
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
              </LegalSectionBlock>

              {/* 2. Eligibility & User Accounts (Dual-Identifier Integrity) */}
              <LegalSectionBlock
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
              </LegalSectionBlock>

              {/* 3. Website Usage & Acceptable Conduct */}
              <LegalSectionBlock id="conduct" icon={Ban} title="3. Website Usage & Acceptable Conduct">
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
              </LegalSectionBlock>

              {/* 4. Intellectual Property Rights */}
              <LegalSectionBlock id="ip" icon={Copyright} title="4. Intellectual Property Rights">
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
              </LegalSectionBlock>

              {/* 5. Contributor Content & Ownership Rights */}
              <LegalSectionBlock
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
              </LegalSectionBlock>

              {/* 6. Editorial Review & Content Moderation */}
              <LegalSectionBlock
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
              </LegalSectionBlock>

              {/* 7. Engineering Resources, Virtual Laboratory & Technical Disclaimer */}
              <LegalSectionBlock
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
              </LegalSectionBlock>

              {/* 8. Products, Orders & Third-Party Suppliers */}
              <LegalSectionBlock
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
              </LegalSectionBlock>

              {/* 9. Payments, Refunds & Cancellations */}
              <LegalSectionBlock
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
              </LegalSectionBlock>

              {/* 10. Educational Courses, Webinars & Events */}
              <LegalSectionBlock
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
              </LegalSectionBlock>

              {/* 11. Third-Party Websites, Advertising & External Links */}
              <LegalSectionBlock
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
              </LegalSectionBlock>

              {/* 12. Website Availability & Technical Maintenance */}
              <LegalSectionBlock
                id="availability"
                icon={Server}
                title="12. Website Availability & Technical Maintenance"
              >
                <p>
                  We strive for high availability across our learning portal and virtual Engineering Lab, but cannot
                  guarantee uninterrupted uptime due to scheduled maintenance, hosting or cloud outages, security
                  updates, third-party service failures, or events beyond reasonable control.
                </p>
              </LegalSectionBlock>

              {/* 13. Limitation of Liability */}
              <LegalSectionBlock id="liability" icon={AlertTriangle} title="13. Limitation of Liability">
                <p>
                  To the extent permitted by applicable law, EI House is not liable for indirect, incidental,
                  special, or consequential losses arising from use of the site, unverified technical content,
                  hardware damage or project failures, temporary outages, or third-party failures.
                </p>
                <p>
                  Where liability applies to a paid direct transaction, total liability is capped at the amount paid
                  for that specific transaction (except where prohibited by applicable law).
                </p>
              </LegalSectionBlock>

              {/* 14. Indemnification */}
              <LegalSectionBlock id="indemnification" icon={ShieldAlert} title="14. Indemnification">
                <p>
                  To the extent permitted by law, users agree to be responsible for claims, losses, and reasonable
                  costs arising directly from their unlawful use, breach of these Terms, third-party intellectual
                  property infringement, or misuse of accounts or systems.
                </p>
              </LegalSectionBlock>

              {/* 15. Privacy & Data Protection */}
              <LegalSectionBlock id="privacy" icon={Lock} title="15. Privacy & Data Protection">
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
              </LegalSectionBlock>

              {/* 16. Community Standards */}
              <LegalSectionBlock id="community" icon={Users} title="16. Community Standards">
                <p>
                  Users participating in comments, discussions, and editorial submissions must follow our{' '}
                  <Link href="/community-guidelines" className="text-[#1D4ED8] font-medium hover:underline">
                    Community &amp; Editorial Guidelines
                  </Link>
                  . Harassment, hate speech, spam, impersonation, unlawful content, and abusive conduct are strictly
                  prohibited.
                </p>
              </LegalSectionBlock>

              {/* 17. Changes to These Terms */}
              <LegalSectionBlock id="changes" icon={RefreshCw} title="17. Changes to These Terms">
                <p>
                  Revisions to these Terms &amp; Conditions will be published on this page with an updated &ldquo;Last
                  Updated&rdquo; date. Continued use of the Platform constitutes acknowledgment and acceptance of the
                  revised Terms to the extent permitted by law.
                </p>
              </LegalSectionBlock>

              {/* 18. Governing Law & Jurisdiction */}
              <LegalSectionBlock id="governing-law" icon={Gavel} title="18. Governing Law & Jurisdiction">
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
              </LegalSectionBlock>

              {/* 19. Contact Information */}
              <LegalSectionBlock id="contact" icon={Mail} title="19. Contact Information">
                <LegalContactBanner
                  eyebrow="Official Legal & Terms Inquiries"
                  heading="Engineering Innovation House (EI House India)"
                  footerNote={
                    <div className="flex items-start gap-2.5">
                      <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                      <p>
                        Please include the relevant page URL and a clear description of your request so our team can
                        review and respond promptly.
                      </p>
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
                      href={`mailto:${SITE_CONFIG.emails.info}?subject=Terms%20%26%20Conditions%20Inquiry`}
                      className="font-mono text-white font-semibold hover:underline break-all"
                    >
                      {SITE_CONFIG.emails.info}
                    </a>
                  </p>
                </LegalContactBanner>
              </LegalSectionBlock>

              <LegalBottomCrossNav currentPath="/terms" />
            </article>
          </div>

          <div className="lg:hidden grid grid-cols-1 sm:grid-cols-2 gap-4 mt-8">
            <SidebarContactCard />
            <LegalRelatedPoliciesCard currentPath="/terms" />
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
