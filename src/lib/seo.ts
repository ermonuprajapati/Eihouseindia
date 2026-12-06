import type { Metadata } from 'next';
import { SITE_CONFIG } from '@/config/site';
import type { Post, PublicAuthorProfile } from '@/types';

export interface PageSocialMetadataInput {
  title: string;
  description: string;
  path: string;
  image: string;
  imageAlt?: string;
  imageWidth?: number;
  imageHeight?: number;
  ogTitle?: string;
  twitterTitle?: string;
  keywords?: string[];
  robots?: Metadata['robots'];
}

export function getCanonicalBaseUrl(): string {
  const candidate = (SITE_CONFIG.canonicalUrl || SITE_CONFIG.url || 'https://eihouseindia.in').replace(/\/+$/, '');
  try {
    const parsed = new URL(candidate);
    if (
      parsed.hostname === 'localhost' ||
      parsed.hostname === '127.0.0.1' ||
      parsed.hostname === 'www.eihouseindia.in'
    ) {
      return 'https://eihouseindia.in';
    }
    return `https://${parsed.host}`;
  } catch {
    return 'https://eihouseindia.in';
  }
}

export function normalizeCanonicalUrl(rawUrl: string | undefined, fallbackPath: string): string {
  const baseUrl = getCanonicalBaseUrl();
  const normalizedFallback = fallbackPath === '/' ? '' : fallbackPath.startsWith('/') ? fallbackPath : `/${fallbackPath}`;
  if (!rawUrl || !rawUrl.trim()) {
    return `${baseUrl}${normalizedFallback}`;
  }
  try {
    const parsed = new URL(rawUrl.trim());
    if (
      parsed.hostname === 'localhost' ||
      parsed.hostname === '127.0.0.1' ||
      parsed.hostname === 'www.eihouseindia.in' ||
      parsed.hostname === SITE_CONFIG.domain
    ) {
      const p = parsed.pathname === '/' ? '' : parsed.pathname;
      return `${baseUrl}${p}${parsed.search}`;
    }
    return rawUrl.trim();
  } catch {
    return `${baseUrl}${normalizedFallback}`;
  }
}

/**
 * Builds consistent page-specific canonical, OpenGraph, and Twitter card metadata
 * using relative or absolute image paths resolved via root `metadataBase`.
 */
export function buildPageSocialMetadata({
  title,
  description,
  path,
  image,
  imageAlt,
  imageWidth = 1200,
  imageHeight = 630,
  ogTitle,
  twitterTitle,
  keywords,
  robots,
}: PageSocialMetadataInput): Metadata {
  const baseUrl = getCanonicalBaseUrl();
  const normalizedPath = path === '/' ? '' : path.startsWith('/') ? path : `/${path}`;
  const canonicalUrl = `${baseUrl}${normalizedPath}`;
  const resolvedOgTitle = ogTitle || title;
  const resolvedTwitterTitle = twitterTitle || resolvedOgTitle;
  const resolvedAlt = imageAlt || resolvedOgTitle;
  const resolvedRobots: Metadata['robots'] = robots ?? {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  };

  return {
    title,
    description,
    ...(keywords ? { keywords } : {}),
    robots: resolvedRobots,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      type: 'website',
      locale: SITE_CONFIG.locale,
      url: canonicalUrl,
      siteName: SITE_CONFIG.name,
      title: resolvedOgTitle,
      description,
      images: [
        {
          url: image,
          width: imageWidth,
          height: imageHeight,
          alt: resolvedAlt,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: resolvedTwitterTitle,
      description,
      images: [image],
    },
  };
}

export function buildOrganizationJsonLd() {
  const baseUrl = getCanonicalBaseUrl();
  return {
    '@context': 'https://schema.org',
    '@type': ['Organization', 'ResearchOrganization'],
    name: SITE_CONFIG.name,
    alternateName: [...SITE_CONFIG.alternateNames],
    legalName: SITE_CONFIG.entity.legalName,
    url: baseUrl,
    logo: `${baseUrl}/icon-512x512.png`,
    image: `${baseUrl}/icon-512x512.png`,
    description: SITE_CONFIG.description,
    slogan: SITE_CONFIG.tagline,
    email: SITE_CONFIG.contactEmail,
    address: {
      '@type': 'PostalAddress',
      addressCountry: 'IN',
    },
    founder: {
      '@type': 'Person',
      name: SITE_CONFIG.founder.name,
      honorificPrefix: SITE_CONFIG.founder.honorificPrefix,
      jobTitle: SITE_CONFIG.founder.designation,
      description: SITE_CONFIG.founder.bio,
      image: `${baseUrl}${SITE_CONFIG.founder.image}`,
      url: `${baseUrl}/about#founder`,
      email: SITE_CONFIG.founder.email,
      knowsAbout: [...SITE_CONFIG.founder.expertise],
    },
    contactPoint: [
      {
        '@type': 'ContactPoint',
        contactType: 'General Inquiries & Customer Support',
        email: SITE_CONFIG.contactEmail,
        availableLanguage: ['English', 'Hindi'],
        areaServed: 'IN',
      },
      {
        '@type': 'ContactPoint',
        contactType: 'Founder & Executive Office',
        email: SITE_CONFIG.bootstrapAdminEmail,
        availableLanguage: ['English', 'Hindi'],
        areaServed: 'IN',
      },
    ],
  };
}

export function buildFounderJsonLd() {
  const baseUrl = getCanonicalBaseUrl();
  return {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: SITE_CONFIG.founder.name,
    honorificPrefix: SITE_CONFIG.founder.honorificPrefix,
    jobTitle: SITE_CONFIG.founder.designation,
    description: SITE_CONFIG.founder.bio,
    image: `${baseUrl}${SITE_CONFIG.founder.image}`,
    url: `${baseUrl}/about#founder`,
    email: SITE_CONFIG.founder.email,
    worksFor: {
      '@type': 'Organization',
      name: SITE_CONFIG.name,
      alternateName: [...SITE_CONFIG.alternateNames],
      url: baseUrl,
    },
    knowsAbout: [...SITE_CONFIG.founder.expertise],
  };
}

export function buildAboutPageJsonLd() {
  const baseUrl = getCanonicalBaseUrl();
  return {
    '@context': 'https://schema.org',
    '@type': 'AboutPage',
    name: `About Engineering Innovation House (EI House) — Founded by Monu Prajapati`,
    url: `${baseUrl}/about`,
    description: SITE_CONFIG.description,
    mainEntity: {
      '@type': 'Organization',
      name: SITE_CONFIG.name,
      alternateName: [...SITE_CONFIG.alternateNames],
      url: baseUrl,
      founder: {
        '@type': 'Person',
        name: SITE_CONFIG.founder.name,
        honorificPrefix: SITE_CONFIG.founder.honorificPrefix,
        jobTitle: SITE_CONFIG.founder.designation,
        description: SITE_CONFIG.founder.bio,
        url: `${baseUrl}/about#founder`,
      },
    },
  };
}

export function buildContactPageJsonLd() {
  const baseUrl = getCanonicalBaseUrl();
  return {
    '@context': 'https://schema.org',
    '@type': 'ContactPage',
    name: `Contact Engineering Innovation House (EI House) & Founder Monu Prajapati`,
    url: `${baseUrl}/contact`,
    description: `Connect with Engineering Innovation House (EI House) and Founder & Proprietor Monu Prajapati for STEM education, hardware prototyping, R&D services, and partnerships.`,
    mainEntity: {
      '@type': 'Organization',
      name: SITE_CONFIG.name,
      alternateName: [...SITE_CONFIG.alternateNames],
      url: baseUrl,
      founder: {
        '@type': 'Person',
        name: SITE_CONFIG.founder.name,
        jobTitle: SITE_CONFIG.founder.designation,
        email: SITE_CONFIG.founder.email,
      },
      contactPoint: [
        {
          '@type': 'ContactPoint',
          contactType: 'General Inquiries',
          email: SITE_CONFIG.contactEmail,
          availableLanguage: ['English', 'Hindi'],
        },
        {
          '@type': 'ContactPoint',
          contactType: 'Founder Desk',
          email: SITE_CONFIG.bootstrapAdminEmail,
          availableLanguage: ['English', 'Hindi'],
        },
      ],
    },
  };
}

export function buildWebsiteJsonLd() {
  const baseUrl = getCanonicalBaseUrl();
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: SITE_CONFIG.name,
    url: baseUrl,
    description: SITE_CONFIG.description,
    potentialAction: {
      '@type': 'SearchAction',
      target: `${baseUrl}/search?q={search_term_string}`,
      'query-input': 'required name=search_term_string',
    },
  };
}

export function buildBlogPostingJsonLd(post: Post, author?: PublicAuthorProfile | null) {
  const baseUrl = getCanonicalBaseUrl();
  const url = `${baseUrl}/blog/${post.slug}`;
  const imageUrl = post.coverImage
    ? post.coverImage.startsWith('http')
      ? post.coverImage
      : `${baseUrl}${post.coverImage}`
    : `${baseUrl}/images/hero-semiconductor.jpg`;

  return {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': url,
    },
    headline: post.metaTitle || post.title,
    description: post.metaDescription || post.excerpt,
    image: [imageUrl],
    datePublished: post.publishedAt || post.createdAt,
    dateModified: post.updatedAt,
    wordCount: post.wordCount,
    inLanguage: post.locale || 'en-IN',
    keywords: post.tags.join(', '),
    articleSection: post.categoryName || 'Technology',
    author: {
      '@type': 'Person',
      name: author?.displayName || post.authorName || 'EIHOUSE INDIA Contributor',
      url: `${baseUrl}/author/${author?.username || post.authorUsername || 'editorial'}`,
    },
    publisher: {
      '@type': 'Organization',
      name: SITE_CONFIG.name,
      url: baseUrl,
    },
  };
}

export function buildBreadcrumbJsonLd(items: Array<{ name: string; url: string }>) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

export function buildPersonJsonLd(author: PublicAuthorProfile) {
  const baseUrl = getCanonicalBaseUrl();
  return {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: author.displayName,
    alternateName: author.username,
    description: author.bio || undefined,
    url: `${baseUrl}/author/${author.username}`,
    sameAs: author.website ? [author.website] : undefined,
  };
}

export function buildWebPageJsonLd({
  name,
  description,
  path,
  breadcrumbName,
}: {
  name: string;
  description: string;
  path: string;
  breadcrumbName: string;
}) {
  const baseUrl = getCanonicalBaseUrl();
  const normalizedPath = path === '/' ? '' : path.startsWith('/') ? path : `/${path}`;
  const pageUrl = `${baseUrl}${normalizedPath}`;

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebPage',
        '@id': `${pageUrl}#webpage`,
        url: pageUrl,
        name,
        description,
        isPartOf: {
          '@type': 'WebSite',
          url: baseUrl,
          name: SITE_CONFIG.name,
        },
        publisher: {
          '@type': 'Organization',
          name: SITE_CONFIG.name,
          url: baseUrl,
        },
      },
      buildBreadcrumbJsonLd([
        { name: 'Home', url: baseUrl },
        { name: breadcrumbName, url: pageUrl },
      ]),
    ],
  };
}
