import type { Metadata } from 'next';
import Link from 'next/link';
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
  ExternalLink,
  ShieldCheck,
  Monitor,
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

const POLICY_SECTIONS: LegalSectionNavItem[] = [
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

const TRUST_HIGHLIGHTS: LegalTrustHighlight[] = [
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

function SidebarContactCard() {
  return (
    <div className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-xs space-y-2.5 print:hidden">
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
        <LegalHero
          currentPath="/cookie-policy"
          breadcrumbLabel="Cookie Policy"
          badgeIcon={Cookie}
          badgeLabel="Cookies, Storage & AdSense Controls"
          lastUpdatedLabel={LAST_UPDATED_LABEL}
          sectionCount={POLICY_SECTIONS.length}
          title="Cookie Policy"
          description={
            <>
              How <strong className="text-white">{SITE_CONFIG.name}</strong> ({SITE_CONFIG.domain}) uses
              essential authentication cookies, Engineering Lab local storage, analytics, and Google AdSense
              advertising technologies.
            </>
          }
          trustHighlights={TRUST_HIGHLIGHTS}
        />

        {/* Main 2-Column Layout */}
        <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:py-12 sm:px-6 lg:px-8">
          <LegalMobileToc ariaLabel="Cookie policy sections" sections={POLICY_SECTIONS} />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
            <aside className="hidden lg:block lg:col-span-4 xl:col-span-3 lg:sticky lg:top-24 space-y-4">
              <LegalTocSidebar ariaLabel="Cookie policy table of contents" sections={POLICY_SECTIONS} />
              <SidebarContactCard />
              <LegalRelatedPoliciesCard currentPath="/cookie-policy" />
            </aside>

            <article className="lg:col-span-8 xl:col-span-9 min-w-0 rounded-2xl border border-slate-200/80 bg-white p-6 sm:p-8 shadow-xs divide-y divide-slate-200/75">
              {/* Compact Summary Table of Cookie Categories */}
              <div className="pb-7 space-y-3">
                <p className="text-xs font-mono uppercase tracking-wider text-[#1D4ED8] font-semibold">
                  Cookie Categories at a Glance
                </p>
                <div className="overflow-x-auto rounded-xl border border-slate-200">
                  <table className="w-full min-w-[560px] text-left text-xs sm:text-sm">
                    <thead className="bg-[#05080F] text-white font-display">
                      <tr>
                        <th className="px-5 py-3.5 font-semibold">Category</th>
                        <th className="px-5 py-3.5 font-semibold">Purpose</th>
                        <th className="px-5 py-3.5 font-semibold">Examples</th>
                        <th className="px-5 py-3.5 font-semibold">Retention</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 bg-white text-slate-700">
                      {COOKIE_CATEGORIES.map((row) => (
                        <tr key={row.category} className="align-top hover:bg-slate-50/70">
                          <td className="px-5 py-3.5 align-top leading-relaxed whitespace-nowrap font-medium text-slate-900">
                            {row.category}
                          </td>
                          <td className="px-5 py-3.5 align-top leading-relaxed">{row.purpose}</td>
                          <td className="px-5 py-3.5 align-top leading-relaxed font-mono text-[12px] text-slate-700 break-words [overflow-wrap:anywhere]">
                            {row.examples}
                          </td>
                          <td className="px-5 py-3.5 align-top leading-relaxed text-slate-600">{row.retention}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* 1. What Are Cookies & Similar Technologies? */}
              <LegalSectionBlock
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
              </LegalSectionBlock>

              {/* 2. Essential & Functional Cookies */}
              <LegalSectionBlock id="essential" icon={Lock} title="2. Essential & Functional Cookies">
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
              </LegalSectionBlock>

              {/* 3. Analytics & Performance Technologies */}
              <LegalSectionBlock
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
              </LegalSectionBlock>

              {/* 4. Google AdSense & Third-Party Advertising Cookies */}
              <LegalSectionBlock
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
              </LegalSectionBlock>

              {/* 5. Third-Party Service Providers */}
              <LegalSectionBlock id="third-party" icon={Layers} title="5. Third-Party Service Providers">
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
              </LegalSectionBlock>

              {/* 6. Cookie Preferences & User Choices */}
              <LegalSectionBlock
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
              </LegalSectionBlock>

              {/* 7. Managing & Disabling Cookies in Your Browser */}
              <LegalSectionBlock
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
              </LegalSectionBlock>

              {/* 8. International Visitors & Consent Requirements */}
              <LegalSectionBlock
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
              </LegalSectionBlock>

              {/* 9. Data Retention & Cookie Duration */}
              <LegalSectionBlock id="retention" icon={Clock} title="9. Data Retention & Cookie Duration">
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
              </LegalSectionBlock>

              {/* 10. Updates to This Cookie Policy */}
              <LegalSectionBlock id="updates" icon={RefreshCw} title="10. Updates to This Cookie Policy">
                <p>
                  We may update this Cookie Policy as our platform features, analytics integrations, advertising
                  partners, or legal obligations evolve. Any updates will be published on this page with a revised
                  &ldquo;Last Updated&rdquo; date; please review it periodically.
                </p>
              </LegalSectionBlock>

              {/* 11. Contact Information & Related Policies */}
              <LegalSectionBlock
                id="contact"
                icon={Mail}
                title="11. Contact Information & Related Policies"
              >
                <LegalContactBanner
                  eyebrow="Cookie & Privacy Inquiries"
                  heading="Engineering Innovation House (EI House India)"
                  footerNote={
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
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
                      href={`mailto:${SITE_CONFIG.emails.info}?subject=Cookie%20Policy%20Inquiry`}
                      className="font-mono text-white font-semibold hover:underline break-all"
                    >
                      {SITE_CONFIG.emails.info}
                    </a>
                  </p>
                </LegalContactBanner>
              </LegalSectionBlock>

              <LegalBottomCrossNav currentPath="/cookie-policy" />
            </article>
          </div>

          <div className="lg:hidden grid grid-cols-1 sm:grid-cols-2 gap-4 mt-8">
            <SidebarContactCard />
            <LegalRelatedPoliciesCard currentPath="/cookie-policy" />
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
