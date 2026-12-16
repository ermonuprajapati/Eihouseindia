import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { CatalogDatasheetView } from '@/components/datasheets/CatalogDatasheetView';
import { JsonLd } from '@/components/seo/JsonLd';
import { findCatalogEntryByDatasheetSlug } from '@/modules/engineering-lab/circuit-engine/component-catalog';
import { DEFAULT_DATASHEETS } from '@/modules/datasheets/datasheet-service';
import { SITE_CONFIG } from '@/config/site';
import { buildDatasheetDetailJsonLd, getCanonicalBaseUrl } from '@/lib/seo';

export const revalidate = 3600;

interface PageProps {
  params: Promise<{ slug: string[] }>;
}

function resolveEntryFromSlug(slug: string[]) {
  const catalogMatch = findCatalogEntryByDatasheetSlug(slug);
  if (catalogMatch) return catalogMatch;

  // Fallback check against curated DEFAULT_DATASHEETS
  const last = decodeURIComponent(slug[slug.length - 1] || '').replace(/\.(pdf|html|json)$/i, '');
  const norm = last.toUpperCase().replace(/[^A-Z0-9]/g, '');
  const curated = DEFAULT_DATASHEETS.find(
    (d) => d.id.toLowerCase() === last.toLowerCase() || d.normalizedPartNumber === norm
  );
  if (curated) {
    return {
      type: curated.partNumber,
      name: curated.partNumber,
      designatorPrefix: 'U',
      category: 'active' as const,
      familyType: curated.category,
      subType: curated.category,
      subSubType: curated.partNumber,
      series: curated.partNumber,
      manufacturer: curated.manufacturer,
      partNumber: curated.partNumber,
      manufacturerPartNumber: curated.partNumber,
      datasheetUrl: curated.datasheetUrl,
      defaultValue: curated.partNumber,
      defaultParams: {},
      datasheetRatings: curated.specs || {},
      pins: Array.from({ length: curated.pinCount || 2 }, (_, idx) => ({
        id: String(idx + 1),
        name: `Pin ${idx + 1}`,
        x: 0,
        y: idx * 10,
        pinType: 'passive' as const,
      })),
      footprint: curated.package || 'Standard',
      packageType: (curated.mountingType === 'SMD' ? 'SMD' : curated.mountingType === 'Chassis' ? 'Chassis' : 'THT') as 'SMD' | 'Chassis' | 'THT',
      mountingType: (curated.mountingType === 'SMD' ? 'SMD' : curated.mountingType === 'Chassis' ? 'Chassis' : 'THT') as 'SMD' | 'Chassis' | 'THT',
      width: 60,
      height: 40,
      symbolSvg: 'ic',
      description: curated.description,
    };
  }
  return undefined;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const entry = resolveEntryFromSlug(slug);
  if (!entry) {
    return {
      title: 'Datasheet Not Found | EI House',
      robots: { index: false, follow: false },
    };
  }
  const part = entry.manufacturerPartNumber || entry.partNumber || entry.name;
  const manufacturer = entry.manufacturer || 'EI House';
  const familyType = entry.familyType || 'Electronic Components';
  const subType = entry.subType || 'General';
  const subSubType = entry.subSubType || part;
  const footprint = entry.footprint || 'Standard';
  const title = `${part} Datasheet, Pinout & Technical Specs (${manufacturer}) | EI House`;
  const description = `${entry.description} Package: ${footprint}. Taxonomy: ${familyType} > ${subType} > ${subSubType}.`;
  const canonical = `${getCanonicalBaseUrl()}/datasheets/${slug.join('/')}`;
  return {
    title,
    description,
    keywords: [
      part,
      `${part} datasheet`,
      `${part} pinout`,
      `${part} specs`,
      manufacturer,
      familyType,
      subType,
      footprint,
    ].filter((k): k is string => Boolean(k)),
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
    alternates: {
      canonical,
      languages: {
        en: canonical,
        'x-default': canonical,
      },
    },
    openGraph: {
      type: 'article',
      locale: 'en_US',
      alternateLocale: ['en_IN', 'en_GB'],
      url: canonical,
      siteName: SITE_CONFIG.name,
      title,
      description,
      images: [
        {
          url: '/images/og/datasheets.png',
          width: 1200,
          height: 630,
          alt: `${part} Datasheet, Pinout & Technical Specs`,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: ['/images/og/datasheets.png'],
    },
  };
}

export default async function CatalogDatasheetDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const entry = resolveEntryFromSlug(slug);
  if (!entry) {
    notFound();
  }

  const part = entry.manufacturerPartNumber || entry.partNumber || entry.name;
  const manufacturer = entry.manufacturer || 'EI House';
  const familyType = entry.familyType || 'Electronic Components';
  const subType = entry.subType || 'General';
  const subSubType = entry.subSubType || part;
  const footprint = entry.footprint || 'Standard';
  const jsonLd = buildDatasheetDetailJsonLd({
    partNumber: part,
    manufacturer,
    description: `${entry.description} Package: ${footprint}. Taxonomy: ${familyType} > ${subType} > ${subSubType}.`,
    path: `/datasheets/${slug.join('/')}`,
    familyType,
    subType,
    subSubType,
    footprint,
    packageType: entry.packageType,
    pinCount: entry.pins?.length,
    ratings: (entry.datasheetRatings || {}) as Record<string, string | number | boolean>,
  });

  return (
    <>
      <JsonLd data={jsonLd} />
      <SiteHeader />
      <CatalogDatasheetView entry={entry} />
      <SiteFooter />
    </>
  );
}
