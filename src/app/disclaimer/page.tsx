import type { Metadata } from 'next';
import Link from 'next/link';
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
  Zap,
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

const POLICY_SECTIONS: LegalSectionNavItem[] = [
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

const TRUST_HIGHLIGHTS: LegalTrustHighlight[] = [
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

function SidebarContactCard() {
  return (
    <div className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-xs space-y-2.5 print:hidden">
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
        <LegalHero
          currentPath="/disclaimer"
          breadcrumbLabel="Disclaimer"
          badgeIcon={AlertTriangle}
          badgeLabel="Engineering Safety & AdSense Disclosure"
          lastUpdatedLabel={LAST_UPDATED_LABEL}
          sectionCount={POLICY_SECTIONS.length}
          title="Disclaimer"
          description={
            <>
              Official engineering safety, virtual Engineering Lab simulation, technical accuracy, external link,
              and Google AdSense advertising disclosures for <strong className="text-white">{SITE_CONFIG.name}</strong>{' '}
              ({SITE_CONFIG.domain}).
            </>
          }
          trustHighlights={TRUST_HIGHLIGHTS}
        />

        {/* Main 2-Column Layout */}
        <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:py-12 sm:px-6 lg:px-8">
          <LegalMobileToc ariaLabel="Disclaimer sections" sections={POLICY_SECTIONS} />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
            <aside className="hidden lg:block lg:col-span-4 xl:col-span-3 lg:sticky lg:top-24 space-y-4">
              <LegalTocSidebar ariaLabel="Disclaimer table of contents" sections={POLICY_SECTIONS} />
              <SidebarContactCard />
              <LegalRelatedPoliciesCard currentPath="/disclaimer" />
            </aside>

            <article className="lg:col-span-8 xl:col-span-9 min-w-0 rounded-2xl border border-slate-200/80 bg-white p-6 sm:p-8 shadow-xs divide-y divide-slate-200/75">
              {/* 1. General Information Disclaimer */}
              <LegalSectionBlock id="general" icon={BookOpen} title="1. General Information Disclaimer">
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
              </LegalSectionBlock>

              {/* 2. Hardware, Electrical & Engineering Safety Disclaimer */}
              <LegalSectionBlock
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
              </LegalSectionBlock>

              {/* 3. Virtual Engineering Lab & Simulation Disclaimer */}
              <LegalSectionBlock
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
              </LegalSectionBlock>

              {/* 4. Technical Accuracy & No Guarantee of Results */}
              <LegalSectionBlock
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
              </LegalSectionBlock>

              {/* 5. Educational Content, Courses & Webinars */}
              <LegalSectionBlock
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
              </LegalSectionBlock>

              {/* 6. Engineering Projects, R&D & Prototyping */}
              <LegalSectionBlock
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
              </LegalSectionBlock>

              {/* 7. Product Information & Component Specifications */}
              <LegalSectionBlock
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
              </LegalSectionBlock>

              {/* 8. Third-Party Websites & External Links Disclaimer */}
              <LegalSectionBlock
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
              </LegalSectionBlock>

              {/* 9. User-Generated & Contributor Content */}
              <LegalSectionBlock id="ugc" icon={Users} title="9. User-Generated & Contributor Content">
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
              </LegalSectionBlock>

              {/* 10. Advertising, Sponsored Content & Affiliate Disclosure */}
              <LegalSectionBlock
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
              </LegalSectionBlock>

              {/* 11. Limitation of Liability */}
              <LegalSectionBlock id="liability" icon={ShieldAlert} title="11. Limitation of Liability">
                <p>
                  To the fullest extent permitted by applicable law, Engineering Innovation House shall not be liable
                  for indirect, incidental, special, or consequential losses arising from reliance on site content,
                  hardware damage, electrical incidents, simulation inaccuracies, external third-party links, or
                  temporary platform outages. Nothing in this Disclaimer excludes or limits liability where prohibited
                  by law.
                </p>
              </LegalSectionBlock>

              {/* 12. Changes & Updates to This Disclaimer */}
              <LegalSectionBlock id="changes" icon={RefreshCw} title="12. Changes & Updates to This Disclaimer">
                <p>
                  Updates to this Disclaimer will be posted on this page with a revised &ldquo;Last Updated&rdquo;
                  date. Users are encouraged to review this page periodically to stay informed of safety, technical,
                  and compliance notices.
                </p>
              </LegalSectionBlock>

              {/* 13. Contact Information */}
              <LegalSectionBlock id="contact" icon={Mail} title="13. Contact Information">
                <LegalContactBanner
                  eyebrow="Official Disclaimer & Technical Corrections Desk"
                  heading="Engineering Innovation House (EI House India)"
                  footerNote={
                    <div className="flex items-start gap-2.5">
                      <Scale className="h-4 w-4 text-[#F59E0B] shrink-0 mt-0.5" />
                      <p>
                        Please include the relevant page URL and a clear description of your inquiry or technical
                        correction notice so our team can assist promptly.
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
                      href={`mailto:${SITE_CONFIG.emails.info}?subject=Disclaimer%20Inquiry`}
                      className="font-mono text-white font-semibold hover:underline break-all"
                    >
                      {SITE_CONFIG.emails.info}
                    </a>
                  </p>
                </LegalContactBanner>
              </LegalSectionBlock>

              <LegalBottomCrossNav currentPath="/disclaimer" />
            </article>
          </div>

          <div className="lg:hidden grid grid-cols-1 sm:grid-cols-2 gap-4 mt-8">
            <SidebarContactCard />
            <LegalRelatedPoliciesCard currentPath="/disclaimer" />
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
