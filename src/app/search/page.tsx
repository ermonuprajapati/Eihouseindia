import type { Metadata } from 'next';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { SearchClient } from '@/components/search/SearchClient';
import { HeroBlueprintGrid } from '@/components/animations/HeroBlueprintGrid';
import { buildPageSocialMetadata } from '@/lib/seo';
import { getPublicCategories, getPublishedPosts } from '@/modules/posts/public-queries';
import { filterPublishedPosts } from '@/modules/search/search-filters';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = buildPageSocialMetadata({
  title: 'Search Articles',
  description:
    'Search published technical articles across electronics, semiconductors, embedded systems, robotics, and AI.',
  path: '/search',
  image: '/images/hero-semiconductor.jpg',
  imageWidth: 1376,
  imageHeight: 768,
  imageAlt: 'Search EI House Knowledge Archive',
  robots: {
    index: false,
    follow: true,
  },
});

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; tag?: string; category?: string }>;
}) {
  const sp = await searchParams;
  const q = sp.q || '';
  const tag = sp.tag || '';
  const category = sp.category || '';

  const [categories, publishedPosts] = await Promise.all([
    getPublicCategories(),
    getPublishedPosts({ limitCount: 100 }),
  ]);
  const initialResults = filterPublishedPosts(publishedPosts, {
    query: q,
    tag: tag || undefined,
    categorySlug: category || undefined,
  });

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFBFD]">
      <SiteHeader />
      <main className="flex-1">
        <section className="relative overflow-hidden border-b border-white/10 bg-[#0B1528] text-white py-10 sm:py-12">
          <HeroBlueprintGrid variant="dark" className="opacity-45" />
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 relative z-10 space-y-2">
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-white tracking-[-0.025em]">
              Search Knowledge Archive
            </h1>
            <p className="text-base text-slate-300">
              Filter published articles by title, category, technical tags, or contributor.
            </p>
          </div>
        </section>

        <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <SearchClient
            initialQuery={q}
            initialTag={tag}
            initialCategory={category}
            initialResults={initialResults}
            categories={categories}
          />
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
