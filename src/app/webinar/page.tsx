import type { Metadata } from 'next';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { JsonLd } from '@/components/seo/JsonLd';
import { WebinarFormSection } from '@/components/webinar/WebinarFormSection';
import { WebinarSymposiumHub } from '@/components/webinar/WebinarSymposiumHub';
import { buildPageSocialMetadata, buildWebPageJsonLd, buildWebinarEventJsonLd } from '@/lib/seo';
import { sanitizeGoogleFormUrl } from '@/modules/webinar/webinar-config';
import { getPublicWebinarConfig } from '@/modules/webinar/webinar-server';
import { getPublicSymposiumEvents } from '@/modules/webinar/symposium-server';

export const revalidate = 300;

export const metadata: Metadata = buildPageSocialMetadata({
  title: 'Engineering Symposium, Live Webinars & R&D Colloquiums | EI House',
  description:
    'Join EI HOUSE live technical webinars, structured STM32/PCB engineering cohorts, and R&D colloquiums featuring real-time countdowns, full technical syllabi, and verifiable credentials.',
  path: '/webinar',
  image: '/images/og/community.png',
  imageAlt: 'Engineering Symposium, Live Webinars & R&D Colloquiums — EI House',
  keywords: [
    'Engineering Webinar Registration',
    'Live PCB Design & Simulation Webinar',
    'Online PCB & Embedded Workshop',
    'Virtual Circuit Lab Live Session',
    'Robotics & IoT Engineering Colloquium',
  ],
});

export default async function WebinarPage() {
  const [webinarConfig, symposium] = await Promise.all([
    getPublicWebinarConfig(),
    getPublicSymposiumEvents(),
  ]);
  const validFormUrl = sanitizeGoogleFormUrl(webinarConfig.formUrl);
  const hasActiveLegacyWebinar = Boolean(webinarConfig.isActive && validFormUrl);
  const flagship = symposium.flagship;

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFBFD]">
      <JsonLd
        data={buildWebPageJsonLd({
          name: 'Engineering Symposium, Live Webinars & R&D Colloquiums | EI House',
          description:
            'Register for EI House live worldwide technical webinars, structured STM32/PCB engineering cohorts, and research colloquiums.',
          path: '/webinar',
          breadcrumbName: 'Webinar',
        })}
      />
      <JsonLd
        data={buildWebinarEventJsonLd({
          title: hasActiveLegacyWebinar ? webinarConfig.title : flagship.title,
          description: hasActiveLegacyWebinar ? webinarConfig.description : flagship.description,
          dateBadge: hasActiveLegacyWebinar ? webinarConfig.dateBadge : '20 December 2026 · 5:00 PM IST',
          formUrl:
            (hasActiveLegacyWebinar && validFormUrl) ||
            flagship.externalRegistrationUrl ||
            'https://eihouseindia.in/webinar',
        })}
      />
      <SiteHeader />

      <main className="flex-1 flex flex-col">
        <WebinarSymposiumHub
          initialEvents={symposium.events}
          initialFlagship={flagship}
          legacyWebinarNode={
            hasActiveLegacyWebinar ? (
              <WebinarFormSection initialConfig={webinarConfig} variant="hero-card" />
            ) : undefined
          }
        />
      </main>

      <SiteFooter />
    </div>
  );
}
