import type { Metadata } from 'next';
import { SITE_CONFIG } from '@/config/site';
import { buildPageSocialMetadata, getCanonicalBaseUrl } from '@/lib/seo';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { DatasheetsPortalClient } from '@/components/datasheets/DatasheetsPortalClient';
import { JsonLd } from '@/components/seo/JsonLd';
import { getCatalogDatasheetPage } from '@/modules/datasheets/catalog-index';

export const revalidate = 3600;

export const metadata: Metadata = buildPageSocialMetadata({
  title: 'Component Datasheet Finder | EI House India',
  description:
    'Search electronic components by part number, manufacturer or component name. Access technical datasheets, specifications and engineering documentation from trusted sources.',
  path: '/datasheets',
  image: '/images/og/datasheets.png',
  imageAlt: 'Component Datasheet Finder — EI House India',
});

export default function DatasheetsPage() {
  const baseUrl = getCanonicalBaseUrl();
  const initialCatalogData = getCatalogDatasheetPage({ page: 1, limit: 24 });
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: 'Component Datasheet Finder | EI House India',
    description:
      'Search electronic components by part number, manufacturer or component name. Access technical datasheets, specifications and engineering documentation from trusted sources.',
    url: `${baseUrl}/datasheets`,
    publisher: {
      '@type': 'Organization',
      name: SITE_CONFIG.name,
      url: baseUrl,
      logo: {
        '@type': 'ImageObject',
        url: `${baseUrl}/favicon-96x96.png`,
      },
    },
  };

  return (
    <>
      <JsonLd data={jsonLd} />
      <SiteHeader />
      <DatasheetsPortalClient initialCatalogData={initialCatalogData} />
      <SiteFooter />
    </>
  );
}
