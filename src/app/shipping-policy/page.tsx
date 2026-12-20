import type { Metadata } from 'next';
import Link from 'next/link';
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
  Laptop,
} from 'lucide-react';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { JsonLd } from '@/components/seo/JsonLd';
import { SITE_CONFIG } from '@/config/site';
import { buildPageSocialMetadata, buildWebPageJsonLd } from '@/lib/seo';
import {
  LegalBottomCrossNav,
  LegalContactBanner,
  LegalHero,
  LegalMobileToc,
  LegalRelatedPoliciesCard,
  LegalSectionBlock,
  type LegalTrustHighlight,
} from '@/components/legal/LegalShell';
import { LegalTocSidebar, type LegalSectionNavItem } from '@/components/legal/LegalTocSidebar';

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

const POLICY_SECTIONS: LegalSectionNavItem[] = [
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

const TRUST_HIGHLIGHTS: LegalTrustHighlight[] = [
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

function SidebarDispatchCard() {
  return (
    <div className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-xs space-y-2.5 print:hidden">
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
        <LegalHero
          currentPath="/shipping-policy"
          breadcrumbLabel="Shipping & Digital Delivery Policy"
          badgeIcon={Truck}
          badgeLabel="Digital Fulfilment & Pan-India Logistics"
          lastUpdatedLabel={LAST_UPDATED_LABEL}
          sectionCount={POLICY_SECTIONS.length}
          title="Shipping & Digital Delivery Policy"
          description={
            <>
              Transparent fulfilment standards for instant digital course/lab activation and ESD-safe hardware kit
              shipping across India from <strong className="text-white">{SITE_CONFIG.name}</strong> (
              {SITE_CONFIG.domain}).
            </>
          }
          trustHighlights={TRUST_HIGHLIGHTS}
        />

        {/* Main 2-Column Layout */}
        <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:py-12 sm:px-6 lg:px-8">
          <LegalMobileToc ariaLabel="Shipping and digital delivery sections" sections={POLICY_SECTIONS} />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
            <aside className="hidden lg:block lg:col-span-4 xl:col-span-3 lg:sticky lg:top-24 space-y-4">
              <LegalTocSidebar
                ariaLabel="Shipping and digital delivery table of contents"
                sections={POLICY_SECTIONS}
              />
              <SidebarDispatchCard />
              <LegalRelatedPoliciesCard currentPath="/shipping-policy" />
            </aside>

            <article className="lg:col-span-8 xl:col-span-9 min-w-0 rounded-2xl border border-slate-200/80 bg-white p-6 sm:p-8 shadow-xs divide-y divide-slate-200/75">
              {/* 1. Digital Products & Online Service Delivery */}
              <LegalSectionBlock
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
              </LegalSectionBlock>

              {/* 2. Physical Products & Hardware Shipping Within India */}
              <LegalSectionBlock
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
              </LegalSectionBlock>

              {/* 3. Shipping Charges & Serviceable Locations */}
              <LegalSectionBlock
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
              </LegalSectionBlock>

              {/* 4. Order Tracking & Shipment Updates */}
              <LegalSectionBlock id="tracking" icon={Search} title="4. Order Tracking & Shipment Updates">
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
              </LegalSectionBlock>

              {/* 5. Customer Responsibilities & Delivery Address */}
              <LegalSectionBlock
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
              </LegalSectionBlock>

              {/* 6. Delivery Attempts & Undelivered Shipments */}
              <LegalSectionBlock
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
              </LegalSectionBlock>

              {/* 7. Damaged, Missing or Incorrect Shipments */}
              <LegalSectionBlock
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
              </LegalSectionBlock>

              {/* 8. Shipping Delays & Exceptional Circumstances */}
              <LegalSectionBlock
                id="delays"
                icon={Clock}
                title="8. Shipping Delays & Exceptional Circumstances"
              >
                <p>
                  Force majeure events—including severe weather, courier strikes or operational disruptions, public
                  holidays, government restrictions, or regional closures—may affect transit timelines. Significant
                  shipment delays will be communicated reasonably.
                </p>
              </LegalSectionBlock>

              {/* 9. Third-Party Supplier & External Marketplace Orders */}
              <LegalSectionBlock
                id="third-party"
                icon={ExternalLink}
                title="9. Third-Party Supplier & External Marketplace Orders"
              >
                <p>
                  Purchases completed directly on external supplier, manufacturer, or marketplace websites are
                  fulfilled under that seller&apos;s shipping, tracking, and return policies; EI House does not control
                  external logistics or carrier operations.
                </p>
              </LegalSectionBlock>

              {/* 10. Contact & Delivery Assistance */}
              <LegalSectionBlock id="contact" icon={Mail} title="10. Contact & Delivery Assistance">
                <LegalContactBanner
                  eyebrow="Fulfilment & Logistics Support"
                  heading="Engineering Innovation House (EI House India)"
                  footerNote={
                    <p>
                      Please include your <strong>Full Name</strong>, <strong>Order ID / Transaction Reference</strong>,{' '}
                      <strong>registered email or mobile</strong>, <strong>AWB tracking number</strong> (if physical),
                      and a clear description of the issue.
                    </p>
                  }
                >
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
                </LegalContactBanner>
              </LegalSectionBlock>

              {/* 11. Relationship With Other Policies */}
              <LegalSectionBlock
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
              </LegalSectionBlock>

              {/* 12. Policy Updates */}
              <LegalSectionBlock id="updates" icon={RefreshCw} title="12. Policy Updates">
                <p>
                  Revisions to this Shipping &amp; Digital Delivery Policy are published on this page with an updated
                  &ldquo;Last Updated&rdquo; date. Please check back periodically for operational or courier updates.
                </p>
              </LegalSectionBlock>

              <LegalBottomCrossNav currentPath="/shipping-policy" />
            </article>
          </div>

          <div className="lg:hidden grid grid-cols-1 sm:grid-cols-2 gap-4 mt-8">
            <SidebarDispatchCard />
            <LegalRelatedPoliciesCard currentPath="/shipping-policy" />
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
