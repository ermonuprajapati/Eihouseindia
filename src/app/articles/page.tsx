import type { Metadata } from 'next';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { PaginatedArticlesList } from '@/components/articles/PaginatedArticlesList';
import { buildCollectionPageJsonLd, buildPageSocialMetadata } from '@/lib/seo';
import { JsonLd } from '@/components/seo/JsonLd';
import { getPublicCategories, getPublishedPostsFeed } from '@/modules/posts/public-queries';
import { BlogWaveformAnimation } from '@/components/animations/BlogWaveformAnimation';

export const revalidate = 300;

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
      <main className="flex-1 mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl border border-slate-800/80 bg-gradient-to-br from-[#0B1528] via-[#172D4D] to-[#0B1528] p-8 sm:p-10 text-white mb-8 shadow-[0_20px_50px_rgba(11,21,40,0.18)] ring-1 ring-white/10">
          <BlogWaveformAnimation />
          <div className="relative z-10 space-y-2">
            <h1 className="font-display text-3xl sm:text-4xl font-bold">
              Technical Articles &amp; Dispatches
            </h1>
            <p className="text-base text-slate-300 max-w-2xl">
              Curated engineering articles, hardware deep dives, and component analyses reviewed by the EIHOUSE INDIA editorial board.
            </p>
          </div>
        </div>

        <PaginatedArticlesList
          initialPosts={feed.posts}
          categories={categories}
          totalCount={feed.total}
        />
      </main>
      <SiteFooter />
    </div>
  );
}
