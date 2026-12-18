import type { Metadata } from 'next';
import { SITE_CONFIG } from '@/config/site';
import { buildPageSocialMetadata, getCanonicalBaseUrl } from '@/lib/seo';
import { JsonLd } from '@/components/seo/JsonLd';
import { EngineeringLabClientWrapper } from '@/components/engineering-lab/EngineeringLabClientWrapper';

const LAB_KEYWORDS = [
  'Online Virtual Electronics Lab',
  'Free Circuit & 3D Breadboard Simulator',
  'EI HOUSE Engineering Lab',
  'EI House Engineering Lab',
  'EIHOUSE Engineering Lab',
  'EI House Virtual Lab',
  'EI HOUSE Circuit Simulator',
  'EI HOUSE EDA',
  'Universal Engineering Lab',
  'Circuit Simulator Online',
  'Web EDA',
  'Online PCB Simulator',
  'PCB Design 3D',
  'Arduino Web Simulator',
  'SPICE Simulation Web',
  'Electronics Laboratory Online',
  'Monu Prajapati',
  'EIHOUSE INDIA',
  'Engineering Innovation House',
];

const LAB_TAB_META: Record<string, { title: string; ogTitle: string; description: string; image: string; alt: string }> = {
  '3d-studio': {
    title: '3D Virtual Breadboard & Circuit Studio — EI HOUSE Engineering Lab',
    ogTitle: `3D Virtual Breadboard & Circuit Studio | ${SITE_CONFIG.name}`,
    description:
      'Interactive 3D breadboard, Arduino & ESP32 wiring, real-time voltage probes, and hardware studio inside EI HOUSE Engineering Lab.',
    image: '/images/og/engineering-lab-3d-studio.png',
    alt: 'EI HOUSE Engineering Lab — 3D Virtual Breadboard & Circuit Studio',
  },
  schematic: {
    title: 'Schematic Capture & SPICE Simulator — EI HOUSE Engineering Lab',
    ogTitle: `Schematic Capture & SPICE Simulator | ${SITE_CONFIG.name}`,
    description:
      'Draft IEEE/IEC circuit schematics, synchronize netlists, and run real-time MNA SPICE waveform simulation in EI HOUSE Engineering Lab.',
    image: '/images/og/engineering-lab-schematic.png',
    alt: 'EI HOUSE Engineering Lab — Schematic Capture & SPICE Simulator',
  },
  pcb: {
    title: '2D/3D PCB Layout, DRC & Gerber Export — EI HOUSE Engineering Lab',
    ogTitle: `2D/3D PCB Layout, DRC & Gerber Export | ${SITE_CONFIG.name}`,
    description:
      'Route multi-layer PCBs with real-time Design Rule Checking (DRC), 3D board visualization, and RS-274X Gerber manufacturing export.',
    image: '/images/og/engineering-lab-pcb.png',
    alt: 'EI HOUSE Engineering Lab — 2D/3D PCB Layout & Gerber Export',
  },
};

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}): Promise<Metadata> {
  const sp = await searchParams;
  const rawTab = (sp?.tab || '').toLowerCase().trim();
  const normalizedTab =
    rawTab === '3d-studio' || rawTab === '3d'
      ? '3d-studio'
      : rawTab === 'schematic'
      ? 'schematic'
      : rawTab === 'pcb' || rawTab === 'pcb-2d' || rawTab === 'pcb-3d'
      ? 'pcb'
      : '';

  const tabMeta = normalizedTab ? LAB_TAB_META[normalizedTab] : undefined;
  if (tabMeta) {
    const canonicalLabUrl = `${getCanonicalBaseUrl()}/engineering-lab`;
    const meta = buildPageSocialMetadata({
      title: tabMeta.title,
      ogTitle: tabMeta.ogTitle,
      description: tabMeta.description,
      path: `/engineering-lab?tab=${normalizedTab}`,
      image: tabMeta.image,
      imageAlt: tabMeta.alt,
      keywords: LAB_KEYWORDS,
    });
    return {
      ...meta,
      alternates: {
        canonical: canonicalLabUrl,
        languages: {
          en: canonicalLabUrl,
          'x-default': canonicalLabUrl,
        },
      },
    };
  }

  return buildPageSocialMetadata({
    title: 'Online Virtual Electronics Lab — Free Circuit & 3D Breadboard Simulator | EI House',
    ogTitle: `Online Virtual Electronics Lab — Free Circuit & 3D Breadboard Simulator | ${SITE_CONFIG.name}`,
    description:
      'Free browser-based Online Virtual Electronics Lab by Engineering Innovation House (EI House). Simulate SPICE analog & digital circuits in real-time, wire interactive 3D breadboards, design 2D/3D PCBs with DRC & Gerber export, and debug embedded MCUs online.',
    path: '/engineering-lab',
    image: '/images/og/engineering-lab.png',
    imageAlt: 'Online Virtual Electronics Lab — Free Circuit & 3D Breadboard Simulator',
    keywords: LAB_KEYWORDS,
  });
}

export default function EngineeringLabPage() {
  const baseUrl = getCanonicalBaseUrl();
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebApplication',
        '@id': `${baseUrl}/engineering-lab#app`,
        name: 'EI HOUSE Engineering Lab',
        alternateName: [
          'EI House Engineering Lab',
          'EIHOUSE Engineering Lab',
          'EI House Virtual Lab',
          'Universal Engineering Lab',
        ],
        url: `${baseUrl}/engineering-lab`,
        applicationCategory: 'DesignApplication, EducationalApplication',
        operatingSystem: 'All modern web browsers',
        description:
          'EI HOUSE Engineering Lab is a free online virtual electronics lab for real-time SPICE circuit simulation, 3D breadboard prototyping, 2D/3D PCB design, and embedded firmware programming developed by Engineering Innovation House.',
        offers: {
          '@type': 'Offer',
          price: '0',
          priceCurrency: 'USD',
        },
        provider: {
          '@type': 'Organization',
          name: SITE_CONFIG.name,
          url: baseUrl,
          logo: `${baseUrl}/icon.png`,
        },
        author: {
          '@type': 'Person',
          name: 'Monu Prajapati',
          jobTitle: 'Founder',
          url: baseUrl,
        },
        featureList: [
          'Real-time SPICE circuit simulation (analog & digital)',
          'Genuine 3D breadboard virtual prototyping',
          'Interactive 2D PCB layout routing with Design Rule Checking (DRC)',
          'Photorealistic 3D PCB visualization',
          'Industry-standard RS-274X Gerber file export',
          'Embedded MCU firmware co-simulation (C/C++ Arduino)',
        ],
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Home',
            item: baseUrl,
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: 'EI HOUSE Engineering Lab',
            item: `${baseUrl}/engineering-lab`,
          },
        ],
      },
      {
        '@type': 'FAQPage',
        mainEntity: [
          {
            '@type': 'Question',
            name: 'What is EI HOUSE Engineering Lab?',
            acceptedAnswer: {
              '@type': 'Answer',
              text: 'EI HOUSE Engineering Lab is a free online virtual electronics laboratory by Engineering Innovation House. It offers real-time SPICE circuit simulation, 3D breadboard prototyping, 2D/3D PCB design, Gerber export, and embedded microcontroller programming.',
            },
          },
          {
            '@type': 'Question',
            name: 'Is EI HOUSE Engineering Lab free to use?',
            acceptedAnswer: {
              '@type': 'Answer',
              text: 'Yes, EI HOUSE Engineering Lab is 100% free with no software installation required. It runs directly inside modern web browsers like Google Chrome, Mozilla Firefox, Microsoft Edge, and Safari.',
            },
          },
          {
            '@type': 'Question',
            name: 'Can I design and export PCBs in EI HOUSE Engineering Lab?',
            acceptedAnswer: {
              '@type': 'Answer',
              text: 'Yes, the lab includes an interactive 2D PCB layout routing suite with multi-layer trace routing, DRC validation, 3D board rendering, and standard RS-274X Gerber file export for manufacturing.',
            },
          },
        ],
      },
    ],
  };

  return (
    <>
      <JsonLd data={jsonLd} />

      {/* Semantic Content for Search Engines & Accessibility */}
      <section className="sr-only">
        <h1>EI HOUSE Engineering Lab — Online Electronics EDA, 2D/3D Circuit Simulation &amp; PCB Design</h1>
        <p>
          Welcome to the official EI HOUSE Engineering Lab by EI HOUSE INDIA. A comprehensive browser-based computer-aided engineering suite featuring real-time Modified Nodal Analysis (MNA) SPICE circuit simulation, genuine 3D breadboard virtual prototyping, interactive 2D PCB layout routing with Design Rule Checking (DRC), photorealistic 3D board rendering, RS-274X Gerber manufacturing export, and embedded MCU firmware co-simulation.
        </p>
        <h2>Key Capabilities of EI HOUSE Engineering Lab</h2>
        <ul>
          <li>Real-time SPICE circuit simulation with virtual oscilloscopes, multimeters, and function generators.</li>
          <li>Genuine 3D breadboard and interactive component wiring for electronics learning.</li>
          <li>Full-featured 2D PCB editor with multi-layer routing, vias, netlists, and DRC validation.</li>
          <li>3D photorealistic board visualization and standard Gerber production file export.</li>
          <li>Online microcontroller firmware IDE with live embedded code execution and serial terminal.</li>
        </ul>
        <h2>About EI HOUSE INDIA</h2>
        <p>
          Founded by Monu Prajapati, EI HOUSE INDIA is dedicated to advancing electronics engineering, hardware innovation, and open-access engineering tools across India and worldwide.
        </p>
      </section>

      {/* Interactive Client Laboratory Workspace */}
      <EngineeringLabClientWrapper />
    </>
  );
}
