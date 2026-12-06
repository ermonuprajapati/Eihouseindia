import type { Metadata } from 'next';
import { buildPageSocialMetadata, buildWebPageJsonLd } from '@/lib/seo';
import { JsonLd } from '@/components/seo/JsonLd';
import { fetchLibraryItems } from '@/modules/library/library-service';
import { LibraryCatalogClient } from '@/components/library/LibraryCatalogClient';

export const revalidate = 60;

export const metadata: Metadata = buildPageSocialMetadata({
  title: 'Engineering Library & Standards Hub — EI House India',
  description:
    'Curated engineering datasheets, pinout diagrams, firmware drivers, 3D CAD STEP files, mechanical fastener standards, and cheat sheets.',
  path: '/library',
  image: '/images/og/library.png',
  imageAlt: 'Engineering Library & Standards Hub — EI House India',
});

export default async function LibraryPage() {
  const items = await fetchLibraryItems();

  return (
    <>
      <JsonLd
        data={buildWebPageJsonLd({
          name: 'Engineering Library & Standards Hub — EI House India',
          description:
            'Curated engineering datasheets, pinout diagrams, firmware drivers, 3D CAD STEP files, mechanical fastener standards, and cheat sheets.',
          path: '/library',
          breadcrumbName: 'Engineering Library',
        })}
      />
      <LibraryCatalogClient initialItems={items} />
    </>
  );
}
