import type { Metadata } from 'next';
import dynamic from 'next/dynamic';
import Image from 'next/image';
import Link from 'next/link';
import {
  Building2,
  Clock,
  ShieldCheck,
  Sparkles,
  ArrowRight,
  GraduationCap,
  Cpu,
} from 'lucide-react';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { JsonLd } from '@/components/seo/JsonLd';
import { buildContactPageJsonLd, buildOrganizationJsonLd, buildPageSocialMetadata } from '@/lib/seo';
import { SITE_CONFIG } from '@/config/site';
import { ContactRadarAnimation } from '@/components/animations/ContactRadarAnimation';
import { ScrollReveal } from '@/components/ui/ScrollReveal';

const ContactForm = dynamic(
  () => import('@/components/contact/ContactForm').then((m) => m.ContactForm),
  { loading: () => <div className="h-96 w-full rounded-2xl border border-slate-200 bg-white animate-pulse" /> }
);

export const metadata: Metadata = buildPageSocialMetadata({
  title: `Contact EI House | Founder Monu Prajapati — Engineering Innovation House`,
  description:
    'Contact Engineering Innovation House (EI House / EIHOUSE INDIA) and Founder & Proprietor Monu Prajapati. Reach our founder desk, engineering R&D team, STEM education inquiries, or institutional partnerships.',
  path: '/contact',
  image: '/images/og/contact.png',
  imageAlt: 'Contact Engineering Innovation House (EI House) & Founder Monu Prajapati',
  keywords: [
    'Contact EI House',
    'Contact EIHOUSE INDIA',
    'EI House India Contact',
    'Monu Prajapati Contact',
    'Er Monu Prajapati Email',
    'Founder of EI House Contact',
    'Who owns EI House',
    'Engineering Innovation House Office',
    'EI House Support Desk',
  ],
});

export default function ContactPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#FAFBFD]">
      <JsonLd data={buildContactPageJsonLd()} />
      <JsonLd data={buildOrganizationJsonLd()} />
      <SiteHeader />

      <main className="flex-1">
        {/* Full-Bleed Header Banner with Radar Telemetry Animation */}
        <section className="relative overflow-hidden border-b border-white/10 bg-[#0B1528] text-white py-10 sm:py-14">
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
            className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#05080F] via-[#0B1528]/85 to-[#0B1528]/20"
          />
          <ContactRadarAnimation />
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 relative z-10">
            <div className="max-w-3xl space-y-4">
              <div className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/15 px-3.5 py-1 text-xs font-semibold text-amber-300 backdrop-blur-xs">
                <Sparkles className="h-3.5 w-3.5 text-[#F59E0B]" />
                <span>Executive &amp; Technical Directory</span>
              </div>
              <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-white tracking-[-0.025em]">
                Contact EI House
              </h1>
              <p className="text-base sm:text-lg text-slate-300 leading-relaxed">
                Connect with <strong className="text-white">Engineering Innovation House (EI House)</strong> and Founder &amp; Proprietor{' '}
                <strong className="text-white">{SITE_CONFIG.founder.fullNameWithPrefix}</strong> for educational programs, hardware prototyping,
                industrial R&amp;D services, and institutional collaborations.
              </p>
            </div>
          </div>
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-[#070D18]/45 to-transparent" />
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-[#F59E0B]/40 to-transparent" />
        </section>

        <ScrollReveal className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 space-y-12">

          {/* 2-Column Content Layout */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            {/* Left Column: Leadership, Legal Entity & Channels */}
            <div className="lg:col-span-5 space-y-6">
              {/* Central Inquiries & Support Desk Card */}
              <div id="inquiries-desk" className="rounded-2xl border border-slate-200/80 bg-white p-6 sm:p-7 shadow-sm space-y-5 relative overflow-hidden ei-card-interactive">
                <div className="flex items-center gap-4">
                  <div className="relative shrink-0 overflow-hidden rounded-xl border border-blue-500/30 shadow-md bg-[#172D4D] text-white h-14 w-14 flex items-center justify-center">
                    <Building2 className="h-7 w-7 text-[#60A5FA]" />
                  </div>
                  <div>
                    <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#1D4ED8] uppercase tracking-wider">
                      <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                      <span>Official Inquiries Desk</span>
                    </div>
                    <h2 className="font-display text-xl font-bold text-[#0B1528]">
                      Central Technical Desk
                    </h2>
                    <p className="text-xs text-slate-500 font-medium">
                      Engineering Innovation House · EI House
                    </p>
                  </div>
                </div>

                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  All official student syllabus requests, component procurement, custom hardware R&amp;D, and institutional lab proposals are routed directly to our verified technical desk:
                </p>

                <div className="space-y-2 rounded-xl bg-slate-50 border border-slate-200 p-3.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 font-medium">Official Inquiries Inbox:</span>
                    <a
                      href="mailto:info@eihouseindia.in"
                      className="font-bold text-[#172D4D] hover:underline"
                    >
                      info@eihouseindia.in
                    </a>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 font-medium">Standard Response SLA:</span>
                    <span className="font-semibold text-emerald-700">Within 24 business hours</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 font-medium">Operational Headquarters:</span>
                    <span className="font-medium text-slate-700">Republic of India</span>
                  </div>
                </div>

                <div className="pt-1 border-t border-slate-100 flex items-center justify-between">
                  <Link
                    href="/about#founder"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#172D4D] hover:underline"
                  >
                    <span>Founder Profile &amp; Executive Credentials</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>

              {/* Legal Entity & Registration Card */}
              <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm space-y-4 ei-card-interactive">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0B1528]">
                  <Building2 className="h-4 w-4 text-[#172D4D]" />
                  <span>Legal Entity &amp; Registration</span>
                </div>

                <div className="space-y-3 text-xs text-slate-600">
                  <div className="flex items-start justify-between py-1 border-b border-slate-100">
                    <span className="text-slate-500">Legal Enterprise:</span>
                    <span className="font-semibold text-[#0B1528] text-right">{SITE_CONFIG.name}</span>
                  </div>
                  <div className="flex items-start justify-between py-1 border-b border-slate-100">
                    <span className="text-slate-500">Trade Names:</span>
                    <span className="font-semibold text-[#0B1528] text-right">EI House / EIHOUSE INDIA</span>
                  </div>
                  <div className="flex items-start justify-between py-1 border-b border-slate-100">
                    <span className="text-slate-500">Business Constitution:</span>
                    <span className="font-semibold text-[#0B1528] text-right">{SITE_CONFIG.entity.legalType}</span>
                  </div>
                  <div className="flex items-start justify-between py-1 border-b border-slate-100">
                    <span className="text-slate-500">Sole Proprietor:</span>
                    <span className="font-semibold text-[#0B1528] text-right">{SITE_CONFIG.founder.fullNameWithPrefix}</span>
                  </div>
                  <div className="flex items-start justify-between py-1 border-b border-slate-100">
                    <span className="text-slate-500">Country of Incorporation:</span>
                    <span className="font-semibold text-[#0B1528] text-right">Republic of India</span>
                  </div>
                  <div className="flex items-start justify-between py-1">
                    <span className="text-slate-500">Official Portal:</span>
                    <a href={`https://${SITE_CONFIG.domain}`} className="font-semibold text-[#172D4D] hover:underline text-right">
                      https://{SITE_CONFIG.domain}
                    </a>
                  </div>
                </div>

                <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-xs text-emerald-900 flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" />
                  <span>Indian Engineering &amp; Technology Organization</span>
                </div>
              </div>

              {/* Working Hours & Channels */}
              <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm space-y-4 ei-card-interactive">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0B1528]">
                  <Clock className="h-4 w-4 text-[#F59E0B]" />
                  <span>Support Hours &amp; Operations</span>
                </div>

                <div className="space-y-2 text-xs text-slate-600">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Working Days:</span>
                    <span className="font-semibold text-[#0B1528]">Monday &ndash; Saturday</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Operating Hours:</span>
                    <span className="font-semibold text-[#0B1528]">09:00 AM &ndash; 07:00 PM IST</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Response Standard:</span>
                    <span className="font-semibold text-emerald-700">Within 24 business hours</span>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-100 grid grid-cols-2 gap-2 text-xs">
                  <Link
                    href="/learn"
                    className="p-2.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 flex flex-col gap-1 transition-colors"
                  >
                    <GraduationCap className="h-4 w-4 text-[#172D4D]" />
                    <span className="font-semibold text-[#0B1528]">Course Desk</span>
                    <span className="text-[11px] text-slate-500">45-day practicals</span>
                  </Link>
                  <Link
                    href="/services"
                    className="p-2.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 flex flex-col gap-1 transition-colors"
                  >
                    <Cpu className="h-4 w-4 text-[#F59E0B]" />
                    <span className="font-semibold text-[#0B1528]">R&amp;D Services</span>
                    <span className="text-[11px] text-slate-500">PCB &amp; Prototypes</span>
                  </Link>
                </div>
              </div>
            </div>

            {/* Right Column: Interactive Inquiry Form */}
            <div className="lg:col-span-7 space-y-6">
              <div className="rounded-2xl border border-slate-200/80 bg-white p-6 sm:p-8 shadow-sm space-y-5">
                <div className="space-y-1.5 border-b border-slate-100 pb-4">
                  <h2 className="font-display text-2xl font-bold text-[#0B1528]">
                    Send an Official Inquiry
                  </h2>
                  <p className="text-sm text-slate-600">
                    Submit your inquiry below. All messages are dispatched directly to info@eihouseindia.in for technical review and response.
                  </p>
                </div>

                <ContactForm />
              </div>

              {/* Inquiry category guidance */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-5 space-y-3 text-xs text-slate-600">
                <p className="font-semibold text-[#0B1528]">Recommended Inquiry Types:</p>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <li className="flex items-center gap-1.5">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#172D4D]" />
                    <span><strong>Institutional &amp; Labs:</strong> Turnkey college labs &amp; proposals</span>
                  </li>
                  <li className="flex items-center gap-1.5">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#F59E0B]" />
                    <span><strong>STEM Training:</strong> Batch enrollment &amp; offline labs</span>
                  </li>
                  <li className="flex items-center gap-1.5">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#172D4D]" />
                    <span><strong>Hardware &amp; R&amp;D:</strong> PCB design, 3D printing, IoT</span>
                  </li>
                  <li className="flex items-center gap-1.5">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#F59E0B]" />
                    <span><strong>Technical Editorial:</strong> Author publishing &amp; errata</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </ScrollReveal>
      </main>

      <SiteFooter />
    </div>
  );
}
