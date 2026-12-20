import type { Metadata } from 'next';
import Link from 'next/link';
import {
  Cpu,
  BookOpen,
  ArrowRight,
  ChevronRight,
  Layers,
  Database,
  Sparkles,
} from 'lucide-react';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { HeroBlueprintGrid } from '@/components/animations/HeroBlueprintGrid';
import { JsonLd } from '@/components/seo/JsonLd';
import {
  ComponentDirectoryGrid,
  type ComponentCategoryEntry,
} from '@/components/directory/ComponentDirectoryGrid';
import { SITE_CONFIG } from '@/config/site';
import { buildBreadcrumbJsonLd, buildPageSocialMetadata, getCanonicalBaseUrl } from '@/lib/seo';

const PAGE_TITLE = 'Electronics Component Directory — 17 Engineering Categories | EI House';
const PAGE_DESCRIPTION =
  'Explore the structured Electronics Component Intelligence Directory from Engineering Innovation House (eihouseindia.in), organizing 8,880+ parametric components across 17 engineering categories—from resistors and MOSFETs to microcontrollers, sensors, and industrial switchgear.';

export const metadata: Metadata = buildPageSocialMetadata({
  title: PAGE_TITLE,
  description: PAGE_DESCRIPTION,
  path: '/components',
  image: '/images/og/components.png',
  imageAlt: PAGE_TITLE,
  keywords: [
    'Electronics Component Directory',
    'Parametric Component Taxonomy',
    '8880 Electronics Datasheets',
    'MOSFET SiC GaN Specifications',
    'Microcontroller Sensor Directory India',
  ],
});

const COMPONENT_CATEGORIES: readonly ComponentCategoryEntry[] = [
  {
    index: '01',
    id: 'resistors',
    name: 'Resistors',
    slugPill: '/resistors',
    domain: 'Passives & Magnetics',
    iconKey: 'resistors',
    description:
      'Thick-film, thin-film, metal-foil, current-sense, and high-voltage precision resistors.',
    specs: ['Resistance', 'Tolerance', 'Power Rating', 'TCR', 'Package'],
    keywords: 'ohm shunt kelvin axial smd 0603 0805',
  },
  {
    index: '02',
    id: 'capacitors',
    name: 'Capacitors',
    slugPill: '/capacitors',
    domain: 'Passives & Magnetics',
    iconKey: 'capacitors',
    description:
      'MLCC ceramic, aluminum electrolytic, tantalum, film, and supercapacitors.',
    specs: ['Capacitance', 'Rated Voltage', 'Dielectric', 'ESR', 'Package'],
    keywords: 'x7r c0g np0 ripple decoupling bulk energy',
  },
  {
    index: '03',
    id: 'diodes',
    name: 'Diodes',
    slugPill: '/diodes',
    domain: 'Semiconductors',
    iconKey: 'diodes',
    description:
      'Schottky, Zener, TVS protection, fast-recovery, and SiC rectifier diodes.',
    specs: ['Reverse Voltage', 'Forward Current', 'Vf', 'Recovery Time', 'Package'],
    keywords: 'rectifier bridge esd clamping trr',
  },
  {
    index: '04',
    id: 'transistors',
    name: 'Transistors',
    slugPill: '/transistors',
    domain: 'Semiconductors',
    iconKey: 'transistors',
    description:
      'Small-signal and power BJTs, Darlington arrays, and RF bipolar transistors.',
    specs: ['Polarity', 'VCEO', 'IC Max', 'hFE', 'Package'],
    keywords: 'npn pnp bjt amplifier switching gain',
  },
  {
    index: '05',
    id: 'mosfets',
    name: 'MOSFETs',
    slugPill: '/mosfets',
    domain: 'Semiconductors',
    iconKey: 'mosfets',
    description:
      'Logic-level, trench power, SiC, and GaN enhancement-mode field-effect devices.',
    specs: ['VDS', 'RDS(on)', 'Continuous ID', 'Gate Charge (Qg)', 'Package'],
    keywords: 'n-channel p-channel inverter synchronous buck',
  },
  {
    index: '06',
    id: 'integrated-circuits',
    name: 'Integrated Circuits',
    slugPill: '/integrated-circuits',
    domain: 'Semiconductors',
    iconKey: 'ics',
    description:
      'Op-amps, voltage regulators, ADC/DAC converters, logic gates, and power-management ICs.',
    specs: ['Function', 'Supply Voltage', 'Channels', 'Interface', 'Package'],
    keywords: 'ldo buck boost comparator spi i2c pmic',
  },
  {
    index: '07',
    id: 'microcontrollers',
    name: 'Microcontrollers',
    slugPill: '/microcontrollers',
    domain: 'Embedded & Sensing',
    iconKey: 'mcus',
    description:
      'ARM Cortex-M, RISC-V, AVR, PIC, and wireless SoC microcontroller families.',
    specs: ['Architecture', 'Clock Max', 'Flash / SRAM', 'Peripherals', 'Package'],
    keywords: 'esp32 stm32 rp2040 ble wifi uart pwm',
  },
  {
    index: '08',
    id: 'sensors',
    name: 'Sensors',
    slugPill: '/sensors',
    domain: 'Embedded & Sensing',
    iconKey: 'sensors',
    description:
      'MEMS IMUs, environmental, optical, Hall-effect, current, and LiDAR modules.',
    specs: ['Measurand', 'Output Interface', 'Supply Voltage', 'Accuracy', 'Package'],
    keywords: 'temperature humidity pressure accelerometer gyro tof',
  },
  {
    index: '09',
    id: 'connectors',
    name: 'Connectors',
    slugPill: '/connectors',
    domain: 'Embedded & Sensing',
    iconKey: 'connectors',
    description:
      'Board-to-board, FFC/FPC, RF coaxial, industrial terminal blocks, and USB-C receptacles.',
    specs: ['Pitch', 'Contacts', 'Current Rating', 'Mounting', 'Orientation'],
    keywords: 'jst header sma bnc screw terminal usb-c',
  },
  {
    index: '10',
    id: 'development-boards',
    name: 'Development Boards',
    slugPill: '/development-boards',
    domain: 'Embedded & Sensing',
    iconKey: 'dev-boards',
    description:
      'Evaluation kits, FPGA carrier boards, embedded Linux SBCs, and reference designs.',
    specs: ['Target Silicon', 'Interfaces', 'Power Input', 'Debug Probe', 'Form Factor'],
    keywords: 'arduino raspberry pi evk jtag swd fpga',
  },
  {
    index: '11',
    id: 'inductors-transformers',
    name: 'Inductors & Transformers',
    slugPill: '/inductors-transformers',
    domain: 'Passives & Magnetics',
    iconKey: 'inductors',
    description:
      'Power chokes, SMD ferrite beads, coupled coils, EI laminated, toroidal, and SMPS transformers.',
    specs: ['Inductance / Ratio', 'Rated Current', 'DCR / Power VA', 'Core / Winding', 'Package'],
    keywords: 'ferrite saturation isat common mode flyback',
  },
  {
    index: '12',
    id: 'thyristors-power-semis',
    name: 'Thyristors & Power Semiconductors',
    slugPill: '/thyristors-power-semis',
    domain: 'Semiconductors',
    iconKey: 'thyristors',
    description:
      'SCRs, TRIACs, DIACs, GTOs, IGCTs, and high-power press-pack phase-control modules.',
    specs: ['VDRM / VRRM', 'IT(RMS)', 'Gate Trigger IGT', 'dv/dt', 'Package'],
    keywords: 'ac dimmer phase control snubberless igbt module',
  },
  {
    index: '13',
    id: 'optoelectronics-displays',
    name: 'Optoelectronics & Displays',
    slugPill: '/optoelectronics-displays',
    domain: 'Semiconductors',
    iconKey: 'opto',
    description:
      'Indicator LEDs, laser diodes, optocouplers, SSRs, LCD/OLED/TFT displays, and fiber optics.',
    specs: ['Vf / Wavelength', 'CTR / Isolation', 'Resolution / Interface', 'Luminous Intensity', 'Package'],
    keywords: 'phototransistor galvanic isolation tft oled spi',
  },
  {
    index: '14',
    id: 'switches-relays-electromechanical',
    name: 'Switches, Relays & Electromechanical',
    slugPill: '/switches-relays-electromechanical',
    domain: 'Power & Industrial',
    iconKey: 'switches',
    description:
      'Tactile, toggle, rotary, DIP, limit switches, EMR/SSR relays, solenoids, and acoustic actuators.',
    specs: ['Contact Form', 'Contact Rating', 'Coil / Actuation', 'Dielectric Strength', 'Mounting'],
    keywords: 'spdt dpdt buzzer piezo actuator coil',
  },
  {
    index: '15',
    id: 'batteries-power-sources',
    name: 'Batteries & Power Sources',
    slugPill: '/batteries-power-sources',
    domain: 'Power & Industrial',
    iconKey: 'batteries',
    description:
      'Primary/Li-ion cells, supercapacitors, solar PV panels, DC-DC modules, and bench supplies.',
    specs: ['Nominal Voltage', 'Capacity / Power', 'Max Discharge', 'Chemistry / Topology', 'Form Factor'],
    keywords: '18650 lifepo4 lipo bms mppt smps',
  },
  {
    index: '16',
    id: 'protection-switchgear',
    name: 'Protection Devices & Switchgear',
    slugPill: '/protection-switchgear',
    domain: 'Power & Industrial',
    iconKey: 'protection',
    description:
      'Fuses, PPTCs, TVS/MOVs, MCB/MCCB/RCCB breakers, contactors, VFDs, and safety relays.',
    specs: ['Trip / Clamping Rating', 'Interrupt Capacity', 'Poles / Coil V', 'Standard', 'Mounting'],
    keywords: 'din rail surge arrester overload vfd contactor',
  },
  {
    index: '17',
    id: 'instruments-electric-motors',
    name: 'Measuring Instruments & Electric Motors',
    slugPill: '/instruments-electric-motors',
    domain: 'Power & Industrial',
    iconKey: 'motors',
    description:
      'DMMs, oscilloscopes, power analyzers, BLDC, stepper, servo, and 3-phase industrial AC motors.',
    specs: ['Range / Torque', 'Accuracy / RPM', 'Voltage / Phase', 'Interface / Feedback', 'Frame'],
    keywords: 'encoder nema17 induction motor oscilloscope multimeter',
  },
];

const TELEMETRY_STATS = [
  { value: '17', label: 'Engineering Categories' },
  { value: '8,880+', label: 'Parametric Entries' },
  { value: '2D / 3D', label: 'Virtual Lab Ready' },
  { value: 'Unified', label: 'Technical Taxonomy' },
] as const;

export default function ComponentsDirectoryPage() {
  const baseUrl = getCanonicalBaseUrl();
  const pageUrl = `${baseUrl}/components`;

  const directoryJsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        '@id': `${pageUrl}#webpage`,
        url: pageUrl,
        name: PAGE_TITLE,
        description: PAGE_DESCRIPTION,
        inLanguage: 'en',
        isPartOf: {
          '@type': 'WebSite',
          url: baseUrl,
          name: SITE_CONFIG.name,
        },
        publisher: {
          '@type': 'Organization',
          name: SITE_CONFIG.name,
          url: baseUrl,
        },
        mainEntity: {
          '@id': `${pageUrl}#itemlist`,
        },
      },
      buildBreadcrumbJsonLd([
        { name: 'Home', url: baseUrl },
        { name: 'Component Directory', url: pageUrl },
      ]),
      {
        '@type': 'ItemList',
        '@id': `${pageUrl}#itemlist`,
        name: 'EI House 17-Category Electronics Component Taxonomy',
        numberOfItems: COMPONENT_CATEGORIES.length,
        itemListElement: COMPONENT_CATEGORIES.map((cat, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          name: `${cat.index}. ${cat.name}`,
          description: cat.description,
          url: `${pageUrl}#${cat.id}`,
        })),
      },
    ],
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFBFD]">
      <JsonLd data={directoryJsonLd} />
      <SiteHeader />

      <main className="flex-1">
        {/* Dark Obsidian Hero Band (Zero Heavy Images) */}
        <section className="relative overflow-hidden border-b border-white/10 bg-[#05080F] text-white py-10 sm:py-14">
          <HeroBlueprintGrid variant="dark" className="opacity-45" />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_80%_20%,rgba(29,78,216,0.18),transparent_52%)]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-[#F59E0B]/45 to-transparent"
          />

          <div className="relative z-10 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 space-y-8">
            <div className="max-w-3xl space-y-4">
              {/* Breadcrumb */}
              <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-slate-400">
                <Link href="/" className="hover:text-white transition-colors">
                  Home
                </Link>
                <ChevronRight className="h-3.5 w-3.5 text-slate-500" />
                <span className="text-slate-200 font-medium">Component Directory</span>
              </nav>

              <div className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/15 px-3.5 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-amber-300">
                <Layers className="h-3.5 w-3.5 text-[#F59E0B]" />
                <span>ARCHITECTURE BLUEPRINT &middot; 17 CATEGORIES</span>
              </div>

              <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-white tracking-[-0.025em]">
                Electronics Component Intelligence Directory
              </h1>

              <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-2xl">
                A unified 17-category parametric taxonomy linking 8,880+ electronic component specifications directly
                to datasheets, engineering articles, and the EI House Virtual Engineering Lab.
              </p>
            </div>

            {/* 4-Stat Telemetry Strip */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
              {TELEMETRY_STATS.map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-xl border border-white/10 bg-white/[0.04] backdrop-blur-xs p-4 space-y-1"
                >
                  <p className="font-mono text-xl sm:text-2xl font-bold text-white">{stat.value}</p>
                  <p className="text-xs text-slate-300">{stat.label}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Directory Body */}
        <section className="mx-auto w-full max-w-7xl px-4 py-10 sm:py-12 sm:px-6 lg:px-8 space-y-10">
          <ComponentDirectoryGrid categories={COMPONENT_CATEGORIES} />

          {/* Dual Flagship CTA Band */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 pt-2">
            {/* Primary CTA Card */}
            <div className="rounded-2xl border border-slate-800 bg-[#05080F] text-white p-6 sm:p-8 flex flex-col justify-between gap-5 shadow-sm">
              <div className="space-y-2.5">
                <div className="inline-flex items-center gap-1.5 rounded-full bg-white/10 border border-white/15 px-3 py-1 font-mono text-[11px] font-semibold text-amber-300">
                  <Sparkles className="h-3.5 w-3.5 text-[#F59E0B]" />
                  <span>Interactive 17-Category Virtual Lab EDA</span>
                </div>
                <h2 className="font-display text-xl sm:text-2xl font-bold text-white">
                  Wire &amp; Simulate Components in 2D / 3D
                </h2>
                <p className="text-sm text-slate-300 leading-relaxed">
                  Explore, wire, and simulate 8,880+ parametric components in our 2D Schematic &amp; 3D Breadboard
                  Studio.
                </p>
              </div>
              <div>
                <Link
                  href="/engineering-lab"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#F59E0B] px-5 py-2.5 text-sm font-semibold text-[#05080F] hover:bg-amber-400 transition-colors"
                >
                  <Cpu className="h-4 w-4" />
                  <span>Launch Engineering Lab</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>

            {/* Secondary CTA Card */}
            <div className="rounded-2xl border border-slate-200/90 bg-white p-6 sm:p-8 flex flex-col justify-between gap-5 shadow-xs">
              <div className="space-y-2.5">
                <div className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 border border-blue-200 px-3 py-1 font-mono text-[11px] font-semibold text-[#1D4ED8]">
                  <Database className="h-3.5 w-3.5" />
                  <span>Engineering Knowledge &amp; Teardowns</span>
                </div>
                <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0B1528]">
                  Design Guides &amp; Datasheet Analyses
                </h2>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Read component design guides, datasheet analyses, and application notes authored for practical
                  hardware engineering.
                </p>
              </div>
              <div>
                <Link
                  href="/category/electronics-components"
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-[#FAFBFD] px-5 py-2.5 text-sm font-semibold text-[#0B1528] hover:border-[#1D4ED8] hover:text-[#1D4ED8] transition-colors"
                >
                  <BookOpen className="h-4 w-4" />
                  <span>Explore Component Articles</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
