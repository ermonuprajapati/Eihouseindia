import type { Metadata } from 'next';
import { buildPageSocialMetadata, buildWebPageJsonLd } from '@/lib/seo';
import { JsonLd } from '@/components/seo/JsonLd';
import { fetchTools } from '@/modules/tools/tool-service';
import { ToolsCatalogClient } from '@/components/tools/ToolsCatalogClient';

export const revalidate = 60;

export const metadata: Metadata = buildPageSocialMetadata({
  title: 'Engineering Software & Tools Directory — EI House India',
  description:
    'Directory of recommended engineering software and tools across Electronics, Mechanical CAD, 3D Printing, Programming, IT Networking, Simulation, and Interactive Calculators.',
  path: '/tools',
  image: '/images/og/tools.png',
  imageAlt: 'Engineering Software & Tools Directory — EI House India',
});

export default async function ToolsPage() {
  const tools = await fetchTools();

  return (
    <>
      <JsonLd
        data={buildWebPageJsonLd({
          name: 'Engineering Software & Tools Directory — EI House India',
          description:
            'Directory of recommended engineering software and tools across Electronics, Mechanical CAD, 3D Printing, Programming, IT Networking, Simulation, and Interactive Calculators.',
          path: '/tools',
          breadcrumbName: 'Engineering Tools',
        })}
      />
      <ToolsCatalogClient initialTools={tools} />
    </>
  );
}
