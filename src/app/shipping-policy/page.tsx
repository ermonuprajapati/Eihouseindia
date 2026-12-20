import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import Link from 'next/link';
import type { LucideIcon } from 'lucide-react';
import {
  Truck,
  Zap,
  Package,
  MapPin,
  Search,
  UserCheck,
  RotateCcw,
  AlertTriangle,
  Clock,
  ExternalLink,
  Mail,
  FileText,
  RefreshCw,
  ArrowRight,
  Laptop,
} from 'lucide-react';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { HeroBlueprintGrid } from '@/components/animations/HeroBlueprintGrid';
import { JsonLd } from '@/components/seo/JsonLd';
import { SITE_CONFIG } from '@/config/site';
import { buildPageSocialMetadata, buildWebPageJsonLd } from '@/lib/seo';

const PAGE_TITLE = 'Shipping & Digital Delivery Policy | Engineering Innovation House (EI House)';
const PAGE_DESCRIPTION =
  'Read the official Shipping, Delivery & Digital Fulfilment Policy for Engineering Innovation House (eihouseindia.in), covering instant digital course/lab access, ESD-safe hardware kit dispatch across India, AWB tracking, and delivery support.';
const LAST_UPDATED_LABEL = 'Last Updated: 20 December 2026';
const DATE_MODIFIED_ISO = '2026-12-20';

export const metadata: Metadata = buildPageSocialMetadata({
  title: PAGE_TITLE,
  description: PAGE_DESCRIPTION,
  path: '/shipping-policy',
  image: '/images/og/home-hero.png',
  imageAlt: 'Shipping & Digital Delivery Policy | Engineering Innovation House (EI House)',
  keywords: [
    'EI House Shipping Policy',
    'Digital Course Delivery eihouseindia.in',
    'Hardware Kit Dispatch India',
    'ESD Safe Packaging EI House',
    'AWB Tracking Engineering Innovation House',
  ],
});

interface PolicySectionNavItem {
  id: string;
  number: string;
  label: string;
}

const POLICY_SECTIONS: PolicySectionNavItem[] = [
  { id: 'digital-delivery', number: '01', label: 'Digital Products & Access' },
  { id: 'physical-shipping', number: '02', label: 'Hardware Shipping (India)' },
  { id: 'charges-locations', number: '03', label: 'Charges & Serviceable PINs' },
  { id: 'tracking', number: '04', label: 'Order Tracking & Updates' },
  { id: 'address', number: '05', label: 'Delivery Address Accuracy' },
  { id: 'undelivered', number: '06', label: 'Delivery Attempts & RTO' },
  { id: 'damaged-shipments', number: '07', label: 'Damaged or Missing Items' },
  { id: 'delays', number: '08', label: 'Delays & Force Majeure' },
  { id: 'third-party', number: '09', label: 'Third-Party Marketplaces' },
  { id: 'contact', number: '10', label: 'Contact & Assistance' },
  { id: 'related-policies', number: '11', label: 'Related Policies' },
  { id: 'updates', number: '12', label: 'Policy Updates' },
];

interface TrustHighlight {
  icon: LucideIcon;
  title: string;
  detail: string;
}

const TRUST_HIGHLIGHTS: TrustHighlight[] = [
  {
    icon: Zap,
    title: 'Instant Digital Access',
    detail: 'Auto-unlocked in /dashboard after payment confirmation.',
  },
  {
    icon: Package,
    title: '1–2 Business Days',
    detail: 'Tested, ESD-safe packed & dispatched across India.',
  },
  {
    icon: Truck,
    title: '3–7 Business Days',
    detail: 'Standard pan-India courier delivery estimate.',
  },
  {
    icon: Search,
    title: 'AWB Tracking',
    detail: 'Courier partner & tracking link dispatched via email once shipped.',
  },
];

const RELATED_POLICIES = [
  { label: 'Terms & Conditions', href: '/terms' },
  { label: 'Refund & Cancellation', href: '/refund-policy' },
  { label: 'Privacy Policy', href: '/privacy-policy' },
  { label: 'Cookie Policy', href: '/cookie-policy' },
  { label: 'Disclaimer', href: '/disclaimer' },
  { label: 'Community Standards', href: '/community-guidelines' },
];

interface PolicySectionBlockProps {
  id: string;
  icon: LucideIcon;
  title: string;
  children: ReactNode;
}

function PolicySectionBlock({ id, icon: Icon, title, children }: PolicySectionBlockProps) {
  return (
    <section id={id} className="pt-8 first:pt-0 scroll-mt-24 space-y-4">
      <div className="flex items-center gap-3">
        <span
          aria-hidden="true"
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#05080F] text-[#F59E0B] border border-slate-800"
        >
          <Icon className="h-4 w-4" />
        </span>
        <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0B1528] tracking-[-0.015em]">
          {title}
        </h2>
      </div>
      <div className="space-y-4 text-sm sm:text-[15px] text-slate-700 leading-relaxed">
        {children}
      </div>
    </section>
  );
}

function SidebarDispatchCard() {
  return (
    <div className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-xs space-y-2.5">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
        Dispatch &amp; Access Desk
      </p>
      <div className="text-xs text-slate-600 space-y-1 leading-relaxed break-words">
        <p className="font-semibold text-[#0B1528]">Engineering Innovation House</p>
        <p>EI House India</p>
        <p>
          Orders/Access:{' '}
          <a
            href={`mailto:${SITE_CONFIG.emails.admin}?subject=Order%20Dispatch%20or%20Access`}
            className="text-[#1D4ED8] font-medium hover:underline break-all"
          >
            {SITE_CONFIG.emails.admin}
          </a>
        </p>
        <p>
          Support:{' '}
          <a
            href={`mailto:${SITE_CONFIG.emails.info}?subject=Shipping%20Support`}
            className="text-[#1D4ED8] font-medium hover:underline break-all"
          >
            {SITE_CONFIG.emails.info}
          </a>
        </p>
      </div>
    </div>
  );
}

function RelatedPoliciesCard() {
  return (
    <div className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-xs space-y-2.5">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
        Related Legal Pages
      </p>
      <ul className="space-y-1 text-xs">
        {RELATED_POLICIES.map((item) => (
          <li key={item.href}>
            <Link
              href={item.href}
              className="inline-flex items-center gap-1.5 text-slate-700 hover:text-[#1D4ED8] hover:underline py-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] rounded"
            >
              <ArrowRight className="h-3 w-3 text-slate-400 shrink-0" />
              <span>{item.label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function ShippingPolicyPage() {
  const baseJsonLd = buildWebPageJsonLd({
    name: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    path: '/shipping-policy',
    breadcrumbName: 'Shipping & Digital Delivery Policy',
  });

  const shippingJsonLd = {
    ...baseJsonLd,
    '@graph': baseJsonLd['@graph'].map((node, index) =>
      index === 0 ? { ...node, dateModified: DATE_MODIFIED_ISO } : node
    ),
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFBFD]">
      <JsonLd data={shippingJsonLd} />
      <SiteHeader />

      <main className="flex-1">
        {/* Obsidian Studio Editorial Legal Header */}
        <section className="relative overflow-hidden border-b border-white/10 bg-[#05080F] text-white py-10 sm:py-12">
          <HeroBlueprintGrid variant="dark" className="opacity-40" />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-[#F59E0B]/45 to-transparent"
          />

          <div className="relative z-10 mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8 space-y-7">
            <div className="max-w-3xl space-y-3.5">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 border border-white/15 px-3 py-1 text-xs font-semibold text-amber-300">
                  <Truck className="h-3.5 w-3.5 text-[#F59E0B]" />
                  <span>Digital Fulfilment &amp; Pan-India Logistics</span>
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.06] border border-white/15 px-3 py-1 font-mono text-xs text-slate-200">
                  <Clock className="h-3.5 w-3.5 text-[#F59E0B]" />
                  {LAST_UPDATED_LABEL}
                </span>
              </div>

              <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-white tracking-[-0.025em]">
                Shipping &amp; Digital Delivery Policy
              </h1>

              <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-2xl">
                Transparent fulfilment standards for instant digital course/lab activation and ESD-safe hardware kit
                shipping across India from <strong className="text-white">{SITE_CONFIG.name}</strong> (
                {SITE_CONFIG.domain}).
              </p>
            </div>

            {/* Compact 4-Card Quick Summary Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {TRUST_HIGHLIGHTS.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="rounded-xl border border-white/10 bg-white/[0.04] backdrop-blur-xs p-3.5 space-y-1"
                  >
                    <div className="flex items-center gap-2 text-xs font-semibold text-white">
                      <Icon className="h-4 w-4 text-[#F59E0B] shrink-0" />
                      <span>{item.title}</span>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">{item.detail}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Main 2-Column Layout */}
        <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:py-12 sm:px-6 lg:px-8">
          {/* Mobile Table of Contents */}
          <nav
            aria-label="Shipping and digital delivery sections"
            className="lg:hidden mb-8 rounded-xl border border-slate-200/90 bg-white p-4 shadow-xs"
          >
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-2.5">
              Table of Contents
            </p>
            <div className="flex flex-wrap gap-1.5">
              {POLICY_SECTIONS.map((sec) => (
                <a
                  key={sec.id}
                  href={`#${sec.id}`}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-[#0B1528] hover:border-[#1D4ED8] hover:text-[#1D4ED8] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
                >
                  <span className="font-mono text-[11px] text-slate-500">{sec.number}</span>
                  <span>{sec.label}</span>
                </a>
              ))}
            </div>
          </nav>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
            {/* Desktop Sticky Table of Contents */}
            <aside className="hidden lg:block lg:col-span-4 xl:col-span-3 lg:sticky lg:top-24 space-y-4">
              <nav
                aria-label="Shipping and digital delivery table of contents"
                className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-xs space-y-2.5"
              >
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 px-2">
                  Contents (12 Sections)
                </p>
                <ul className="space-y-0.5">
                  {POLICY_SECTIONS.map((sec) => (
                    <li key={sec.id}>
                      <a
                        href={`#${sec.id}`}
                        className="group flex items-center gap-2 rounded-lg px-2 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-[#1D4ED8] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
                      >
                        <span className="font-mono text-[11px] text-slate-400 group-hover:text-[#1D4ED8] shrink-0">
                          {sec.number}
                        </span>
                        <span className="truncate">{sec.label}</span>
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>

              <SidebarDispatchCard />
              <RelatedPoliciesCard />
            </aside>

            {/* Right Clean Reading Column */}
            <article className="lg:col-span-8 xl:col-span-9 min-w-0 rounded-2xl border border-slate-200/90 bg-white p-6 sm:p-9 shadow-xs divide-y divide-slate-200/80 space-y-8">
              {/* 1. Digital Products & Online Service Delivery */}
              <PolicySectionBlock
                id="digital-delivery"
                icon={Laptop}
                title="1. Digital Products & Online Service Delivery"
              >
                <p>
                  This section covers online courses, 45-day practical training programs, digital datasheets and
                  resources, downloadable project bundles, Pro memberships/subscriptions, and Engineering Lab feature
                  upgrades.
                </p>

                <div className="space-y-3">
                  <div className="rounded-xl border border-slate-200/80 bg-[#FAFBFD] p-4 space-y-1">
                    <h3 className="font-display text-base font-semibold text-[#0B1528]">
                      1.1 Instant Activation
                    </h3>
                    <p className="text-sm text-slate-600">
                      Access is generally unlocked automatically after successful payment confirmation inside your
                      registered account dashboard (
                      <Link href="/dashboard" rel="nofollow" className="text-[#1D4ED8] font-medium hover:underline break-all">
                        https://eihouseindia.in/dashboard
                      </Link>
                      ).
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="rounded-xl border border-slate-200/80 bg-[#FAFBFD] p-4 space-y-1">
                      <h3 className="font-display text-base font-semibold text-[#0B1528]">
                        1.2 Payment Confirmation
                      </h3>
                      <p className="text-sm text-slate-600">
                        Pending, failed, reversed, or unverified gateway transactions may delay automatic activation
                        until payment settlement is confirmed.
                      </p>
                    </div>

                    <div className="rounded-xl border border-slate-200/80 bg-[#FAFBFD] p-4 space-y-1">
                      <h3 className="font-display text-base font-semibold text-[#0B1528]">
                        1.3 Delivery Communication
                      </h3>
                      <p className="text-sm text-slate-600">
                        Official payment receipts are sent from{' '}
                        <span className="font-mono text-xs">{SITE_CONFIG.emails.admin}</span> and onboarding
                        instructions from <span className="font-mono text-xs">{SITE_CONFIG.emails.info}</span>. Please
                        check inbox, spam, and promotional folders.
                      </p>
                    </div>

                    <div className="rounded-xl border border-slate-200/80 bg-[#FAFBFD] p-4 space-y-1">
                      <h3 className="font-display text-base font-semibold text-[#0B1528]">
                        1.4 Digital Delivery Delays
                      </h3>
                      <p className="text-sm text-slate-600">
                        If access is not unlocked within <strong>15 minutes</strong> of confirmed payment, email{' '}
                        <a
                          href={`mailto:${SITE_CONFIG.emails.admin}?subject=Digital%20Access%20Delay`}
                          className="text-[#1D4ED8] font-medium hover:underline"
                        >
                          {SITE_CONFIG.emails.admin}
                        </a>{' '}
                        with your transaction reference.
                      </p>
                    </div>

                    <div className="rounded-xl border border-slate-200/80 bg-[#FAFBFD] p-4 space-y-1">
                      <h3 className="font-display text-base font-semibold text-[#0B1528]">
                        1.5 Digital Compatibility
                      </h3>
                      <p className="text-sm text-slate-600">
                        Users should verify modern browser, internet connectivity, and device requirements for
                        interactive engineering and 3D lab tools.
                      </p>
                    </div>
                  </div>
                </div>
              </PolicySectionBlock>

              {/* 2. Physical Products & Hardware Shipping Within India */}
              <PolicySectionBlock
                id="physical-shipping"
                icon={Package}
                title="2. Physical Products & Hardware Shipping Within India"
              >
                <p>
                  This section applies to electronic components, modules, development boards, engineering kits, lab
                  hardware, and prototyping materials sold directly by EI House India.
                </p>

                <div className="space-y-3">
                  <div className="rounded-xl border border-slate-200/80 bg-[#FAFBFD] p-4 space-y-1">
                    <h3 className="font-display text-base font-semibold text-[#0B1528]">
                      2.1 Order Processing
                    </h3>
                    <p className="text-sm text-slate-600">
                      Orders are generally inspected, <strong>ESD-safe packed</strong>, and dispatched within{' '}
                      <strong>1&ndash;2 business days</strong> after payment confirmation (subject to stock
                      availability and order verification).
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-200/80 bg-[#FAFBFD] p-4 space-y-1">
                    <h3 className="font-display text-base font-semibold text-[#0B1528]">
                      2.2 Dispatch Confirmation
                    </h3>
                    <p className="text-sm text-slate-600">
                      Your shipping confirmation email includes your Order ID, courier partner details, and Air
                      Waybill (AWB) / tracking number where supported.
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-200/80 bg-[#FAFBFD] p-4 space-y-1">
                    <h3 className="font-display text-base font-semibold text-[#0B1528]">
                      2.3 Estimated Delivery Timeline
                    </h3>
                    <p className="text-sm text-slate-600">
                      Standard pan-India courier delivery is typically <strong>3&ndash;7 business days</strong> after
                      dispatch depending on PIN code serviceability, distance, weather, and regional logistics. This is
                      an estimate rather than an unconditional guarantee unless explicitly committed at checkout.
                    </p>
                  </div>
                </div>
              </PolicySectionBlock>

              {/* 3. Shipping Charges & Serviceable Locations */}
              <PolicySectionBlock
                id="charges-locations"
                icon={MapPin}
                title="3. Shipping Charges & Serviceable Locations"
              >
                <p>
                  Applicable shipping fees are displayed clearly at checkout prior to order confirmation based on
                  shipment weight and dimensions, destination PIN code, courier availability, and any active
                  free-shipping offer.
                </p>
                <p>
                  Orders are currently shipped to serviceable PIN codes across India. If a destination PIN code is
                  unserviceable, we will contact the customer promptly to arrange an alternative delivery address or a
                  cancellation and full refund.
                </p>
              </PolicySectionBlock>

              {/* 4. Order Tracking & Shipment Updates */}
              <PolicySectionBlock id="tracking" icon={Search} title="4. Order Tracking & Shipment Updates">
                <p>
                  Tracking and AWB links are shared via email upon dispatch; courier tracking portals may take a short
                  period to activate after physical pickup. Please contact{' '}
                  <a
                    href={`mailto:${SITE_CONFIG.emails.admin}?subject=AWB%20Tracking%20Inquiry`}
                    className="text-[#1D4ED8] font-medium hover:underline"
                  >
                    {SITE_CONFIG.emails.admin}
                  </a>{' '}
                  if tracking remains inactive for an unusually long period.
                </p>
              </PolicySectionBlock>

              {/* 5. Customer Responsibilities & Delivery Address */}
              <PolicySectionBlock
                id="address"
                icon={UserCheck}
                title="5. Customer Responsibilities & Delivery Address"
              >
                <p>
                  Customers must provide an accurate recipient name, active phone number, complete street address, and
                  correct PIN code at checkout. Delays caused by incomplete or inaccurate details are outside EI
                  House&apos;s control. Post-dispatch address modifications depend on courier feasibility and may
                  incur carrier re-delivery charges.
                </p>
              </PolicySectionBlock>

              {/* 6. Delivery Attempts & Undelivered Shipments */}
              <PolicySectionBlock
                id="undelivered"
                icon={RotateCcw}
                title="6. Delivery Attempts & Undelivered Shipments"
              >
                <p>
                  Couriers may return shipments due to recipient unavailability, incorrect address or contact details,
                  delivery refusal, or repeated failed attempts. Returned-to-origin (RTO) shipments can be
                  re-dispatched after confirming applicable re-shipping charges; fulfilment errors attributable to EI
                  House are resolved appropriately at no extra cost.
                </p>
              </PolicySectionBlock>

              {/* 7. Damaged, Missing or Incorrect Shipments */}
              <PolicySectionBlock
                id="damaged-shipments"
                icon={AlertTriangle}
                title="7. Damaged, Missing or Incorrect Shipments"
              >
                <p>
                  Please inspect packages upon delivery and report visibly damaged, tampered, missing, or incorrect
                  items within <strong>7 calendar days of delivery</strong> along with your Order ID, outer packaging
                  photos, and item photos or video.
                </p>
                <p>
                  An unboxing video is helpful supporting evidence, though its absence alone will not automatically
                  invalidate a legitimate claim. See our{' '}
                  <Link href="/refund-policy" className="text-[#1D4ED8] font-medium hover:underline">
                    Refund &amp; Cancellation Policy
                  </Link>{' '}
                  for full claim and replacement details.
                </p>
              </PolicySectionBlock>

              {/* 8. Shipping Delays & Exceptional Circumstances */}
              <PolicySectionBlock
                id="delays"
                icon={Clock}
                title="8. Shipping Delays & Exceptional Circumstances"
              >
                <p>
                  Force majeure events—including severe weather, courier strikes or operational disruptions, public
                  holidays, government restrictions, or regional closures—may affect transit timelines. Significant
                  shipment delays will be communicated reasonably.
                </p>
              </PolicySectionBlock>

              {/* 9. Third-Party Supplier & External Marketplace Orders */}
              <PolicySectionBlock
                id="third-party"
                icon={ExternalLink}
                title="9. Third-Party Supplier & External Marketplace Orders"
              >
                <p>
                  Purchases completed directly on external supplier, manufacturer, or marketplace websites are
                  fulfilled under that seller&apos;s shipping, tracking, and return policies; EI House does not control
                  external logistics or carrier operations.
                </p>
              </PolicySectionBlock>

              {/* 10. Contact & Delivery Assistance */}
              <PolicySectionBlock id="contact" icon={Mail} title="10. Contact & Delivery Assistance">
                <div className="rounded-2xl border border-slate-800 bg-[#05080F] text-white p-6 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div className="space-y-1">
                      <p className="font-mono text-[11px] uppercase tracking-wider text-[#F59E0B]">
                        Fulfilment &amp; Logistics Support
                      </p>
                      <h3 className="font-display text-lg font-bold text-white">
                        Engineering Innovation House (EI House India)
                      </h3>
                      <p className="text-xs text-slate-300">
                        Website:{' '}
                        <Link href="/" className="text-white underline break-all">
                          {SITE_CONFIG.canonicalUrl}
                        </Link>
                      </p>
                      <p className="text-xs text-slate-300">
                        Orders, Dispatch &amp; Digital Access:{' '}
                        <a
                          href={`mailto:${SITE_CONFIG.emails.admin}?subject=Order%20Delivery%20Support`}
                          className="font-mono text-white font-semibold hover:underline break-all"
                        >
                          {SITE_CONFIG.emails.admin}
                        </a>
                      </p>
                      <p className="text-xs text-slate-300">
                        General Support &amp; Onboarding:{' '}
                        <a
                          href={`mailto:${SITE_CONFIG.emails.info}?subject=Onboarding%20Support`}
                          className="font-mono text-white font-semibold hover:underline break-all"
                        >
                          {SITE_CONFIG.emails.info}
                        </a>
                      </p>
                    </div>
                    <Link
                      href="/contact"
                      className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#F59E0B] px-4 py-2 text-xs font-semibold text-[#05080F] hover:bg-amber-400 transition-colors shrink-0"
                    >
                      <span>Contact Page</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>

                  <div className="rounded-xl border border-white/10 bg-white/5 p-4 text-xs sm:text-sm text-slate-200">
                    Please include your <strong>Full Name</strong>, <strong>Order ID / Transaction Reference</strong>,{' '}
                    <strong>registered email or mobile</strong>, <strong>AWB tracking number</strong> (if physical),
                    and a clear description of the issue.
                  </div>
                </div>
              </PolicySectionBlock>

              {/* 11. Relationship With Other Policies */}
              <PolicySectionBlock
                id="related-policies"
                icon={FileText}
                title="11. Relationship With Other Policies"
              >
                <p>
                  This policy should be read alongside our{' '}
                  <Link href="/terms" className="text-[#1D4ED8] font-medium hover:underline">
                    Terms &amp; Conditions
                  </Link>
                  ,{' '}
                  <Link href="/refund-policy" className="text-[#1D4ED8] font-medium hover:underline">
                    Refund &amp; Cancellation Policy
                  </Link>
                  ,{' '}
                  <Link href="/privacy-policy" className="text-[#1D4ED8] font-medium hover:underline">
                    Privacy Policy
                  </Link>
                  , and{' '}
                  <Link href="/cookie-policy" className="text-[#1D4ED8] font-medium hover:underline">
                    Cookie Policy
                  </Link>
                  . Applicable law and transaction-specific checkout terms prevail in case of any inconsistency.
                </p>
              </PolicySectionBlock>

              {/* 12. Policy Updates */}
              <PolicySectionBlock id="updates" icon={RefreshCw} title="12. Policy Updates">
                <p>
                  Revisions to this Shipping &amp; Digital Delivery Policy are published on this page with an updated
                  &ldquo;Last Updated&rdquo; date. Please check back periodically for operational or courier updates.
                </p>
              </PolicySectionBlock>
            </article>
          </div>

          {/* Mobile & Tablet Contact + Related Legal Pages */}
          <div className="lg:hidden grid grid-cols-1 sm:grid-cols-2 gap-4 mt-8">
            <SidebarDispatchCard />
            <RelatedPoliciesCard />
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
