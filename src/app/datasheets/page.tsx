import type { Metadata } from 'next';
import { buildDatasheetCatalogJsonLd, buildPageSocialMetadata } from '@/lib/seo';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { DatasheetsPortalClient } from '@/components/datasheets/DatasheetsPortalClient';
import { JsonLd } from '@/components/seo/JsonLd';
import { getCatalogDatasheetPageAsync } from '@/modules/datasheets/catalog-runtime';

export const dynamic = 'force-dynamic';

function buildDatasheetListingPath(options: { page: number; category: string }): string {
  const params = new URLSearchParams();
  if (options.category && options.category !== 'all') {
    params.set('category', options.category);
  }
  if (options.page > 1) {
    params.set('page', String(options.page));
  }
  const qs = params.toString();
  return qs ? `/datasheets?${qs}` : '/datasheets';
}

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; category?: string; q?: string }>;
}): Promise<Metadata> {
  const sp = await searchParams;
  const rawPage = Number.parseInt(sp?.page || '1', 10);
  const page = Number.isFinite(rawPage) && rawPage > 1 ? rawPage : 1;
  const category = typeof sp?.category === 'string' && sp.category.trim() ? sp.category.trim() : 'all';
  const q = typeof sp?.q === 'string' ? sp.q.trim() : '';

  const canonicalPath = q
    ? '/datasheets'
    : buildDatasheetListingPath({ page, category });

  const suffixParts: string[] = [];
  if (category !== 'all') suffixParts.push(category.replace(/_/g, ' '));
  if (page > 1) suffixParts.push(`Page ${page}`);
  const titleSuffix = suffixParts.length > 0 ? ` (${suffixParts.join(' · ')})` : '';

  let dynamicDescription =
    'Search 8,880+ electronic component datasheets worldwide by part number, manufacturer, or taxonomy. Access instant IC pinouts, MOSFET ratings, microcontroller specs, and verified technical sheets.';
  if (!q && (page > 1 || category !== 'all')) {
    const pagePreview = await getCatalogDatasheetPageAsync({
      page,
      cat25: category,
      limit: 24,
    });
    const sampleParts = pagePreview.items
      .slice(0, 4)
      .map((item) => item.partNumber)
      .filter(Boolean)
      .join(', ');
    const scopeLabel =
      category !== 'all' ? `${category.replace(/_/g, ' ')} datasheets` : 'electronic component datasheets';
    if (sampleParts) {
      dynamicDescription = `Browse ${pagePreview.filteredTotal.toLocaleString('en-US')} ${scopeLabel} (Page ${page} of ${pagePreview.totalPages}) featuring ${sampleParts} with pinouts, package dimensions, and verified specs on EI House.`;
    }
  }

  return buildPageSocialMetadata({
    title: `8,880+ Electronic Component Datasheets, Pinouts & Specs${titleSuffix} | EI House`,
    description: dynamicDescription,
    path: canonicalPath,
    image: '/images/og/datasheets.png',
    imageAlt: '8,880+ Electronic Component Datasheets, Pinouts & Specs — EI House',
    robots: q
      ? { index: false, follow: true }
      : {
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
    keywords: [
      'Electronic Component Datasheet Finder',
      'IC Pinout Search',
      'Part Number Cross Reference',
      'Microcontroller Datasheets',
      'MOSFET & Op-Amp Specs',
      'Passive Component Parameters',
      'STM32 ESP32 NE555 LM358 Datasheet',
    ],
  });
}

export default async function DatasheetsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; category?: string; q?: string }>;
}) {
  const sp = await searchParams;
  const rawPage = Number.parseInt(sp?.page || '1', 10);
  const requestedPage = Number.isFinite(rawPage) && rawPage > 0 ? rawPage : 1;
  const requestedCategory =
    typeof sp?.category === 'string' && sp.category.trim() ? sp.category.trim() : 'all';
  const requestedQuery = typeof sp?.q === 'string' ? sp.q.trim() : '';

  const initialCatalogData = await getCatalogDatasheetPageAsync({
    page: requestedPage,
    cat25: requestedCategory,
    q: requestedQuery,
    limit: 24,
  });
  const jsonLd = buildDatasheetCatalogJsonLd({
    totalComponents: initialCatalogData.total,
    categoryCount: initialCatalogData.categories.length,
  });

  return (
    <>
      <JsonLd data={jsonLd} />
      <SiteHeader />
      <DatasheetsPortalClient
        initialCatalogData={initialCatalogData}
        initialCategory={requestedCategory}
        initialQuery={requestedQuery}
      />
      <SiteFooter />
    </>
  );
}
