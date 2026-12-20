import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import Link from 'next/link';
import type { LucideIcon } from 'lucide-react';
import {
  AlertTriangle,
  ShieldAlert,
  Cpu,
  Megaphone,
  BookOpen,
  CheckCircle2,
  GraduationCap,
  Wrench,
  Package,
  ExternalLink,
  Users,
  Scale,
  RefreshCw,
  Mail,
  Clock,
  ArrowRight,
  Zap,
} from 'lucide-react';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { HeroBlueprintGrid } from '@/components/animations/HeroBlueprintGrid';
import { JsonLd } from '@/components/seo/JsonLd';
import { SITE_CONFIG } from '@/config/site';
import { buildPageSocialMetadata, buildWebPageJsonLd } from '@/lib/seo';

const PAGE_TITLE = 'Disclaimer | Engineering Innovation House (EI House)';
const PAGE_DESCRIPTION =
  'Read the official Engineering, Hardware Safety, Virtual Lab Simulation, External Links, and Google AdSense Advertising Disclaimer for Engineering Innovation House (eihouseindia.in).';
const LAST_UPDATED_LABEL = 'Last Updated: 20 December 2026';
const DATE_MODIFIED_ISO = '2026-12-20';

export const metadata: Metadata = buildPageSocialMetadata({
  title: PAGE_TITLE,
  description: PAGE_DESCRIPTION,
  path: '/disclaimer',
  image: '/images/og/home-hero.png',
  imageAlt: 'Disclaimer | Engineering Innovation House (EI House)',
  keywords: [
    'EI House Disclaimer',
    'Engineering Safety Disclaimer',
    'Virtual Lab Simulation Disclaimer',
    'Google AdSense Affiliate Disclosure',
    'eihouseindia.in Legal Disclaimer',
  ],
});

interface PolicySectionNavItem {
  id: string;
  number: string;
  label: string;
}

const POLICY_SECTIONS: PolicySectionNavItem[] = [
  { id: 'general', number: '01', label: 'General Information' },
  { id: 'hardware-safety', number: '02', label: 'Hardware & Electrical Safety' },
  { id: 'virtual-lab', number: '03', label: 'Virtual Lab & Simulations' },
  { id: 'accuracy', number: '04', label: 'Technical Accuracy' },
  { id: 'courses', number: '05', label: 'Courses & Webinars' },
  { id: 'projects-rd', number: '06', label: 'Projects, R&D & Prototyping' },
  { id: 'products', number: '07', label: 'Products & Specifications' },
  { id: 'external-links', number: '08', label: 'Third-Party & External Links' },
  { id: 'ugc', number: '09', label: 'User & Contributor Content' },
  { id: 'advertising', number: '10', label: 'AdSense & Affiliate Disclosure' },
  { id: 'liability', number: '11', label: 'Limitation of Liability' },
  { id: 'changes', number: '12', label: 'Changes & Updates' },
  { id: 'contact', number: '13', label: 'Contact Information' },
];

interface TrustHighlight {
  icon: LucideIcon;
  title: string;
  detail: string;
}

const TRUST_HIGHLIGHTS: TrustHighlight[] = [
  {
    icon: BookOpen,
    title: 'Educational Reference',
    detail: 'Learning and prototyping guidance, not a certified engineering sign-off.',
  },
  {
    icon: Zap,
    title: 'Hardware Safety First',
    detail: 'Always verify component ratings, thermal limits, clearances, and PPE.',
  },
  {
    icon: Cpu,
    title: 'Virtual Lab Limits',
    detail: 'Simulations approximate real-world parasitics, drift, and tolerances.',
  },
  {
    icon: Megaphone,
    title: 'Transparent Ads',
    detail: 'Google AdSense and affiliate disclosures clearly stated with no hidden bias.',
  },
];

const RELATED_POLICIES = [
  { label: 'Terms & Conditions', href: '/terms' },
  { label: 'Privacy Policy', href: '/privacy-policy' },
  { label: 'Cookie Policy', href: '/cookie-policy' },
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
        Safety &amp; Legal Contact
      </p>
      <div className="text-xs text-slate-600 space-y-1 leading-relaxed break-words">
        <p className="font-semibold text-[#0B1528]">Engineering Innovation House</p>
        <p>EI House India</p>
        <p>
          Email:{' '}
          <a
            href={`mailto:${SITE_CONFIG.emails.info}?subject=Disclaimer%20Inquiry`}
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

export default function DisclaimerPage() {
  const baseJsonLd = buildWebPageJsonLd({
    name: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    path: '/disclaimer',
    breadcrumbName: 'Disclaimer',
  });

  const disclaimerJsonLd = {
    ...baseJsonLd,
    '@graph': baseJsonLd['@graph'].map((node, index) =>
      index === 0 ? { ...node, dateModified: DATE_MODIFIED_ISO } : node
    ),
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFBFD]">
      <JsonLd data={disclaimerJsonLd} />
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
                  <AlertTriangle className="h-3.5 w-3.5 text-[#F59E0B]" />
                  <span>Engineering Safety &amp; AdSense Disclosure</span>
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.06] border border-white/15 px-3 py-1 font-mono text-xs text-slate-200">
                  <Clock className="h-3.5 w-3.5 text-[#F59E0B]" />
                  {LAST_UPDATED_LABEL}
                </span>
              </div>

              <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-white tracking-[-0.025em]">
                Disclaimer
              </h1>

              <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-2xl">
                Official engineering safety, virtual Engineering Lab simulation, technical accuracy, external link,
                and Google AdSense advertising disclosures for <strong className="text-white">{SITE_CONFIG.name}</strong>{' '}
                ({SITE_CONFIG.domain}).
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
            aria-label="Disclaimer sections"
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
                aria-label="Disclaimer table of contents"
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

              <SidebarContactCard />
              <RelatedPoliciesCard />
            </aside>

            {/* Right Clean Reading Column */}
            <article className="lg:col-span-8 xl:col-span-9 min-w-0 rounded-2xl border border-slate-200/90 bg-white p-6 sm:p-9 shadow-xs divide-y divide-slate-200/80 space-y-8">
              {/* 1. General Information Disclaimer */}
              <PolicySectionBlock id="general" icon={BookOpen} title="1. General Information Disclaimer">
                <p>
                  Content published on{' '}
                  <Link href="/" className="text-[#1D4ED8] font-medium hover:underline break-all">
                    {SITE_CONFIG.canonicalUrl}
                  </Link>{' '}
                  — including engineering tutorials, technical articles, circuit schematics, PCB layouts, firmware
                  examples, calculations, 8,880+ component datasheets, virtual lab demos, R&amp;D references, product
                  information, and community posts — is provided in good faith for general educational, informational,
                  and research purposes only.
                </p>
                <p>
                  Accessing or using this information does not create a professional-client relationship, certified
                  engineering consultancy engagement, or express or implied warranty of completeness, reliability, or
                  accuracy.
                </p>
              </PolicySectionBlock>

              {/* 2. Hardware, Electrical & Engineering Safety Disclaimer */}
              <PolicySectionBlock
                id="hardware-safety"
                icon={Zap}
                title="2. Hardware, Electrical & Engineering Safety Disclaimer"
              >
                <div className="rounded-xl border border-amber-200/90 bg-amber-50/55 p-4 sm:p-5 space-y-3">
                  <p className="font-semibold text-[#0B1528]">
                    High-Risk Physical &amp; Electrical Safety Notice:
                  </p>
                  <p>
                    Working with mains AC voltage, high-voltage or high-current circuits, Li-ion/LiPo batteries,
                    soldering equipment, power electronics, and mechanical or rotating systems carries inherent
                    physical risks, including electric shock, severe burns, fire, equipment damage, and personal
                    injury.
                  </p>
                  <p>
                    Before assembling or energizing any hardware, you must independently verify component ratings,
                    official manufacturer datasheets, pinouts, PCB trace widths and creepage/clearance spacing,
                    insulation and grounding, thermal dissipation, battery protection circuitry, and applicable
                    electrical safety standards. Never energize experimental hardware without appropriate personal
                    protective equipment (PPE), precautions, qualified supervision, and safety testing equipment.
                  </p>
                </div>
              </PolicySectionBlock>

              {/* 3. Virtual Engineering Lab & Simulation Disclaimer */}
              <PolicySectionBlock
                id="virtual-lab"
                icon={Cpu}
                title="3. Virtual Engineering Lab & Simulation Disclaimer"
              >
                <p>
                  The EI House Engineering Lab (2D schematic capture, 3D circuit visualizations, PCB layout, and
                  interactive simulation tools) is built for educational exploration and preliminary experimentation.
                </p>
                <p>
                  Virtual simulations may not capture real-world parasitics, thermal drift, manufacturing tolerances,
                  component aging, environmental conditions, or solver/model approximations. A successful simulation
                  does not confirm safe or expected behavior in physical hardware—always validate designs through
                  independent calculations, bench testing, and qualified prototype review.
                </p>
              </PolicySectionBlock>

              {/* 4. Technical Accuracy & No Guarantee of Results */}
              <PolicySectionBlock
                id="accuracy"
                icon={CheckCircle2}
                title="4. Technical Accuracy & No Guarantee of Results"
              >
                <p>
                  Engineering specifications, silicon errata, software toolchains, and technical standards evolve
                  continuously. EI House does not warrant that every formula, circuit diagram, firmware snippet, or
                  datasheet reference is free from typographical or technical errors, reflects the latest
                  manufacturer revision, or behaves identically across all hardware revisions and operating
                  environments.
                </p>
              </PolicySectionBlock>

              {/* 5. Educational Content, Courses & Webinars */}
              <PolicySectionBlock
                id="courses"
                icon={GraduationCap}
                title="5. Educational Content, Courses & Webinars"
              >
                <p>
                  Our courses, 45-day practical programs, workshops, and live webinars support technical
                  skill-building and hands-on learning. Enrollment or completion does not automatically imply
                  employment, job placement, academic exam scores, government accreditation, or guaranteed mastery.
                </p>
                <p>
                  Certificates and digital credentials, where offered, require meeting the stated eligibility,
                  attendance, participation, or assessment criteria communicated for that program.
                </p>
              </PolicySectionBlock>

              {/* 6. Engineering Projects, R&D & Prototyping */}
              <PolicySectionBlock
                id="projects-rd"
                icon={Wrench}
                title="6. Engineering Projects, R&D & Prototyping"
              >
                <p>
                  Project demonstrations and R&amp;D references are educational guides; real-world performance depends
                  on component quality, assembly precision, calibration, testing, and operating conditions.
                </p>
                <p>
                  Educational prototypes are not certified for commercial production, medical, automotive, aviation, or
                  safety-critical deployment without independent regulatory and compliance testing. Separate written
                  agreements govern custom engineering or prototyping services.
                </p>
              </PolicySectionBlock>

              {/* 7. Product Information & Component Specifications */}
              <PolicySectionBlock
                id="products"
                icon={Package}
                title="7. Product Information & Component Specifications"
              >
                <p>
                  Prices, product photography, stock availability, and specifications for electronic components and
                  hardware kits may originate from manufacturers or distributors and are subject to change without
                  prior notice. Always verify critical electrical and mechanical parameters against official
                  manufacturer documentation before purchasing or integrating parts. Statutory consumer rights under
                  applicable law remain unaffected.
                </p>
              </PolicySectionBlock>

              {/* 8. Third-Party Websites & External Links Disclaimer */}
              <PolicySectionBlock
                id="external-links"
                icon={ExternalLink}
                title="8. Third-Party Websites & External Links Disclaimer"
              >
                <p>
                  {SITE_CONFIG.domain} contains links to external component datasheets, manufacturer portals, GitHub
                  repositories, component suppliers, and third-party services. Those platforms operate independently;
                  EI House does not control, monitor, or endorse their technical accuracy, security, uptime, or
                  privacy practices.
                </p>
              </PolicySectionBlock>

              {/* 9. User-Generated & Contributor Content */}
              <PolicySectionBlock id="ugc" icon={Users} title="9. User-Generated & Contributor Content">
                <p>
                  Articles, schematics, comments, and tutorials submitted by registered users or contributors reflect
                  the respective authors&apos; own views, testing, and experience. Publication does not mean EI House
                  independently built, bench-tested, or certified every user-submitted claim.
                </p>
                <p>
                  Readers should verify contributor content independently; editorial moderation and submission rules
                  follow our{' '}
                  <Link href="/terms" className="text-[#1D4ED8] font-medium hover:underline">
                    Terms &amp; Conditions
                  </Link>{' '}
                  and{' '}
                  <Link href="/community-guidelines" className="text-[#1D4ED8] font-medium hover:underline">
                    Community Guidelines
                  </Link>
                  .
                </p>
              </PolicySectionBlock>

              {/* 10. Advertising, Sponsored Content & Affiliate Disclosure */}
              <PolicySectionBlock
                id="advertising"
                icon={Megaphone}
                title="10. Advertising, Sponsored Content & Affiliate Disclosure (AdSense Compliance)"
              >
                <div className="rounded-xl border border-slate-200/80 bg-[#FAFBFD] p-4 sm:p-5 space-y-2.5">
                  <ul className="list-disc pl-5 space-y-2 text-slate-700">
                    <li>
                      <span className="font-mono text-xs">{SITE_CONFIG.domain}</span> may display third-party
                      advertisements (including <strong>Google AdSense</strong>) and sponsored content to support free
                      engineering education and open virtual lab tools.
                    </li>
                    <li>
                      Advertisers are solely responsible for the claims, offers, and products shown in their ads; the
                      appearance of an advertisement does not constitute an endorsement or recommendation by EI House.
                    </li>
                    <li>
                      Some product or component links may be affiliate links, meaning EI House may earn a small
                      commission on qualifying purchases at no additional cost to you. Material sponsorships are
                      disclosed where required.
                    </li>
                  </ul>
                </div>
              </PolicySectionBlock>

              {/* 11. Limitation of Liability */}
              <PolicySectionBlock id="liability" icon={ShieldAlert} title="11. Limitation of Liability">
                <p>
                  To the fullest extent permitted by applicable law, Engineering Innovation House shall not be liable
                  for indirect, incidental, special, or consequential losses arising from reliance on site content,
                  hardware damage, electrical incidents, simulation inaccuracies, external third-party links, or
                  temporary platform outages. Nothing in this Disclaimer excludes or limits liability where prohibited
                  by law.
                </p>
              </PolicySectionBlock>

              {/* 12. Changes & Updates to This Disclaimer */}
              <PolicySectionBlock id="changes" icon={RefreshCw} title="12. Changes & Updates to This Disclaimer">
                <p>
                  Updates to this Disclaimer will be posted on this page with a revised &ldquo;Last Updated&rdquo;
                  date. Users are encouraged to review this page periodically to stay informed of safety, technical,
                  and compliance notices.
                </p>
              </PolicySectionBlock>

              {/* 13. Contact Information */}
              <PolicySectionBlock id="contact" icon={Mail} title="13. Contact Information">
                <div className="rounded-2xl border border-slate-800 bg-[#05080F] text-white p-6 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div className="space-y-1">
                      <p className="font-mono text-[11px] uppercase tracking-wider text-[#F59E0B]">
                        Official Disclaimer &amp; Technical Corrections Desk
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
                          href={`mailto:${SITE_CONFIG.emails.info}?subject=Disclaimer%20Inquiry`}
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
                    <Scale className="h-4 w-4 text-[#F59E0B] shrink-0 mt-0.5" />
                    <p>
                      Please include the relevant page URL and a clear description of your inquiry or technical
                      correction notice so our team can assist promptly.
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
