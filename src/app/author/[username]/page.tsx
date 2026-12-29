import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Globe } from 'lucide-react';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { ArticleCard } from '@/components/articles/ArticleCard';
import { JsonLd } from '@/components/seo/JsonLd';
import { SITE_CONFIG } from '@/config/site';
import { buildPersonJsonLd, getCanonicalBaseUrl } from '@/lib/seo';
import { sanitizeExternalHttpUrl } from '@/lib/validation';
import {
  getPublicAuthorByUsername,
  getPublishedPosts,
  getPublishedPostsByAuthorId,
} from '@/modules/posts/public-queries';

export const revalidate = 86400;

export async function generateStaticParams() {
  const posts = await getPublishedPosts({ limitCount: 200 });
  const usernames = Array.from(
    new Set(posts.map((p) => p.authorUsername?.trim()).filter((u): u is string => Boolean(u)))
  );
  return usernames.map((username) => ({ username }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ username: string }>;
}): Promise<Metadata> {
  const { username } = await params;
  const author = await getPublicAuthorByUsername(username);
  if (!author) {
    return {
      title: 'Author Profile',
      robots: { index: false, follow: false },
    };
  }

  const posts = await getPublishedPostsByAuthorId(author.uid, 1);
  const authorCanonical = `${getCanonicalBaseUrl()}/author/${author.username}`;
  const authorTitle = `${author.displayName} (@${author.username})`;
  const authorDescription =
    author.bio || `Technical articles and engineering publications by ${author.displayName} on EIHOUSE INDIA.`;
  const authorOgImage = author.avatar || '/images/og/community.png';

  return {
    title: authorTitle,
    description: authorDescription,
    alternates: {
      canonical: authorCanonical,
      languages: {
        en: authorCanonical,
        'x-default': authorCanonical,
      },
    },
    robots: {
      index: posts.length > 0,
      follow: true,
      googleBot: {
        index: posts.length > 0,
        follow: true,
        'max-video-preview': -1,
        'max-image-preview': 'large',
        'max-snippet': -1,
      },
    },
    openGraph: {
      type: 'profile',
      url: authorCanonical,
      siteName: SITE_CONFIG.name,
      title: authorTitle,
      description: authorDescription,
      images: [{ url: authorOgImage, alt: author.displayName }],
    },
    twitter: {
      card: 'summary_large_image',
      title: authorTitle,
      description: authorDescription,
      images: [authorOgImage],
    },
  };
}

export default async function AuthorProfilePage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  const author = await getPublicAuthorByUsername(username);
  if (!author) {
    notFound();
  }

  const posts = await getPublishedPostsByAuthorId(author.uid, 24);

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFBFD]">
      <JsonLd data={buildPersonJsonLd(author)} />
      <SiteHeader />

      <main className="flex-1 mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <section className="rounded-2xl border border-slate-200/80 bg-white p-8 mb-10 flex flex-col sm:flex-row sm:items-center gap-6 shadow-2xs">
          <div className="h-20 w-20 shrink-0 rounded-full bg-[#0B1528] text-white flex items-center justify-center font-display text-3xl font-semibold overflow-hidden">
            {author.avatar ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={author.avatar}
                alt={author.displayName}
                width={80}
                height={80}
                decoding="async"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            ) : (
              author.displayName.charAt(0).toUpperCase()
            )}
          </div>
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span>@{author.username}</span>
              <span aria-hidden="true">·</span>
              <span>{author.role}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{posts.length} published articles</span>
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#0B1528]">
              {author.displayName}
            </h1>
            <p className="text-sm text-slate-600 max-w-2xl leading-relaxed">
              {author.bio || 'Contributing author on EIHOUSE INDIA.'}
            </p>
            {(() => {
              const safeWebsiteUrl = sanitizeExternalHttpUrl(author.website);
              if (!safeWebsiteUrl) return null;
              return (
                <Link
                  href={safeWebsiteUrl}
                  target="_blank"
                  rel="noopener noreferrer nofollow"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1D4ED8] hover:underline pt-1"
                >
                  <Globe className="h-3.5 w-3.5" />
                  <span>{safeWebsiteUrl}</span>
                </Link>
              );
            })()}
          </div>
        </section>

        <section>
          <h2 className="font-display text-2xl font-bold tracking-tight text-[#0B1528] mb-6">
            Published Articles
          </h2>
          {posts.length === 0 ? (
            <div className="rounded-2xl border border-slate-200/80 bg-white p-8 text-sm text-slate-600">
              No published articles from this contributor yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {posts.map((post) => (
                <ArticleCard key={post.id} post={post} />
              ))}
            </div>
          )}
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
