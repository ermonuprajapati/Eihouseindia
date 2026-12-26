import type { Metadata } from 'next';
import { buildCollectionPageJsonLd, buildPageSocialMetadata } from '@/lib/seo';
import { JsonLd } from '@/components/seo/JsonLd';
import { fetchLibraryItemsServer } from '@/modules/library/library-server';
import { LibraryCatalogClient } from '@/components/library/LibraryCatalogClient';

export const revalidate = 86400;

export const metadata: Metadata = buildPageSocialMetadata({
  title: 'Engineering Library — Pinouts, CAD STEP Files & Standards | EI House',
  description:
    'Open engineering library featuring MCU pinout diagrams, firmware drivers, 3D CAD STEP files, mechanical fastener standards, and electronics design reference sheets.',
  path: '/library',
  image: '/images/og/library.png',
  imageAlt: 'Engineering Library — Pinouts, CAD STEP Files & Standards — EI House',
  keywords: [
    'Engineering Reference Library',
    'MCU Pinout Diagrams',
    '3D CAD STEP Models',
    'Electronics Standards & Cheat Sheets',
    'USB Firmware Drivers',
  ],
});

export default async function LibraryPage() {
  const items = await fetchLibraryItemsServer();

  return (
    <>
      <JsonLd
        data={buildCollectionPageJsonLd({
          name: 'Engineering Library — Pinouts, CAD STEP Files & Standards | EI House',
          description:
            'Open engineering library featuring MCU pinout diagrams, firmware drivers, 3D CAD STEP files, mechanical fastener standards, and reference sheets.',
          path: '/library',
          breadcrumbName: 'Engineering Library',
        })}
      />
      <LibraryCatalogClient initialItems={items} />
    </>
  );
}
