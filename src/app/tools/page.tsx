import type { Metadata } from 'next';
import { buildCollectionPageJsonLd, buildPageSocialMetadata } from '@/lib/seo';
import { JsonLd } from '@/components/seo/JsonLd';
import { fetchToolsServer } from '@/modules/tools/tools-server';
import { ToolsCatalogClient } from '@/components/tools/ToolsCatalogClient';

export const revalidate = 86400;

export const metadata: Metadata = buildPageSocialMetadata({
  title: 'Online Engineering Calculators & Electronics Software Directory | EI House',
  description:
    'Free online Ohm\'s Law, PCB trace width, LED resistor, voltage divider, and RC filter calculators plus curated CAD, EDA, 3D printing, and embedded software tools.',
  path: '/tools',
  image: '/images/og/tools.png',
  imageAlt: 'Online Engineering Calculators & Software Directory — EI House',
  keywords: [
    'Engineering Calculators Online',
    'PCB Trace Width Calculator',
    'Ohms Law Calculator',
    'Voltage Divider Calculator',
    'Electronics Engineering Software Directory',
    'KiCad EDA Tools',
  ],
});

export default async function ToolsPage() {
  const tools = await fetchToolsServer();

  return (
    <>
      <JsonLd
        data={buildCollectionPageJsonLd({
          name: 'Online Engineering Calculators & Electronics Software Directory | EI House',
          description:
            'Free online electronics & PCB calculators plus curated CAD, EDA, 3D printing, and embedded engineering software directory.',
          path: '/tools',
          breadcrumbName: 'Engineering Tools',
          items: tools.slice(0, 24).map((t) => ({
            name: t.name,
            url: `/tools#${t.id}`,
          })),
        })}
      />
      <ToolsCatalogClient initialTools={tools} />
    </>
  );
}
