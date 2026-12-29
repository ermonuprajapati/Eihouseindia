import Link from 'next/link';
import Image from 'next/image';
import { SITE_CONFIG } from '@/config/site';
import { INITIAL_CATEGORIES } from '@/config/categories';

const ECOSYSTEM_LINKS = [
  { label: 'Learn & Training', href: '/learn' },
  { label: 'Live Webinars', href: '/webinar' },
  { label: 'Projects & Prototypes', href: '/projects' },
  { label: 'Store & Hardware', href: '/products' },
  { label: 'Engineering Tools & Calculators', href: '/tools' },
  { label: 'Engineering Library & Specs', href: '/library' },
  { label: 'Component Datasheets Finder', href: '/datasheets' },
  { label: 'R&D & Engineering Services', href: '/services' },
  { label: 'Community & Network', href: '/community' },
  { label: 'College Innovation Labs', href: '/partnerships' },
] as const;

const COMPANY_LINKS = [
  { label: 'About EI House', href: '/about', nofollow: false },
  { label: 'Founder & Leadership', href: '/about#founder', nofollow: false },
  { label: 'Institutional Partnerships', href: '/partnerships', nofollow: false },
  { label: 'Component Directory', href: '/components', nofollow: false },
  { label: 'Write for EI House', href: '/community', nofollow: false },
] as const;

const LEGAL_POLICY_LINKS = [
  { label: 'Privacy Policy', href: '/privacy-policy' },
  { label: 'Terms & Conditions', href: '/terms' },
  { label: 'Disclaimer', href: '/disclaimer' },
  { label: 'Cookie Policy', href: '/cookie-policy' },
  { label: 'Refund Policy', href: '/refund-policy' },
  { label: 'Shipping & Delivery', href: '/shipping-policy' },
  { label: 'Community Standards', href: '/community-guidelines' },
  { label: 'Contact Us', href: '/contact' },
] as const;

const FOOTER_HEADING_CLASS =
  'font-mono text-[11px] font-semibold tracking-[0.16em] uppercase text-slate-400';
const FOOTER_LINK_CLASS =
  'inline-block py-1 text-sm text-slate-300/85 hover:text-white transition-colors duration-150';

export function SiteFooter() {
  const primaryCategories = INITIAL_CATEGORIES.slice(0, 6);

  return (
    <footer className="relative overflow-hidden border-t border-white/10 bg-[#05080F] text-slate-300">
      {/* Top 1px Gradient Accent Line */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#1D4ED8]/60 to-transparent"
      />
      {/* Subtle Dark Architectural Radial Glow Behind Brand Column */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -left-24 h-80 w-80 rounded-full bg-[radial-gradient(circle,rgba(29,78,216,0.14)_0%,transparent_70%)] blur-2xl"
      />

      <div className="relative z-10 mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-12 lg:gap-8">
          {/* 1. Brand & Institutional Identity */}
          <div className="sm:col-span-2 lg:col-span-4 space-y-4 min-w-0">
            <Link
              href="/"
              prefetch={false}
              className="font-display text-xl font-bold tracking-tight text-white inline-flex items-center gap-2.5"
            >
              <Image
                src="/images/logo.png"
                alt="EI HOUSE Logo"
                width={36}
                height={36}
                sizes="36px"
                className="h-9 w-9 object-contain rounded bg-white p-0.5 shrink-0"
              />
              <div className="flex flex-col min-w-0">
                <span className="leading-tight text-white font-extrabold text-lg">EI HOUSE</span>
                <span className="text-[10px] tracking-wider font-semibold text-[#F59E0B] uppercase">
                  ENGINEERING INNOVATION HOUSE
                </span>
              </div>
            </Link>

            <p className="text-sm font-semibold text-[#F59E0B] tracking-wide">{SITE_CONFIG.tagline}</p>
            <p className="text-xs text-slate-400 font-mono">{SITE_CONFIG.subtitle}</p>
            <p className="text-sm leading-relaxed text-slate-300/85 max-w-md">
              A global engineering education, hardware R&amp;D, and innovation platform offering a free online
              virtual electronics lab, 8,880+ component datasheets, hardware kits, R&amp;D services, and an
              international makers community.
            </p>

            {/* Compact Dark Pill / Card Block */}
            <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3.5 text-xs space-y-2 max-w-sm">
              <div className="inline-flex items-center gap-2 font-mono text-[11px] text-emerald-300">
                <span aria-hidden="true" className="h-2 w-2 rounded-full bg-emerald-400 shrink-0" />
                <span>8,880+ Datasheets Online</span>
              </div>
              <p className="text-slate-300">India &middot; Global Engineering Platform</p>
              <p>
                <a
                  href={`mailto:${SITE_CONFIG.contactEmail}`}
                  className="font-mono text-slate-200 hover:text-white underline transition-colors duration-150 break-all"
                >
                  {SITE_CONFIG.contactEmail}
                </a>
              </p>
            </div>
          </div>

          {/* 2. ECOSYSTEM */}
          <div className="lg:col-span-3 min-w-0">
            <h3 className={`${FOOTER_HEADING_CLASS} mb-4`}>Ecosystem</h3>
            <ul className="space-y-1">
              <li>
                <Link
                  href="/engineering-lab"
                  prefetch={false}
                  className="inline-flex flex-wrap items-center gap-1.5 py-1 text-sm text-[#F59E0B] font-semibold hover:text-white transition-colors duration-150"
                >
                  <span>EI House Engineering Lab</span>
                  <span className="text-[10px] bg-blue-600/35 text-blue-200 border border-blue-400/40 px-1.5 py-0.5 rounded font-mono">
                    Online EDA
                  </span>
                </Link>
              </li>
              {ECOSYSTEM_LINKS.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} prefetch={false} className={FOOTER_LINK_CLASS}>
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* 3. KNOWLEDGE & COMPANY */}
          <div className="lg:col-span-3 space-y-6 min-w-0">
            <div>
              <h3 className={`${FOOTER_HEADING_CLASS} mb-3`}>Knowledge</h3>
              <ul className="space-y-1">
                <li>
                  <Link href="/articles" prefetch={false} className={FOOTER_LINK_CLASS}>
                    Technical Blog
                  </Link>
                </li>
                {primaryCategories.map((cat) => (
                  <li key={cat.id}>
                    <Link href={`/category/${cat.slug}`} prefetch={false} className={FOOTER_LINK_CLASS}>
                      {cat.name}
                    </Link>
                  </li>
                ))}
                <li>
                  <Link href="/search" rel="nofollow" prefetch={false} className={FOOTER_LINK_CLASS}>
                    Universal Search
                  </Link>
                </li>
              </ul>
            </div>

            <div className="pt-4 border-t border-white/10">
              <h3 className={`${FOOTER_HEADING_CLASS} mb-3`}>Company</h3>
              <ul className="space-y-1">
                {COMPANY_LINKS.map((item) => (
                  <li key={`${item.href}-${item.label}`}>
                    <Link
                      href={item.href}
                      rel={item.nofollow ? 'nofollow' : undefined}
                      prefetch={false}
                      className={FOOTER_LINK_CLASS}
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* 4. LEGAL & POLICIES */}
          <div className="lg:col-span-2 min-w-0">
            <h3 className={`${FOOTER_HEADING_CLASS} mb-4`}>Legal &amp; Policies</h3>
            <nav aria-label="Legal and policies">
              <ul className="space-y-1">
                {LEGAL_POLICY_LINKS.map((item) => (
                  <li key={item.href}>
                    <Link href={item.href} prefetch={false} className={FOOTER_LINK_CLASS}>
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
        </div>

        {/* Minimal Executive Bottom Bar */}
        <div className="mt-12 border-t border-white/10 pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-slate-400">
          <p>
            &copy; {new Date().getFullYear()} {SITE_CONFIG.name} &middot; {SITE_CONFIG.tagline} All rights reserved.
          </p>
          <p>Built for Engineers &amp; Innovators &middot; {SITE_CONFIG.entity.country}</p>
        </div>
      </div>
    </footer>
  );
}
