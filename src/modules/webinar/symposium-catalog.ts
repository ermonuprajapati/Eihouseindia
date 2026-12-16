import { z } from 'zod';
import type {
  WebinarAgendaItem,
  WebinarEvent,
  WebinarLevel,
  WebinarRegistrationMode,
  WebinarStatus,
  WebinarTrack,
} from '@/types';

export const WEBINARS_COLLECTION = 'webinars';
export const WEBINAR_REGISTRATIONS_COLLECTION = 'webinarRegistrations';

export const WEBINAR_TRACK_META: Record<
  WebinarTrack,
  { label: string; shortLabel: string; badgeClass: string; accentClass: string }
> = {
  'live-webinar': {
    label: 'Live Webinars',
    shortLabel: 'Live Webinar',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    accentClass: 'from-amber-500 to-orange-500',
  },
  'course-bootcamp': {
    label: 'Cohort Courses & Bootcamps',
    shortLabel: 'Cohort Course',
    badgeClass: 'bg-blue-50 text-blue-800 border-blue-200',
    accentClass: 'from-blue-600 to-indigo-600',
  },
  'innovation-research': {
    label: 'Innovation & R&D Colloquiums',
    shortLabel: 'R&D Colloquium',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    accentClass: 'from-emerald-600 to-teal-600',
  },
  'scheduled-roadmap': {
    label: 'Upcoming Schedule',
    shortLabel: 'Scheduled',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
    accentClass: 'from-slate-600 to-slate-800',
  },
};

export const WEBINAR_DOMAINS = [
  'PCB & DFM',
  'Embedded & RTOS',
  'Power Electronics',
  'Virtual Lab',
] as const;

export const WEBINAR_LEVELS: WebinarLevel[] = [
  'All Levels',
  'Intermediate',
  'Advanced R&D',
];

export const DEFAULT_SYMPOSIUM_EVENTS: WebinarEvent[] = [
  {
    id: 'live-pcb-design-simulation-dec-2026',
    title: 'Live PCB Design & Simulation: From Fundamentals to Manufacturing Webinar',
    slug: 'live-pcb-design-simulation-dec-2026',
    subtitle:
      'Complete production workflow from schematic capture & MNA SPICE simulation to multi-layer DRC & RS-274X Gerber fabrication outputs.',
    description:
      'Join Engineering Innovation House Founder Er. Monu Prajapati for an intensive live technical session bridging analog/digital circuit simulation inside the EI HOUSE Virtual Engineering Lab with real-world multi-layer PCB layout, impedance control, DFM verification, and factory-ready Gerber generation.',
    track: 'live-webinar',
    domain: 'PCB & DFM',
    level: 'All Levels',
    status: 'upcoming',
    featured: true,
    startDateISO: '2026-12-20T17:00:00+05:30',
    durationMinutes: 90,
    speakerName: 'Er. Monu Prajapati',
    speakerRole: 'Founder & Chief Systems Architect',
    speakerOrg: 'Engineering Innovation House (EI HOUSE)',
    agenda: [
      { time: '05:00 PM – 05:15 PM IST', topic: 'Schematic Capture Architecture, ERC Rules & Reference Netlist Synchronization' },
      { time: '05:15 PM – 05:40 PM IST', topic: 'Live SPICE Verification & Mixed-Signal Stress Testing inside EI HOUSE Virtual Lab' },
      { time: '05:40 PM – 06:05 PM IST', topic: 'Multi-Layer PCB Stackup, Return Path Integrity, Decoupling & Copper Pour Routing' },
      { time: '06:05 PM – 06:20 PM IST', topic: 'Design Rule Checks (DRC), BOM Optimization & RS-274X Gerber / Excellon Export' },
      { time: '06:20 PM – 06:30 PM IST', topic: 'Interactive Hardware Debugging Q&A & Digital Credential Issuance Walkthrough' },
    ],
    outcomes: [
      'Translate verified SPICE schematics directly into manufacturable 2-layer and 4-layer PCB layouts without footprint mismatches.',
      'Configure manufacturing DRC constraints (trace width, clearance, thermal relief, annular ring) aligned with Indian & global fab houses.',
      'Generate verified RS-274X Gerber, Excellon drill, and BOM packages ready for rapid SMT assembly.',
    ],
    certificateEligible: true,
    registrationMode: 'native',
    externalRegistrationUrl: '',
    seatsTotal: 500,
    seatsRegistered: 318,
    createdAt: '2026-12-01T10:00:00.000Z',
    updatedAt: '2026-12-16T10:00:00.000Z',
  },
  {
    id: 'stm32-freertos-baremetal-cohort-2027',
    title: 'STM32 Bare-Metal & FreeRTOS Production Firmware Cohort',
    slug: 'stm32-freertos-baremetal-cohort-2027',
    subtitle:
      '45-day structured engineering cohort covering ARM Cortex-M register-level drivers, DMA pipelines, CAN-FD, and deterministic RTOS scheduling.',
    description:
      'Hands-on guided cohort tailored for embedded engineers and senior undergraduate researchers building mission-critical microcontroller firmware. Includes live bench logic-analyzer captures, ISR jitter profiling, and bootloader design.',
    track: 'course-bootcamp',
    domain: 'Embedded & RTOS',
    level: 'Intermediate',
    status: 'upcoming',
    featured: false,
    startDateISO: '2027-01-10T18:00:00+05:30',
    durationMinutes: 120,
    speakerName: 'Er. Monu Prajapati & Embedded R&D Team',
    speakerRole: 'Firmware Systems Lead',
    speakerOrg: 'EI HOUSE Embedded Academy',
    agenda: [
      { time: '06:00 PM – 06:30 PM IST', topic: 'ARM Cortex-M4 Memory Map, Vector Table & Clock Tree Configuration' },
      { time: '06:30 PM – 07:10 PM IST', topic: 'Zero-Copy DMA UART/SPI Telemetry & Interrupt Priority Inversion Prevention' },
      { time: '07:10 PM – 07:45 PM IST', topic: 'FreeRTOS Task Notifications, Stream Buffers & Stack Watermark Telemetry' },
      { time: '07:45 PM – 08:00 PM IST', topic: 'Cohort Capstone Assessment & Verifiable Credential Rubric' },
    ],
    outcomes: [
      'Architect race-free DMA and interrupt-driven peripherals without HAL blocking bottlenecks.',
      'Profile task execution budgets, heap fragmentation, and hard-fault recovery on real STM32 silicon.',
      'Earn an EI HOUSE Verified Firmware Cohort Credential upon capstone sign-off.',
    ],
    certificateEligible: true,
    registrationMode: 'native',
    externalRegistrationUrl: '',
    seatsTotal: 150,
    seatsRegistered: 94,
    createdAt: '2026-12-02T10:00:00.000Z',
    updatedAt: '2026-12-14T10:00:00.000Z',
  },
  {
    id: 'gan-high-frequency-power-colloquium',
    title: 'Wide-Bandgap GaN & SiC Switching Topologies for High-Density Power Converters',
    slug: 'gan-high-frequency-power-colloquium',
    subtitle:
      'Research colloquium on dead-time optimization, parasitic inductance minimization, and digital HRTIM peak-current control at 500 kHz+.',
    description:
      'Designed for academic researchers, EV powertrain teams, and industrial power electronics engineers. Deep dive into GaN FET gate-drive loops, planar magnetics, and thermal imaging validation.',
    track: 'innovation-research',
    domain: 'Power Electronics',
    level: 'Advanced R&D',
    status: 'upcoming',
    featured: false,
    startDateISO: '2027-01-24T17:30:00+05:30',
    durationMinutes: 90,
    speakerName: 'Dr. Arvind Krishnan & EI HOUSE Power Lab',
    speakerRole: 'Visiting Power Systems Fellow',
    speakerOrg: 'EI HOUSE R&D Colloquium Series',
    agenda: [
      { time: '05:30 PM – 05:55 PM IST', topic: 'GaN HEMT Reverse Conduction vs Dead-Time Ringing Physics' },
      { time: '05:55 PM – 06:25 PM IST', topic: 'Minimizing Common-Source & Power-Loop Inductance on 4-Layer FR4' },
      { time: '06:25 PM – 06:50 PM IST', topic: 'STM32G474 HRTIM Digital Compensator Tuning & Bode Stability Margins' },
      { time: '06:50 PM – 07:00 PM IST', topic: 'Open Institutional Research Grants & Co-Simulation Discussion' },
    ],
    outcomes: [
      'Quantify switching loop parasitics and damp dv/dt overshoot safely without sacrificing efficiency.',
      'Design robust Kelvin-source isolated gate driver layouts for 48V–400V converters.',
    ],
    certificateEligible: true,
    registrationMode: 'native',
    externalRegistrationUrl: '',
    seatsTotal: 250,
    seatsRegistered: 142,
    createdAt: '2026-12-03T10:00:00.000Z',
    updatedAt: '2026-12-14T10:00:00.000Z',
  },
  {
    id: 'virtual-lab-mna-spice-colloquium',
    title: 'Inside the Virtual Engineering Lab: 3D Breadboard Physics & Real-Time MNA Solvers',
    slug: 'virtual-lab-mna-spice-colloquium',
    subtitle:
      'Engineering colloquium exploring Modified Nodal Analysis (MNA), WebGL hardware twins, and browser-based MCU emulation for Indian STEM labs.',
    description:
      'An architectural walkthrough for university faculty, lab directors, and simulation engineers on how EI HOUSE simulates 8,880+ electronic components in real time inside standard web browsers.',
    track: 'innovation-research',
    domain: 'Virtual Lab',
    level: 'Advanced R&D',
    status: 'scheduled',
    featured: false,
    startDateISO: '2027-02-07T16:30:00+05:30',
    durationMinutes: 75,
    speakerName: 'EI HOUSE Core Simulation Team',
    speakerRole: 'Simulation & CAD Systems Group',
    speakerOrg: 'Engineering Innovation House',
    agenda: [
      { time: '04:30 PM – 04:55 PM IST', topic: 'Sparse Modified Nodal Analysis & Non-Linear Newton-Raphson Convergence' },
      { time: '04:55 PM – 05:20 PM IST', topic: 'Synchronizing 2D IEEE Schematics, 3D Breadboards & Thermal Burnout Models' },
      { time: '05:20 PM – 05:45 PM IST', topic: 'Institutional College Lab Deployment & Offline-Resilient Architecture' },
    ],
    outcomes: [
      'Adopt interactive digital circuit twins in undergraduate electronics and embedded systems coursework.',
      'Configure custom faculty experiments with instant automated student fault diagnostics.',
    ],
    certificateEligible: true,
    registrationMode: 'native',
    externalRegistrationUrl: '',
    seatsTotal: 300,
    seatsRegistered: 112,
    createdAt: '2026-12-04T10:00:00.000Z',
    updatedAt: '2026-12-14T10:00:00.000Z',
  },
  {
    id: 'esp32-s3-edge-ai-mqtt-bootcamp',
    title: 'ESP32-S3 Edge Telemetry, TLS Security & TinyML Workshop',
    slug: 'esp32-s3-edge-ai-mqtt-bootcamp',
    subtitle:
      'Build encrypted mTLS IoT sensor gateways with FreeRTOS watchdog supervision and low-power deep sleep profiling.',
    description:
      'Practical scheduled workshop focused on resilient industrial IoT firmware: hardware cryptographic key storage, OTA rollback protection, and vibration anomaly inference.',
    track: 'scheduled-roadmap',
    domain: 'Embedded & RTOS',
    level: 'Intermediate',
    status: 'scheduled',
    featured: false,
    startDateISO: '2027-02-21T17:00:00+05:30',
    durationMinutes: 90,
    speakerName: 'EI HOUSE IoT Systems Engineering',
    speakerRole: 'Connected Hardware Team',
    speakerOrg: 'Engineering Innovation House',
    agenda: [
      { time: '05:00 PM – 05:30 PM IST', topic: 'ESP32-S3 Partition Tables, Flash Encryption & Dual-Bank OTA Architecture' },
      { time: '05:30 PM – 06:05 PM IST', topic: 'Provisioning X.509 Client Certificates over mTLS MQTT Brokers' },
      { time: '06:05 PM – 06:30 PM IST', topic: 'Current Profiling & Watchdog Recovery for Battery Field Nodes' },
    ],
    outcomes: [
      'Eliminate insecure plaintext credentials from connected microcontroller firmware.',
      'Design power-budgeted sensor nodes capable of multi-month field operation.',
    ],
    certificateEligible: true,
    registrationMode: 'native',
    externalRegistrationUrl: '',
    seatsTotal: 200,
    seatsRegistered: 67,
    createdAt: '2026-12-05T10:00:00.000Z',
    updatedAt: '2026-12-14T10:00:00.000Z',
  },
  {
    id: 'high-speed-emi-emc-dfm-clinic',
    title: 'EMI/EMC Pre-Compliance & High-Speed Differential Routing Clinic',
    slug: 'high-speed-emi-emc-dfm-clinic',
    subtitle:
      'Scheduled design clinic covering USB-HS, RMII Ethernet, ESD clamping placement, and radiated emissions mitigation before lab testing.',
    description:
      'Save costly re-spins by mastering return-plane stitching, common-mode choke selection, and TVS diode routing geometry for industrial hardware products.',
    track: 'scheduled-roadmap',
    domain: 'PCB & DFM',
    level: 'Intermediate',
    status: 'scheduled',
    featured: false,
    startDateISO: '2027-03-07T17:00:00+05:30',
    durationMinutes: 90,
    speakerName: 'Er. Monu Prajapati',
    speakerRole: 'Founder & Hardware R&D Lead',
    speakerOrg: 'Engineering Innovation House',
    agenda: [
      { time: '05:00 PM – 05:30 PM IST', topic: 'Current Return Paths, Split Ground Traps & Stitch Via Grids' },
      { time: '05:30 PM – 06:05 PM IST', topic: '90Ω / 100Ω Differential Pair Impedance Tuning & Skew Budgets' },
      { time: '06:05 PM – 06:30 PM IST', topic: 'ESD/EFT Protection Placement & Pre-Compliance Near-Field Probing' },
    ],
    outcomes: [
      'Spot radiated emission antennas in PCB layouts before ordering fabrication.',
      'Route USB, CAN, and Ethernet interfaces with controlled impedance and clean ESD shunting.',
    ],
    certificateEligible: true,
    registrationMode: 'native',
    externalRegistrationUrl: '',
    seatsTotal: 250,
    seatsRegistered: 53,
    createdAt: '2026-12-06T10:00:00.000Z',
    updatedAt: '2026-12-14T10:00:00.000Z',
  },
];

export function sanitizeEventUrl(rawUrl: unknown): string {
  if (typeof rawUrl !== 'string') return '';
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.length > 1000) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return '';
    if (parsed.username || parsed.password) return '';
    return parsed.toString();
  } catch {
    return '';
  }
}

export function slugifyWebinarId(raw: string): string {
  const base = raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 72);
  return base || `webinar-${Date.now()}`;
}

export function normalizeWebinarEvent(raw: unknown, idFallback?: string): WebinarEvent {
  const obj = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const title =
    typeof obj.title === 'string' && obj.title.trim()
      ? obj.title.trim().slice(0, 180)
      : 'EI HOUSE Engineering Symposium Session';
  const id =
    typeof obj.id === 'string' && /^[a-zA-Z0-9_-]{2,128}$/.test(obj.id.trim())
      ? obj.id.trim()
      : idFallback && /^[a-zA-Z0-9_-]{2,128}$/.test(idFallback)
      ? idFallback
      : slugifyWebinarId(title);

  const trackValues: WebinarTrack[] = [
    'live-webinar',
    'course-bootcamp',
    'innovation-research',
    'scheduled-roadmap',
  ];
  const levelValues: WebinarLevel[] = ['All Levels', 'Intermediate', 'Advanced R&D'];
  const statusValues: WebinarStatus[] = ['upcoming', 'live', 'scheduled', 'completed'];
  const regModeValues: WebinarRegistrationMode[] = ['native', 'external'];

  const track: WebinarTrack = trackValues.includes(obj.track as WebinarTrack)
    ? (obj.track as WebinarTrack)
    : 'live-webinar';
  const level: WebinarLevel = levelValues.includes(obj.level as WebinarLevel)
    ? (obj.level as WebinarLevel)
    : 'All Levels';
  const status: WebinarStatus = statusValues.includes(obj.status as WebinarStatus)
    ? (obj.status as WebinarStatus)
    : 'upcoming';

  const extUrl = sanitizeEventUrl(obj.externalRegistrationUrl);
  const registrationMode: WebinarRegistrationMode =
    regModeValues.includes(obj.registrationMode as WebinarRegistrationMode) &&
    (obj.registrationMode !== 'external' || extUrl.length > 0)
      ? (obj.registrationMode as WebinarRegistrationMode)
      : 'native';

  const agenda: WebinarAgendaItem[] = Array.isArray(obj.agenda)
    ? obj.agenda
        .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
        .map((item) => ({
          time: String(item.time || '').trim().slice(0, 80),
          topic: String(item.topic || '').trim().slice(0, 220),
        }))
        .filter((item) => item.topic.length > 0)
        .slice(0, 20)
    : [];

  const outcomes: string[] = Array.isArray(obj.outcomes)
    ? obj.outcomes
        .map((o) => String(o || '').trim().slice(0, 240))
        .filter((o) => o.length > 0)
        .slice(0, 12)
    : [];

  const startDateRaw =
    typeof obj.startDateISO === 'string' && !Number.isNaN(Date.parse(obj.startDateISO))
      ? obj.startDateISO
      : '2026-12-20T17:00:00+05:30';

  const seatsTotal = Math.max(10, Math.min(10000, Number(obj.seatsTotal) || 250));
  const seatsRegistered = Math.max(0, Math.min(seatsTotal, Number(obj.seatsRegistered) || 0));

  return {
    id,
    title,
    slug:
      typeof obj.slug === 'string' && obj.slug.trim()
        ? slugifyWebinarId(obj.slug)
        : slugifyWebinarId(title),
    subtitle:
      typeof obj.subtitle === 'string' && obj.subtitle.trim()
        ? obj.subtitle.trim().slice(0, 300)
        : 'Interactive technical walkthrough, engineering Q&A, and live simulation.',
    description:
      typeof obj.description === 'string' && obj.description.trim()
        ? obj.description.trim().slice(0, 2000)
        : 'Join EI HOUSE engineers for a practical technical session with verified takeaways.',
    track,
    domain:
      typeof obj.domain === 'string' && obj.domain.trim()
        ? obj.domain.trim().slice(0, 80)
        : 'PCB & DFM',
    level,
    status,
    featured: Boolean(obj.featured),
    startDateISO: startDateRaw,
    durationMinutes: Math.max(15, Math.min(480, Number(obj.durationMinutes) || 90)),
    speakerName:
      typeof obj.speakerName === 'string' && obj.speakerName.trim()
        ? obj.speakerName.trim().slice(0, 120)
        : 'Er. Monu Prajapati',
    speakerRole:
      typeof obj.speakerRole === 'string' && obj.speakerRole.trim()
        ? obj.speakerRole.trim().slice(0, 120)
        : 'Founder & Lead Hardware Architect',
    speakerOrg:
      typeof obj.speakerOrg === 'string' && obj.speakerOrg.trim()
        ? obj.speakerOrg.trim().slice(0, 120)
        : 'Engineering Innovation House (EI HOUSE)',
    agenda:
      agenda.length > 0
        ? agenda
        : [{ time: 'Session Start', topic: 'Core Technical Walkthrough & Live Hardware Demo' }],
    outcomes:
      outcomes.length > 0
        ? outcomes
        : ['Practical engineering blueprint and reproducible design workflow.'],
    certificateEligible: obj.certificateEligible !== false,
    registrationMode,
    externalRegistrationUrl: extUrl,
    seatsTotal,
    seatsRegistered,
    createdAt:
      typeof obj.createdAt === 'string' ? obj.createdAt : new Date().toISOString(),
    updatedAt:
      typeof obj.updatedAt === 'string' ? obj.updatedAt : new Date().toISOString(),
  };
}

export function formatSymposiumIstDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Schedule TBA';
  const datePart = new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  }).format(date);
  const timePart = new Intl.DateTimeFormat('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
    timeZone: 'Asia/Kolkata',
  })
    .format(date)
    .toUpperCase();
  return `${datePart} · ${timePart} IST`;
}

function toIcsUtcStamp(date: Date): string {
  return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
}

function escapeIcsText(val: string): string {
  return val
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,');
}

export function buildIcsContent(event: WebinarEvent): string {
  const start = new Date(event.startDateISO);
  const safeStart = Number.isNaN(start.getTime()) ? new Date('2026-12-20T11:30:00.000Z') : start;
  const safeEnd = new Date(safeStart.getTime() + (event.durationMinutes || 90) * 60_000);
  const joinUrl =
    event.registrationMode === 'external' && event.externalRegistrationUrl
      ? event.externalRegistrationUrl
      : `https://eihouseindia.in/webinar#${encodeURIComponent(event.slug)}`;

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//EI HOUSE//Engineering Symposium//EN',
    'CALSCALE:GROUP',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${event.id}@eihouseindia.in`,
    `DTSTAMP:${toIcsUtcStamp(new Date())}`,
    `DTSTART:${toIcsUtcStamp(safeStart)}`,
    `DTEND:${toIcsUtcStamp(safeEnd)}`,
    `SUMMARY:${escapeIcsText(event.title)}`,
    `DESCRIPTION:${escapeIcsText(`${event.subtitle}\n\nSpeaker: ${event.speakerName} (${event.speakerOrg})\nMore details: ${joinUrl}`)}`,
    `LOCATION:${escapeIcsText(joinUrl)}`,
    `URL:${joinUrl}`,
    'STATUS:CONFIRMED',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}

export function buildGoogleCalendarUrl(event: WebinarEvent): string {
  const start = new Date(event.startDateISO);
  const safeStart = Number.isNaN(start.getTime()) ? new Date('2026-12-20T11:30:00.000Z') : start;
  const safeEnd = new Date(safeStart.getTime() + (event.durationMinutes || 90) * 60_000);
  const dates = `${toIcsUtcStamp(safeStart)}/${toIcsUtcStamp(safeEnd)}`;
  const joinUrl =
    event.registrationMode === 'external' && event.externalRegistrationUrl
      ? event.externalRegistrationUrl
      : `https://eihouseindia.in/webinar#${encodeURIComponent(event.slug)}`;

  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: event.title,
    dates,
    details: `${event.subtitle}\n\nSpeaker: ${event.speakerName} (${event.speakerOrg})\nEvent Hub: ${joinUrl}`,
    location: joinUrl,
  });

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export const webinarUpsertSchema = z.object({
  action: z.enum(['upsert', 'delete', 'toggleFeatured']).default('upsert'),
  id: z.string().trim().max(128).optional(),
  title: z.string().trim().min(3).max(180).optional(),
  slug: z.string().trim().max(128).optional(),
  subtitle: z.string().trim().max(300).optional(),
  description: z.string().trim().max(2000).optional(),
  track: z
    .enum(['live-webinar', 'course-bootcamp', 'innovation-research', 'scheduled-roadmap'])
    .optional(),
  domain: z.string().trim().min(2).max(80).optional(),
  level: z.enum(['All Levels', 'Intermediate', 'Advanced R&D']).optional(),
  status: z.enum(['upcoming', 'live', 'scheduled', 'completed']).optional(),
  featured: z.boolean().optional(),
  startDateISO: z.string().trim().max(64).optional(),
  durationMinutes: z.number().int().min(15).max(480).optional(),
  speakerName: z.string().trim().max(120).optional(),
  speakerRole: z.string().trim().max(120).optional(),
  speakerOrg: z.string().trim().max(120).optional(),
  agenda: z
    .array(
      z.object({
        time: z.string().trim().max(80),
        topic: z.string().trim().min(1).max(220),
      })
    )
    .max(20)
    .optional(),
  outcomes: z.array(z.string().trim().min(1).max(240)).max(12).optional(),
  certificateEligible: z.boolean().optional(),
  registrationMode: z.enum(['native', 'external']).optional(),
  externalRegistrationUrl: z.string().trim().max(1000).optional(),
  seatsTotal: z.number().int().min(10).max(10000).optional(),
  seatsRegistered: z.number().int().min(0).max(10000).optional(),
});

export const webinarRegistrationSchema = z.object({
  webinarId: z
    .string()
    .trim()
    .min(2)
    .max(128)
    .regex(/^[a-zA-Z0-9_-]+$/, 'Invalid session identifier'),
  name: z.string().trim().min(2, 'Full name is required').max(120),
  email: z.string().trim().email('Please enter a valid email address').max(160),
  organization: z
    .string()
    .trim()
    .min(1, 'College, company, or lab name is required')
    .max(160),
  role: z.string().trim().max(100).optional(),
  notes: z.string().trim().max(800).optional(),
  type: z.enum(['attendee', 'speaker_proposal']).optional(),
});

export function escapeCsvCell(value: unknown): string {
  const str = String(value ?? '').replace(/\r?\n/g, ' ');
  const neutralized = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${neutralized.replace(/"/g, '""')}"`;
}
