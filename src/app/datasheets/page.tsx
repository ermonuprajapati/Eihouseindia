import type { Metadata } from 'next';
import { buildDatasheetCatalogJsonLd, buildPageSocialMetadata } from '@/lib/seo';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { DatasheetsPortalClient } from '@/components/datasheets/DatasheetsPortalClient';
import { JsonLd } from '@/components/seo/JsonLd';
import { getCatalogDatasheetPage } from '@/modules/datasheets/catalog-index';

export const revalidate = 3600;

export const metadata: Metadata = buildPageSocialMetadata({
  title: '8,880+ Electronic Component Datasheets, Pinouts & Specs | EI House',
  description:
    'Search 8,880+ electronic component datasheets worldwide by part number, manufacturer, or taxonomy. Access instant IC pinouts, MOSFET ratings, microcontroller specs, and verified technical sheets.',
  path: '/datasheets',
  image: '/images/og/datasheets.png',
  imageAlt: '8,880+ Electronic Component Datasheets, Pinouts & Specs — EI House',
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

export default function DatasheetsPage() {
  const initialCatalogData = getCatalogDatasheetPage({ page: 1, limit: 24 });
  const jsonLd = buildDatasheetCatalogJsonLd({
    totalComponents: initialCatalogData.total,
    categoryCount: initialCatalogData.categories.length,
  });

  return (
    <>
      <JsonLd data={jsonLd} />
      <SiteHeader />
      <DatasheetsPortalClient initialCatalogData={initialCatalogData} />
      <SiteFooter />
    </>
  );
}
