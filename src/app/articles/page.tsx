import type { Metadata } from 'next';
import Image from 'next/image';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { PaginatedArticlesList } from '@/components/articles/PaginatedArticlesList';
import { buildCollectionPageJsonLd, buildPageSocialMetadata } from '@/lib/seo';
import { JsonLd } from '@/components/seo/JsonLd';
import { getPublicCategories, getPublishedPostsFeed } from '@/modules/posts/public-queries';
import { BlogWaveformAnimation } from '@/components/animations/BlogWaveformAnimation';

export const revalidate = 86400;

export const metadata: Metadata = buildPageSocialMetadata({
  title: 'Technical Articles — Electronics, Embedded Systems, PCB & Robotics',
  description:
    'Deep technical articles, circuit design tutorials, firmware guides, and semiconductor analysis across STM32, ESP32, KiCad PCB layout, IoT, robotics, and power electronics.',
  path: '/articles',
  image: '/images/hero-semiconductor.jpg',
  imageWidth: 1376,
  imageHeight: 768,
  imageAlt: 'EI House Technical Articles & Engineering Dispatches',
  keywords: [
    'Electronics Engineering Articles',
    'Embedded Systems Tutorials',
    'PCB Design Guides',
    'Semiconductor Technology',
    'Robotics & IoT Engineering Blog',
  ],
});

export default async function ArticlesPage() {
  const [feed, categories] = await Promise.all([
    getPublishedPostsFeed({ limit: 9, offset: 0 }),
    getPublicCategories(),
  ]);

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFBFD]">
      <JsonLd
        data={buildCollectionPageJsonLd({
          name: 'Technical Articles — Electronics, Embedded Systems, PCB & Robotics',
          description:
            'Deep technical articles, circuit design tutorials, firmware guides, and semiconductor analysis.',
          path: '/articles',
          breadcrumbName: 'Articles',
          items: feed.posts.slice(0, 9).map((p) => ({
            name: p.title,
            url: `/blog/${p.slug}`,
          })),
        })}
      />
      <SiteHeader />
      <main className="flex-1">
        <section className="relative overflow-hidden border-b border-white/10 bg-gradient-to-b from-[#0B1528] via-[#12233D] to-[#0B1528] py-10 sm:py-14 text-white">
          <Image
            src="/images/heroes/articles-flagship-hero.webp"
            alt="EI House Technical Articles, Hardware Teardowns, and Engineering R&D Notes"
            fill
            priority
            sizes="100vw"
            className="object-cover object-center lg:object-[72%_center] opacity-65 pointer-events-none"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#05080F] via-[#0B1528]/85 to-[#0B1528]/20"
          />
          <BlogWaveformAnimation />
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 relative z-10 space-y-2.5">
            <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-[-0.025em]">
              Technical Articles &amp; Dispatches
            </h1>
            <p className="text-base sm:text-lg text-slate-300 max-w-2xl leading-relaxed">
              Curated engineering articles, hardware deep dives, and component analyses reviewed by the EIHOUSE INDIA editorial board.
            </p>
          </div>
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-[#070D18]/45 to-transparent" />
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-[#F59E0B]/40 to-transparent" />
        </section>

        <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <PaginatedArticlesList
            initialPosts={feed.posts}
            categories={categories}
            totalCount={feed.total}
          />
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
