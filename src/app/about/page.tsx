import type { Metadata } from 'next';
import Link from 'next/link';
import Image from 'next/image';
import {
  ArrowRight,
  ArrowUpRight,
  Cpu,
  FlaskConical,
  Wrench,
  Building2,
  Mail,
  ShieldCheck,
  Quote,
  Compass,
  Zap,
  Cog,
  Landmark,
  BrainCircuit,
  Cloud,
  Terminal,
  Layers,
  FileCheck2,
  GitBranch,
  Activity,
  Award,
  ChevronRight,
} from 'lucide-react';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { Button } from '@/components/ui/button';
import { JsonLd } from '@/components/seo/JsonLd';
import { buildAboutPageJsonLd, buildFounderJsonLd } from '@/lib/seo';
import { SITE_CONFIG } from '@/config/site';

export const metadata: Metadata = {
  title: 'About | Engineering Innovation House (EI House) — Deep-Tech R&D & EDA Enterprise',
  description:
    'Engineering Innovation House (EI House) is a full-spectrum deep-tech, multi-disciplinary R&D, digital EDA, and precision hardware engineering enterprise founded by Er. Monu Prajapati.',
  keywords: [
    'Engineering Innovation House',
    'EI House',
    'EIHOUSE INDIA',
    'Er. Monu Prajapati',
    'Deep-Tech R&D India',
    'Online EDA Virtual Engineering Lab',
    'Multi-layer PCB Design India',
    'Embedded Systems R&D',
  ],
  openGraph: {
    title: 'About Engineering Innovation House (EI House) | Where Ideas Become Things.',
    description:
      'A full-spectrum deep-tech, multi-disciplinary R&D, digital EDA & precision hardware engineering enterprise serving industrial, academic, and research ecosystems.',
    url: `${SITE_CONFIG.url}/about`,
    siteName: SITE_CONFIG.brandName,
    type: 'website',
  },
  alternates: { canonical: `${SITE_CONFIG.url}/about` },
};

const SECTION_NAV = [
  { href: '#mandate', label: '01 Mandate' },
  { href: '#divisions', label: '02 Divisions' },
  { href: '#capabilities', label: '03 Capabilities' },
  { href: '#founder', label: '04 Leadership' },
  { href: '#lifecycle', label: '05 Lifecycle' },
  { href: '#governance', label: '06 Governance' },
  { href: '#vision', label: '07 Vision' },
];

const MANDATE_PILLARS = [
  {
    number: '01',
    tag: 'EDA · 3D SIMULATION · PARAMETRIC',
    icon: FlaskConical,
    title: 'Browser-Native Computational & Simulation Infrastructure',
    description:
      'Enabling engineers to model circuit topologies, validate breadboard behavior, visualize 3D CAD component footprints, and compute multi-domain parameters in real time prior to physical fabrication.',
  },
  {
    number: '02',
    tag: 'PCB · FIRMWARE · CAD/CAM · EDGE AI',
    icon: Cpu,
    title: 'Deep-Tech Cross-Disciplinary R&D',
    description:
      'Executing production-grade hardware architecture, EMC/EMI-compliant multi-layer PCBs, embedded firmware, mechanical CAD/CAM, civil/smart-infrastructure modeling, and enterprise software platforms.',
  },
  {
    number: '03',
    tag: '3D PRINT · HARDWARE KITS · MODULAR',
    icon: Wrench,
    title: 'Indigenous Manufacturing & Engineered Systems',
    description:
      'Translating validated R&D into precision 3D-printed assemblies, datasheet-verified engineering project kits, and modular technical construction blocks.',
  },
];

const ENTERPRISE_DIVISIONS = [
  {
    number: '01',
    code: 'DIV-01 // DIGITAL EDA',
    accent: 'border-t-blue-600',
    badgeColor: 'text-blue-700 bg-blue-50 border-blue-200',
    image: '/images/hero-semiconductor.jpg',
    imageAlt: 'Semiconductor architecture and digital EDA intelligence at Engineering Innovation House',
    title: 'Digital Engineering Platforms & Parametric Intelligence',
    description:
      'EI House engineers cloud-accessible software tools and structured technical repositories built to accelerate hardware and systems design workflows globally:',
    href: '/engineering-lab',
    cta: 'Launch Engineering Lab',
    icon: FlaskConical,
    items: [
      {
        label: 'EI HOUSE Engineering Lab & Online EDA',
        text: 'Browser-native Electronic Design Automation and virtual laboratory environment featuring schematic capture, interactive breadboard emulation, 3D CAD component views, and real-time circuit simulation.',
      },
      {
        label: 'Parametric Component Directory & Datasheet Finder',
        text: 'Engineering-grade component catalog spanning passive, discrete, IC, MCU, power, and sensor families—mapped with exact pin configurations, JEDEC/IPC footprints, package geometries, mounting standards, and verified manufacturer datasheets.',
      },
      {
        label: 'Multi-Domain Engineering Tools & Calculators',
        text: 'High-precision computational engines for PCB trace impedance, power electronics and magnetics sizing, mechanical/structural load estimation, and embedded timing analysis.',
      },
    ],
  },
  {
    number: '02',
    code: 'DIV-02 // TURNKEY R&D',
    accent: 'border-t-[#0B1528]',
    badgeColor: 'text-slate-700 bg-slate-100 border-slate-200',
    image: '/images/embedded-sensors.jpg',
    imageAlt: 'Embedded systems hardware, sensor arrays, and multi-layer PCB R&D',
    title: 'Turnkey R&D & Multi-Disciplinary Product Engineering',
    description:
      'Anchored by deep Electronics R&D expertise, our Research and Development division partners with enterprises, startups, and research bodies to take mission-critical concepts from feasibility studies to production-ready prototypes:',
    href: '/services',
    cta: 'Explore R&D Services',
    icon: Cpu,
    items: [
      {
        label: 'Electronics Hardware & Embedded Systems',
        text: 'High-density multi-layer PCB design (DFM/DFA compliant), high-speed signal integrity, EMC/EMI compliance engineering, analog front-ends, circuit diagnostics, and bare-metal/RTOS firmware (ARM Cortex, STM32, ESP32, AVR, RISC-V).',
      },
      {
        label: 'Electrical Power & Industrial Systems',
        text: 'Power electronics converters, custom magnetics, BLDC/servo motor drives, industrial PLC automation, and grid-scale diagnostic architectures.',
      },
      {
        label: 'Mechanical Engineering & Additive Manufacturing',
        text: 'Parametric 3D CAD/CAM design, robotics and motion kinematics, thermal/fluid system prototyping, and precision industrial 3D printing for functional enclosures and mechanical assemblies.',
      },
      {
        label: 'Civil & Smart Infrastructure Systems',
        text: 'Precision architectural and structural scale modeling, IoT-enabled structural health telemetry, and smart-city instrumentation systems.',
      },
      {
        label: 'Computer Science & Enterprise IT',
        text: 'Edge AI and TinyML inference on resource-constrained silicon, embedded computer vision, industrial IoT cloud platforms (MQTT/telemetry), and full-stack enterprise software systems.',
      },
    ],
  },
  {
    number: '03',
    code: 'DIV-03 // ENGINEERED HARDWARE',
    accent: 'border-t-amber-500',
    badgeColor: 'text-amber-700 bg-amber-50 border-amber-200',
    image: '/images/robotics-actuator.jpg',
    imageAlt: 'Precision robotics actuator, 3D additive assemblies, and engineered hardware systems',
    title: 'Engineered Products, Hardware Kits & Modular Technical Systems',
    description:
      'EI House designs, manufactures, and distributes standardized hardware platforms and technical systems engineered to strict tolerances:',
    href: '/products',
    cta: 'View Hardware Catalog',
    icon: Wrench,
    items: [
      {
        label: 'Indigenous Development Hardware & Store Catalog',
        text: 'Proprietary EI House microcontroller boards, industrial sensor modules, testing instruments, and verified electronic components.',
      },
      {
        label: 'Precision 3D-Printed Assemblies & Custom Fabrication',
        text: 'On-demand rapid prototyping and small-batch additive manufacturing utilizing engineering-grade polymers and resins.',
      },
      {
        label: 'Multi-Branch Engineering & DIY Project Kits',
        text: 'Thoroughly documented, production-grade project and development platforms spanning Electronics, Electrical, Mechanical, Robotics, Civil/Smart Infrastructure, and IoT/CS—complete with verified schematics, BOMs, and technical manuals.',
      },
      {
        label: 'Modular Technical Construction Blocks',
        text: 'Precision-engineered mechanical and programmable electronic building systems designed to instill structural logic, gear kinematics, sensor integration, and systems engineering across schools, innovation labs, and technical builders.',
      },
    ],
  },
  {
    number: '04',
    code: 'DIV-04 // LABS & PUBLISHING',
    accent: 'border-t-emerald-600',
    badgeColor: 'text-emerald-700 bg-emerald-50 border-emerald-200',
    image: '/images/learn/embedded-systems-dev.jpg',
    imageAlt: 'Institutional embedded systems laboratory and engineering training infrastructure',
    title: 'Institutional Infrastructure, Technical Publishing & Collaborative Network',
    description:
      'EI House strengthens national and global engineering capability through physical laboratory infrastructure, peer-reviewed literature, and an active practitioner network:',
    href: '/partnerships',
    cta: 'Institutional Partnerships',
    icon: Building2,
    items: [
      {
        label: 'Turnkey Institutional Innovation Centers',
        text: 'End-to-end establishment of multi-disciplinary Innovation Labs (Electronics & Embedded R&D, Robotics, IoT, Industrial 3D Printing, CAD/CAM, and AI) for universities, engineering colleges, polytechnics, and K12 institutions—encompassing precision lab equipment, structured curricula, certification frameworks, and faculty enablement.',
      },
      {
        label: 'The EI House Technical Library',
        text: 'An authoritative publication repository delivering peer-reviewed technical monographs, semiconductor technology analyses, power electronics guides, and verified reference schematics across core engineering domains.',
      },
      {
        label: 'Collaborative Engineering Network',
        text: 'A structured technical ecosystem enabling engineers, researchers, authors, and developers to resolve complex debugging challenges, publish peer-reviewed work, and showcase validated builds.',
      },
    ],
  },
];

const CAPABILITY_MATRIX = [
  {
    branch: 'Electronics & Embedded R&D',
    code: '01 · ELEC / EMBD',
    icon: Cpu,
    capabilities:
      'Multi-layer PCB architecture, EMC/EMI compliance, signal integrity, analog/mixed-signal design, ARM/STM32/ESP32/RISC-V firmware, RTOS, parametric component engineering',
  },
  {
    branch: 'Electrical & Power Systems',
    code: '02 · PWR / IND',
    icon: Zap,
    capabilities:
      'Power electronics, custom magnetics, BLDC/servo drives, industrial PLC automation, power quality & grid-scale diagnostics',
  },
  {
    branch: 'Mechanical & Additive Mfg.',
    code: '03 · MECH / CAD',
    icon: Cog,
    capabilities:
      '3D CAD/CAM modeling, robotics & kinematics, industrial FDM/resin 3D printing, functional enclosures, modular mechanical block systems',
  },
  {
    branch: 'Civil & Smart Infrastructure',
    code: '04 · CIV / INFRA',
    icon: Landmark,
    capabilities:
      'Architectural & structural 3D scale modeling, smart-city sensor networks, structural health telemetry, sustainable infrastructure instrumentation',
  },
  {
    branch: 'Computer Science & Edge AI',
    code: '05 · CS / TINYML',
    icon: BrainCircuit,
    capabilities:
      'TinyML & neural inference on MCUs, embedded computer vision, algorithmic system design, intelligent automation',
  },
  {
    branch: 'Information Technology & Cloud',
    code: '06 · IT / CLOUD',
    icon: Cloud,
    capabilities:
      'Enterprise web & cloud platforms, industrial IoT dashboards, real-time telemetry pipelines, browser-based EDA & computational software',
  },
];

const TECHNICAL_COMMAND_2X2 = [
  {
    icon: Layers,
    title: 'Hardware & PCB Architecture',
    detail:
      'Schematic capture, high-density multi-layer layout, DFM/DFA optimization, power distribution networks, and hardware bring-up/debugging.',
  },
  {
    icon: Terminal,
    title: 'Embedded & Firmware Engineering',
    detail:
      'Bare-metal C/C++, RTOS integration, peripheral driver architecture, and industrial communication protocols across modern silicon architectures.',
  },
  {
    icon: GitBranch,
    title: 'Cross-Domain Systems Integration',
    detail:
      'Unifying electronics hardware with mechanical CAD enclosures, 3D additive manufacturing, sensor telemetry, and cloud interfaces.',
  },
  {
    icon: FileCheck2,
    title: 'Engineering Standardization',
    detail:
      "Architecting EI House's datasheet-accurate component taxonomy, virtual lab simulation models, and institutional laboratory frameworks.",
  },
];

const LIFECYCLE_STAGES = [
  {
    step: '01',
    icon: Compass,
    title: 'System Architecture & Specification',
    desc: 'Defining rigorous electrical, mechanical, structural, thermal, and software requirements.',
  },
  {
    step: '02',
    icon: FlaskConical,
    title: 'Digital Simulation & Parametric Verification',
    desc: 'Validating circuit behavior, component footprints, and CAD tolerances via Online EDA, Virtual Labs, and computational tools.',
  },
  {
    step: '03',
    icon: Cpu,
    title: 'Cross-Domain Engineering',
    desc: 'Executing parallel PCB design, embedded firmware, mechanical/structural modeling, and enterprise software development.',
  },
  {
    step: '04',
    icon: Wrench,
    title: 'Precision Prototyping & Additive Manufacturing',
    desc: 'Fabricating functional enclosures and mechanical assemblies through industrial 3D printing and indigenous board bring-up.',
  },
  {
    step: '05',
    icon: Activity,
    title: 'Bench Validation & Quality Assurance',
    desc: 'Conducting oscilloscope and logic-analyzer diagnostics, stress testing, and technical documentation audits.',
  },
  {
    step: '06',
    icon: Award,
    title: 'Production Deployment & Lifecycle Support',
    desc: 'Delivering turnkey enterprise R&D prototypes, standardized engineering kits, or institutional innovation centers.',
  },
];

const GOVERNANCE_FACTS = [
  { label: 'Corporate Entity', value: 'Engineering Innovation House (EI House / EI HOUSE INDIA)' },
  { label: 'Legal Registration', value: 'MSME / Udyam Registered Enterprise, Government of India' },
  {
    label: 'Founder & Principal Architect',
    value: 'Er. Monu Prajapati (Electronics R&D Engineer & Proprietor)',
  },
  {
    label: 'Engineering Disciplines',
    value: 'Electronics, Electrical, Mechanical, Civil, Computer Science & IT',
  },
  {
    label: 'Core Operating Divisions',
    value:
      'Digital EDA & Virtual Labs · Turnkey R&D · 3D Additive Manufacturing · Engineered Hardware & DIY Kits · Modular Technical Blocks · Institutional Innovation Labs · Technical Publishing',
  },
  {
    label: 'Operational Jurisdiction',
    value: 'Pan-India Operations & Global Digital Platform (eihouseindia.in)',
  },
  {
    label: 'Founder & Principal R&D Desk',
    value: SITE_CONFIG.founder.email,
    href: `mailto:${SITE_CONFIG.founder.email}`,
  },
  {
    label: 'Corporate & Institutional Desk',
    value: SITE_CONFIG.emails.info,
    href: `mailto:${SITE_CONFIG.emails.info}`,
  },
];

const INSTITUTIONAL_PRINCIPLES = [
  {
    number: '01',
    title: 'R&D-Grade Engineering Rigor',
    desc: 'Zero-compromise precision across semiconductor datasheets, PCB signal integrity, CAD tolerances, structural models, and software codebases.',
  },
  {
    number: '02',
    title: 'Full-Stack Vertical Integration',
    desc: 'Controlling the complete engineering chain from virtual simulation and custom R&D to 3D additive manufacturing and finished product delivery.',
  },
  {
    number: '03',
    title: 'Cross-Disciplinary Synergy',
    desc: 'Solving complex industrial and academic challenges by uniting Electronics, Electrical, Mechanical, Civil, CS, and IT expertise under one roof.',
  },
  {
    number: '04',
    title: 'Self-Reliant Innovation',
    desc: 'Advancing indigenous engineering tools, hardware platforms, and technical literacy that empower builders, institutions, and enterprises globally.',
  },
];

export default function AboutPage() {
  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900">
      <JsonLd data={buildAboutPageJsonLd()} />
      <JsonLd data={buildFounderJsonLd()} />
      <SiteHeader />

      <main className="flex-1">
        {/* HERO SECTION — High-Authority Architectural Split */}
        <section className="relative overflow-hidden border-b border-slate-200 bg-[#0B1528] text-white py-16 sm:py-24">
          {/* Technical Blueprint Grid */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-[0.12]"
            style={{
              backgroundImage:
                'linear-gradient(to right, #94a3b8 1px, transparent 1px), linear-gradient(to bottom, #94a3b8 1px, transparent 1px)',
              backgroundSize: '48px 48px',
              maskImage: 'radial-gradient(ellipse 85% 75% at 60% 35%, #000 35%, transparent 100%)',
              WebkitMaskImage:
                'radial-gradient(ellipse 85% 75% at 60% 35%, #000 35%, transparent 100%)',
            }}
          />

          <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
              {/* Left: Authoritative Typographic Core */}
              <div className="lg:col-span-7 space-y-6">
                <div className="inline-flex items-center gap-2 border border-blue-400/30 bg-blue-500/10 px-3.5 py-1.5 text-[11px] font-mono font-semibold uppercase tracking-[0.14em] text-blue-300">
                  <span className="h-2 w-2 rounded-full bg-amber-400" />
                  <span>MSME / UDYAM REGISTERED ENTERPRISE · INDIA &amp; GLOBAL</span>
                </div>

                <div className="space-y-3">
                  <h1 className="font-display text-4xl sm:text-5xl lg:text-[50px] font-bold tracking-tight text-white leading-[1.08]">
                    Engineering Innovation House (EI House)
                  </h1>
                  <p className="font-mono text-sm sm:text-base font-semibold uppercase tracking-[0.16em] text-amber-400">
                    Where Ideas Become Things.
                  </p>
                </div>

                <p className="text-lg sm:text-xl font-medium text-slate-200 leading-snug">
                  A Full-Spectrum Deep-Tech, Multi-Disciplinary R&amp;D, Digital EDA &amp; Precision
                  Hardware Engineering Enterprise.
                </p>

                <div className="space-y-4 text-sm sm:text-base text-slate-300 leading-relaxed">
                  <p>
                    Engineering Innovation House (EI House) is an integrated, research-driven
                    engineering and technology enterprise operating at the convergence of{' '}
                    <strong className="text-white font-semibold">
                      Electronics, Electrical, Mechanical, Civil, Computer Science, and Information
                      Technology
                    </strong>
                    . Architected by seasoned Electronics R&amp;D leadership, EI House unifies
                    cloud-based Electronic Design Automation (EDA), interactive virtual
                    laboratories, parametric semiconductor intelligence, turnkey industrial R&amp;D,
                    precision 3D additive manufacturing, engineered hardware kits, and modular
                    technical construction systems under a single institutional framework.
                  </p>
                  <p>
                    Headquartered in India with a global digital footprint, EI House serves
                    industrial enterprises, hardware startups, infrastructure developers, research
                    laboratories, and premier academic institutions—bridging deep theoretical science
                    with production-grade engineering execution.
                  </p>
                </div>

                <div className="pt-2 flex flex-wrap items-center gap-3">
                  <Button
                    asChild
                    size="lg"
                    className="bg-white text-[#0B1528] hover:bg-slate-100 rounded-md px-6 font-semibold shadow-sm"
                  >
                    <Link href="/engineering-lab">
                      <span>Explore Ecosystem</span>
                      <ArrowRight className="h-4 w-4 ml-2" />
                    </Link>
                  </Button>
                  <Button
                    asChild
                    variant="outline"
                    size="lg"
                    className="border-slate-600 text-white hover:bg-slate-800 hover:text-white rounded-md px-6 font-medium bg-transparent"
                  >
                    <Link href="/contact">Consult R&amp;D Desk</Link>
                  </Button>
                </div>
              </div>

              {/* Right Column: Hardware R&D Instrument Frame */}
              <div className="lg:col-span-5">
                <div className="border border-slate-700/80 bg-[#0F1D36] shadow-2xl overflow-hidden">
                  <div className="px-4 py-2.5 border-b border-slate-700/80 flex items-center justify-between text-[10px] font-mono text-slate-400">
                    <span>HARDWARE R&amp;D LAB · PCB VALIDATION BENCH</span>
                    <span className="inline-flex items-center gap-1.5 text-emerald-400">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                      ACTIVE
                    </span>
                  </div>
                  <div className="relative aspect-[16/10] w-full bg-slate-900 overflow-hidden">
                    <Image
                      src="/images/pcb-workbench.jpg"
                      alt="Electronics R&D workbench with populated PCB, oscilloscope diagnostics, and hardware prototyping at EI House"
                      width={1200}
                      height={750}
                      priority
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="grid grid-cols-2 divide-x divide-y divide-slate-800 border-t border-slate-800 text-xs">
                    {[
                      { k: 'Engineering Branches', v: '06 Core Domains' },
                      { k: 'Enterprise Divisions', v: '04 Integrated' },
                      { k: 'R&D Methodology', v: '06-Stage Lifecycle' },
                      { k: 'Digital Platform', v: '3D Online EDA' },
                    ].map((stat) => (
                      <div key={stat.k} className="p-3.5 space-y-0.5">
                        <p className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                          {stat.k}
                        </p>
                        <p className="font-mono text-xs font-semibold text-white">{stat.v}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* STICKY ENTERPRISE SECTION NAVIGATION BAR */}
        <nav
          aria-label="About page sections"
          className="sticky top-16 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-1 overflow-x-auto py-2.5 no-scrollbar">
              {SECTION_NAV.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  className="shrink-0 px-3 py-1.5 text-[11px] font-mono font-semibold uppercase tracking-wider text-slate-600 hover:text-[#0B1528] hover:bg-slate-100 rounded transition-colors"
                >
                  {item.label}
                </a>
              ))}
            </div>
          </div>
        </nav>

        {/* SECTION 1: Institutional Mandate & Engineering Philosophy */}
        <section id="mandate" className="scroll-mt-28 border-b border-slate-200 bg-white py-20 sm:py-24">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14 items-start">
              {/* Left: Narrative + Visual Continuum */}
              <div className="lg:col-span-5 space-y-6">
                <div className="space-y-2.5">
                  <p className="text-xs font-mono font-semibold uppercase tracking-[0.14em] text-[#1D4ED8]">
                    01 · Institutional Mandate &amp; Philosophy
                  </p>
                  <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#0B1528] leading-[1.15]">
                    Eliminating Silos Across Physical and Digital Engineering
                  </h2>
                </div>

                <div className="space-y-4 text-base text-slate-600 leading-relaxed">
                  <p>
                    Modern technological breakthroughs rarely occur within an isolated engineering
                    discipline. True industrial innovation emerges where{' '}
                    <strong className="text-[#0B1528] font-semibold">
                      high-reliability electronics, power systems and magnetics, mechanical
                      kinematics, structural integrity, and intelligent software
                    </strong>{' '}
                    operate as a single unified architecture. Conventional workflows, however,
                    remain fractured across disconnected software suites, unverified component
                    databases, and fragmented prototyping vendors.
                  </p>
                  <p>
                    Engineering Innovation House eliminates these operational bottlenecks through a
                    vertically integrated engineering continuum:
                  </p>
                </div>

                {/* Continuum Flow Bar */}
                <div className="border border-slate-200 bg-[#FAFBFD] p-4 space-y-2.5">
                  <p className="text-[10px] font-mono font-semibold uppercase tracking-widest text-slate-500">
                    Vertically Integrated Continuum
                  </p>
                  <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#0B1528]">
                    <span className="bg-white border border-slate-200 px-2.5 py-1">Digital EDA</span>
                    <ChevronRight className="h-3.5 w-3.5 text-[#1D4ED8]" />
                    <span className="bg-white border border-slate-200 px-2.5 py-1">Turnkey R&amp;D</span>
                    <ChevronRight className="h-3.5 w-3.5 text-[#1D4ED8]" />
                    <span className="bg-white border border-slate-200 px-2.5 py-1">Hardware Mfg.</span>
                  </div>
                </div>
              </div>

              {/* Right: 3 Structured Vertical Pillar Cards */}
              <div className="lg:col-span-7 space-y-4">
                {MANDATE_PILLARS.map((pillar) => {
                  const Icon = pillar.icon;
                  return (
                    <div
                      key={pillar.number}
                      className="group border border-slate-200 border-l-4 border-l-[#0B1528] bg-[#FAFBFD] p-6 transition-all hover:bg-white hover:shadow-sm"
                    >
                      <div className="flex items-start gap-4">
                        <div className="h-11 w-11 shrink-0 border border-slate-200 bg-white flex items-center justify-center text-[#0B1528] group-hover:border-[#1D4ED8] group-hover:text-[#1D4ED8] transition-colors">
                          <Icon className="h-5 w-5" />
                        </div>
                        <div className="space-y-1.5 flex-1">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#1D4ED8]">
                              Pillar {pillar.number}
                            </span>
                            <span className="text-[10px] font-mono text-slate-500 bg-white border border-slate-200 px-2 py-0.5">
                              {pillar.tag}
                            </span>
                          </div>
                          <h3 className="font-display text-lg font-bold text-[#0B1528]">
                            {pillar.title}
                          </h3>
                          <p className="text-sm text-slate-600 leading-relaxed">
                            {pillar.description}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 2: Core Enterprise Divisions (2x2 Architectural Grid) */}
        <section id="divisions" className="scroll-mt-28 border-b border-slate-200 bg-[#FAFBFD] py-20 sm:py-24">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 space-y-12">
            <div className="max-w-3xl space-y-2.5">
              <p className="text-xs font-mono font-semibold uppercase tracking-[0.14em] text-[#1D4ED8]">
                02 · Operating Architecture
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#0B1528]">
                Core Enterprise Divisions
              </h2>
              <p className="text-base text-slate-600">
                Four synergistic, institutional-grade divisions structured to deliver scalable value
                across industrial, commercial, and academic ecosystems.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {ENTERPRISE_DIVISIONS.map((div) => {
                const Icon = div.icon;
                return (
                  <div
                    key={div.number}
                    className={`group flex flex-col justify-between border border-slate-200 border-t-4 ${div.accent} bg-white overflow-hidden transition-all hover:shadow-md`}
                  >
                    <div>
                      <div className="relative aspect-[16/9] w-full overflow-hidden border-b border-slate-200 bg-slate-900">
                        <Image
                          src={div.image}
                          alt={div.imageAlt}
                          width={960}
                          height={540}
                          loading="lazy"
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                        />
                        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0B1528]/90 via-[#0B1528]/40 to-transparent px-6 py-3 flex items-center justify-between">
                          <span className="font-mono text-[11px] font-semibold tracking-wider text-white">
                            {div.code}
                          </span>
                          <div className="h-7 w-7 bg-white/10 backdrop-blur-xs border border-white/20 flex items-center justify-center text-white">
                            <Icon className="h-3.5 w-3.5" />
                          </div>
                        </div>
                      </div>

                      <div className="p-7 sm:p-8 space-y-5">
                        <div className="space-y-2">
                          <span
                            className={`inline-block font-mono text-[11px] font-bold px-2.5 py-0.5 border ${div.badgeColor}`}
                          >
                            DIVISION {div.number}
                          </span>
                          <h3 className="font-display text-xl font-bold text-[#0B1528] leading-snug">
                            {div.title}
                          </h3>
                          <p className="text-sm text-slate-600 leading-relaxed">{div.description}</p>
                        </div>

                        <div className="divide-y divide-slate-100 border-t border-slate-100">
                          {div.items.map((item) => (
                            <div key={item.label} className="py-3 text-sm text-slate-600 leading-relaxed">
                              <strong className="text-[#0B1528] font-semibold block mb-0.5">
                                {item.label}
                              </strong>
                              <span>{item.text}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="px-7 sm:px-8 py-4 bg-[#FAFBFD] border-t border-slate-200">
                      <Link
                        href={div.href}
                        className="inline-flex items-center gap-1.5 text-xs font-mono font-semibold uppercase tracking-wider text-[#0B1528] hover:text-[#1D4ED8] transition-colors"
                      >
                        <span>{div.cta}</span>
                        <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* SECTION 3: Multi-Disciplinary Capability Matrix */}
        <section id="capabilities" className="scroll-mt-28 border-b border-slate-200 bg-white py-20 sm:py-24">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 space-y-10">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="max-w-2xl space-y-2.5">
                <p className="text-xs font-mono font-semibold uppercase tracking-[0.14em] text-[#1D4ED8]">
                  03 · Technical Scope
                </p>
                <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#0B1528]">
                  Multi-Disciplinary Capability Matrix
                </h2>
                <p className="text-base text-slate-600">
                  Cross-domain engineering execution across six foundational branches.
                </p>
              </div>
              <Link
                href="/components"
                className="inline-flex items-center gap-1.5 text-xs font-mono font-semibold uppercase tracking-wider text-[#0B1528] hover:text-[#1D4ED8] border border-slate-200 px-3.5 py-2 bg-[#FAFBFD]"
              >
                <Layers className="h-3.5 w-3.5" />
                <span>Explore Component Taxonomy</span>
              </Link>
            </div>

            <div className="overflow-x-auto border border-slate-200 shadow-xs">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-[#0B1528] text-white">
                    <th className="py-3.5 px-5 text-[11px] font-mono font-semibold uppercase tracking-wider w-48">
                      Discipline Code
                    </th>
                    <th className="py-3.5 px-5 text-[11px] font-mono font-semibold uppercase tracking-wider w-72">
                      Engineering Branch
                    </th>
                    <th className="py-3.5 px-5 text-[11px] font-mono font-semibold uppercase tracking-wider">
                      Core Capabilities &amp; Technical Deliverables
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-sm">
                  {CAPABILITY_MATRIX.map((row) => {
                    const Icon = row.icon;
                    return (
                      <tr key={row.branch} className="hover:bg-slate-50/90 transition-colors">
                        <td className="py-4 px-5 font-mono text-xs font-semibold text-[#1D4ED8] whitespace-nowrap align-top">
                          {row.code}
                        </td>
                        <td className="py-4 px-5 font-display font-semibold text-[#0B1528] align-top">
                          <span className="inline-flex items-center gap-2">
                            <Icon className="h-4 w-4 text-slate-500 shrink-0" />
                            <span>{row.branch}</span>
                          </span>
                        </td>
                        <td className="py-4 px-5 text-slate-600 leading-relaxed align-top">
                          {row.capabilities}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* SECTION 4: Founder & Principal R&D Leadership */}
        <section id="founder" className="scroll-mt-28 border-b border-slate-200 bg-[#FAFBFD] py-20 sm:py-24">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 space-y-10">
            <div className="max-w-2xl space-y-2.5">
              <p className="text-xs font-mono font-semibold uppercase tracking-[0.14em] text-[#1D4ED8]">
                04 · Executive Dossier
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#0B1528]">
                Founder &amp; Principal R&amp;D Leadership
              </h2>
            </div>

            <div className="border border-slate-200 bg-white shadow-sm overflow-hidden">
              <div className="grid grid-cols-1 lg:grid-cols-12">
                {/* Dark Executive Identity Sidebar */}
                <div className="lg:col-span-4 bg-[#0B1528] text-white p-7 sm:p-8 flex flex-col justify-between space-y-8">
                  <div className="space-y-6">
                    <div className="inline-flex items-center gap-2 text-[10px] font-mono uppercase tracking-widest text-amber-400">
                      <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
                      <span>Principal R&amp;D Dossier</span>
                    </div>

                    <div className="flex items-center gap-4">
                      <div className="h-24 w-24 shrink-0 overflow-hidden border-2 border-slate-600 bg-slate-800">
                        <Image
                          src={SITE_CONFIG.founder.avatarImage}
                          alt="Er. Monu Prajapati — Founder, Proprietor & Principal R&D Architect"
                          width={192}
                          height={192}
                          className="h-full w-full object-cover object-top"
                        />
                      </div>
                      <div>
                        <h3 className="font-display text-2xl font-bold text-white leading-tight">
                          Er. Monu Prajapati
                        </h3>
                        <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                          Founder, Proprietor &amp; Principal R&amp;D Architect · Engineering
                          Innovation House
                        </p>
                      </div>
                    </div>

                    <p className="text-[11px] font-mono font-medium uppercase tracking-wider text-blue-300 border-y border-slate-700/80 py-3 leading-relaxed">
                      Electronics R&amp;D Engineer | Hardware &amp; Systems Architect | Technology Entrepreneur
                    </p>
                  </div>

                  <div className="space-y-3 text-xs border-t border-slate-800 pt-5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-400">Executive Desk</span>
                      <a
                        href={`mailto:${SITE_CONFIG.founder.email}`}
                        className="font-mono font-semibold text-amber-400 hover:underline"
                      >
                        {SITE_CONFIG.founder.email}
                      </a>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-400">Primary Domain</span>
                      <span className="font-medium text-slate-200">Electronics &amp; Embedded R&amp;D</span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-400">Jurisdiction</span>
                      <span className="font-medium text-slate-200">India &amp; Global</span>
                    </div>
                  </div>
                </div>

                {/* Biography + Executive Quote + 2x2 Core Technical Command */}
                <div className="lg:col-span-8 p-7 sm:p-10 space-y-8">
                  <div className="space-y-4 text-sm sm:text-base text-slate-600 leading-relaxed">
                    <p>
                      Er. Monu Prajapati is a seasoned{' '}
                      <strong className="text-[#0B1528] font-semibold">
                        Electronics R&amp;D Engineer, Hardware Systems Architect, and Technology
                        Entrepreneur
                      </strong>{' '}
                      who serves as the Founder and Principal Technical Architect of Engineering
                      Innovation House (EI House).
                    </p>
                    <p>
                      With extensive hands-on R&amp;D experience in{' '}
                      <strong className="text-[#0B1528] font-semibold">
                        electronic hardware design, multi-layer PCB engineering, embedded systems
                        architecture, power electronics, circuit diagnostics, and full-lifecycle
                        product development
                      </strong>
                      , he brings bench-level engineering rigor to the strategic leadership of EI
                      House. Throughout his R&amp;D career, he has specialized in translating
                      complex theoretical specifications into reliable, manufacturable electronic
                      systems—navigating real-world engineering challenges across component
                      selection, signal integrity, EMC/EMI behavior, firmware optimization,
                      prototyping, and hardware validation.
                    </p>
                    <p>
                      Recognizing a fundamental disconnect between textbook engineering education
                      and actual industrial R&amp;D execution, Er. Monu Prajapati founded EI House
                      to build a self-reliant, multi-disciplinary Indian engineering enterprise.
                      Under his technical and strategic governance, EI House has evolved into a
                      full-spectrum technology enterprise uniting{' '}
                      <strong className="text-[#0B1528] font-semibold">
                        Online EDA and Virtual Engineering Labs, parametric semiconductor databases,
                        cross-disciplinary R&amp;D (Electronics, Electrical, Mechanical, Civil, CS
                        &amp; IT), industrial 3D additive manufacturing, engineered hardware kits, and
                        modular technical construction systems
                      </strong>
                      .
                    </p>
                  </div>

                  <blockquote className="border-l-4 border-[#1D4ED8] bg-[#FAFBFD] p-5 sm:p-6">
                    <div className="flex items-start gap-3">
                      <Quote className="h-5 w-5 text-[#1D4ED8] shrink-0 mt-0.5" />
                      <div className="space-y-2">
                        <p className="text-base text-[#0B1528] font-medium leading-relaxed">
                          &ldquo;True engineering authority is earned at the workbench—where theory
                          meets real-world physics, tolerances, and noise. At EI House, every
                          circuit architecture, 3D assembly, software platform, and hardware kit is
                          engineered with the discipline of production-grade R&amp;D.&rdquo;
                        </p>
                        <footer className="text-xs font-mono uppercase tracking-wider text-slate-500">
                          — Er. Monu Prajapati, Founder &amp; Principal R&amp;D Architect,
                          Engineering Innovation House
                        </footer>
                      </div>
                    </div>
                  </blockquote>

                  <div className="space-y-4">
                    <p className="text-xs font-mono font-semibold uppercase tracking-wider text-slate-500">
                      Core Technical Command of the Founder
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {TECHNICAL_COMMAND_2X2.map((cmd) => {
                        const CmdIcon = cmd.icon;
                        return (
                          <div
                            key={cmd.title}
                            className="border border-slate-200 bg-[#FAFBFD] p-4 space-y-2 hover:border-slate-300 transition-colors"
                          >
                            <div className="flex items-center gap-2">
                              <CmdIcon className="h-4 w-4 text-[#1D4ED8] shrink-0" />
                              <h4 className="font-display text-sm font-bold text-[#0B1528]">
                                {cmd.title}
                              </h4>
                            </div>
                            <p className="text-xs text-slate-600 leading-relaxed">{cmd.detail}</p>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 5: The EI House Engineering Lifecycle (Dark Navy Architectural Pipeline) */}
        <section id="lifecycle" className="scroll-mt-28 border-b border-slate-800 bg-[#0B1528] text-white py-20 sm:py-24">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 space-y-12">
            <div className="max-w-3xl space-y-2.5">
              <p className="text-xs font-mono font-semibold uppercase tracking-[0.14em] text-blue-300">
                05 · Methodology
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white">
                The EI House Engineering Lifecycle
              </h2>
              <p className="text-base text-slate-300">
                Every internal product, enterprise R&amp;D engagement, and institutional laboratory
                deployment adheres to a disciplined six-stage engineering methodology:
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-px bg-slate-800 border border-slate-800">
              {LIFECYCLE_STAGES.map((stage) => {
                const StageIcon = stage.icon;
                return (
                  <div
                    key={stage.step}
                    className="bg-[#0F1D36] p-6 sm:p-7 space-y-3 hover:bg-[#132544] transition-colors"
                  >
                    <div className="flex items-center justify-between">
                      <span className="inline-block font-mono text-xs font-bold text-amber-400 border border-amber-400/30 bg-amber-400/10 px-2.5 py-0.5">
                        STAGE {stage.step}
                      </span>
                      <StageIcon className="h-4 w-4 text-slate-400" />
                    </div>
                    <h3 className="font-display text-lg font-bold text-white">{stage.title}</h3>
                    <p className="text-sm text-slate-300 leading-relaxed">{stage.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* SECTION 6: Corporate Fact Sheet & Governance Table */}
        <section id="governance" className="scroll-mt-28 border-b border-slate-200 bg-[#FAFBFD] py-20 sm:py-24">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 space-y-8">
            <div className="max-w-2xl space-y-2.5">
              <p className="text-xs font-mono font-semibold uppercase tracking-[0.14em] text-[#1D4ED8]">
                06 · Institutional Registry
              </p>
              <h2 className="font-display text-3xl font-bold tracking-tight text-[#0B1528]">
                Corporate Fact Sheet &amp; Governance
              </h2>
            </div>

            <div className="border border-slate-200 bg-white overflow-hidden shadow-xs">
              <table className="w-full text-left border-collapse">
                <tbody className="divide-y divide-slate-200 text-sm">
                  {GOVERNANCE_FACTS.map((item) => (
                    <tr key={item.label} className="flex flex-col sm:table-row">
                      <th className="py-3.5 px-6 font-mono text-xs font-semibold uppercase tracking-wider text-slate-500 bg-[#FAFBFD] sm:w-80 align-top">
                        {item.label}
                      </th>
                      <td className="py-3.5 px-6 text-[#0B1528] font-medium align-top">
                        {item.href ? (
                          <a
                            href={item.href}
                            className="font-mono text-[#1D4ED8] hover:underline"
                          >
                            {item.value}
                          </a>
                        ) : (
                          item.value
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* SECTION 7: Strategic Vision & Institutional Principles */}
        <section id="vision" className="scroll-mt-28 border-b border-slate-200 bg-white py-20 sm:py-24">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 space-y-12">
            <div className="relative overflow-hidden border border-slate-800 bg-[#0B1528] text-white p-8 sm:p-12 space-y-4">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 opacity-10"
                style={{
                  backgroundImage:
                    'linear-gradient(to right, #94a3b8 1px, transparent 1px), linear-gradient(to bottom, #94a3b8 1px, transparent 1px)',
                  backgroundSize: '36px 36px',
                }}
              />
              <div className="relative z-10 space-y-4">
                <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.14em] text-blue-300">
                  <Compass className="h-4 w-4" />
                  <span>07 · Strategic Vision</span>
                </div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight max-w-4xl leading-snug">
                  &ldquo;To establish Engineering Innovation House among India&apos;s foremost
                  multi-disciplinary engineering and technology enterprises—setting the benchmark for
                  integrated digital design platforms, indigenous hardware and STEM manufacturing, and
                  production-grade R&amp;D across all core technical disciplines.&rdquo;
                </h2>
              </div>
            </div>

            <div className="space-y-6">
              <h3 className="font-display text-2xl font-bold text-[#0B1528]">
                Institutional Principles
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {INSTITUTIONAL_PRINCIPLES.map((p) => (
                  <div
                    key={p.number}
                    className="border border-slate-200 border-t-2 border-t-[#1D4ED8] bg-[#FAFBFD] p-6 space-y-2.5"
                  >
                    <span className="font-mono text-xs font-bold text-[#1D4ED8]">{p.number}</span>
                    <h4 className="font-display text-base font-bold text-[#0B1528]">{p.title}</h4>
                    <p className="text-xs text-slate-600 leading-relaxed">{p.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Enterprise CTA Strip */}
        <section className="bg-[#FAFBFD] py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[#1D4ED8]">
                <ShieldCheck className="h-4 w-4" />
                <span>Enterprise &amp; Academic R&amp;D Desk</span>
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0B1528]">
                Ready to Build with Engineering Innovation House?
              </h2>
              <p className="text-sm sm:text-base text-slate-600">
                Connect with our engineering team for custom R&amp;D prototyping, institutional lab
                deployments, or technical partnerships.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Button asChild size="lg" className="bg-[#0B1528] hover:bg-[#172D4D] text-white rounded-md">
                <Link href="/contact">
                  <span>Consult R&amp;D Desk</span>
                  <ArrowRight className="h-4 w-4 ml-2" />
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg" className="border-slate-300 bg-white rounded-md">
                <a href={`mailto:${SITE_CONFIG.emails.info}`}>
                  <Mail className="h-4 w-4 mr-2" />
                  <span>{SITE_CONFIG.emails.info}</span>
                </a>
              </Button>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
