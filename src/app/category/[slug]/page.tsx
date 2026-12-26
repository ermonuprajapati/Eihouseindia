import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { PaginatedArticlesList } from '@/components/articles/PaginatedArticlesList';
import { JsonLd } from '@/components/seo/JsonLd';
import { SITE_CONFIG } from '@/config/site';
import { buildBreadcrumbJsonLd, getCanonicalBaseUrl } from '@/lib/seo';
import { getPublicCategories, getPublishedPostsFeed } from '@/modules/posts/public-queries';

export const revalidate = 86400;

export async function generateStaticParams() {
  const categories = await getPublicCategories();
  return categories.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const categories = await getPublicCategories();
  const category = categories.find((c) => c.slug === slug || c.id === slug);
  if (!category) {
    return {
      title: 'Category Not Found',
      robots: { index: false, follow: false },
    };
  }
  const canonical = `${getCanonicalBaseUrl()}/category/${category.slug}`;

  // Check if category has articles to prevent Google from indexing thin/empty taxonomy pages
  const feed = await getPublishedPostsFeed({
    categoryId: category.id,
    limit: 1,
    offset: 0,
  });
  const hasArticles = feed.total > 0;

  return {
    title: category.name,
    description: category.description,
    alternates: {
      canonical,
      languages: {
        en: canonical,
        'x-default': canonical,
      },
    },
    robots: {
      index: hasArticles,
      follow: true,
      googleBot: {
        index: hasArticles,
        follow: true,
        'max-video-preview': -1,
        'max-image-preview': 'large',
        'max-snippet': -1,
      },
    },
    openGraph: {
      type: 'website',
      title: `${category.name} — ${SITE_CONFIG.name}`,
      description: category.description,
      url: canonical,
      images: [
        {
          url: '/images/hero-semiconductor.jpg',
          width: 1376,
          height: 768,
          alt: `${category.name} — ${SITE_CONFIG.name}`,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${category.name} — ${SITE_CONFIG.name}`,
      description: category.description,
      images: ['/images/hero-semiconductor.jpg'],
    },
  };
}

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const categories = await getPublicCategories();
  const category = categories.find((c) => c.slug === slug || c.id === slug);
  if (!category) {
    notFound();
  }

  const feed = await getPublishedPostsFeed({
    categoryId: category.id,
    limit: 9,
    offset: 0,
  });

  const baseUrl = getCanonicalBaseUrl();
  return (
    <div className="min-h-screen flex flex-col bg-[#FAFBFD]">
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: 'Home', url: baseUrl },
          { name: category.name, url: `${baseUrl}/category/${category.slug}` },
        ])}
      />
      <SiteHeader />

      <main className="flex-1 mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-8 space-y-2 border-b border-slate-200/80 pb-6">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#1D4ED8]">
            Editorial Desk
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#0B1528]">
            {category.name}
          </h1>
          <p className="text-base text-slate-600 max-w-2xl">{category.description}</p>
        </div>

        <PaginatedArticlesList
          initialPosts={feed.posts}
          categories={categories}
          activeCategorySlug={category.slug}
          totalCount={feed.total}
        />
      </main>

      <SiteFooter />
    </div>
  );
}
