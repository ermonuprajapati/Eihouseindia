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
  { label: 'Write for EI House', href: '/dashboard/editor', nofollow: true },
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

export function SiteFooter() {
  const primaryCategories = INITIAL_CATEGORIES.slice(0, 6);

  return (
    <footer className="relative border-t border-white/10 bg-[#05080F] text-slate-300">
      {/* Subtle 1px Top Gradient Hairline */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#1D4ED8]/50 to-transparent"
      />

      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-12">
          {/* 1. Brand Column */}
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
                  Engineering Innovation House
                </span>
              </div>
            </Link>

            <p className="text-sm font-semibold text-[#F59E0B] tracking-wide">{SITE_CONFIG.tagline}</p>
            <p className="text-xs text-slate-400 font-mono">{SITE_CONFIG.subtitle}</p>
            <p className="text-sm leading-relaxed text-slate-300 max-w-md">
              A global engineering education, hardware R&amp;D, and innovation platform offering a free online
              virtual electronics lab, 8,880+ component datasheets, hardware kits, R&amp;D services, and an
              international makers community.
            </p>

            <div className="pt-3 text-xs text-slate-300 space-y-2 border-t border-white/10">
              <p className="text-slate-300">
                {SITE_CONFIG.entity.legalType} &middot; {SITE_CONFIG.entity.country}
              </p>
              <p>
                Email:{' '}
                <a
                  href={`mailto:${SITE_CONFIG.contactEmail}`}
                  className="font-mono text-slate-200 hover:text-white underline py-0.5 inline-block break-all"
                >
                  {SITE_CONFIG.contactEmail}
                </a>
              </p>
              <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] font-mono text-slate-200">
                <span aria-hidden="true" className="h-2 w-2 rounded-full bg-emerald-400 shrink-0" />
                <span>8,880+ Datasheets Online</span>
              </div>
            </div>
          </div>

          {/* 2. ECOSYSTEM */}
          <div className="lg:col-span-3 min-w-0">
            <h3 className="font-mono text-[11px] font-semibold tracking-[0.16em] uppercase text-slate-400 mb-4">
              Ecosystem
            </h3>
            <ul className="space-y-1.5 text-sm">
              <li>
                <Link
                  href="/engineering-lab"
                  prefetch={false}
                  className="inline-flex flex-wrap items-center gap-1.5 py-1 text-[#F59E0B] font-semibold hover:text-white transition-colors"
                >
                  <span>EI HOUSE Engineering Lab</span>
                  <span className="text-[10px] bg-blue-600/35 text-blue-200 border border-blue-400/40 px-1.5 py-0.5 rounded font-mono">
                    Online EDA
                  </span>
                </Link>
              </li>
              {ECOSYSTEM_LINKS.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    prefetch={false}
                    className="inline-block py-1 text-slate-300 hover:text-white transition-colors"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* 3. KNOWLEDGE & COMPANY */}
          <div className="lg:col-span-3 space-y-6 min-w-0">
            <div>
              <h3 className="font-mono text-[11px] font-semibold tracking-[0.16em] uppercase text-slate-400 mb-3">
                Knowledge
              </h3>
              <ul className="space-y-1 text-sm">
                <li>
                  <Link
                    href="/articles"
                    prefetch={false}
                    className="inline-block py-1 text-slate-300 hover:text-white transition-colors"
                  >
                    Technical Blog
                  </Link>
                </li>
                {primaryCategories.map((cat) => (
                  <li key={cat.id}>
                    <Link
                      href={`/category/${cat.slug}`}
                      prefetch={false}
                      className="inline-block py-1 text-slate-300 hover:text-white transition-colors"
                    >
                      {cat.name}
                    </Link>
                  </li>
                ))}
                <li>
                  <Link
                    href="/search"
                    prefetch={false}
                    className="inline-block py-1 text-slate-300 hover:text-white transition-colors"
                  >
                    Universal Search
                  </Link>
                </li>
              </ul>
            </div>

            <div className="pt-4 border-t border-white/10">
              <h3 className="font-mono text-[11px] font-semibold tracking-[0.16em] uppercase text-slate-400 mb-3">
                Company
              </h3>
              <ul className="space-y-1 text-sm">
                {COMPANY_LINKS.map((item) => (
                  <li key={`${item.href}-${item.label}`}>
                    <Link
                      href={item.href}
                      rel={item.nofollow ? 'nofollow' : undefined}
                      prefetch={false}
                      className="inline-block py-1 text-slate-300 hover:text-white transition-colors"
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
            <h3 className="font-mono text-[11px] font-semibold tracking-[0.16em] uppercase text-slate-400 mb-4">
              Legal &amp; Policies
            </h3>
            <nav aria-label="Legal and policies">
              <ul className="space-y-1.5 text-sm">
                {LEGAL_POLICY_LINKS.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      prefetch={false}
                      className="inline-block py-1 text-slate-300 hover:text-white transition-colors"
                    >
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
