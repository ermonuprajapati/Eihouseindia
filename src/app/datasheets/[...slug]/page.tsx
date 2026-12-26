import { cache } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { CatalogDatasheetView } from '@/components/datasheets/CatalogDatasheetView';
import { JsonLd } from '@/components/seo/JsonLd';
import {
  findCatalogEntryByDatasheetSlugAsync,
  getRelatedDatasheetsByCatAsync,
} from '@/modules/datasheets/catalog-runtime';
import { getCategory25ForComponent } from '@/modules/engineering-lab/circuit-engine/component-categories-25';
import { resolveCatalogDatasheetLinks } from '@/modules/datasheets/catalog-datasheet-resolver';
import { DEFAULT_DATASHEETS } from '@/modules/datasheets/datasheet-service';
import { SITE_CONFIG } from '@/config/site';
import { buildDatasheetDetailJsonLd, getCanonicalBaseUrl } from '@/lib/seo';

export const revalidate = 2592000;
export const dynamicParams = true;

export function generateStaticParams() {
  return [
    { slug: ['ds-lm358'] },
    { slug: ['ds-ne555'] },
    { slug: ['ds-esp32_s3'] },
    { slug: ['ds-irfz44n'] },
    { slug: ['ds-lm7805'] },
  ];
}

interface PageProps {
  params: Promise<{ slug: string[] }>;
}

const resolveEntryBySlugKey = cache(async (slugKey: string) => {
  const slug = slugKey ? slugKey.split('\0') : [];
  const catalogMatch = await findCatalogEntryByDatasheetSlugAsync(slug);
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
});

function resolveEntryFromSlug(slug: string[]) {
  return resolveEntryBySlugKey(slug.join('\0'));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const resolved = await resolveEntryFromSlug(slug);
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
  const keyRatings = Object.entries(entry.datasheetRatings || {})
    .filter(
      ([k, v]) =>
        k !== 'id' &&
        k !== 'name' &&
        k !== 'datasheet_url' &&
        k !== 'simulation_model_available' &&
        v !== undefined &&
        v !== null &&
        v !== ''
    )
    .slice(0, 3)
    .map(([k, v]) => `${k.replace(/_/g, ' ')}: ${String(v)}`)
    .join(', ');
  const tempSuffix =
    entry.operatingTempMinC !== undefined && entry.operatingTempMaxC !== undefined
      ? ` Temp: ${entry.operatingTempMinC}°C to ${entry.operatingTempMaxC}°C.`
      : '';
  const ratingsSuffix = keyRatings ? ` Key specs: ${keyRatings}.` : '';
  const description = `${entry.description} Part: ${part} by ${manufacturer}. Package: ${footprint} (${mountInfo}${pinCount > 0 ? `, ${pinCount}-pin` : ''}).${ratingsSuffix}${tempSuffix} Category: ${familyType} > ${subType} > ${subSubType}.`;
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
  const resolved = await resolveEntryFromSlug(slug);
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

  const relatedComponents = await getRelatedDatasheetsByCatAsync(
    cat25.id,
    entry.familyType,
    canonicalPath
  );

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
