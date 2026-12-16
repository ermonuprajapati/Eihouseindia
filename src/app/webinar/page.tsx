import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, Calendar, GraduationCap, Users } from 'lucide-react';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { Button } from '@/components/ui/button';
import { JsonLd } from '@/components/seo/JsonLd';
import { WebinarFormSection } from '@/components/webinar/WebinarFormSection';
import { buildPageSocialMetadata, buildWebPageJsonLd, buildWebinarEventJsonLd } from '@/lib/seo';
import { sanitizeGoogleFormUrl } from '@/modules/webinar/webinar-config';
import { getPublicWebinarConfig } from '@/modules/webinar/webinar-server';

export const revalidate = 300;

export const metadata: Metadata = buildPageSocialMetadata({
  title: 'Live Engineering Webinars & Virtual Lab Workshops | EI House',
  description:
    'Register for EI House live worldwide technical webinars, hands-on Virtual Engineering Lab sessions, PCB design workshops, and embedded systems bootcamps.',
  path: '/webinar',
  image: '/images/og/community.png',
  imageAlt: 'Live Engineering Webinars & Virtual Lab Workshops — EI House',
  keywords: [
    'Engineering Webinar Registration',
    'Online PCB & Embedded Workshop',
    'Virtual Circuit Lab Live Session',
    'Robotics & IoT Technical Webinar',
  ],
});

export default async function WebinarPage() {
  const webinarConfig = await getPublicWebinarConfig();
  const validFormUrl = sanitizeGoogleFormUrl(webinarConfig.formUrl);
  const hasActiveWebinar = Boolean(webinarConfig.isActive && validFormUrl);

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFBFD]">
      <JsonLd
        data={buildWebPageJsonLd({
          name: 'Live Engineering Webinars & Virtual Lab Workshops | EI House',
          description:
            'Register for EI House live worldwide technical webinars, hands-on Virtual Engineering Lab sessions, and hardware engineering workshops.',
          path: '/webinar',
          breadcrumbName: 'Webinar',
        })}
      />
      {hasActiveWebinar && validFormUrl && (
        <JsonLd
          data={buildWebinarEventJsonLd({
            title: webinarConfig.title,
            description: webinarConfig.description,
            dateBadge: webinarConfig.dateBadge,
            formUrl: validFormUrl,
          })}
        />
      )}
      <SiteHeader />

      <main className="flex-1">
        {hasActiveWebinar ? (
          <section className="py-14 sm:py-20 border-b border-slate-200 bg-[#FAFBFD]">
            <div className="mx-auto max-w-2xl px-4 sm:px-6 lg:px-8 space-y-6">
              <div className="text-center space-y-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 border border-amber-200 px-3 py-0.5 text-xs font-semibold text-[#B45309]">
                  <Calendar className="h-3.5 w-3.5" />
                  <span>EI House Live Webinar</span>
                </span>
                <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0B1528] tracking-tight">
                  Live Engineering Webinar Registration
                </h1>
              </div>
              <WebinarFormSection initialConfig={webinarConfig} variant="hero-card" />
            </div>
          </section>
        ) : (
          <section className="py-16 sm:py-24 border-b border-slate-200 bg-[#FAFBFD]">
            <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
              <div className="rounded-2xl border border-slate-200 bg-white p-8 sm:p-12 text-center shadow-sm space-y-6">
                <div className="mx-auto inline-flex items-center gap-2 rounded-full bg-slate-100 border border-slate-200 px-3.5 py-1 text-xs font-semibold text-slate-700">
                  <Calendar className="h-3.5 w-3.5 text-[#F59E0B]" />
                  <span>EI House Webinars</span>
                </div>
                <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-[#0B1528] tracking-tight">
                  No active webinar scheduled right now
                </h1>
                <p className="text-sm sm:text-base text-slate-600 max-w-xl mx-auto leading-relaxed">
                  Check back soon for our next live hardware &amp; Virtual Engineering Lab session, or explore our practical courses and engineering community.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                  <Button asChild size="lg" className="bg-[#172D4D] hover:bg-[#0B1528] text-white">
                    <Link href="/learn">
                      <GraduationCap className="h-4 w-4 mr-2" />
                      <span>Explore Courses</span>
                      <ArrowRight className="h-4 w-4 ml-1.5" />
                    </Link>
                  </Button>
                  <Button asChild variant="outline" size="lg">
                    <Link href="/community">
                      <Users className="h-4 w-4 mr-2" />
                      <span>Visit Community</span>
                    </Link>
                  </Button>
                </div>
              </div>
            </div>
          </section>
        )}
      </main>

      <SiteFooter />
    </div>
  );
}
