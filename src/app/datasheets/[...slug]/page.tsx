import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { CatalogDatasheetView } from '@/components/datasheets/CatalogDatasheetView';
import { JsonLd } from '@/components/seo/JsonLd';
import { findCatalogEntryByDatasheetSlug } from '@/modules/engineering-lab/circuit-engine/component-catalog';
import { getCategory25ForComponent } from '@/modules/engineering-lab/circuit-engine/component-categories-25';
import { resolveCatalogDatasheetLinks } from '@/modules/datasheets/catalog-datasheet-resolver';
import { getCatalogDatasheetPage } from '@/modules/datasheets/catalog-index';
import { DEFAULT_DATASHEETS } from '@/modules/datasheets/datasheet-service';
import { SITE_CONFIG } from '@/config/site';
import { buildDatasheetDetailJsonLd, getCanonicalBaseUrl } from '@/lib/seo';

export const revalidate = 3600;

interface PageProps {
  params: Promise<{ slug: string[] }>;
}

function resolveEntryFromSlug(slug: string[]) {
  const catalogMatch = findCatalogEntryByDatasheetSlug(slug);
  if (catalogMatch) {
    return {
      entry: catalogMatch,
      canonicalPath: resolveCatalogDatasheetLinks(catalogMatch).localDatasheetUrl,
    };
  }

  // Fallback check against curated DEFAULT_DATASHEETS
  const last = decodeURIComponent(slug[slug.length - 1] || '').replace(/\.(pdf|html|json)$/i, '');
  const norm = last.toUpperCase().replace(/[^A-Z0-9]/g, '');
  const curated = DEFAULT_DATASHEETS.find(
    (d) => d.id.toLowerCase() === last.toLowerCase() || d.normalizedPartNumber === norm
  );
  if (curated) {
    return {
      canonicalPath: `/datasheets/${encodeURIComponent(curated.id)}`,
      entry: {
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
      },
    };
  }
  return undefined;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const resolved = resolveEntryFromSlug(slug);
  if (!resolved) {
    return {
      title: 'Datasheet Not Found | EI House',
      robots: { index: false, follow: false },
    };
  }
  const { entry, canonicalPath } = resolved;
  const requestedPath = `/datasheets/${slug.map((s) => encodeURIComponent(decodeURIComponent(s))).join('/')}`;
  const isCanonicalSlug = requestedPath === canonicalPath;

  const part = entry.manufacturerPartNumber || entry.partNumber || entry.name;
  const manufacturer = entry.manufacturer || 'EI House';
  const familyType = entry.familyType || 'Electronic Components';
  const subType = entry.subType || 'General';
  const subSubType = entry.subSubType || part;
  const footprint = entry.footprint || 'Standard';
  const variantHint =
    entry.name && !entry.name.toLowerCase().includes(part.toLowerCase())
      ? ` — ${entry.name}`
      : footprint && footprint !== 'Standard'
      ? ` (${footprint})`
      : '';
  const title = `${part}${variantHint} Datasheet, Pinout & Specs (${manufacturer}) | EI House`;
  const mountInfo = entry.mountingType || entry.packageType || 'THT';
  const pinCount = entry.pins?.length || 0;
  const description = `${entry.description} Part: ${part}. Package: ${footprint} (${mountInfo}${pinCount > 0 ? `, ${pinCount}-pin` : ''}). Category: ${familyType} > ${subType} > ${subSubType}.`;
  const canonical = `${getCanonicalBaseUrl()}${canonicalPath}`;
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
      index: isCanonicalSlug,
      follow: true,
      googleBot: {
        index: isCanonicalSlug,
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
  const resolved = resolveEntryFromSlug(slug);
  if (!resolved) {
    notFound();
  }
  const { entry, canonicalPath } = resolved;

  const part = entry.manufacturerPartNumber || entry.partNumber || entry.name;
  const manufacturer = entry.manufacturer || 'EI House';
  const familyType = entry.familyType || 'Electronic Components';
  const subType = entry.subType || 'General';
  const subSubType = entry.subSubType || part;
  const footprint = entry.footprint || 'Standard';
  const cat25 = getCategory25ForComponent(entry);
  const categoryHref = `/datasheets?category=${encodeURIComponent(cat25.id)}`;

  const relatedByFamily = getCatalogDatasheetPage({
    cat25: cat25.id,
    family: entry.familyType,
    limit: 12,
  }).items;
  const relatedPool =
    relatedByFamily.length > 1
      ? relatedByFamily
      : getCatalogDatasheetPage({ cat25: cat25.id, limit: 12 }).items;
  const relatedComponents = relatedPool
    .filter((item) => item.localDatasheetUrl !== canonicalPath)
    .slice(0, 8)
    .map((item) => ({
      id: item.id,
      partNumber: item.partNumber,
      manufacturer: item.manufacturer,
      footprint: item.footprint,
      localDatasheetUrl: item.localDatasheetUrl,
    }));

  const jsonLd = buildDatasheetDetailJsonLd({
    partNumber: part,
    manufacturer,
    description: `${entry.description} Package: ${footprint}. Taxonomy: ${familyType} > ${subType} > ${subSubType}.`,
    path: canonicalPath,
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
      <CatalogDatasheetView
        entry={entry}
        relatedComponents={relatedComponents}
        categoryHref={categoryHref}
      />
      <SiteFooter />
    </>
  );
}
