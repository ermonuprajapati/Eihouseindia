import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import Link from 'next/link';
import type { LucideIcon } from 'lucide-react';
import {
  Cookie,
  Lock,
  Cpu,
  BarChart3,
  Megaphone,
  Layers,
  SlidersHorizontal,
  Globe,
  Clock,
  RefreshCw,
  Mail,
  ArrowRight,
  ExternalLink,
  ShieldCheck,
  Monitor,
} from 'lucide-react';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { HeroBlueprintGrid } from '@/components/animations/HeroBlueprintGrid';
import { JsonLd } from '@/components/seo/JsonLd';
import { SITE_CONFIG } from '@/config/site';
import { buildPageSocialMetadata, buildWebPageJsonLd } from '@/lib/seo';

const PAGE_TITLE = 'Cookie Policy | Engineering Innovation House (EI House)';
const PAGE_DESCRIPTION =
  'Learn how Engineering Innovation House (eihouseindia.in) uses essential cookies, Firebase Auth sessions, Engineering Lab local storage, analytics, and Google AdSense advertising cookies.';
const LAST_UPDATED_LABEL = 'Last Updated: 20 December 2026';
const DATE_MODIFIED_ISO = '2026-12-20';

export const metadata: Metadata = buildPageSocialMetadata({
  title: PAGE_TITLE,
  description: PAGE_DESCRIPTION,
  path: '/cookie-policy',
  image: '/images/og/home-hero.png',
  imageAlt: 'Cookie Policy | Engineering Innovation House (EI House)',
  keywords: [
    'EI House Cookie Policy',
    'Google AdSense DoubleClick DART Cookie',
    'Engineering Lab Local Storage',
    'Firebase Auth Cookies eihouseindia.in',
    'AdSense Opt Out EI House',
  ],
});

interface PolicySectionNavItem {
  id: string;
  number: string;
  label: string;
}

const POLICY_SECTIONS: PolicySectionNavItem[] = [
  { id: 'what-are-cookies', number: '01', label: 'What Are Cookies?' },
  { id: 'essential', number: '02', label: 'Essential & Functional' },
  { id: 'analytics', number: '03', label: 'Analytics & Performance' },
  { id: 'adsense', number: '04', label: 'Google AdSense & Ads' },
  { id: 'third-party', number: '05', label: 'Third-Party Providers' },
  { id: 'preferences', number: '06', label: 'Cookie Preferences' },
  { id: 'browser-controls', number: '07', label: 'Browser Controls' },
  { id: 'international', number: '08', label: 'International Visitors' },
  { id: 'retention', number: '09', label: 'Retention & Duration' },
  { id: 'updates', number: '10', label: 'Updates to Policy' },
  { id: 'contact', number: '11', label: 'Contact & Related Policies' },
];

interface TrustHighlight {
  icon: LucideIcon;
  title: string;
  detail: string;
}

const TRUST_HIGHLIGHTS: TrustHighlight[] = [
  {
    icon: Lock,
    title: 'Essential Sessions',
    detail: 'Firebase Auth & secure login persistence across protected routes.',
  },
  {
    icon: Cpu,
    title: 'Lab Local Storage',
    detail: 'Temporary Engineering Lab drafts and workspace preferences.',
  },
  {
    icon: BarChart3,
    title: 'Privacy-First Analytics',
    detail: 'Aggregated speed and usage insights to improve tools and datasheets.',
  },
  {
    icon: Megaphone,
    title: 'AdSense Controls',
    detail: 'Full DoubleClick DART opt-out links and consent clarity.',
  },
];

interface CookieCategoryRow {
  category: string;
  purpose: string;
  examples: string;
  retention: string;
}

const COOKIE_CATEGORIES: CookieCategoryRow[] = [
  {
    category: 'Essential & Functional',
    purpose: 'Secure login persistence, return-URL redirects, fraud protection & Engineering Lab state',
    examples: 'Firebase Auth session tokens, eihouse_auth_redirect_target, Lab localStorage drafts',
    retention: 'Session to persistent login window',
  },
  {
    category: 'Analytics & Performance',
    purpose: 'Measure page performance, popular technical articles, calculators & datasheet discovery',
    examples: 'Google Analytics, Vercel Speed Insights',
    retention: 'Session or provider-defined window',
  },
  {
    category: 'Advertising (AdSense)',
    purpose: 'Serve & measure relevant or contextual ads on eligible pages',
    examples: 'Google AdSense, DoubleClick DART cookie & ad beacons',
    retention: 'Controlled via Google Ads Settings / browser',
  },
  {
    category: 'Checkout & Media',
    purpose: 'Media CDN delivery and secure payment checkout state where initiated',
    examples: 'Cloudinary CDN, PCI-DSS payment gateway tokens',
    retention: 'Session or transaction-scoped',
  },
];

const RELATED_POLICIES = [
  { label: 'Privacy Policy', href: '/privacy-policy' },
  { label: 'Terms & Conditions', href: '/terms' },
  { label: 'Disclaimer', href: '/disclaimer' },
  { label: 'Refund Policy', href: '/refund-policy' },
  { label: 'Shipping & Delivery', href: '/shipping-policy' },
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
        Cookie &amp; Privacy Desk
      </p>
      <div className="text-xs text-slate-600 space-y-1 leading-relaxed break-words">
        <p className="font-semibold text-[#0B1528]">Engineering Innovation House</p>
        <p>EI House India</p>
        <p>
          Email:{' '}
          <a
            href={`mailto:${SITE_CONFIG.emails.info}?subject=Cookie%20Policy%20Inquiry`}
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

export default function CookiePolicyPage() {
  const baseJsonLd = buildWebPageJsonLd({
    name: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    path: '/cookie-policy',
    breadcrumbName: 'Cookie Policy',
  });

  const cookieJsonLd = {
    ...baseJsonLd,
    '@graph': baseJsonLd['@graph'].map((node, index) =>
      index === 0 ? { ...node, dateModified: DATE_MODIFIED_ISO } : node
    ),
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFBFD]">
      <JsonLd data={cookieJsonLd} />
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
                  <Cookie className="h-3.5 w-3.5 text-[#F59E0B]" />
                  <span>Cookies, Storage &amp; AdSense Controls</span>
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.06] border border-white/15 px-3 py-1 font-mono text-xs text-slate-200">
                  <Clock className="h-3.5 w-3.5 text-[#F59E0B]" />
                  {LAST_UPDATED_LABEL}
                </span>
              </div>

              <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-white tracking-[-0.025em]">
                Cookie Policy
              </h1>

              <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-2xl">
                How <strong className="text-white">{SITE_CONFIG.name}</strong> ({SITE_CONFIG.domain}) uses
                essential authentication cookies, Engineering Lab local storage, analytics, and Google AdSense
                advertising technologies.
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
            aria-label="Cookie policy sections"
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
                aria-label="Cookie policy table of contents"
                className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-xs space-y-2.5"
              >
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 px-2">
                  Contents (11 Sections)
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
              {/* Compact Summary Table of Cookie Categories */}
              <div className="space-y-3">
                <p className="text-xs font-mono uppercase tracking-wider text-[#1D4ED8] font-semibold">
                  Cookie Categories at a Glance
                </p>
                <div className="overflow-x-auto rounded-xl border border-slate-200">
                  <table className="w-full min-w-[540px] text-left text-xs sm:text-sm">
                    <thead className="bg-[#05080F] text-white font-display">
                      <tr>
                        <th className="px-4 py-3 font-semibold">Category</th>
                        <th className="px-4 py-3 font-semibold">Purpose</th>
                        <th className="px-4 py-3 font-semibold">Examples</th>
                        <th className="px-4 py-3 font-semibold">Retention</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 bg-white text-slate-700">
                      {COOKIE_CATEGORIES.map((row) => (
                        <tr key={row.category} className="align-top hover:bg-slate-50/70">
                          <td className="px-4 py-3 font-semibold text-[#0B1528] whitespace-nowrap">
                            {row.category}
                          </td>
                          <td className="px-4 py-3">{row.purpose}</td>
                          <td className="px-4 py-3 font-mono text-xs text-slate-600">{row.examples}</td>
                          <td className="px-4 py-3 text-slate-600">{row.retention}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* 1. What Are Cookies & Similar Technologies? */}
              <PolicySectionBlock
                id="what-are-cookies"
                icon={Cookie}
                title="1. What Are Cookies & Similar Technologies?"
              >
                <p>
                  Cookies are small text files stored in your browser when you visit a website. Alongside standard
                  HTTP cookies,{' '}
                  <Link href="/" className="text-[#1D4ED8] font-medium hover:underline">
                    {SITE_CONFIG.domain}
                  </Link>{' '}
                  uses related technologies including <strong>Local Storage</strong>,{' '}
                  <strong>Session Storage</strong>, <strong>Web Beacons / Pixels</strong>, and technical identifiers
                  for authentication, security, analytics, and advertising across our main portal, the 3D Virtual
                  Engineering Lab, and our learning portal.
                </p>
              </PolicySectionBlock>

              {/* 2. Essential & Functional Cookies */}
              <PolicySectionBlock id="essential" icon={Lock} title="2. Essential & Functional Cookies">
                <p>
                  Essential technologies are necessary for core operation and account security, including:
                </p>
                <ul className="list-disc pl-5 space-y-1.5 text-slate-700">
                  <li>
                    <strong>Firebase Authentication sessions:</strong> Session cookies and verification tokens that
                    keep you signed in securely.
                  </li>
                  <li>
                    <strong>Return-URL redirect state:</strong> Preserving the exact store, datasheet, or Engineering
                    Lab route you started from during sign-in.
                  </li>
                  <li>
                    <strong>Interface preferences &amp; fraud prevention:</strong> Security checks, rate limiting, and
                    UI state.
                  </li>
                  <li>
                    <strong>Engineering Lab local drafts:</strong> Temporary circuit/PCB workspace state stored locally
                    before syncing to your cloud account.
                  </li>
                </ul>
                <p className="rounded-xl border border-slate-200 bg-[#FAFBFD] p-4 text-sm text-slate-700">
                  Please note that blocking essential cookies or browser storage may disrupt login persistence and
                  prevent temporary local saving inside the Engineering Lab.
                </p>
              </PolicySectionBlock>

              {/* 3. Analytics & Performance Technologies */}
              <PolicySectionBlock
                id="analytics"
                icon={BarChart3}
                title="3. Analytics & Performance Technologies"
              >
                <p>
                  We use tools such as <strong>Google Analytics</strong> and <strong>Vercel Speed Insights</strong>{' '}
                  (where enabled) to understand which technical articles, engineering calculators, and 8,880+
                  component datasheets are most helpful to visitors, diagnose runtime errors, and improve page loading
                  performance.
                </p>
                <p>
                  Data collected is typically aggregated or service-dependent, including pages visited, browser and
                  device type, referring URL, and loading telemetry.
                </p>
              </PolicySectionBlock>

              {/* 4. Google AdSense & Third-Party Advertising Cookies */}
              <PolicySectionBlock
                id="adsense"
                icon={Megaphone}
                title="4. Google AdSense & Third-Party Advertising Cookies"
              >
                <div className="rounded-xl border border-amber-200/90 bg-amber-50/50 p-4 sm:p-5 space-y-3">
                  <ul className="list-disc pl-5 space-y-2 text-slate-700">
                    <li>
                      Third-party vendors, including <strong>Google</strong>, use cookies (including the{' '}
                      <strong>DoubleClick DART cookie</strong>) and web beacons to serve ads based on a user&apos;s
                      prior visits to <span className="font-mono text-xs">{SITE_CONFIG.domain}</span> or other
                      websites.
                    </li>
                    <li>
                      Google&apos;s use of advertising cookies enables it and its partners to serve ads based on visits
                      to this site and/or other sites on the Internet.
                    </li>
                    <li>
                      You can review Google&apos;s practices and opt out of personalized advertising through these
                      official resources:
                      <ul className="list-disc pl-5 mt-2 space-y-1.5 text-sm">
                        <li>
                          How Google uses data from partner sites:{' '}
                          <a
                            href="https://policies.google.com/technologies/partner-sites"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[#1D4ED8] font-medium hover:underline break-all"
                          >
                            policies.google.com/technologies/partner-sites
                            <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                          </a>
                        </li>
                        <li>
                          Google Ads Settings:{' '}
                          <a
                            href="https://adssettings.google.com/"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[#1D4ED8] font-medium hover:underline"
                          >
                            adssettings.google.com
                            <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                          </a>
                        </li>
                        <li>
                          AboutAds Choices:{' '}
                          <a
                            href="https://www.aboutads.info/choices/"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[#1D4ED8] font-medium hover:underline"
                          >
                            aboutads.info/choices
                            <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                          </a>
                        </li>
                        <li>
                          Network Advertising Initiative:{' '}
                          <a
                            href="https://www.networkadvertising.org/"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[#1D4ED8] font-medium hover:underline"
                          >
                            networkadvertising.org
                            <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                          </a>
                        </li>
                      </ul>
                    </li>
                    <li>
                      Opting out of personalized advertising disables interest-based targeting, though
                      non-personalized or contextual advertisements may still appear.
                    </li>
                  </ul>
                </div>
              </PolicySectionBlock>

              {/* 5. Third-Party Service Providers */}
              <PolicySectionBlock id="third-party" icon={Layers} title="5. Third-Party Service Providers">
                <p>
                  Trusted third-party providers that may set or process cookies and technical tokens in connection with
                  our Platform include:
                </p>
                <ul className="list-disc pl-5 space-y-1.5 text-slate-700">
                  <li>
                    <strong>Google:</strong> Google AdSense, Google Analytics, and Google Sign-In authentication.
                  </li>
                  <li>
                    <strong>Firebase:</strong> Authentication session management and Firestore database operations.
                  </li>
                  <li>
                    <strong>Cloudinary:</strong> Image and technical diagram CDN optimization and delivery.
                  </li>
                  <li>
                    <strong>Vercel:</strong> Web hosting, edge routing, and Speed Insights performance telemetry.
                  </li>
                  <li>
                    <strong>PCI-DSS Payment Gateways:</strong> Secure checkout and payment processing where initiated.
                  </li>
                </ul>
                <p>Each third-party provider operates under its own independent privacy and cookie policies.</p>
              </PolicySectionBlock>

              {/* 6. Cookie Preferences & User Choices */}
              <PolicySectionBlock
                id="preferences"
                icon={SlidersHorizontal}
                title="6. Cookie Preferences & User Choices"
              >
                <p>
                  Where consent controls are presented, you may accept or reject optional cookies, withdraw or modify
                  your consent, adjust your browser privacy settings, and opt out of personalized advertising. Essential
                  cookies and storage strictly necessary for account security or requested features remain active where
                  permitted by law.
                </p>
              </PolicySectionBlock>

              {/* 7. Managing & Disabling Cookies in Your Browser */}
              <PolicySectionBlock
                id="browser-controls"
                icon={Monitor}
                title="7. Managing & Disabling Cookies in Your Browser"
              >
                <p>
                  Most modern web browsers (including Google Chrome, Mozilla Firefox, Microsoft Edge, and Apple
                  Safari) allow you to inspect, block, restrict, or clear cookies and local storage from their privacy
                  and site-settings menus. Disabling essential cookies or clearing site storage may sign you out,
                  reset saved preferences, or remove unsynced local drafts in the Engineering Lab.
                </p>
              </PolicySectionBlock>

              {/* 8. International Visitors & Consent Requirements */}
              <PolicySectionBlock
                id="international"
                icon={Globe}
                title="8. International Visitors & Consent Requirements"
              >
                <p>
                  Visitors accessing {SITE_CONFIG.domain} from different jurisdictions—including the European Economic
                  Area (EEA), the United Kingdom, and Switzerland—may be subject to regional consent rules. Where
                  required for Google advertising services, user consent is collected and managed through a
                  Google-certified Consent Management Platform (CMP).
                </p>
              </PolicySectionBlock>

              {/* 9. Data Retention & Cookie Duration */}
              <PolicySectionBlock id="retention" icon={Clock} title="9. Data Retention & Cookie Duration">
                <ul className="list-disc pl-5 space-y-1.5 text-slate-700">
                  <li>
                    <strong>Session Cookies:</strong> Temporary cookies cleared automatically when you close your
                    browser.
                  </li>
                  <li>
                    <strong>Persistent Cookies:</strong> Stored across browser sessions until their configured
                    expiration date or until manually deleted by you.
                  </li>
                  <li>
                    <strong>Local &amp; Session Storage:</strong> Retained according to browser and application
                    behavior (e.g., temporary Engineering Lab drafts or auth redirect state). Third-party cookie
                    expiration windows are determined by each respective provider.
                  </li>
                </ul>
              </PolicySectionBlock>

              {/* 10. Updates to This Cookie Policy */}
              <PolicySectionBlock id="updates" icon={RefreshCw} title="10. Updates to This Cookie Policy">
                <p>
                  We may update this Cookie Policy as our platform features, analytics integrations, advertising
                  partners, or legal obligations evolve. Any updates will be published on this page with a revised
                  &ldquo;Last Updated&rdquo; date; please review it periodically.
                </p>
              </PolicySectionBlock>

              {/* 11. Contact Information & Related Policies */}
              <PolicySectionBlock
                id="contact"
                icon={Mail}
                title="11. Contact Information & Related Policies"
              >
                <div className="rounded-2xl border border-slate-800 bg-[#05080F] text-white p-6 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div className="space-y-1">
                      <p className="font-mono text-[11px] uppercase tracking-wider text-[#F59E0B]">
                        Cookie &amp; Privacy Inquiries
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
                          href={`mailto:${SITE_CONFIG.emails.info}?subject=Cookie%20Policy%20Inquiry`}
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
                    <span>Read related policies:</span>
                    <Link href="/privacy-policy" className="text-amber-300 hover:underline font-medium">
                      Privacy Policy
                    </Link>
                    <span className="text-slate-500">&middot;</span>
                    <Link href="/terms" className="text-amber-300 hover:underline font-medium">
                      Terms &amp; Conditions
                    </Link>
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
