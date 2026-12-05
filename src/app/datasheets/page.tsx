import type { Metadata } from 'next';
import { SITE_CONFIG } from '@/config/site';
import { buildPageSocialMetadata } from '@/lib/seo';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { DatasheetsPortalClient } from '@/components/datasheets/DatasheetsPortalClient';
import { JsonLd } from '@/components/seo/JsonLd';

export const metadata: Metadata = buildPageSocialMetadata({
  title: 'Component Datasheet Finder | EI House India',
  description:
    'Search electronic components by part number, manufacturer or component name. Access technical datasheets, specifications and engineering documentation from trusted sources.',
  path: '/datasheets',
  image: '/images/og/datasheets.png',
  imageAlt: 'Component Datasheet Finder — EI House India',
});

export default function DatasheetsPage() {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: 'Component Datasheet Finder | EI House India',
    description:
      'Search electronic components by part number, manufacturer or component name. Access technical datasheets, specifications and engineering documentation from trusted sources.',
    url: `${SITE_CONFIG.url}/datasheets`,
    publisher: {
      '@type': 'Organization',
      name: SITE_CONFIG.name,
      url: SITE_CONFIG.url,
      logo: {
        '@type': 'ImageObject',
        url: `${SITE_CONFIG.url}/favicon-96x96.png`,
      },
    },
  };

  return (
    <>
      <JsonLd data={jsonLd} />
      <SiteHeader />
      <DatasheetsPortalClient />
      <SiteFooter />
    </>
  );
}
