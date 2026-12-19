import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { FUTURE_COMPONENT_CATEGORIES } from '@/config/site';
import { buildPageSocialMetadata, buildWebPageJsonLd } from '@/lib/seo';
import { JsonLd } from '@/components/seo/JsonLd';
import { HeroBlueprintGrid } from '@/components/animations/HeroBlueprintGrid';
import { ScrollReveal } from '@/components/ui/ScrollReveal';

export const metadata: Metadata = buildPageSocialMetadata({
  title: 'Electronics Component Directory & Parametric Taxonomy — EI House',
  description:
    'Comprehensive electronics component parametric directory for EIHOUSE INDIA covering passives, discrete semiconductors, ICs, MCUs, and sensor families.',
  path: '/components',
  image: '/images/og/components.png',
  imageAlt: 'Electronics Component Directory & Parametric Taxonomy — EI House',
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
});

export default function ComponentsRoadmapPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#FAFBFD]">
      <JsonLd
        data={buildWebPageJsonLd({
          name: 'Electronics Component Directory & Parametric Taxonomy — EI House',
          description:
            'Comprehensive electronics component parametric directory for EIHOUSE INDIA covering passives, discrete semiconductors, ICs, MCUs, and sensor families.',
          path: '/components',
          breadcrumbName: 'Component Directory',
        })}
      />
      <SiteHeader />
      <main className="flex-1">
        <section className="relative overflow-hidden border-b border-white/10 bg-[#0B1528] text-white py-10 sm:py-14">
          <Image
            src="/images/heroes/components-flagship-hero.webp"
            alt="EI House Electronic Components Catalog — Passives, Discrete Semiconductors, ICs, MCUs, and Sensors"
            fill
            priority
            sizes="100vw"
            className="object-cover object-center lg:object-[72%_center] opacity-65 pointer-events-none"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#05080F] via-[#0B1528]/85 to-[#0B1528]/20"
          />
          <HeroBlueprintGrid variant="dark" className="opacity-55" />
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 relative z-10">
            <header className="space-y-3 max-w-3xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-sky-400">
                Architecture Blueprint
              </p>
              <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-white tracking-[-0.025em]">
                Electronics Component Directory
              </h1>
              <p className="text-base sm:text-lg text-slate-300 leading-relaxed">
                This structured taxonomy prepares EIHOUSE INDIA for a full parametric datasheet and
                manufacturer directory in the next phase, linking published engineering articles directly
                to component specifications.
              </p>
            </header>
          </div>
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-[#070D18]/45 to-transparent" />
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-[#F59E0B]/40 to-transparent" />
        </section>

        <ScrollReveal className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:px-8 space-y-10">

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {FUTURE_COMPONENT_CATEGORIES.map((item) => (
            <div
              key={item.slug}
              className="rounded-2xl border border-slate-200/80 bg-white p-6 space-y-3 ei-card-interactive"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl font-semibold text-[#0B1528]">{item.name}</h2>
                <span className="font-mono text-xs text-slate-400">/{item.slug}</span>
              </div>
              <p className="text-sm text-slate-600 leading-relaxed">{item.summary}</p>
              <div className="border-t border-slate-100 pt-3">
                <p className="text-xs font-semibold text-slate-500 mb-1">Planned Specification Fields</p>
                <p className="text-xs font-mono text-slate-600">{item.plannedFields.join(' · ')}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="rounded-lg border border-emerald-200 bg-emerald-50/60 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-semibold text-emerald-950">Interactive 17-Category Virtual Lab EDA</h3>
            <p className="text-sm text-emerald-800 mt-1">
              Browse, test, and wire 8,700+ parametric components across 17 engineering categories in our 3D Breadboard & Schematic Studio.
            </p>
          </div>
          <Link
            href="/engineering-lab"
            className="inline-flex items-center justify-center px-4 py-2 rounded-md bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-medium transition-colors shadow-xs whitespace-nowrap"
          >
            Launch Engineering Lab
          </Link>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <p className="text-sm text-slate-600">
            Explore current component design guides and teardowns under Electronics Components.
          </p>
          <Link
            href="/category/electronics-components"
            className="text-sm font-medium text-[#1D4ED8] hover:underline whitespace-nowrap"
          >
            Read Electronics Components Articles
          </Link>
        </div>
        </ScrollReveal>
      </main>
      <SiteFooter />
    </div>
  );
}
