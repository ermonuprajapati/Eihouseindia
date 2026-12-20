import { Suspense } from 'react';
import type { Metadata } from 'next';
import dynamic from 'next/dynamic';
import Image from 'next/image';
import Link from 'next/link';
import type { LucideIcon } from 'lucide-react';
import {
  Building2,
  Clock,
  ShieldCheck,
  Sparkles,
  ArrowRight,
  GraduationCap,
  Cpu,
  Handshake,
  FileText,
  Layers,
  MessageSquare,
  Lock,
  Mail,
  ChevronRight,
  Globe,
} from 'lucide-react';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { JsonLd } from '@/components/seo/JsonLd';
import {
  buildBreadcrumbJsonLd,
  buildPageSocialMetadata,
  getCanonicalBaseUrl,
} from '@/lib/seo';
import { SITE_CONFIG } from '@/config/site';
import { ContactRadarAnimation } from '@/components/animations/ContactRadarAnimation';
import { ScrollReveal } from '@/components/ui/ScrollReveal';

const ContactForm = dynamic(
  () => import('@/components/contact/ContactForm').then((m) => m.ContactForm),
  { loading: () => <div className="h-96 w-full rounded-2xl border border-slate-200 bg-white animate-pulse" /> }
);

const PAGE_TITLE = 'Contact Engineering Innovation House (EI House) | Technical & Executive Desk';
const PAGE_DESCRIPTION =
  'Connect with Engineering Innovation House (eihouseindia.in) and Founder & Proprietor Er. Monu Prajapati for STEM training, PCB & hardware R&D, turnkey college labs, component inquiries, and technical editorial submissions.';

export const metadata: Metadata = buildPageSocialMetadata({
  title: PAGE_TITLE,
  description: PAGE_DESCRIPTION,
  path: '/contact',
  image: '/images/og/contact.png',
  imageAlt: 'Contact Engineering Innovation House (EI House) & Founder Er. Monu Prajapati',
  keywords: [
    'Contact EI House',
    'Contact EIHOUSE INDIA',
    'Engineering Innovation House Contact',
    'Er. Monu Prajapati Contact',
    'EI House Technical Support Desk',
    'Turnkey College Lab Inquiry India',
  ],
});

interface DepartmentalCard {
  icon: LucideIcon;
  title: string;
  description: string;
  linkLabel: string;
  href: string;
}

const DEPARTMENTAL_CARDS: readonly DepartmentalCard[] = [
  {
    icon: GraduationCap,
    title: 'Education & Professional Development',
    description: 'Technical training, 45-day practicals, batch enrollment & workshops.',
    linkLabel: 'Explore Programs',
    href: '/learn',
  },
  {
    icon: Cpu,
    title: 'Engineering R&D & Hardware Development',
    description: 'PCB design, embedded systems, IoT, 3D printing & prototyping.',
    linkLabel: 'Explore Services',
    href: '/services',
  },
  {
    icon: Handshake,
    title: 'Institutional & Laboratory Partnerships',
    description: 'Turnkey college labs, infrastructure proposals & STEM collaborations.',
    linkLabel: 'Explore Partnerships',
    href: '/partnerships',
  },
  {
    icon: FileText,
    title: 'Technical Publishing & Editorial',
    description: 'Article submissions, author profiles, errata & research documentation.',
    linkLabel: 'Community Guidelines',
    href: '/community-guidelines',
  },
];

const INQUIRY_PROCESS_STEPS = [
  { step: '01', label: 'Sign in' },
  { step: '02', label: 'Choose category' },
  { step: '03', label: 'Share scope/specs' },
  { step: '04', label: 'Technical review' },
  { step: '05', label: 'Email response' },
] as const;

interface InquiryCategoryCard {
  icon: LucideIcon;
  title: string;
  detail: string;
  presetSubject: string;
}

const RECOMMENDED_CATEGORIES: readonly InquiryCategoryCard[] = [
  {
    icon: Building2,
    title: 'Institutional & Academic Partnerships',
    detail: 'Turnkey electronics labs, MoUs & campus training',
    presetSubject: 'Institutional & Academic Partnership',
  },
  {
    icon: GraduationCap,
    title: 'STEM Education & Training',
    detail: 'Courses, 45-day practicals, cohorts & workshops',
    presetSubject: 'STEM Education & 45-Day Training',
  },
  {
    icon: Cpu,
    title: 'Engineering R&D & Prototyping',
    detail: 'Custom PCB layout, firmware, IoT & 3D enclosures',
    presetSubject: 'Engineering R&D & PCB Prototyping',
  },
  {
    icon: Layers,
    title: 'Components & Technology Solutions',
    detail: 'Hardware kits, datasheets & procurement support',
    presetSubject: 'Components & Datasheet Inquiry',
  },
  {
    icon: FileText,
    title: 'Editorial & Technical Publishing',
    detail: 'Article reviews, technical errata & author onboarding',
    presetSubject: 'Editorial & Technical Publishing',
  },
  {
    icon: MessageSquare,
    title: 'General Business & Executive Communication',
    detail: 'Strategic collaborations, media & proprietor desk',
    presetSubject: 'General Executive Communication',
  },
];

export default function ContactPage() {
  const baseUrl = getCanonicalBaseUrl();
  const pageUrl = `${baseUrl}/contact`;

  const contactJsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'ContactPage',
        '@id': `${pageUrl}#webpage`,
        url: pageUrl,
        name: PAGE_TITLE,
        description: PAGE_DESCRIPTION,
        inLanguage: 'en',
        isPartOf: {
          '@type': 'WebSite',
          url: baseUrl,
          name: SITE_CONFIG.name,
        },
        mainEntity: {
          '@type': 'Organization',
          name: 'Engineering Innovation House',
          alternateName: ['EI House', 'EIHOUSE INDIA'],
          url: 'https://eihouseindia.in',
          email: 'info@eihouseindia.in',
          founder: {
            '@type': 'Person',
            name: 'Er. Monu Prajapati',
          },
          address: {
            '@type': 'PostalAddress',
            addressCountry: 'IN',
          },
        },
      },
      buildBreadcrumbJsonLd([
        { name: 'Home', url: baseUrl },
        { name: 'Contact Us', url: pageUrl },
      ]),
    ],
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFBFD]">
      <JsonLd data={contactJsonLd} />
      <SiteHeader />

      <main className="flex-1">
        {/* Flagship Dark Obsidian Hero Band with Radar Telemetry Animation */}
        <section className="relative overflow-hidden border-b border-white/10 bg-[#05080F] text-white py-10 sm:py-14">
          <Image
            src="/images/heroes/contact-flagship-hero.webp"
            alt="EI House Engineering Consultation Desk and Technical Support Workbench"
            fill
            priority
            sizes="100vw"
            className="object-cover object-center lg:object-[72%_center] opacity-65 pointer-events-none"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#05080F] via-[#0B1528]/88 to-[#0B1528]/30"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -left-24 h-80 w-80 rounded-full bg-[radial-gradient(circle,rgba(29,78,216,0.18)_0%,transparent_70%)] blur-2xl"
          />
          <ContactRadarAnimation />

          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#1D4ED8]/60 to-transparent"
          />

          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 relative z-10 space-y-6">
            {/* Breadcrumb */}
            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-slate-400">
              <Link href="/" className="hover:text-white transition-colors">
                Home
              </Link>
              <ChevronRight className="h-3.5 w-3.5 text-slate-600 shrink-0" />
              <span className="font-medium text-slate-200">Contact Us</span>
            </nav>

            <div className="max-w-3xl space-y-4">
              <div className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/15 px-3.5 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-amber-300 backdrop-blur-xs">
                <Sparkles className="h-3.5 w-3.5 text-[#F59E0B] shrink-0" />
                <span>EXECUTIVE RELATIONS &middot; TECHNICAL DESK &middot; INSTITUTIONAL PARTNERSHIPS</span>
              </div>

              <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-white tracking-[-0.025em]">
                Contact Engineering Innovation House
              </h1>

              <p className="text-base sm:text-lg text-slate-300 leading-relaxed">
                Connect with <strong className="text-white">EI House</strong> and Founder &amp; Proprietor{' '}
                <strong className="text-white">{SITE_CONFIG.founder.fullNameWithPrefix}</strong> for engineering
                education, hardware prototyping, industrial R&amp;D, and institutional collaborations.
              </p>

              {/* Live Desk Telemetry Pills */}
              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-3 py-1 font-mono text-[11px] text-emerald-300 backdrop-blur-xs">
                  <span aria-hidden="true" className="h-2 w-2 rounded-full bg-emerald-400 shrink-0" />
                  <span>Mon&ndash;Sat &middot; 09:00&ndash;19:00 IST</span>
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-3 py-1 font-mono text-[11px] text-slate-200 backdrop-blur-xs">
                  <Clock className="h-3 w-3 text-[#F59E0B] shrink-0" />
                  <span>Target SLA &lt; 24 Business Hours</span>
                </span>
                <a
                  href={`mailto:${SITE_CONFIG.emails.info}`}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-3 py-1 font-mono text-[11px] text-slate-200 hover:border-[#F59E0B]/60 hover:text-white transition-colors backdrop-blur-xs"
                >
                  <Mail className="h-3 w-3 text-[#F59E0B] shrink-0" />
                  <span>{SITE_CONFIG.emails.info}</span>
                </a>
              </div>
            </div>
          </div>

          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-[#070D18]/45 to-transparent"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-[#F59E0B]/45 to-transparent"
          />
        </section>

        <ScrollReveal className="mx-auto max-w-7xl px-4 py-10 sm:py-12 sm:px-6 lg:px-8 space-y-10">
          {/* Central Technical Desk & Legal Entity Balanced Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left Column: Inquiries Desk + Legal Entity Identity */}
            <div className="lg:col-span-5 space-y-6 min-w-0">
              {/* Official Inquiries Desk Card */}
              <section
                id="inquiries-desk"
                className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs space-y-5 ei-card-interactive"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="relative shrink-0 overflow-hidden rounded-xl border border-slate-800 shadow-xs bg-[#05080F] text-white h-12 w-12 flex items-center justify-center">
                      <Mail className="h-5 w-5 text-[#F59E0B]" />
                    </div>
                    <div className="min-w-0">
                      <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#1D4ED8] uppercase tracking-wider">
                        <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                        <span>Official Inquiries Desk</span>
                      </div>
                      <h2 className="font-display text-xl font-bold text-[#0B1528]">
                        Central Technical Desk
                      </h2>
                    </div>
                  </div>
                </div>

                <div className="space-y-2.5 rounded-xl bg-[#FAFBFD] border border-slate-200/80 p-4 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2 py-1.5 border-b border-slate-200/70">
                    <span className="text-slate-500 font-medium">Official Inquiries Inbox</span>
                    <a
                      href={`mailto:${SITE_CONFIG.emails.info}`}
                      className="font-mono font-semibold text-[#1D4ED8] hover:underline break-all"
                    >
                      {SITE_CONFIG.emails.info}
                    </a>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 py-1.5 border-b border-slate-200/70">
                    <span className="text-slate-500 font-medium">Orders, Dispatch &amp; Billing</span>
                    <a
                      href={`mailto:${SITE_CONFIG.emails.admin}`}
                      className="font-mono font-semibold text-[#1D4ED8] hover:underline break-all"
                    >
                      {SITE_CONFIG.emails.admin}
                    </a>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 py-1.5 border-b border-slate-200/70">
                    <span className="text-slate-500 font-medium">Operating Hours</span>
                    <span className="font-semibold text-[#0B1528]">Mon &ndash; Sat, 09:00 &ndash; 19:00 IST</span>
                  </div>
                  <div className="flex flex-wrap items-start justify-between gap-2 py-1.5 border-b border-slate-200/70">
                    <span className="text-slate-500 font-medium">Typical Response Target</span>
                    <span className="font-semibold text-emerald-700 sm:text-right">
                      Within 24 business hours{' '}
                      <span className="font-normal text-slate-500">(complexity dependent)</span>
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5">
                    <span className="text-slate-500 font-medium">Operational Region</span>
                    <span className="font-semibold text-[#0B1528]">Republic of India</span>
                  </div>
                </div>

                <Link
                  href="/about#founder"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-[#0B1528] hover:border-[#0B1528] hover:bg-slate-50 transition-colors"
                >
                  <span>Explore Founder Profile &amp; Credentials</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </section>

              {/* Legal Entity & Business Identity Card */}
              <section className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs space-y-4 ei-card-interactive">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0B1528]">
                    <Building2 className="h-4 w-4 text-[#1D4ED8]" />
                    <span>Legal Entity &amp; Business Identity</span>
                  </div>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-slate-600">
                    E-E-A-T Verified
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <tbody className="divide-y divide-slate-100 text-slate-600">
                      <tr>
                        <th scope="row" className="py-2 pr-3 text-left font-medium text-slate-500">
                          Enterprise Name
                        </th>
                        <td className="py-2 text-right font-semibold text-[#0B1528]">
                          Engineering Innovation House
                        </td>
                      </tr>
                      <tr>
                        <th scope="row" className="py-2 pr-3 text-left font-medium text-slate-500">
                          Trade / Brand Names
                        </th>
                        <td className="py-2 text-right font-semibold text-[#0B1528]">
                          EI House / EIHOUSE INDIA
                        </td>
                      </tr>
                      <tr>
                        <th scope="row" className="py-2 pr-3 text-left font-medium text-slate-500">
                          Business Constitution
                        </th>
                        <td className="py-2 text-right font-semibold text-[#0B1528]">
                          Sole Proprietorship
                        </td>
                      </tr>
                      <tr>
                        <th scope="row" className="py-2 pr-3 text-left font-medium text-slate-500">
                          Sole Proprietor
                        </th>
                        <td className="py-2 text-right font-semibold text-[#0B1528]">
                          {SITE_CONFIG.founder.fullNameWithPrefix}
                        </td>
                      </tr>
                      <tr>
                        <th scope="row" className="py-2 pr-3 text-left font-medium text-slate-500">
                          Country of Operation
                        </th>
                        <td className="py-2 text-right font-semibold text-[#0B1528]">
                          Republic of India
                        </td>
                      </tr>
                      <tr>
                        <th scope="row" className="py-2 pr-3 text-left font-medium text-slate-500">
                          Official Portal
                        </th>
                        <td className="py-2 text-right font-semibold">
                          <Link href="/" className="font-mono text-[#1D4ED8] hover:underline break-all">
                            https://eihouseindia.in
                          </Link>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-xs text-emerald-900 flex items-center gap-2">
                  <Globe className="h-4 w-4 text-emerald-600 shrink-0" />
                  <span>Indian Engineering &amp; Technology Organization &middot; {SITE_CONFIG.tagline}</span>
                </div>
              </section>
            </div>

            {/* Right Column: Official Inquiry Portal & Auth-Aware Form */}
            <div className="lg:col-span-7 space-y-6 min-w-0">
              <section
                id="inquiry-portal"
                className="scroll-mt-24 rounded-2xl border border-slate-200/90 bg-white p-6 sm:p-8 shadow-xs space-y-6"
              >
                <div className="space-y-2 border-b border-slate-100 pb-4">
                  <div className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 font-mono text-[11px] font-semibold text-[#0B1528]">
                    <Lock className="h-3.5 w-3.5 text-[#1D4ED8]" />
                    <span>Official Inquiry Portal</span>
                  </div>
                  <h2 className="font-display text-2xl font-bold text-[#0B1528]">
                    Submit a Technical or Executive Inquiry
                  </h2>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    Typical response target within 24 business hours, subject to inquiry complexity and operational
                    availability. Submitting an inquiry does not automatically constitute acceptance of a project or a
                    commercial agreement.
                  </p>
                </div>

                {/* Compact 5-Step Inquiry Process Strip */}
                <div className="rounded-xl border border-slate-200/80 bg-[#FAFBFD] p-4 space-y-2.5">
                  <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Inquiry Process
                  </p>
                  <ol className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-xs">
                    {INQUIRY_PROCESS_STEPS.map((item) => (
                      <li
                        key={item.step}
                        className="rounded-lg border border-slate-200/80 bg-white px-3 py-2.5 flex flex-col items-start gap-1 hover:border-[#1D4ED8]/40 transition-colors"
                      >
                        <span className="font-mono text-[11px] font-bold text-[#1D4ED8]">{item.step}</span>
                        <span className="font-medium text-[#0B1528] leading-snug">{item.label}</span>
                      </li>
                    ))}
                  </ol>
                </div>

                {/* Auth-Aware Interactive ContactForm (no duplicate auth gate!) */}
                <Suspense fallback={<div className="h-72 w-full rounded-xl bg-slate-100 animate-pulse" />}>
                  <ContactForm />
                </Suspense>

                {/* Communication Standards Note */}
                <div className="rounded-xl border border-amber-200/90 bg-amber-50/50 p-4 text-xs text-slate-700 leading-relaxed flex items-start gap-2.5">
                  <ShieldCheck className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
                  <p>
                    <strong>Communication Standards:</strong> Do not share account passwords, OTPs, payment card/UPI
                    credentials, or unnecessary confidential intellectual property in initial inquiries.
                  </p>
                </div>
              </section>
            </div>
          </div>

          {/* Departmental Engagement Cards (4 Crisp Cards) */}
          <section className="space-y-4">
            <div className="space-y-1">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#1D4ED8]">
                Direct Channels
              </p>
              <h2 className="font-display text-2xl font-bold text-[#0B1528]">
                Departmental Engagement Desks
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {DEPARTMENTAL_CARDS.map((dept) => {
                const Icon = dept.icon;
                return (
                  <Link
                    key={dept.title}
                    href={dept.href}
                    className="group rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs flex flex-col justify-between gap-4 ei-card-interactive"
                  >
                    <div className="space-y-2.5">
                      <span
                        aria-hidden="true"
                        className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#05080F] text-[#F59E0B] border border-slate-800"
                      >
                        <Icon className="h-4 w-4" />
                      </span>
                      <h3 className="font-display text-base font-bold text-[#0B1528] group-hover:text-[#1D4ED8] transition-colors leading-snug">
                        {dept.title}
                      </h3>
                      <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{dept.description}</p>
                    </div>
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D4ED8] group-hover:underline">
                      <span>{dept.linkLabel}</span>
                      <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                    </span>
                  </Link>
                );
              })}
            </div>
          </section>

          {/* Interactive Recommended Inquiry Categories (Compact 6-Card Grid) */}
          <section className="rounded-2xl border border-slate-200/90 bg-white p-6 sm:p-8 shadow-xs space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
              <div className="space-y-1">
                <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Routing Guide
                </p>
                <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0B1528]">
                  Recommended Inquiry Categories
                </h2>
              </div>
              <p className="text-xs text-slate-500">Select a category to pre-fill the inquiry subject</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {RECOMMENDED_CATEGORIES.map((cat) => {
                const Icon = cat.icon;
                return (
                  <Link
                    key={cat.title}
                    href={`/contact?subject=${encodeURIComponent(cat.presetSubject)}#inquiry-portal`}
                    className="group rounded-xl border border-slate-200/80 bg-[#FAFBFD] hover:bg-white hover:border-[#1D4ED8]/45 p-4 flex items-start justify-between gap-3 transition-colors"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <Icon className="h-4 w-4 text-[#1D4ED8] shrink-0 mt-0.5" />
                      <div className="space-y-1 min-w-0">
                        <h3 className="font-display text-sm font-semibold text-[#0B1528] group-hover:text-[#1D4ED8] transition-colors">
                          {cat.title}
                        </h3>
                        <p className="text-xs text-slate-600 leading-relaxed">{cat.detail}</p>
                      </div>
                    </div>
                    <ArrowRight className="h-3.5 w-3.5 text-slate-400 group-hover:text-[#1D4ED8] shrink-0 mt-0.5 transition-transform group-hover:translate-x-0.5" />
                  </Link>
                );
              })}
            </div>
          </section>
        </ScrollReveal>
      </main>

      <SiteFooter />
    </div>
  );
}
