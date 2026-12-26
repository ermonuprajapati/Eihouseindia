import React from 'react';
import type { Metadata } from 'next';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import Image from 'next/image';
import {
  ArrowRight,
  Search,
  PenLine,
  Cpu,
  Bot,
  Wrench,
  GraduationCap,
  Lightbulb,
  BookOpen,
  Users,
  Building2,
  CheckCircle2,
  Sparkles,
  ShoppingBag,
  Zap,
  ExternalLink,
  FileCode,
} from 'lucide-react';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { ArticleCard } from '@/components/articles/ArticleCard';
import { Button } from '@/components/ui/button';
import { ScrollReveal } from '@/components/ui/ScrollReveal';
import { HardwarePipelineDiagram, SpecIndexBadge } from '@/components/ui/EngineeringVisuals';
import { SITE_CONFIG } from '@/config/site';
import { getPublishedPosts } from '@/modules/posts/public-queries';
import {
  DEFAULT_ENGINEERING_TOOLS,
  getToolLogoUrl,
  getToolHeroImageUrl,
} from '@/modules/tools/tool-service';
import { fetchToolsServer } from '@/modules/tools/tools-server';
import { HeroBlueprintGrid } from '@/components/animations/HeroBlueprintGrid';
import { CoreEcosystemHub } from '@/components/home/CoreEcosystemHub';

const NewsletterForm = dynamic(
  () => import('@/components/articles/NewsletterForm').then((m) => m.NewsletterForm),
  { loading: () => <div className="h-11 w-full max-w-md mx-auto rounded-md bg-slate-100 animate-pulse" /> }
);

const EngineersFeedbackShowcase = dynamic(
  () => import('@/components/home/EngineersFeedbackShowcase').then((m) => m.EngineersFeedbackShowcase),
  { loading: () => <div className="min-h-[460px] w-full border-b border-slate-200 bg-[#FAFBFD] animate-pulse" /> }
);

import { buildCollectionPageJsonLd, buildPageSocialMetadata, buildWebPageJsonLd } from '@/lib/seo';
import { JsonLd } from '@/components/seo/JsonLd';

export const revalidate = 86400;

export const metadata: Metadata = buildPageSocialMetadata({
  title: `${SITE_CONFIG.name} — Engineering Education, Hardware R&D & Virtual Electronics Lab`,
  description:
    'Worldwide engineering education, hardware R&D & innovation platform: free online virtual electronics lab, 3D breadboard & circuit simulator, 8,880+ electronic component datasheets, PCB design guides, and STEM courses.',
  path: '/',
  image: '/images/og/home-hero.png',
  imageAlt: `${SITE_CONFIG.name} — Engineering Education, Hardware R&D & Virtual Electronics Lab`,
  keywords: [
    'Engineering Innovation House',
    'EI House',
    'Online Virtual Electronics Lab',
    'Free Circuit & 3D Breadboard Simulator',
    '8880 Electronic Component Datasheets',
    'PCB Design & Gerber Export',
    'Engineering Education & Hardware R&D Platform',
    'Embedded Systems, Robotics & IoT Prototyping',
  ],
});

const TECH_TICKER_ITEMS = [
  { icon: '⚡', iconColor: 'text-amber-400', name: 'STM32 ARM Cortex' },
  { icon: '🚀', iconColor: 'text-emerald-400', name: 'ESP32-S3 Dual-Core' },
  { icon: '📐', iconColor: 'text-blue-400', name: 'KiCad 8 EDA Suite' },
  { icon: '⚙️', iconColor: 'text-orange-400', name: 'Autodesk Fusion 360' },
  { icon: '🔬', iconColor: 'text-cyan-400', name: 'EI House Lab Simulator' },
  { icon: '🧊', iconColor: 'text-red-400', name: 'FreeCAD Parametric' },
  { icon: '💻', iconColor: 'text-indigo-400', name: 'Visual Studio Code' },
  { icon: '🌐', iconColor: 'text-amber-400', name: 'Cisco Packet Tracer' },
  { icon: '📦', iconColor: 'text-sky-400', name: 'Docker & DevOps' },
  { icon: '🖨️', iconColor: 'text-purple-400', name: 'Bambu Studio 3D' },
  { icon: '🐍', iconColor: 'text-emerald-400', name: 'Python Automation' },
  { icon: '📈', iconColor: 'text-rose-400', name: 'Ansys Simulation' },
] as const;

const INNOVATION_LOOP_STEPS = [
  { index: '01', title: 'Learn', desc: '45-day practical programs' },
  { index: '02', title: 'Build', desc: 'Real verified hardware' },
  { index: '03', title: 'Innovate', desc: 'Products & turnkey R&D' },
  { index: '04', title: 'Connect', desc: 'Vibrant peer network' },
] as const;

export default async function HomePage() {
  const [latestPosts, allTools] = await Promise.all([
    getPublishedPosts({ limitCount: 6 }),
    fetchToolsServer().catch(() => DEFAULT_ENGINEERING_TOOLS),
  ]);

  const featuredTools = (allTools && allTools.length > 0 ? allTools : DEFAULT_ENGINEERING_TOOLS)
    .filter((t) => t.featured)
    .slice(0, 12);

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFBFD]">
      <JsonLd
        data={buildWebPageJsonLd({
          name: `${SITE_CONFIG.name} — Engineering Education, Hardware R&D & Virtual Electronics Lab`,
          description:
            'Worldwide engineering education, hardware R&D & innovation platform featuring an online virtual electronics lab, 8,880+ component datasheets, articles, tools, and hardware products.',
          path: '/',
          breadcrumbName: 'Home',
        })}
      />
      <JsonLd
        data={buildCollectionPageJsonLd({
          name: `${SITE_CONFIG.name} — Online Circuit Lab, Datasheets & Hardware R&D`,
          description:
            'Global electronics engineering platform featuring a free online circuit & 3D breadboard simulator, searchable electronic component datasheets, PCB design guides, and STEM courses.',
          path: '/',
          breadcrumbName: 'Home',
          items: [
            { name: 'Engineering Lab & Circuit Simulator', url: '/engineering-lab' },
            { name: 'Electronic Component Datasheet Finder', url: '/datasheets' },
            { name: 'Technical Engineering Articles', url: '/articles' },
            { name: 'Engineering Tools & Calculators', url: '/tools' },
            { name: 'Engineering Library & Standards', url: '/library' },
            { name: 'STEM & Embedded Systems Courses', url: '/learn' },
            { name: 'Hardware Store & Components', url: '/products' },
            { name: 'PCB Design & Prototyping Services', url: '/services' },
          ],
        })}
      />
      <SiteHeader />

      <main className="flex-1">
        {/* 01. Flagship Obsidian Hardware Hero */}
        <section className="relative overflow-hidden border-b border-white/10 bg-[#05080F] text-white py-7 sm:py-8 lg:py-10">
          {/* Full-bleed Flagship R&D Lab Backdrop */}
          <Image
            src="/images/heroes/home-flagship-hero.webp"
            alt="EI House Hardware R&D Lab — PCB Design, 3D CAD, Robotics and Oscilloscope Testing"
            fill
            priority
            fetchPriority="high"
            sizes="100vw"
            className="object-cover object-[70%_center] lg:object-[75%_center] pointer-events-none"
          />
          {/* Smooth responsive obsidian fade scrim for mobile text legibility & unobstructed desktop lab visuals */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#05080F]/95 via-[#05080F]/85 to-[#05080F]/60 lg:from-[#05080F] lg:via-[#05080F]/82 lg:to-transparent"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#05080F] via-transparent to-[#05080F]/30"
          />
          <HeroBlueprintGrid variant="dark" className="opacity-25" />
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 relative z-10">
            <div className="max-w-2xl space-y-3 min-w-0">
                <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-amber-300 border border-white/15 backdrop-blur-xs">
                  <Sparkles className="relative h-3.5 w-3.5 text-[#F59E0B]" />
                  <span>Engineering Innovation House · India</span>
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                </div>

                <div className="space-y-1.5">
                  <h1 className="font-display text-[clamp(2.25rem,4.3vw,3.9rem)] font-bold tracking-[-0.035em] text-white leading-[1.0] text-balance">
                    Where Ideas Become Things.
                  </h1>
                  <p className="text-base sm:text-lg font-semibold text-sky-200">
                    Engineering Intelligence. Research-Driven Innovation. Industry-Ready Solutions.
                  </p>
                </div>

                <div className="space-y-2 text-xs sm:text-sm text-slate-300 leading-relaxed max-w-2xl">
                  <p>
                    Engineering Innovation House (EI House) is an integrated, multidisciplinary engineering and
                    technology enterprise advancing engineering education, research and development, virtual
                    laboratories, and industrial innovation across Electronics, Electrical, Mechanical, Civil,
                    Computer Science, and Information Technology.
                  </p>
                  <p>
                    We bring together engineering design and simulation, interactive virtual labs, PCB and embedded
                    systems development, robotics and IoT, precision 3D manufacturing, engineered products, and
                    institutional lab development&mdash;delivering practical engineering solutions for students,
                    colleges, researchers, startups, and industries.
                  </p>
                  <p className="font-medium text-amber-300">
                    Headquartered in India. Innovating for a global future.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 pt-0.5">
                  <Button asChild size="lg" className="bg-white text-[#05080F] hover:bg-slate-100 font-semibold ei-btn-glow w-full sm:w-auto">
                    <Link href="/learn" prefetch={false}>
                      <span>Explore Courses</span>
                      <ArrowRight className="h-4 w-4 ml-1.5" />
                    </Link>
                  </Button>
                  <Button asChild variant="outline" size="lg" className="border-white/25 bg-white/5 text-white hover:bg-white/10 hover:text-white w-full sm:w-auto">
                    <Link href="/projects" prefetch={false}>Discover Projects</Link>
                  </Button>
                  <div className="flex items-center gap-1.5 w-full sm:w-auto pt-1 sm:pt-0">
                    <Button asChild variant="ghost" size="sm" className="text-slate-200 hover:text-white hover:bg-white/10 flex-1 sm:flex-initial">
                      <Link href="/tools" prefetch={false}>Tools →</Link>
                    </Button>
                    <Button asChild variant="ghost" size="sm" className="text-slate-200 hover:text-white hover:bg-white/10 flex-1 sm:flex-initial">
                      <Link href="/products" prefetch={false}>Store →</Link>
                    </Button>
                  </div>
                </div>

                {/* Quick Search Command Bar */}
                <div className="pt-1 max-w-lg">
                  <form
                    action="/search"
                    method="GET"
                    className="relative flex items-center rounded-xl border border-white/15 bg-white/[0.06] p-1 backdrop-blur-md shadow-[0_16px_40px_-14px_rgba(0,0,0,0.5)]"
                  >
                    <Search className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500 z-10" />
                    <input
                      type="search"
                      name="q"
                      placeholder="Search courses, projects, STM32, IoT, PCB, or guides..."
                      aria-label="Universal Search"
                      className="h-10 w-full rounded-lg bg-white pl-10 pr-20 sm:pr-24 text-xs sm:text-sm text-[#05080F] placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-400"
                    />
                    <button
                      type="submit"
                      className="absolute right-2 h-8 px-3.5 rounded-md bg-[#05080F] text-xs font-semibold text-white hover:bg-[#172D4D] transition-colors cursor-pointer"
                    >
                      Search
                    </button>
                  </form>
                </div>
            </div>
          </div>
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-[#F59E0B]/40 to-transparent" />
        </section>

        {/* Animated Engineering Technologies Marquee */}
        <section
          aria-label="Featured engineering technologies"
          className="border-y border-white/10 bg-[#070B14] text-slate-300 py-3 overflow-hidden select-none"
        >
          <div className="flex animate-marquee-slow hover:[animation-play-state:paused] whitespace-nowrap gap-8 text-xs font-mono font-medium tracking-wide text-slate-300">
            {[...TECH_TICKER_ITEMS, ...TECH_TICKER_ITEMS].map((item, idx) => (
              <React.Fragment key={idx}>
                <span className="flex items-center gap-2 shrink-0">
                  <span aria-hidden="true" className={item.iconColor}>{item.icon}</span>
                  <span>{item.name}</span>
                </span>
                <span aria-hidden="true" className="text-slate-600">/</span>
              </React.Fragment>
            ))}
          </div>
        </section>

        {/* Architectural 4-Pillar Innovation Loop Strip */}
        <section
          aria-label="The Innovation Loop"
          className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-slate-200/80 border-b border-slate-200/80"
        >
          {INNOVATION_LOOP_STEPS.map((step) => (
            <div
              key={step.index}
              className="bg-white hover:bg-slate-50/80 border-t-2 border-t-transparent hover:border-t-[#1D4ED8] transition-all duration-200 px-4 sm:px-6 py-5 min-w-0 space-y-1"
            >
              <span className="block font-mono text-[11px] font-semibold tracking-[0.18em] text-[#D97706]">
                {step.index}
              </span>
              <p className="font-display text-sm sm:text-base font-bold text-[#0B1528]">
                {step.title}
              </p>
              <p className="text-xs text-slate-600 leading-snug">{step.desc}</p>
            </div>
          ))}
        </section>

        {/* 02. Explore EI House — The Eight Pillars Grid */}
        <section className="py-16 sm:py-20 border-b border-slate-200 bg-white ei-grid-surface">
          <ScrollReveal className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-12">
            <div className="text-center max-w-2xl mx-auto space-y-3">
              <div className="inline-flex items-center gap-2">
                <SpecIndexBadge index={1} />
                <span className="text-xs font-bold uppercase tracking-wider text-[#B45309]">
                  Core Ecosystem
                </span>
              </div>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#0B1528]">
                Explore Engineering Innovation House
              </h2>
              <p className="text-sm sm:text-base text-slate-600">
                Eight integrated pillars working together to empower modern technology builders and hardware engineers.
              </p>
            </div>

            {/* Ecosystem Showcase Visual Infographic: Interactive Core Hub */}
            <CoreEcosystemHub />

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-5">
              {/* Row 1: Two Flagship Wide Bento Cards (6 + 6) */}
              <div className="lg:col-span-6 relative overflow-hidden rounded-2xl border border-white/10 bg-[#05080F] text-white p-7 sm:p-8 bento-card-dark flex flex-col justify-between shadow-lg group">
                <Image
                  src="/images/learn/learn-hero.jpg"
                  alt=""
                  aria-hidden="true"
                  fill
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover object-right opacity-25 transition-transform duration-700 ease-out group-hover:scale-[1.03] pointer-events-none"
                />
                <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0B1528] via-[#0B1528]/90 to-[#0B1528]/45" />
                <HeroBlueprintGrid variant="dark" className="opacity-35" />
                <div className="relative z-10 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <SpecIndexBadge index={1} variant="dark" />
                      <span className="text-xs font-bold text-[#F59E0B] uppercase tracking-wider">Education</span>
                    </div>
                    <div className="h-10 w-10 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center text-[#F59E0B]">
                      <GraduationCap className="h-5 w-5" />
                    </div>
                  </div>
                  <h3 className="font-display text-2xl font-bold text-white">LEARN</h3>
                  <p className="text-xs font-semibold text-sky-200">Engineering &amp; STEM Education</p>
                  <p className="text-sm text-slate-300 leading-relaxed max-w-xl">
                    Structured 45-day practical training programs, hands-on offline laboratory sessions, and verified certifications in Embedded Systems, IoT, Robotics, and PCB Design.
                  </p>
                </div>
                <div className="relative z-10 mt-6 pt-3.5 border-t border-white/10">
                  <Link href="/learn" prefetch={false} className="inline-flex items-center text-xs font-bold text-[#F59E0B] hover:text-amber-300 py-1">
                    <span>Browse Programs</span>
                    <ArrowRight className="h-3.5 w-3.5 ml-1.5 transition-transform duration-200 group-hover:translate-x-1" />
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-6 relative overflow-hidden rounded-2xl border border-slate-200 hover:border-[#1D4ED8]/40 bg-white p-7 sm:p-8 ei-card-interactive flex flex-col justify-between shadow-[0_2px_12px_-4px_rgba(11,21,40,0.06)] ring-1 ring-slate-900/5 group">
                <Image
                  src="/images/pcb-workbench.jpg"
                  alt=""
                  aria-hidden="true"
                  fill
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover object-right opacity-[0.14] transition-transform duration-700 ease-out group-hover:scale-[1.03] pointer-events-none"
                />
                <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-r from-white via-white/95 to-white/60" />
                <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-[#172D4D] via-[#1D4ED8] to-[#F59E0B]" />
                <div className="relative z-10 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <SpecIndexBadge index={2} />
                      <span className="text-xs font-bold text-[#B45309] uppercase tracking-wider">Hardware</span>
                    </div>
                    <div className="h-10 w-10 rounded-xl bg-[#0B1528]/5 border border-[#0B1528]/10 flex items-center justify-center text-[#0B1528] group-hover:bg-[#0B1528] group-hover:text-white transition-colors">
                      <Wrench className="h-5 w-5" />
                    </div>
                  </div>
                  <h3 className="font-display text-2xl font-bold text-[#0B1528]">BUILD</h3>
                  <p className="text-xs font-semibold text-[#172D4D]">Projects &amp; Prototyping Hub</p>
                  <p className="text-sm text-slate-600 leading-relaxed max-w-xl">
                    Verified schematics, source code repositories, and complete documentation for academic final-year major projects and DIY open-source builds.
                  </p>
                </div>
                <div className="relative z-10 mt-6 pt-3.5 border-t border-slate-100">
                  <Link href="/projects" prefetch={false} className="inline-flex items-center text-xs font-bold text-[#0B1528] hover:text-[#1D4ED8] py-1">
                    <span>Explore Projects</span>
                    <ArrowRight className="h-3.5 w-3.5 ml-1.5 transition-transform duration-200 group-hover:translate-x-1" />
                  </Link>
                </div>
              </div>

              {/* Row 2: Three Resource & Commerce Bento Cards (4 + 4 + 4) */}
              <div className="lg:col-span-4 rounded-2xl border border-slate-200 hover:border-[#1D4ED8]/40 bg-white p-7 space-y-4 ei-card-interactive flex flex-col justify-between shadow-[0_2px_12px_-4px_rgba(11,21,40,0.06)] group">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <SpecIndexBadge index={3} />
                      <span className="text-xs font-bold text-[#B45309] uppercase tracking-wider">Commerce</span>
                    </div>
                    <div className="h-10 w-10 rounded-xl bg-[#0B1528]/5 border border-[#0B1528]/10 flex items-center justify-center text-[#0B1528] group-hover:bg-[#0B1528] group-hover:text-white transition-colors">
                      <ShoppingBag className="h-5 w-5" />
                    </div>
                  </div>
                  <h3 className="font-display text-xl font-bold text-[#0B1528]">STORE</h3>
                  <p className="text-xs font-semibold text-[#172D4D]">Hardware Store &amp; Components</p>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    Authentic development boards, microcontroller modules, sensors, robotics kits, and high-strength 3D printing filaments bench-tested for reliability.
                  </p>
                </div>
                <div className="pt-3.5 border-t border-slate-100">
                  <Link href="/products" prefetch={false} className="inline-flex items-center text-xs font-bold text-[#0B1528] hover:text-[#1D4ED8] py-1">
                    <span>Shop Hardware</span>
                    <ArrowRight className="h-3.5 w-3.5 ml-1 transition-transform duration-200 group-hover:translate-x-1" />
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-4 rounded-2xl border border-slate-200 hover:border-[#1D4ED8]/40 bg-white p-7 space-y-4 ei-card-interactive flex flex-col justify-between shadow-[0_2px_12px_-4px_rgba(11,21,40,0.06)] group">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <SpecIndexBadge index={4} />
                      <span className="text-xs font-bold text-[#B45309] uppercase tracking-wider">Software</span>
                    </div>
                    <div className="h-10 w-10 rounded-xl bg-[#0B1528]/5 border border-[#0B1528]/10 flex items-center justify-center text-[#0B1528] group-hover:bg-[#0B1528] group-hover:text-white transition-colors">
                      <Cpu className="h-5 w-5" />
                    </div>
                  </div>
                  <h3 className="font-display text-xl font-bold text-[#0B1528]">TOOLS</h3>
                  <p className="text-xs font-semibold text-[#172D4D]">Software &amp; Tools Directory</p>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    Curated directory of 35+ essential tools across Electronics, Mechanical CAD, 3D Printing, Programming, Simulation &amp; Solvers.
                  </p>
                </div>
                <div className="pt-3.5 border-t border-slate-100">
                  <Link href="/tools" prefetch={false} className="inline-flex items-center text-xs font-bold text-[#0B1528] hover:text-[#1D4ED8] py-1">
                    <span>Explore Tools Directory</span>
                    <ArrowRight className="h-3.5 w-3.5 ml-1 transition-transform duration-200 group-hover:translate-x-1" />
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-4 rounded-2xl border border-slate-200 hover:border-[#1D4ED8]/40 bg-white p-7 space-y-4 ei-card-interactive flex flex-col justify-between shadow-[0_2px_12px_-4px_rgba(11,21,40,0.06)] group">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <SpecIndexBadge index={5} />
                      <span className="text-xs font-bold text-[#B45309] uppercase tracking-wider">Resources</span>
                    </div>
                    <div className="h-10 w-10 rounded-xl bg-[#0B1528]/5 border border-[#0B1528]/10 flex items-center justify-center text-[#0B1528] group-hover:bg-[#0B1528] group-hover:text-white transition-colors">
                      <BookOpen className="h-5 w-5" />
                    </div>
                  </div>
                  <h3 className="font-display text-xl font-bold text-[#0B1528]">LIBRARY</h3>
                  <p className="text-xs font-semibold text-[#172D4D]">Pinouts, Datasheets &amp; Code</p>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    Engineering reference repository featuring microcontroller pinouts, component datasheets, and ready-to-flash code libraries.
                  </p>
                </div>
                <div className="pt-3.5 border-t border-slate-100">
                  <Link href="/library" prefetch={false} className="inline-flex items-center text-xs font-bold text-[#0B1528] hover:text-[#1D4ED8] py-1">
                    <span>Open Engineering Library</span>
                    <ArrowRight className="h-3.5 w-3.5 ml-1 transition-transform duration-200 group-hover:translate-x-1" />
                  </Link>
                </div>
              </div>

              {/* Row 3: Three Solutions, Community & Institutional Bento Cards (4 + 4 + 4) */}
              <div className="lg:col-span-4 rounded-2xl border border-slate-200 hover:border-[#1D4ED8]/40 bg-white p-7 space-y-4 ei-card-interactive flex flex-col justify-between shadow-[0_2px_12px_-4px_rgba(11,21,40,0.06)] group">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <SpecIndexBadge index={6} />
                      <span className="text-xs font-bold text-[#B45309] uppercase tracking-wider">Solutions</span>
                    </div>
                    <div className="h-10 w-10 rounded-xl bg-[#0B1528]/5 border border-[#0B1528]/10 flex items-center justify-center text-[#0B1528] group-hover:bg-[#0B1528] group-hover:text-white transition-colors">
                      <Lightbulb className="h-5 w-5" />
                    </div>
                  </div>
                  <h3 className="font-display text-xl font-bold text-[#0B1528]">INNOVATE</h3>
                  <p className="text-xs font-semibold text-[#172D4D]">Engineering Services &amp; R&amp;D</p>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    Turnkey multi-layer PCB design, embedded firmware development, functional 3D enclosures, and custom IoT hardware prototyping for businesses and innovators.
                  </p>
                </div>
                <div className="pt-3.5 border-t border-slate-100">
                  <Link href="/services" prefetch={false} className="inline-flex items-center text-xs font-bold text-[#0B1528] hover:text-[#1D4ED8] py-1">
                    <span>Request Service Quote</span>
                    <ArrowRight className="h-3.5 w-3.5 ml-1 transition-transform duration-200 group-hover:translate-x-1" />
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-4 rounded-2xl border border-slate-200 hover:border-[#1D4ED8]/40 bg-white p-7 space-y-4 ei-card-interactive flex flex-col justify-between shadow-[0_2px_12px_-4px_rgba(11,21,40,0.06)] group">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <SpecIndexBadge index={7} />
                      <span className="text-xs font-bold text-[#B45309] uppercase tracking-wider">Community</span>
                    </div>
                    <div className="h-10 w-10 rounded-xl bg-[#0B1528]/5 border border-[#0B1528]/10 flex items-center justify-center text-[#0B1528] group-hover:bg-[#0B1528] group-hover:text-white transition-colors">
                      <Users className="h-5 w-5" />
                    </div>
                  </div>
                  <h3 className="font-display text-xl font-bold text-[#0B1528]">CONNECT</h3>
                  <p className="text-xs font-semibold text-[#172D4D]">Community &amp; Peer Network</p>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    A collaborative platform to discuss bench problems, ask technical questions, review code, share project builds, and network with fellow engineers.
                  </p>
                </div>
                <div className="pt-3.5 border-t border-slate-100">
                  <Link href="/community" prefetch={false} className="inline-flex items-center text-xs font-bold text-[#0B1528] hover:text-[#1D4ED8] py-1">
                    <span>Join Community</span>
                    <ArrowRight className="h-3.5 w-3.5 ml-1 transition-transform duration-200 group-hover:translate-x-1" />
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-4 rounded-2xl border border-slate-200 hover:border-[#1D4ED8]/40 bg-white p-7 space-y-4 ei-card-interactive flex flex-col justify-between shadow-[0_2px_12px_-4px_rgba(11,21,40,0.06)] group">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <SpecIndexBadge index={8} />
                      <span className="text-xs font-bold text-[#B45309] uppercase tracking-wider">Institutions</span>
                    </div>
                    <div className="h-10 w-10 rounded-xl bg-[#0B1528]/5 border border-[#0B1528]/10 flex items-center justify-center text-[#0B1528] group-hover:bg-[#0B1528] group-hover:text-white transition-colors">
                      <Building2 className="h-5 w-5" />
                    </div>
                  </div>
                  <h3 className="font-display text-xl font-bold text-[#0B1528]">GROW</h3>
                  <p className="text-xs font-semibold text-[#172D4D]">Franchise &amp; College Labs</p>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    Partnering with universities, polytechnics, and schools to establish cutting-edge Robotics &amp; STEM Innovation Centers with equipment and curriculum.
                  </p>
                </div>
                <div className="pt-3.5 border-t border-slate-100">
                  <Link href="/partnerships" prefetch={false} className="inline-flex items-center text-xs font-bold text-[#0B1528] hover:text-[#1D4ED8] py-1">
                    <span>Partner With Us</span>
                    <ArrowRight className="h-3.5 w-3.5 ml-1 transition-transform duration-200 group-hover:translate-x-1" />
                  </Link>
                </div>
              </div>
            </div>
          </ScrollReveal>
        </section>

        {/* Hardware Engineering Architecture Pipeline (Obsidian Contrast Rhythm) */}
        <section className="relative overflow-hidden py-14 sm:py-16 border-y border-white/10 bg-[#05080F]">
          <HeroBlueprintGrid variant="dark" className="opacity-30" />
          <ScrollReveal className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 relative z-10">
            <HardwarePipelineDiagram />
          </ScrollReveal>
        </section>

        {/* 03. Recommended Engineering Software & Tools (Top 12 Featured Directory) */}
        <section className="py-16 sm:py-20 border-b border-slate-200 bg-white">
          <ScrollReveal className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-10">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div className="max-w-3xl space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <SpecIndexBadge index={2} />
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#F59E0B]/15 text-[#B45309] border border-[#F59E0B]/30">
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>Curated Engineering Ecosystem</span>
                  </div>
                </div>
                <h2 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-[#0B1528]">
                  Recommended Engineering Software &amp; Tools
                </h2>
                <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                  Top 12 essential tools for electronics, mechanical CAD, 3D printing, embedded simulation, and IT networking with verified official website links.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <Button asChild variant="outline" size="sm" className="border-slate-300">
                  <Link href="/library">
                    <FileCode className="h-3.5 w-3.5 mr-1.5 text-sky-600" />
                    <span>Engineering Library</span>
                  </Link>
                </Button>
                <Button asChild size="sm" className="bg-[#172D4D] hover:bg-[#0B1528] text-white">
                  <Link href="/tools">
                    <span>Explore All 35+ Tools</span>
                    <ArrowRight className="h-3.5 w-3.5 ml-1.5" />
                  </Link>
                </Button>
              </div>
            </div>

            {/* Top 12 Grid with Hero Banners & Real Logos */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
              {featuredTools.map((tool) => {
                const logoUrl = getToolLogoUrl(tool);
                const heroImg = getToolHeroImageUrl(tool);
                return (
                  <div
                    key={tool.id || tool.slug}
                    className="rounded-2xl border border-slate-200/80 bg-white shadow-xs ei-card-interactive flex flex-col justify-between overflow-hidden group"
                  >
                    {/* Hero Image Header with Tool Name and Real Logo ON TOP */}
                    <div className="relative h-32 w-full overflow-hidden bg-gradient-to-br from-[#0B1528] via-[#12233D] to-[#172D4D]">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={heroImg}
                        alt={tool.name}
                        width={400}
                        height={128}
                        decoding="async"
                        loading="lazy"
                        className="absolute inset-0 h-full w-full object-cover opacity-35 group-hover:scale-105 group-hover:opacity-45 transition-all duration-500"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#0B1528] via-[#0B1528]/60 to-transparent" />

                      {/* Top Badges */}
                      <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-1.5 z-10">
                        <span className="text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-black/50 backdrop-blur-md text-amber-300 border border-amber-400/30">
                          {tool.category}
                        </span>
                        <span
                          className={`text-[9px] font-semibold px-2 py-0.5 rounded-full border backdrop-blur-md ${
                            tool.licenseType === 'Open Source'
                              ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/30'
                              : tool.licenseType === 'Free'
                              ? 'bg-blue-500/20 text-blue-300 border-blue-400/30'
                              : tool.licenseType === 'Student License'
                              ? 'bg-purple-500/20 text-purple-300 border-purple-400/30'
                              : 'bg-amber-500/20 text-amber-300 border-amber-400/30'
                          }`}
                        >
                          {tool.licenseType}
                        </span>
                      </div>

                      {/* Real Logo & Tool Name directly on Hero Image */}
                      <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center gap-2.5 z-10">
                        <div className="h-10 w-10 rounded-lg bg-white p-1 shadow-md border border-white/90 shrink-0 flex items-center justify-center overflow-hidden">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={logoUrl}
                            alt={`${tool.name} logo`}
                            width={40}
                            height={40}
                            decoding="async"
                            loading="lazy"
                            className="h-full w-full object-contain"
                          />
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-base font-bold text-white drop-shadow-md truncate group-hover:text-amber-300 transition-colors">
                            {tool.name}
                          </h3>
                          {tool.badge && (
                            <span className="text-[9px] font-semibold text-amber-200 bg-amber-400/20 border border-amber-300/30 px-1.5 py-0.5 rounded inline-block">
                              {tool.badge}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Card Body */}
                    <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                      <div className="space-y-1.5">
                        <p className="text-xs font-semibold text-slate-800 line-clamp-1">
                          {tool.mainApplication || tool.summary}
                        </p>
                        <p className="text-[11px] text-slate-500 line-clamp-2 leading-relaxed">
                          {tool.summary}
                        </p>
                      </div>

                      <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                        <span className="text-[10px] text-slate-400 font-medium">Official Portal</span>
                        <a
                          href={tool.officialWebsite}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-bold text-[#172D4D] hover:text-[#0B1528] bg-slate-100 hover:bg-slate-200 px-2.5 py-1 rounded-md transition-colors"
                        >
                          <span>Visit Website</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Quick Filter Menu Pill Strip matching user suggestion */}
            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 sm:p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-700 shrink-0">
                <span className="p-1 rounded bg-slate-200 text-slate-700">
                  <Sparkles className="h-3.5 w-3.5" />
                </span>
                <span>Browse by Discipline:</span>
              </div>
              <div className="flex items-center gap-2 text-xs font-medium overflow-x-auto no-scrollbar w-full sm:w-auto py-1">
                <Link
                  href="/tools?category=Electronics"
                  className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:border-slate-300 text-slate-700 hover:text-[#0B1528] transition-colors"
                >
                  Electronics
                </Link>
                <Link
                  href="/tools?category=Mechanical"
                  className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:border-slate-300 text-slate-700 hover:text-[#0B1528] transition-colors"
                >
                  Mechanical CAD
                </Link>
                <Link
                  href="/tools?category=3D%20Printing"
                  className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:border-slate-300 text-slate-700 hover:text-[#0B1528] transition-colors"
                >
                  3D Printing
                </Link>
                <Link
                  href="/tools?category=Programming"
                  className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:border-slate-300 text-slate-700 hover:text-[#0B1528] transition-colors"
                >
                  Programming &amp; CS
                </Link>
                <Link
                  href="/tools?category=IT%20%26%20Networking"
                  className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:border-slate-300 text-slate-700 hover:text-[#0B1528] transition-colors"
                >
                  IT &amp; Networking
                </Link>
                <Link
                  href="/tools?category=Simulation"
                  className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:border-slate-300 text-slate-700 hover:text-[#0B1528] transition-colors"
                >
                  Simulation &amp; FEA
                </Link>
                <Link
                  href="/tools?category=Calculators"
                  className="px-2.5 py-1 rounded-lg bg-[#172D4D] text-white hover:bg-[#0B1528] transition-colors font-semibold"
                >
                  Calculators &amp; Solvers
                </Link>
              </div>
            </div>
          </ScrollReveal>
        </section>

        {/* 03. Featured Courses Preview */}
        <section className="py-16 sm:py-20 border-b border-slate-200 bg-slate-50 ei-grid-surface">
          <ScrollReveal className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-10">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="inline-flex items-center gap-2 mb-1.5">
                  <SpecIndexBadge index={3} />
                  <span className="text-xs font-bold uppercase tracking-wider text-[#B45309]">
                    Practical Education
                  </span>
                </div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0B1528]">
                  Featured Hands-on Courses
                </h2>
                <p className="text-sm text-slate-600 mt-1">
                  Available in 45-day intensive models with real hardware and laboratory sessions.
                </p>
              </div>
              <Button asChild variant="outline" size="sm">
                <Link href="/learn" prefetch={false}>View All Courses →</Link>
              </Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="rounded-2xl border border-slate-200/80 bg-white ei-card-interactive relative overflow-hidden flex flex-col group">
                <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#0B1528] border-b border-slate-200/70">
                  <Image
                    src="/images/learn/embedded-systems-dev.jpg"
                    alt="Advanced Embedded Systems & STM32 Hardware Workbench"
                    fill
                    sizes="(max-width: 768px) 100vw, 33vw"
                    className="object-cover object-center transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                  <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B1528]/45 via-transparent to-transparent" />
                </div>
                <div className="p-6 sm:p-7 space-y-4 flex-1 flex flex-col justify-between">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="h-10 w-10 rounded-xl bg-[#172D4D]/10 flex items-center justify-center text-[#172D4D]">
                        <Cpu className="h-5 w-5" />
                      </div>
                      <SpecIndexBadge index={1} />
                    </div>
                    <div>
                      <span className="text-[10px] font-bold text-[#B45309] uppercase">Flagship Program</span>
                      <h3 className="font-display text-lg font-bold text-[#0B1528]">Advanced Embedded Systems & STM32</h3>
                      <p className="text-xs text-slate-500 mt-0.5">45 Days · Bare-Metal C & FreeRTOS</p>
                    </div>
                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                      Learn ARM Cortex-M architecture, peripheral HAL drivers, interrupt controllers, and FreeRTOS multi-threading.
                    </p>
                  </div>
                  <Link href="/learn" prefetch={false} className="inline-flex items-center text-xs font-bold text-[#172D4D] hover:underline py-1.5">
                    View Syllabus & Hardware Included →
                  </Link>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200/80 bg-white ei-card-interactive relative overflow-hidden flex flex-col group">
                <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#0B1528] border-b border-slate-200/70">
                  <Image
                    src="/images/embedded-sensors.jpg"
                    alt="Industrial IoT & Cloud Telemetry Edge Nodes"
                    fill
                    sizes="(max-width: 768px) 100vw, 33vw"
                    className="object-cover object-center transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                  <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B1528]/45 via-transparent to-transparent" />
                </div>
                <div className="p-6 sm:p-7 space-y-4 flex-1 flex flex-col justify-between">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="h-10 w-10 rounded-xl bg-[#F59E0B]/10 flex items-center justify-center text-[#B45309]">
                        <Zap className="h-5 w-5" />
                      </div>
                      <SpecIndexBadge index={2} />
                    </div>
                    <div>
                      <span className="text-[10px] font-bold text-[#B45309] uppercase">Industry Ready</span>
                      <h3 className="font-display text-lg font-bold text-[#0B1528]">Industrial IoT & Cloud Telemetry</h3>
                      <p className="text-xs text-slate-500 mt-0.5">45 Days · ESP32, LoRa & MQTT</p>
                    </div>
                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                      Design end-to-end edge sensor nodes, secure MQTT communication, TLS authentication, and real-time cloud dashboards.
                    </p>
                  </div>
                  <Link href="/learn" prefetch={false} className="inline-flex items-center text-xs font-bold text-[#172D4D] hover:underline py-1.5">
                    View Syllabus & Hardware Included →
                  </Link>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200/80 bg-white ei-card-interactive relative overflow-hidden flex flex-col group">
                <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#0B1528] border-b border-slate-200/70">
                  <Image
                    src="/images/robotics-actuator.jpg"
                    alt="Robotics Engineering & Autonomous Systems"
                    fill
                    sizes="(max-width: 768px) 100vw, 33vw"
                    className="object-cover object-center transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                  <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B1528]/45 via-transparent to-transparent" />
                </div>
                <div className="p-6 sm:p-7 space-y-4 flex-1 flex flex-col justify-between">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="h-10 w-10 rounded-xl bg-[#172D4D]/10 flex items-center justify-center text-[#172D4D]">
                        <Bot className="h-5 w-5" />
                      </div>
                      <SpecIndexBadge index={3} />
                    </div>
                    <div>
                      <span className="text-[10px] font-bold text-[#B45309] uppercase">Robotics</span>
                      <h3 className="font-display text-lg font-bold text-[#0B1528]">Robotics Engineering & Autonomous Systems</h3>
                      <p className="text-xs text-slate-500 mt-0.5">45 Days · ROS 2, Encoders & LiDAR</p>
                    </div>
                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                      Assemble mobile rovers and multi-axis arms with PID control, encoder feedback, 2D SLAM mapping, and ROS 2 nodes.
                    </p>
                  </div>
                  <Link href="/learn" prefetch={false} className="inline-flex items-center text-xs font-bold text-[#172D4D] hover:underline py-1.5">
                    View Syllabus & Hardware Included →
                  </Link>
                </div>
              </div>
            </div>
          </ScrollReveal>
        </section>

        {/* 04. Technical Blog & Latest Publications (Real Firestore Data) */}
        <section className="py-16 sm:py-20 border-b border-slate-200 bg-white">
          <ScrollReveal className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-10">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="inline-flex items-center gap-2 mb-1.5">
                  <SpecIndexBadge index={4} />
                  <span className="text-xs font-bold uppercase tracking-wider text-[#B45309]">
                    Technical Publication
                  </span>
                </div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0B1528]">
                  Latest Engineering Articles & Guides
                </h2>
                <p className="text-sm text-slate-600 mt-1">
                  Written by engineers, researchers, and community contributors.
                </p>
              </div>
              <div className="flex items-center gap-3">
                <Button asChild variant="outline" size="sm">
                  <Link href="/articles" prefetch={false}>Browse All Articles</Link>
                </Button>
                <Button asChild size="sm" className="bg-[#172D4D] hover:bg-[#0B1528] text-white">
                  <Link href="/dashboard/editor" rel="nofollow" prefetch={false}>
                    <PenLine className="h-3.5 w-3.5 mr-1" />
                    <span>Write An Article</span>
                  </Link>
                </Button>
              </div>
            </div>

            {latestPosts.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {latestPosts.slice(0, 6).map((post) => (
                  <ArticleCard key={post.id} post={post} />
                ))}
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-slate-200 p-12 text-center space-y-4">
                <BookOpen className="h-10 w-10 text-slate-400 mx-auto" />
                <h3 className="font-display text-lg font-bold text-[#0B1528]">No articles published yet</h3>
                <p className="text-sm text-slate-600 max-w-md mx-auto">
                  Be the first author to publish a technical guide or project walkthrough on EI House.
                </p>
                <Button asChild size="sm">
                  <Link href="/dashboard/editor" rel="nofollow" prefetch={false}>Start Writing Now</Link>
                </Button>
              </div>
            )}
          </ScrollReveal>
        </section>

        {/* 05. College Labs & Franchise Banner */}
        <section className="relative overflow-hidden py-16 sm:py-20 bg-[#05080F] text-white border-y border-white/10">
          <Image
            src="/images/heroes/partnerships-lab-hero.webp"
            alt=""
            aria-hidden="true"
            fill
            sizes="100vw"
            className="object-cover object-right opacity-25 pointer-events-none"
          />
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#05080F] via-[#05080F]/90 to-[#05080F]/40" />
          <HeroBlueprintGrid variant="dark" className="opacity-40" />
          <ScrollReveal className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 relative z-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
              <div className="lg:col-span-8 space-y-4">
                <div className="inline-flex items-center gap-2">
                  <SpecIndexBadge index={5} variant="dark" />
                  <span className="text-xs font-mono uppercase tracking-widest text-[#F59E0B]">
                    Institutional Collaboration
                  </span>
                </div>
                <h2 className="font-display text-3xl sm:text-4xl font-bold">
                  Setup An Official Robotics & IoT Innovation Lab In Your Institution
                </h2>
                <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-2xl">
                  We supply engineering colleges and schools with turnkey equipment, workstation design,
                  accredited curriculum, faculty training, and student certification to drive practical research.
                </p>
                <div className="flex flex-wrap gap-4 pt-2">
                  <div className="flex items-center gap-2 text-xs text-slate-200">
                    <CheckCircle2 className="h-4 w-4 text-[#F59E0B]" />
                    <span>Curriculum & Lab Manuals</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-slate-200">
                    <CheckCircle2 className="h-4 w-4 text-[#F59E0B]" />
                    <span>Faculty Development Training</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-slate-200">
                    <CheckCircle2 className="h-4 w-4 text-[#F59E0B]" />
                    <span>Annual Hackathon Sponsorship</span>
                  </div>
                </div>
              </div>
              <div className="lg:col-span-4 flex flex-col gap-3">
                <Button asChild size="lg" className="bg-[#F59E0B] hover:bg-[#D97706] text-[#0B1528] font-bold shadow-lg ei-btn-glow">
                  <Link href="/partnerships">
                    <span>Explore Lab Partnerships</span>
                    <ArrowRight className="h-4 w-4 ml-1.5" />
                  </Link>
                </Button>
                <Button asChild variant="outline" size="lg" className="text-white border-slate-700 hover:bg-slate-800">
                  <Link href="/contact?subject=Institutional%20Proposal%20Request">Contact Lab Director</Link>
                </Button>
              </div>
            </div>
          </ScrollReveal>
        </section>

        {/* 06. Verified Engineers & Teams Reviews */}
        <EngineersFeedbackShowcase />

        {/* 07. Newsletter & Community Signup */}
        <section className="py-16 sm:py-20 border-b border-slate-200 bg-white ei-grid-surface">
          <ScrollReveal className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 text-center space-y-6">
            <div className="inline-flex items-center gap-2">
              <SpecIndexBadge index={7} />
              <span className="text-xs font-bold uppercase tracking-wider text-[#B45309]">
                Stay Connected
              </span>
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#0B1528]">
              Join The EI House Engineering Movement
            </h2>
            <p className="text-sm sm:text-base text-slate-600 max-w-xl mx-auto leading-relaxed">
              Receive curated technical articles, new course batch announcements, open-source project schematics,
              and hardware updates directly in your inbox.
            </p>
            <div className="max-w-md mx-auto pt-2">
              <NewsletterForm />
            </div>
          </ScrollReveal>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
