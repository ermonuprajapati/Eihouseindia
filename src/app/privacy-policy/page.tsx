import type { Metadata } from 'next';
import Link from 'next/link';
import {
  ShieldCheck,
  Lock,
  Database,
  Cookie,
  Server,
  UserCheck,
  Mail,
  Scale,
  ExternalLink,
  Clock,
  Globe,
  Megaphone,
  Share2,
  Baby,
  RefreshCw,
  FileText,
  Layers,
  Cpu,
  Users,
  BookOpen,
  CreditCard,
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

const PAGE_TITLE = 'Privacy Policy | Engineering Innovation House (EI House)';
const PAGE_DESCRIPTION =
  'Read the official Privacy Policy for Engineering Innovation House (eihouseindia.in), covering Firebase account security, Google AdSense advertising cookies, Engineering Lab data handling, DPDP Act 2023 rights, and grievance redressal.';
const LAST_UPDATED_LABEL = 'Last Updated: 20 December 2026';
const DATE_MODIFIED_ISO = '2026-12-20';

export const metadata: Metadata = buildPageSocialMetadata({
  title: PAGE_TITLE,
  description: PAGE_DESCRIPTION,
  path: '/privacy-policy',
  image: '/images/og/home-hero.png',
  imageAlt: 'Privacy Policy | Engineering Innovation House (EI House)',
  keywords: [
    'EI House Privacy Policy',
    'Engineering Innovation House Privacy Policy',
    'eihouseindia.in Privacy',
    'DPDP Act 2023 Compliance',
    'Google AdSense Privacy Disclosure',
  ],
});

const POLICY_SECTIONS: LegalSectionNavItem[] = [
  { id: 'overview', number: '01', label: 'Overview & Scope' },
  { id: 'data-collected', number: '02', label: 'Information We Collect' },
  { id: 'engineering-lab', number: '03', label: 'Engineering Lab & Workspace' },
  { id: 'how-we-use', number: '04', label: 'How We Use Information' },
  { id: 'profiles-content', number: '05', label: 'Public Profiles & UGC' },
  { id: 'cookies', number: '06', label: 'Cookies & Technologies' },
  { id: 'adsense', number: '07', label: 'Google AdSense & Ads' },
  { id: 'third-party', number: '08', label: 'Service Providers & Links' },
  { id: 'sharing', number: '09', label: 'Data Sharing & Disclosure' },
  { id: 'security', number: '10', label: 'Retention & Security' },
  { id: 'transfers', number: '11', label: 'International Transfers' },
  { id: 'rights', number: '12', label: 'Your Privacy Rights' },
  { id: 'children', number: '13', label: "Children's Privacy" },
  { id: 'changes', number: '14', label: 'Changes to This Policy' },
  { id: 'grievance', number: '15', label: 'Grievance Officer & Contact' },
];

const TRUST_HIGHLIGHTS: LegalTrustHighlight[] = [
  {
    icon: UserCheck,
    title: 'No Data Selling',
    detail: 'EI House never sells personal information to brokers; sharing is strictly operational or lawful.',
  },
  {
    icon: Lock,
    title: 'Dual-Identifier Security',
    detail: 'Unique email + mobile integrity checks via Firebase Auth help prevent duplicate and abuse accounts.',
  },
  {
    icon: CreditCard,
    title: 'PCI-DSS Payments',
    detail: 'Checkouts run via PCI-DSS compliant gateways; we never store full card numbers, CVVs, or UPI PINs.',
  },
  {
    icon: Scale,
    title: 'DPDP & AdSense Aligned',
    detail: 'Transparent DoubleClick DART opt-outs, DPDP Act 2023 rights, and dedicated Grievance Redressal.',
  },
];

interface CollectionSubSection {
  number: string;
  title: string;
  description: string;
}

const COLLECTION_SUBSECTIONS: CollectionSubSection[] = [
  {
    number: '2.1',
    title: 'Account & Authentication Data',
    description:
      'Name or display name, unique email address, unique mobile number (dual-identifier integrity to prevent duplicate or subscription-bypass accounts), username, avatar, optional bio/website, and Firebase Auth tokens (including Google OAuth verification status where linked).',
  },
  {
    number: '2.2',
    title: 'Contact, Inquiry & Newsletter Data',
    description:
      'Name, email address, optional phone number, inquiry subject and message, institutional or partnership details, and newsletter subscription preferences.',
  },
  {
    number: '2.3',
    title: 'Editorial, Community & Course Data',
    description:
      'Training and webinar registrations, article drafts, published contributions, comments, uploaded media or circuit diagrams, and user feedback.',
  },
  {
    number: '2.4',
    title: 'Store, Order & Payment Metadata',
    description:
      'Billing and shipping details, order IDs, items purchased, payment status, and transaction history. Payments are processed via PCI-DSS compliant third-party gateways; EI House does not store full card numbers, CVV codes, or UPI PINs.',
  },
  {
    number: '2.5',
    title: 'Technical, Usage & Diagnostic Data',
    description:
      'IP address, browser and device type, operating system, pages visited, referrer URL, timestamps, session cookies, and performance or error logs.',
  },
];

const USAGE_PURPOSES: string[] = [
  'Provision, authenticate, and secure user accounts and role-based permissions.',
  'Enforce anti-abuse, dual-identifier integrity, and subscription protection rules.',
  'Deliver courses, 45-day training programs, hardware orders, and technical support.',
  'Review, moderate, attribute, and publish editorial submissions and community content.',
  'Maintain virtual Engineering Lab reliability, diagnostics, and simulation performance.',
  'Measure aggregate analytics to improve datasheets, engineering tools, and site speed.',
  'Display and measure advertisements on eligible pages where AdSense is enabled.',
  'Fulfill applicable legal, regulatory, tax, accounting, and dispute-resolution obligations.',
];

interface ServiceProviderItem {
  name: string;
  purpose: string;
  url: string;
}

const SERVICE_PROVIDERS: ServiceProviderItem[] = [
  {
    name: 'Firebase / Google Cloud',
    purpose: 'Authentication, Firestore database, and security rules infrastructure',
    url: 'https://firebase.google.com/support/privacy',
  },
  {
    name: 'Vercel',
    purpose: 'Web application hosting, edge delivery, and speed insights',
    url: 'https://vercel.com/legal/privacy-policy',
  },
  {
    name: 'Cloudinary',
    purpose: 'Media, article diagram, and image CDN delivery',
    url: 'https://cloudinary.com/privacy',
  },
  {
    name: 'PCI-DSS Compliant Payment Gateways',
    purpose: 'Secure checkout, invoicing, and payment transaction processing',
    url: 'https://razorpay.com/privacy/',
  },
  {
    name: 'Google AdSense & Analytics',
    purpose: 'Advertising delivery and site measurement where enabled',
    url: 'https://policies.google.com/technologies/partner-sites',
  },
  {
    name: 'Email & Communication Providers',
    purpose: 'Transactional alerts, payment receipts, onboarding notices, and requested updates',
    url: 'https://resend.com/legal/privacy-policy',
  },
];

const SHARING_CASES: { code: string; text: string }[] = [
  { code: 'a', text: 'With essential service providers operating under confidentiality and security obligations.' },
  { code: 'b', text: 'With advertising partners as required for ad delivery and measurement on eligible pages.' },
  { code: 'c', text: 'Where you intentionally publish articles, comments, or public author profile details.' },
  { code: 'd', text: 'To comply with applicable law, court orders, subpoenas, or lawful regulatory requests.' },
  { code: 'e', text: 'To detect, investigate, and prevent fraud, multi-account abuse, or security incidents.' },
  { code: 'f', text: 'During a lawful business restructuring, merger, acquisition, or asset transfer.' },
];

function SidebarGrievanceCard() {
  return (
    <div className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-xs space-y-2.5 print:hidden">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
        Grievance Contact
      </p>
      <div className="text-xs text-slate-600 space-y-1 leading-relaxed break-words">
        <p className="font-semibold text-[#0B1528]">{SITE_CONFIG.entity.legalName}</p>
        <p>Grievance Officer, EI House</p>
        <p>
          Email:{' '}
          <a
            href={`mailto:${SITE_CONFIG.emails.info}?subject=Privacy%20Request`}
            className="text-[#1D4ED8] font-medium hover:underline break-all"
          >
            {SITE_CONFIG.emails.info}
          </a>
        </p>
        <p>Location: {SITE_CONFIG.entity.country}</p>
      </div>
    </div>
  );
}

export default function PrivacyPolicyPage() {
  const baseJsonLd = buildWebPageJsonLd({
    name: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    path: '/privacy-policy',
    breadcrumbName: 'Privacy Policy',
  });

  const privacyJsonLd = {
    ...baseJsonLd,
    '@graph': baseJsonLd['@graph'].map((node, index) =>
      index === 0 ? { ...node, dateModified: DATE_MODIFIED_ISO } : node
    ),
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFBFD]">
      <JsonLd data={privacyJsonLd} />
      <SiteHeader />

      <main className="flex-1">
        <LegalHero
          currentPath="/privacy-policy"
          breadcrumbLabel="Privacy Policy"
          badgeIcon={ShieldCheck}
          badgeLabel="Legal & Data Governance"
          lastUpdatedLabel={LAST_UPDATED_LABEL}
          sectionCount={POLICY_SECTIONS.length}
          title="Privacy Policy"
          description={
            <>
              How <strong className="text-white">{SITE_CONFIG.name}</strong> ({SITE_CONFIG.domain}) collects,
              protects, and governs personal data across our Engineering Lab, datasheets, courses, store, and
              AdSense-supported knowledge portal.
            </>
          }
          trustHighlights={TRUST_HIGHLIGHTS}
        />

        {/* Main 2-Column Reading Layout */}
        <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:py-12 sm:px-6 lg:px-8">
          <LegalMobileToc ariaLabel="Privacy policy sections" sections={POLICY_SECTIONS} />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
            <aside className="hidden lg:block lg:col-span-4 xl:col-span-3 lg:sticky lg:top-24 space-y-4">
              <LegalTocSidebar ariaLabel="Privacy policy table of contents" sections={POLICY_SECTIONS} />
              <SidebarGrievanceCard />
              <LegalRelatedPoliciesCard currentPath="/privacy-policy" />
            </aside>

            <article className="lg:col-span-8 xl:col-span-9 min-w-0 rounded-2xl border border-slate-200/80 bg-white p-6 sm:p-8 shadow-xs divide-y divide-slate-200/75">
              {/* 1. Overview & Scope */}
              <LegalSectionBlock id="overview" icon={BookOpen} title="1. Overview & Scope">
                <p>
                  <strong>{SITE_CONFIG.name}</strong> (&ldquo;EI House&rdquo;, &ldquo;we&rdquo;, &ldquo;our&rdquo;, or
                  &ldquo;us&rdquo;) operates{' '}
                  <Link href="/" className="text-[#1D4ED8] font-medium hover:underline break-all">
                    {SITE_CONFIG.canonicalUrl}
                  </Link>{' '}
                  (&ldquo;Platform&rdquo;), an engineering education and hardware R&amp;D ecosystem featuring our
                  online Engineering Lab virtual simulator, 8,880+ component datasheets, engineering calculators and
                  tools, technical articles, courses and training programs, hardware store, and community spaces.
                </p>
                <p>
                  By accessing or using the Platform, you acknowledge this Privacy Policy. Where explicit consent is
                  required under applicable law for specific processing activities, we obtain it clearly before
                  processing.
                </p>
              </LegalSectionBlock>

              {/* 2. Information We Collect */}
              <LegalSectionBlock id="data-collected" icon={FileText} title="2. Information We Collect">
                <div className="space-y-3.5">
                  {COLLECTION_SUBSECTIONS.map((sub) => (
                    <div
                      key={sub.number}
                      className="rounded-xl border border-slate-200/80 bg-[#FAFBFD] p-4 sm:p-5 space-y-1.5"
                    >
                      <h3 className="font-display text-base font-semibold text-[#0B1528]">
                        {sub.number} {sub.title}
                      </h3>
                      <p className="text-sm text-slate-600 leading-relaxed">{sub.description}</p>
                    </div>
                  ))}
                </div>
              </LegalSectionBlock>

              {/* 3. EI House Engineering Lab & Virtual Workspace */}
              <LegalSectionBlock
                id="engineering-lab"
                icon={Cpu}
                title="3. EI House Engineering Lab & Virtual Workspace"
              >
                <p>
                  Our browser-based Engineering Lab virtual simulator, schematic editor, PCB layout workspace, and 3D
                  CAD views store active circuit state and draft preferences in local browser storage (
                  <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200">
                    localStorage
                  </code>
                  ) and, when signed in, sync saved projects to your authenticated account storage where applicable.
                </p>
                <p className="rounded-xl border border-slate-200 bg-slate-50/80 p-4 text-sm text-slate-700">
                  <strong>Workspace Advisory:</strong> Do not enter sensitive third-party API secrets, credentials,
                  regulated personal data, or confidential client intellectual property into shared or public
                  workspaces.
                </p>
              </LegalSectionBlock>

              {/* 4. How We Use Your Information */}
              <LegalSectionBlock id="how-we-use" icon={Database} title="4. How We Use Your Information">
                <p>
                  We process personal and operational data strictly for legitimate platform, educational, security,
                  and compliance purposes:
                </p>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm text-slate-600">
                  {USAGE_PURPOSES.map((purpose) => (
                    <li
                      key={purpose}
                      className="flex items-start gap-2.5 rounded-xl border border-slate-200/80 bg-[#FAFBFD] p-3.5"
                    >
                      <Database className="h-4 w-4 text-[#1D4ED8] shrink-0 mt-0.5" />
                      <span>{purpose}</span>
                    </li>
                  ))}
                </ul>
              </LegalSectionBlock>

              {/* 5. Public Profiles & User-Generated Content */}
              <LegalSectionBlock
                id="profiles-content"
                icon={Users}
                title="5. Public Profiles & User-Generated Content"
              >
                <ul className="space-y-2.5 list-disc pl-5 text-slate-700">
                  <li>
                    Private credentials, authentication tokens, phone numbers, and internal account fields remain
                    access-controlled and are never exposed publicly.
                  </li>
                  <li>
                    Display name, username, bio, avatar, and optional website on public author profiles are visible
                    to Platform visitors and search engines when you publish content.
                  </li>
                  <li>
                    Unpublished article drafts remain private to their authors and authorized editorial reviewers;
                    uploaded media and technical diagrams are served via Cloudinary CDN.
                  </li>
                  <li>
                    You must not upload confidential, defamatory, unlawful, or third-party copyright-infringing
                    content.
                  </li>
                </ul>
              </LegalSectionBlock>

              {/* 6. Cookies & Similar Technologies */}
              <LegalSectionBlock id="cookies" icon={Cookie} title="6. Cookies & Similar Technologies">
                <p>
                  We use essential session cookies, preference storage, security and fraud-prevention cookies,
                  analytics cookies, and advertising cookies to keep authentication reliable, preserve Engineering Lab
                  state, and measure platform performance.
                </p>
                <p>
                  You can control, block, or clear cookies through your browser settings (disabling essential cookies
                  may affect login persistence or local lab saving). For full details, review our{' '}
                  <Link href="/cookie-policy" className="text-[#1D4ED8] font-medium hover:underline">
                    Cookie Policy
                  </Link>{' '}
                  (<span className="font-mono text-xs break-all">https://eihouseindia.in/cookie-policy</span>).
                </p>
              </LegalSectionBlock>

              {/* 7. Google AdSense & Third-Party Advertising */}
              <LegalSectionBlock
                id="adsense"
                icon={Megaphone}
                title="7. Google AdSense & Third-Party Advertising"
              >
                <div className="rounded-xl border border-amber-200/90 bg-amber-50/50 p-5 space-y-3">
                  <ul className="space-y-2.5 list-disc pl-5 text-slate-700">
                    <li>
                      Third-party vendors, including <strong>Google</strong>, use cookies (including the{' '}
                      <strong>DoubleClick DART cookie</strong>) and web beacons to serve ads based on a user&apos;s
                      prior visits to <span className="font-mono text-xs">{SITE_CONFIG.domain}</span> or other
                      websites on the Internet.
                    </li>
                    <li>
                      Users may opt out of personalized advertising by visiting{' '}
                      <a
                        href="https://adssettings.google.com/"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[#1D4ED8] font-medium hover:underline"
                      >
                        Google Ads Settings
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                      , or manage vendor preferences through the{' '}
                      <a
                        href="https://www.networkadvertising.org/"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[#1D4ED8] font-medium hover:underline"
                      >
                        Network Advertising Initiative
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>{' '}
                      and{' '}
                      <a
                        href="https://www.aboutads.info/"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[#1D4ED8] font-medium hover:underline"
                      >
                        AboutAds
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                      .
                    </li>
                    <li>
                      To learn how Google processes information from partner sites, visit{' '}
                      <a
                        href="https://policies.google.com/technologies/partner-sites"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[#1D4ED8] font-medium hover:underline break-all"
                      >
                        policies.google.com/technologies/partner-sites
                        <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                      </a>
                      .
                    </li>
                    <li>
                      Third-party ad networks operate under their own privacy policies, and user consent controls are
                      provided where legally required.
                    </li>
                  </ul>
                </div>
              </LegalSectionBlock>

              {/* 8. Third-Party Service Providers & External Links */}
              <LegalSectionBlock
                id="third-party"
                icon={Layers}
                title="8. Third-Party Service Providers & External Links"
              >
                <p>
                  We partner with specialized infrastructure, media, payment, analytics, and email providers to
                  operate the Platform reliably:
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {SERVICE_PROVIDERS.map((provider) => (
                    <div
                      key={provider.name}
                      className="rounded-xl border border-slate-200 bg-[#FAFBFD] p-4 space-y-1"
                    >
                      <a
                        href={provider.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 font-display text-sm font-semibold text-[#1D4ED8] hover:underline"
                      >
                        <span>{provider.name}</span>
                        <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                      </a>
                      <p className="text-xs text-slate-600 leading-relaxed">{provider.purpose}</p>
                    </div>
                  ))}
                </div>
                <p>
                  External component datasheets, manufacturer pages, and partner links referenced on EI House are
                  governed by their own independent privacy policies.
                </p>
              </LegalSectionBlock>

              {/* 9. Data Sharing & Disclosure */}
              <LegalSectionBlock id="sharing" icon={Share2} title="9. Data Sharing & Disclosure">
                <p>
                  EI House does <strong>not</strong> sell personal information to third parties. We disclose data
                  only in the limited situations below:
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {SHARING_CASES.map((item) => (
                    <div
                      key={item.code}
                      className="flex items-start gap-2.5 rounded-xl border border-slate-200/80 bg-[#FAFBFD] p-3.5 text-sm text-slate-700"
                    >
                      <Share2 className="h-4 w-4 text-[#1D4ED8] shrink-0 mt-0.5" />
                      <span>
                        <strong className="font-mono text-[#0B1528]">({item.code})</strong> {item.text}
                      </span>
                    </div>
                  ))}
                </div>
              </LegalSectionBlock>

              {/* 10. Data Retention & Security Safeguards */}
              <LegalSectionBlock id="security" icon={Server} title="10. Data Retention & Security Safeguards">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="rounded-xl border border-slate-200 bg-[#FAFBFD] p-4 space-y-2">
                    <div className="flex items-center gap-2 font-display font-semibold text-[#0B1528]">
                      <Lock className="h-4 w-4 text-[#1D4ED8]" />
                      <span>Security Controls</span>
                    </div>
                    <p className="text-sm text-slate-600">
                      We enforce HTTPS/TLS encryption in transit, access-controlled database security rules,
                      role-based administrative restrictions, and verified authentication checks.
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-[#FAFBFD] p-4 space-y-2">
                    <div className="flex items-center gap-2 font-display font-semibold text-[#0B1528]">
                      <Clock className="h-4 w-4 text-[#F59E0B]" />
                      <span>Retention &amp; Risk Notice</span>
                    </div>
                    <p className="text-sm text-slate-600">
                      Data is retained strictly as needed for active accounts, legal/tax/accounting records,
                      dispute resolution, and security logs. No online system is completely immune from risk, so we
                      encourage strong account hygiene.
                    </p>
                  </div>
                </div>
              </LegalSectionBlock>

              {/* 11. International Data Transfers */}
              <LegalSectionBlock id="transfers" icon={Globe} title="11. International Data Transfers">
                <p>
                  Core infrastructure providers (including Google/Firebase, Vercel, and Cloudinary) may process and
                  store data on servers located outside India. Where cross-border processing occurs, it is subject
                  to applicable contractual safeguards and industry-standard security controls.
                </p>
              </LegalSectionBlock>

              {/* 12. Your Privacy Rights (DPDP Act 2023 & Global Visitors) */}
              <LegalSectionBlock
                id="rights"
                icon={UserCheck}
                title="12. Your Privacy Rights (DPDP Act 2023 & Global Visitors)"
              >
                <p>
                  Subject to applicable data protection laws—including India&apos;s Digital Personal Data Protection
                  Act, 2023 (DPDP Act 2023)—you have the right to request:
                </p>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-sm text-slate-700 list-disc pl-5">
                  <li>Access to and a summary of your personal data held by us.</li>
                  <li>Correction or updating of inaccurate or incomplete personal data.</li>
                  <li>Erasure or deletion of personal data (subject to statutory retention duties).</li>
                  <li>Withdrawal of consent and unsubscribing from optional marketing emails.</li>
                </ul>
                <p>
                  To exercise any right or raise a privacy grievance, email{' '}
                  <a
                    href={`mailto:${SITE_CONFIG.emails.info}?subject=Privacy%20Request`}
                    className="text-[#1D4ED8] font-medium hover:underline"
                  >
                    {SITE_CONFIG.emails.info}
                  </a>{' '}
                  with the subject line <strong>&ldquo;Privacy Request&rdquo;</strong>. Identity verification may be
                  requested before fulfilling account-level requests.
                </p>
              </LegalSectionBlock>

              {/* 13. Children's Privacy */}
              <LegalSectionBlock id="children" icon={Baby} title="13. Children's Privacy">
                <p>
                  Our educational resources serve engineering students and learners. EI House does not knowingly
                  collect personal data from children in violation of applicable law without required parental or
                  guardian consent. Parents or guardians may contact{' '}
                  <a
                    href={`mailto:${SITE_CONFIG.emails.info}`}
                    className="text-[#1D4ED8] font-medium hover:underline"
                  >
                    {SITE_CONFIG.emails.info}
                  </a>{' '}
                  for prompt review or removal of a child&apos;s information.
                </p>
              </LegalSectionBlock>

              {/* 14. Changes to This Policy */}
              <LegalSectionBlock id="changes" icon={RefreshCw} title="14. Changes to This Policy">
                <p>
                  We may update this Privacy Policy periodically as our engineering tools, courses, hardware store,
                  or legal requirements evolve. Updates are posted on this page with an updated{' '}
                  &ldquo;Last Updated&rdquo; date; continued use of the Platform constitutes acknowledgment of the
                  updated policy.
                </p>
              </LegalSectionBlock>

              {/* 15. Grievance Redressal Officer & Contact */}
              <LegalSectionBlock
                id="grievance"
                icon={Scale}
                title="15. Grievance Redressal Officer & Contact"
              >
                <LegalContactBanner
                  eyebrow="Designated Grievance Contact"
                  heading={`Grievance Officer, ${SITE_CONFIG.name}`}
                  footerNote={
                    <div className="space-y-2">
                      <p>
                        Email:{' '}
                        <a
                          href={`mailto:${SITE_CONFIG.emails.info}?subject=Privacy%20Request`}
                          className="inline-flex items-center gap-1.5 font-mono text-white font-semibold hover:underline break-all"
                        >
                          <Mail className="h-3.5 w-3.5 text-[#F59E0B] shrink-0" />
                          <span>{SITE_CONFIG.emails.info}</span>
                        </a>
                      </p>
                      <p className="text-slate-300">
                        Subject: <strong className="text-white">&ldquo;Privacy Request&rdquo;</strong> or{' '}
                        <strong className="text-white">&ldquo;Grievance Redressal&rdquo;</strong>. Grievances are
                        typically acknowledged within <strong>24&ndash;72 hours</strong> and resolved within the
                        timelines prescribed under applicable Indian law (Information Technology Rules, 2021 and DPDP
                        Act, 2023).
                      </p>
                    </div>
                  }
                >
                  <p className="text-xs text-slate-300">
                    Organization: {SITE_CONFIG.name} ({SITE_CONFIG.shortName}) &middot; Location:{' '}
                    {SITE_CONFIG.entity.country}
                  </p>
                  <p className="text-xs text-slate-300">
                    Website:{' '}
                    <Link href="/" className="text-white underline break-all">
                      {SITE_CONFIG.canonicalUrl}
                    </Link>
                  </p>
                </LegalContactBanner>
              </LegalSectionBlock>

              <LegalBottomCrossNav currentPath="/privacy-policy" />
            </article>
          </div>

          <div className="lg:hidden grid grid-cols-1 sm:grid-cols-2 gap-4 mt-8">
            <SidebarGrievanceCard />
            <LegalRelatedPoliciesCard currentPath="/privacy-policy" />
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
