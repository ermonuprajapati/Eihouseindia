import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { CatalogDatasheetView } from '@/components/datasheets/CatalogDatasheetView';
import { JsonLd } from '@/components/seo/JsonLd';
import { findCatalogEntryByDatasheetSlug } from '@/modules/engineering-lab/circuit-engine/component-catalog';
import { DEFAULT_DATASHEETS } from '@/modules/datasheets/datasheet-service';
import { SITE_CONFIG } from '@/config/site';
import { buildWebPageJsonLd, getCanonicalBaseUrl } from '@/lib/seo';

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
      title: 'Datasheet Not Found | EI House India',
      robots: { index: false, follow: false },
    };
  }
  const part = entry.manufacturerPartNumber || entry.partNumber || entry.name;
  const title = `${part} Datasheet & Pinout (${entry.manufacturer || 'EI House'}) | EI House India`;
  const description = `${entry.description} Package: ${entry.footprint}. Taxonomy: ${entry.familyType} > ${entry.subType} > ${entry.subSubType}.`;
  const canonical = `${getCanonicalBaseUrl()}/datasheets/${slug.join('/')}`;
  return {
    title,
    description,
    robots: {
      index: true,
      follow: true,
    },
    alternates: {
      canonical,
    },
    openGraph: {
      type: 'website',
      url: canonical,
      siteName: SITE_CONFIG.name,
      title,
      description,
      images: [
        {
          url: '/images/og/datasheets.png',
          width: 1200,
          height: 630,
          alt: `${part} Datasheet & Pinout`,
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
  const jsonLd = buildWebPageJsonLd({
    name: `${part} Datasheet & Pinout (${entry.manufacturer || 'EI House'}) | EI House India`,
    description: `${entry.description} Package: ${entry.footprint}. Taxonomy: ${entry.familyType} > ${entry.subType} > ${entry.subSubType}.`,
    path: `/datasheets/${slug.join('/')}`,
    breadcrumbName: `${part} Datasheet`,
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
