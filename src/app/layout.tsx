import React, { Suspense } from 'react';
import type { Metadata, Viewport } from 'next';
import { Space_Grotesk, Plus_Jakarta_Sans, JetBrains_Mono } from 'next/font/google';
import Script from 'next/script';
import { Toaster } from 'sonner';
import { SafeAnalytics } from '@/components/analytics/SafeAnalytics';
import { AuthProvider } from '@/modules/auth/auth-context';
import { SITE_CONFIG } from '@/config/site';
import { JsonLd } from '@/components/seo/JsonLd';
import { SiteTrafficTracker } from '@/components/analytics/SiteTrafficTracker';
import { RouteProgressBar } from '@/components/layout/RouteProgressBar';
import { AppLayoutShell } from '@/components/layout/AppLayoutShell';
import { buildOrganizationJsonLd, buildWebsiteJsonLd, getCanonicalBaseUrl } from '@/lib/seo';
import './globals.css';

const spaceGrotesk = Space_Grotesk({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-space-grotesk',
  display: 'swap',
});

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-plus-jakarta',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
});

export const viewport: Viewport = {
  themeColor: '#0B1528',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  viewportFit: 'cover',
};

const canonicalBaseUrl = getCanonicalBaseUrl();
const metadataBaseUrl = new URL(canonicalBaseUrl);

export const metadata: Metadata = {
  metadataBase: metadataBaseUrl,
  title: {
    default: `${SITE_CONFIG.name} — ${SITE_CONFIG.tagline}`,
    template: `%s | ${SITE_CONFIG.name}`,
  },
  description: SITE_CONFIG.description,
  manifest: '/manifest.webmanifest',
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: '48x48', type: 'image/x-icon' },
      { url: '/favicon-48x48.png', sizes: '48x48', type: 'image/png' },
      { url: '/favicon-96x96.png', sizes: '96x96', type: 'image/png' },
      { url: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icon.png', sizes: '512x512', type: 'image/png' },
      { url: '/favicon-32x32.png', sizes: '32x32', type: 'image/png' },
      { url: '/favicon-16x16.png', sizes: '16x16', type: 'image/png' },
      { url: '/android-chrome-192x192.png', sizes: '192x192', type: 'image/png' },
      { url: '/android-chrome-512x512.png', sizes: '512x512', type: 'image/png' },
    ],
    shortcut: [{ url: '/favicon.ico', type: 'image/x-icon' }],
    apple: [
      { url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' },
    ],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: SITE_CONFIG.name,
  },
  keywords: [
    'Engineering Innovation House',
    'EI House',
    'EI House India',
    'EIHOUSE',
    'Online Circuit Simulator',
    'Interactive PCB Design Studio',
    '3D Virtual Breadboard Simulator',
    'Electronic Component Datasheet Finder',
    'Embedded Systems Engineering',
    'STM32 & ESP32 Tutorials',
    'Hardware Prototyping & R&D',
    'Robotics & Industrial Automation',
    'IoT Engineering & Firmware',
    'Electronics Engineering Calculators',
    'Semiconductor Technology',
    'STEM & Engineering Education',
    'Monu Prajapati',
    'Er Monu Prajapati',
  ],
  alternates: {
    types: {
      'application/rss+xml': '/feed.xml',
    },
  },
  authors: [
    { name: 'Monu Prajapati', url: `${canonicalBaseUrl}/about#founder` },
    { name: SITE_CONFIG.name, url: canonicalBaseUrl },
  ],
  creator: SITE_CONFIG.name,
  publisher: SITE_CONFIG.name,
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  verification: {
    google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION || undefined,
  },
  openGraph: {
    type: 'website',
    locale: 'en_US',
    alternateLocale: ['en_IN', 'en_GB'],
    siteName: SITE_CONFIG.name,
    title: `${SITE_CONFIG.name} — Online Circuit Lab, Datasheets & Hardware R&D`,
    description: SITE_CONFIG.description,
    images: [
      {
        url: '/images/og/home-hero.png',
        width: 1200,
        height: 630,
        alt: `${SITE_CONFIG.name} — ${SITE_CONFIG.tagline}`,
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: `${SITE_CONFIG.name} — Online Circuit Lab, Datasheets & Hardware R&D`,
    description: SITE_CONFIG.description,
    images: ['/images/og/home-hero.png'],
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${spaceGrotesk.variable} ${plusJakartaSans.variable} ${jetbrainsMono.variable}`}
    >
      <head>
        <link rel="preconnect" href="https://res.cloudinary.com" crossOrigin="anonymous" />
        <link rel="dns-prefetch" href="https://res.cloudinary.com" />
        <link rel="preconnect" href="https://cdn.jsdelivr.net" crossOrigin="anonymous" />
        <link rel="dns-prefetch" href="https://cdn.jsdelivr.net" />
        <Script id="google-analytics-gtm" strategy="lazyOnload">
          {`
            (function() {
              if (navigator.webdriver || /Chrome-Lighthouse|Headless/i.test(navigator.userAgent)) return;
              if (window.location.pathname && window.location.pathname.indexOf('/credentials') === 0) return;
              if (window.location.search && /(?:^|[?&])(verify|token)=/i.test(window.location.search)) return;
              var loaded = false;
              function loadGtm() {
                if (loaded) return;
                loaded = true;
                window.dataLayer = window.dataLayer || [];
                function gtag(){dataLayer.push(arguments);}
                gtag('js', new Date());
                var f = document.getElementsByTagName('script')[0],
                    j = document.createElement('script');
                j.async = true;
                j.src = 'https://www.googletagmanager.com/gtm.js?id=GTM-NGT8B6V8';
                f.parentNode.insertBefore(j, f);
              }
              ['scroll', 'pointerdown', 'touchstart', 'keydown', 'mousemove'].forEach(function(ev) {
                window.addEventListener(ev, loadGtm, { once: true, passive: true });
              });
            })();
          `}
        </Script>
      </head>
      <body suppressHydrationWarning className="min-h-screen bg-[#FAFBFD] text-[#0B1528] antialiased min-w-0 w-full">
        <Suspense fallback={null}>
          <RouteProgressBar />
        </Suspense>
        <JsonLd data={buildOrganizationJsonLd()} />
        <JsonLd data={buildWebsiteJsonLd()} />
        <AuthProvider>
          <SiteTrafficTracker />
          <AppLayoutShell>{children}</AppLayoutShell>
          <Toaster position="bottom-right" richColors closeButton />
        </AuthProvider>
        <SafeAnalytics />
        {process.env.NODE_ENV !== 'development' && (
          <Script
            id="google-adsense-loader"
            strategy="lazyOnload"
            dangerouslySetInnerHTML={{
              __html: `
              (function() {
                var h = window.location.hostname || '';
                if (h === 'localhost' || h === '127.0.0.1' || h === '::1' || h === '[::1]') return;
                var p = window.location.pathname || '';
                var s = window.location.search || '';
                if (p === '/credentials' || p.indexOf('/credentials/') === 0) return;
                if (s && /(?:^|[?&])(verify|token)=/i.test(s)) return;
                var el = document.createElement('script');
                el.async = true;
                el.crossOrigin = 'anonymous';
                el.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-9890536229766150';
                document.head.appendChild(el);
              })();
            `,
            }}
          />
        )}
      </body>
    </html>
  );
}
