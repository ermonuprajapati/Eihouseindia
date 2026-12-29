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
  openGraphLocale?: string;
  alternateLocales?: string[];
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
  openGraphLocale = 'en_US',
  alternateLocales = ['en_IN', 'en_GB'],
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
      languages: {
        en: canonicalUrl,
        'x-default': canonicalUrl,
      },
    },
    openGraph: {
      type: 'website',
      locale: openGraphLocale,
      alternateLocale: alternateLocales,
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
    areaServed: ['Worldwide', 'IN', 'US', 'GB', 'DE', 'SG', 'AE', 'CA', 'AU'],
    knowsAbout: [
      ...SITE_CONFIG.founder.expertise,
      'Online Circuit Simulation & 3D Virtual Breadboard',
      'Schematic Capture, PCB Layout & Gerber Export',
      'Electronic Component Datasheets & Parametric Reference',
    ],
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
        areaServed: ['Worldwide', 'IN', 'US', 'GB', 'DE', 'SG', 'AE', 'CA', 'AU'],
      },
      {
        '@type': 'ContactPoint',
        contactType: 'Founder & Executive Office',
        email: SITE_CONFIG.founder.email,
        availableLanguage: ['English', 'Hindi'],
        areaServed: ['Worldwide', 'IN', 'US', 'GB', 'DE', 'SG', 'AE', 'CA', 'AU'],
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
          areaServed: ['Worldwide', 'IN', 'US', 'GB', 'DE', 'SG', 'AE', 'CA', 'AU'],
        },
        {
          '@type': 'ContactPoint',
          contactType: 'Founder Desk',
          email: SITE_CONFIG.founder.email,
          availableLanguage: ['English', 'Hindi'],
          areaServed: ['Worldwide', 'IN', 'US', 'GB', 'DE', 'SG', 'AE', 'CA', 'AU'],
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
    alternateName: [...SITE_CONFIG.alternateNames],
    url: baseUrl,
    inLanguage: 'en',
    description: SITE_CONFIG.description,
    publisher: {
      '@type': 'Organization',
      name: SITE_CONFIG.name,
      url: baseUrl,
    },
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
    url,
    headline: post.metaTitle || post.title,
    description: post.metaDescription || post.excerpt,
    image: [imageUrl],
    datePublished: post.publishedAt || post.createdAt,
    dateModified: post.updatedAt,
    wordCount: post.wordCount,
    inLanguage: post.locale || 'en',
    isAccessibleForFree: true,
    keywords: post.tags.join(', '),
    articleSection: post.categoryName || 'Technology',
    speakable: {
      '@type': 'SpeakableSpecification',
      cssSelector: ['h1', 'article header p'],
    },
    author: {
      '@type': 'Person',
      name: author?.displayName || post.authorName || 'EIHOUSE INDIA Contributor',
      url: `${baseUrl}/author/${author?.username || post.authorUsername || 'editorial'}`,
    },
    publisher: {
      '@type': 'Organization',
      name: SITE_CONFIG.name,
      url: baseUrl,
      logo: {
        '@type': 'ImageObject',
        url: `${baseUrl}/icon-512x512.png`,
      },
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
        inLanguage: 'en',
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

export function buildDatasheetDetailJsonLd({
  partNumber,
  manufacturer,
  description,
  path,
  familyType,
  subType,
  subSubType,
  footprint,
  packageType,
  pinCount,
  ratings,
}: {
  partNumber: string;
  manufacturer: string;
  description: string;
  path: string;
  familyType: string;
  subType: string;
  subSubType: string;
  footprint: string;
  packageType?: string;
  pinCount?: number;
  ratings?: Record<string, string | number | boolean>;
}) {
  const baseUrl = getCanonicalBaseUrl();
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const pageUrl = `${baseUrl}${normalizedPath}`;
  const ratingEntries = Object.entries(ratings || {})
    .slice(0, 12)
    .map(([key, value]) => ({
      '@type': 'PropertyValue',
      name: key,
      value: String(value),
    }));

  const additionalProperty = [
    { '@type': 'PropertyValue', name: 'Package / Footprint', value: footprint },
    ...(packageType ? [{ '@type': 'PropertyValue', name: 'Mounting Type', value: packageType }] : []),
    ...(typeof pinCount === 'number' && pinCount > 0
      ? [{ '@type': 'PropertyValue', name: 'Pin Count', value: String(pinCount) }]
      : []),
    { '@type': 'PropertyValue', name: 'Taxonomy', value: `${familyType} > ${subType} > ${subSubType}` },
    ...ratingEntries,
  ];

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebPage',
        '@id': `${pageUrl}#webpage`,
        url: pageUrl,
        name: `${partNumber} Datasheet, Pinout & Technical Specs`,
        description,
        inLanguage: 'en',
        isPartOf: {
          '@type': 'WebSite',
          url: baseUrl,
          name: SITE_CONFIG.name,
        },
      },
      {
        '@type': 'TechArticle',
        '@id': `${pageUrl}#techarticle`,
        url: pageUrl,
        headline: `${partNumber} Datasheet, Pinout & Technical Specifications`,
        description,
        inLanguage: 'en',
        isAccessibleForFree: true,
        proficiencyLevel: 'Beginner to Expert',
        articleSection: `${familyType} / ${subType}`,
        about: {
          '@type': 'Thing',
          name: `${partNumber} (${manufacturer})`,
          description,
        },
        author: {
          '@type': 'Organization',
          name: SITE_CONFIG.name,
          url: baseUrl,
        },
        publisher: {
          '@type': 'Organization',
          name: SITE_CONFIG.name,
          url: baseUrl,
          logo: {
            '@type': 'ImageObject',
            url: `${baseUrl}/icon-512x512.png`,
          },
        },
      },
      {
        '@type': 'Thing',
        '@id': `${pageUrl}#component`,
        name: `${partNumber} Electronic Component`,
        identifier: partNumber,
        description,
        url: pageUrl,
        additionalProperty,
      },
      buildBreadcrumbJsonLd([
        { name: 'Home', url: baseUrl },
        { name: 'Datasheets', url: `${baseUrl}/datasheets` },
        { name: `${partNumber} Datasheet`, url: pageUrl },
      ]),
    ],
  };
}

export function buildDatasheetCatalogJsonLd({
  totalComponents,
  categoryCount,
}: {
  totalComponents: number;
  categoryCount: number;
}) {
  const baseUrl = getCanonicalBaseUrl();
  const pageUrl = `${baseUrl}/datasheets`;
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        '@id': `${pageUrl}#collection`,
        url: pageUrl,
        name: 'Electronic Component Datasheet Finder, Pinouts & Specifications',
        description:
          'Search verified electronic components by part number, manufacturer, or taxonomy across microcontrollers, op-amps, MOSFETs, sensors, power ICs, and industrial parts.',
        inLanguage: 'en',
        isPartOf: {
          '@type': 'WebSite',
          url: baseUrl,
          name: SITE_CONFIG.name,
        },
      },
      {
        '@type': 'Dataset',
        '@id': `${pageUrl}#dataset`,
        name: 'EI House Global Electronic Component Datasheet & Parametric Index',
        description: `Parametric reference dataset covering ${totalComponents} electronic components organized across ${categoryCount} standardized engineering taxonomy categories with pinouts, packages, and manufacturer links.`,
        url: pageUrl,
        license: `${baseUrl}/terms`,
        inLanguage: 'en',
        isAccessibleForFree: true,
        creator: {
          '@type': 'Organization',
          name: SITE_CONFIG.name,
          url: baseUrl,
        },
        keywords: [
          'Electronic Component Datasheets',
          'IC Pinout Reference',
          'Part Number Search',
          'STM32 ESP32 MOSFET Op-Amp Specs',
          'Parametric Component Taxonomy',
        ],
      },
      buildBreadcrumbJsonLd([
        { name: 'Home', url: baseUrl },
        { name: 'Datasheets', url: pageUrl },
      ]),
    ],
  };
}

export function buildWebinarEventJsonLd({
  title,
  description,
  formUrl,
  dateBadge,
}: {
  title: string;
  description: string;
  formUrl: string;
  dateBadge?: string;
}) {
  const baseUrl = getCanonicalBaseUrl();
  const webinarUrl = `${baseUrl}/webinar`;
  return {
    '@context': 'https://schema.org',
    '@type': 'EducationEvent',
    '@id': `${webinarUrl}#event`,
    name: title,
    description: dateBadge ? `${dateBadge} — ${description}` : description,
    url: webinarUrl,
    eventAttendanceMode: 'https://schema.org/OnlineEventAttendanceMode',
    eventStatus: 'https://schema.org/EventScheduled',
    isAccessibleForFree: true,
    inLanguage: 'en',
    location: {
      '@type': 'VirtualLocation',
      url: webinarUrl,
    },
    organizer: {
      '@type': 'Organization',
      name: SITE_CONFIG.name,
      url: baseUrl,
    },
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'USD',
      availability: 'https://schema.org/InStock',
      url: formUrl,
    },
  };
}

export function buildCourseListJsonLd(
  courses: Array<{ id: string; title: string; description: string; duration?: string }>
) {
  const baseUrl = getCanonicalBaseUrl();
  const pageUrl = `${baseUrl}/learn`;
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'ItemList',
        '@id': `${pageUrl}#courses`,
        name: 'Engineering & STEM Training Programs',
        url: pageUrl,
        numberOfItems: courses.length,
        itemListElement: courses.map((course, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          item: {
            '@type': 'Course',
            name: course.title,
            description: course.description,
            url: `${pageUrl}#${course.id}`,
            inLanguage: 'en',
            provider: {
              '@type': 'Organization',
              name: SITE_CONFIG.name,
              sameAs: baseUrl,
            },
            offers: {
              '@type': 'Offer',
              category: 'Paid',
              availability: 'https://schema.org/OnlineOnly',
              url: `${pageUrl}#${course.id}`,
            },
            hasCourseInstance: {
              '@type': 'CourseInstance',
              courseMode: 'online',
              ...(course.duration ? { courseWorkload: course.duration } : {}),
            },
          },
        })),
      },
    ],
  };
}

export function buildCollectionPageJsonLd({
  name,
  description,
  path,
  breadcrumbName,
  items,
}: {
  name: string;
  description: string;
  path: string;
  breadcrumbName: string;
  items?: Array<{ name: string; url: string }>;
}) {
  const baseUrl = getCanonicalBaseUrl();
  const normalizedPath = path === '/' ? '' : path.startsWith('/') ? path : `/${path}`;
  const pageUrl = `${baseUrl}${normalizedPath}`;
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        '@id': `${pageUrl}#collection`,
        url: pageUrl,
        name,
        description,
        inLanguage: 'en',
        isPartOf: {
          '@type': 'WebSite',
          url: baseUrl,
          name: SITE_CONFIG.name,
        },
        ...(items && items.length > 0
          ? {
              mainEntity: {
                '@type': 'ItemList',
                numberOfItems: items.length,
                itemListElement: items.map((item, idx) => ({
                  '@type': 'ListItem',
                  position: idx + 1,
                  name: item.name,
                  url: item.url.startsWith('http') ? item.url : `${baseUrl}${item.url}`,
                })),
              },
            }
          : {}),
      },
      buildBreadcrumbJsonLd(
        normalizedPath === ''
          ? [{ name: 'Home', url: baseUrl }]
          : [
              { name: 'Home', url: baseUrl },
              { name: breadcrumbName, url: pageUrl },
            ]
      ),
    ],
  };
}
