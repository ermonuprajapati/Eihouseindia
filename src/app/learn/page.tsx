import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import Image from 'next/image';
import {
  Clock,
  Award,
  Layers,
  CheckCircle2,
  Cpu,
  Bot,
  Zap,
  ArrowRight,
  Send,
} from 'lucide-react';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { Button } from '@/components/ui/button';
import { buildCourseListJsonLd, buildPageSocialMetadata, buildWebPageJsonLd } from '@/lib/seo';
import { JsonLd } from '@/components/seo/JsonLd';
import { FullBleedHero } from '@/components/ui/FullBleedHero';
import { ScrollReveal } from '@/components/ui/ScrollReveal';
import { HeroBlueprintGrid } from '@/components/animations/HeroBlueprintGrid';
import { getPublicWebinarConfig } from '@/modules/webinar/webinar-server';

const WebinarFormSection = dynamic(
  () => import('@/components/webinar/WebinarFormSection').then((m) => m.WebinarFormSection),
  { loading: () => <div className="h-28 w-full rounded-xl bg-slate-100 animate-pulse" /> }
);

const CredentialVerificationSection = dynamic(
  () => import('@/components/learn/CredentialVerificationSection').then((m) => m.CredentialVerificationSection),
  {
    loading: () => (
      <div className="py-14 sm:py-16 bg-slate-50 border-b border-slate-200">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <div className="h-32 w-full rounded-2xl border border-slate-200 bg-white animate-pulse" />
        </div>
      </div>
    ),
  }
);

export const revalidate = 86400;

export const metadata: Metadata = buildPageSocialMetadata({
  title: 'Engineering & STEM Courses — Embedded Systems, IoT, Robotics & PCB Design',
  description:
    'Hands-on 45-day engineering programs, live online labs, and certifications in Embedded Systems (STM32/ESP32), IoT, Robotics, KiCad PCB Design, and Industrial Automation.',
  path: '/learn',
  image: '/images/learn/learn-hero.jpg',
  imageWidth: 1200,
  imageHeight: 800,
  imageAlt: 'Engineering & STEM Courses — Learn with EI House',
  keywords: [
    'Embedded Systems Course',
    'STM32 & ESP32 Training',
    'PCB Design Course',
    'IoT & Robotics Engineering Program',
    'STEM Practical Engineering Certification',
  ],
});

export default async function LearnPage() {
  const webinarConfig = await getPublicWebinarConfig();
  const courses = [
    {
      id: 'embedded-systems-stm32-esp32',
      title: 'Advanced Embedded Systems & Firmware Development',
      badge: 'Flagship 45-Day Program',
      duration: '45 Days / 90 Hours',
      level: 'Beginner to Advanced',
      image: '/images/learn/embedded-systems-dev.jpg',
      modes: ['Online Live Sessions', 'Offline Hands-on Lab'],
      description:
        'Master ARM Cortex-M architecture, STM32 registers, HAL drivers, FreeRTOS multi-threading, and ESP32 dual-core programming with real hardware debugging.',
      highlights: [
        'STM32F4 / ESP32 development hardware included',
        'Bare-metal C and RTOS task scheduling',
        'Hardware protocols: I2C, SPI, UART, CAN, DMA',
        'Live bench debugging with logic analyzers',
      ],
      icon: Cpu,
    },
    {
      id: 'iot-cloud-automation',
      title: 'Industrial Internet of Things (IoT) & Cloud Solutions',
      badge: 'Popular Training',
      duration: '45 Days / 80 Hours',
      level: 'Intermediate',
      modes: ['Online', 'Offline Lab'],
      description:
        'Architect end-to-end IoT sensor nodes, secure MQTT communication, AWS IoT Core / Firebase telemetry pipelines, and real-time dashboard visualization.',
      highlights: [
        'Wi-Fi, BLE, and LoRaWAN long-range telemetry',
        'Security: TLS certificate authentication on MCUs',
        'OTA (Over-The-Air) remote firmware updates',
        'Production edge-to-cloud hardware project',
      ],
      icon: Zap,
    },
    {
      id: 'robotics-ros2-autonomous',
      title: 'Robotics Engineering & Autonomous Systems',
      badge: 'Hands-on Hardware',
      duration: '45 Days / 90 Hours',
      level: 'All Levels',
      modes: ['Offline Lab Focused'],
      description:
        'Build multi-axis robotic arms, mobile rover kinematics, motor drivers, PID speed control, LiDAR mapping, and ROS 2 simulation & node development.',
      highlights: [
        'Custom 4WD rover and 6-DOF arm assembly',
        'Motor control: PWM, encoders, stepper drivers',
        'LiDAR integration & obstacle avoidance',
        'Comprehensive capstone robotics build',
      ],
      icon: Bot,
    },
    {
      id: 'pcb-design-fabrication',
      title: 'Professional Multi-Layer PCB Design & DFM',
      badge: 'Industry Essential',
      duration: '30 Days / 60 Hours',
      level: 'Beginner to Industry',
      modes: ['Online & Workshop'],
      description:
        'From schematic capture in KiCad / Altium to 4-layer high-speed differential routing, impedance matching, power plane decoupling, and fabrication Gerber generation.',
      highlights: [
        'Schematic design and component footprint creation',
        'Signal integrity, return paths, and EMC basics',
        'Bill of Materials (BOM) & fabrication outputs',
        'Students manufacture their own physical PCB',
      ],
      icon: Layers,
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFBFD]">
      <JsonLd
        data={buildWebPageJsonLd({
          name: 'Engineering & STEM Courses — Embedded Systems, IoT, Robotics & PCB Design',
          description:
            'Hands-on 45-day engineering programs, live online labs, and certifications in Embedded Systems (STM32/ESP32), IoT, Robotics, KiCad PCB Design, and Industrial Automation.',
          path: '/learn',
          breadcrumbName: 'Learn & Training',
        })}
      />
      <JsonLd data={buildCourseListJsonLd(courses)} />
      <SiteHeader />

      <main className="flex-1">
        {/* Full-Bleed Hero */}
        <FullBleedHero
          imageSrc="/images/heroes/learn-flagship-hero.webp"
          imageAlt="EI House Engineering Education and 45-Day Practical Hardware Training Workbench"
          imageClassName="opacity-55 object-center lg:object-[72%_center]"
        >
          <div className="space-y-5">
            <span className="inline-block text-xs font-bold uppercase tracking-wider text-[#F59E0B]">
              EI House Education &amp; STEM Platform
            </span>
            <h1 className="font-display text-4xl sm:text-5xl font-bold text-white tracking-[-0.025em] leading-[1.08] text-balance">
              Master Real Engineering On The Bench.
            </h1>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-2xl">
              We believe engineering cannot be learned through slides alone. Our structured practical training,
              hardware kits, and offline lab environments give you the skills needed to design, build, and debug
              real-world technology.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Button asChild size="lg" className="bg-white text-[#0B1528] hover:bg-slate-100 font-semibold ei-btn-glow">
                <a href="#courses">
                  <span>View Courses</span>
                  <ArrowRight className="h-4 w-4 ml-1.5" />
                </a>
              </Button>
              <Button asChild variant="outline" size="lg" className="border-white/25 bg-white/5 text-white hover:bg-white/10 hover:text-white">
                <Link href="/contact?subject=Institutional%20Training%20&%20College%20Lab%20Proposal">Institutional &amp; College Inquiries</Link>
              </Button>
            </div>
          </div>
        </FullBleedHero>

        {/* Admin-Controlled Thin Highlighted Webinar Registration Strip */}
        <WebinarFormSection initialConfig={webinarConfig} variant="strip" />

        {/* The 45-Day Training Model Features */}
        <section className="py-12 border-b border-slate-200 bg-slate-50 ei-grid-surface">
          <ScrollReveal className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="flex items-start gap-4 p-5 rounded-2xl bg-white border border-slate-200/80 shadow-2xs ei-card-interactive">
                <div className="h-10 w-10 rounded-lg bg-[#172D4D]/10 flex items-center justify-center text-[#172D4D] shrink-0">
                  <Clock className="h-5 w-5" />
                </div>
                <div>
                  <h4 className="font-bold text-[#0B1528] text-sm">Flexible 45-Day Model</h4>
                  <p className="text-xs text-slate-600 mt-1">Morning and evening batches with comprehensive curriculum and weekend lab options.</p>
                </div>
              </div>

              <a
                href="#verify-certificate"
                className="flex items-start gap-4 p-5 rounded-2xl bg-white border border-slate-200/80 hover:border-amber-300 shadow-2xs ei-card-interactive group"
              >
                <div className="h-10 w-10 rounded-lg bg-[#F59E0B]/10 flex items-center justify-center text-[#F59E0B] shrink-0">
                  <Award className="h-5 w-5" />
                </div>
                <div>
                  <h4 className="font-bold text-[#0B1528] text-sm group-hover:text-[#1D4ED8] transition-colors">
                    Verified Certification
                  </h4>
                  <p className="text-xs text-slate-600 mt-1">
                    Earn an industry-recognized credential backed by evaluation. Verify an issued link &rarr;
                  </p>
                </div>
              </a>

              <div className="flex items-start gap-4 p-5 rounded-2xl bg-white border border-slate-200/80 shadow-2xs ei-card-interactive">
                <div className="h-10 w-10 rounded-lg bg-[#172D4D]/10 flex items-center justify-center text-[#172D4D] shrink-0">
                  <Cpu className="h-5 w-5" />
                </div>
                <div>
                  <h4 className="font-bold text-[#0B1528] text-sm">Hardware Kits Included</h4>
                  <p className="text-xs text-slate-600 mt-1">Students receive real development boards, sensors, and cables to keep and build with.</p>
                </div>
              </div>
            </div>
          </ScrollReveal>
        </section>

        {/* Courses Listing */}
        <section id="courses" className="py-16 sm:py-20 border-b border-slate-200 bg-white">
          <ScrollReveal className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-12">
            <div className="text-center max-w-2xl mx-auto space-y-3">
              <span className="text-xs font-bold uppercase tracking-wider text-[#B45309]">
                Curriculum
              </span>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#0B1528]">
                Featured Practical Courses
              </h2>
              <p className="text-sm sm:text-base text-slate-600">
                Designed for engineers, diploma holders, STEM students, and technology enthusiasts seeking real bench skills.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {courses.map((course) => {
                const IconComponent = course.icon;
                return (
                  <div
                    key={course.id}
                    className="rounded-2xl border border-slate-200/80 bg-white p-6 sm:p-8 flex flex-col justify-between space-y-6 ei-card-interactive"
                  >
                    <div className="space-y-4">
                      <div className="flex items-center justify-between gap-3">
                        <span className="rounded-full bg-[#172D4D]/10 text-[#172D4D] text-xs font-bold px-3 py-1">
                          {course.badge}
                        </span>
                        <span className="text-xs font-semibold text-slate-500">{course.duration}</span>
                      </div>

                      {course.image && (
                        <div className="overflow-hidden rounded-xl border border-slate-200 shadow-sm">
                          <Image
                            src={course.image}
                            alt={course.title}
                            width={690}
                            height={517}
                            className="aspect-[16/9] w-full object-cover hover:scale-[1.03] transition-transform duration-300"
                          />
                        </div>
                      )}

                      <div className="flex items-start gap-3.5">
                        <div className="h-11 w-11 rounded-xl bg-[#172D4D] text-white flex items-center justify-center shrink-0">
                          <IconComponent className="h-5 w-5 text-[#F59E0B]" />
                        </div>
                        <div>
                          <h3 className="font-display text-xl font-bold text-[#0B1528]">{course.title}</h3>
                          <p className="text-xs text-[#B45309] font-semibold mt-0.5">Level: {course.level}</p>
                        </div>
                      </div>

                      <p className="text-sm text-slate-600 leading-relaxed">{course.description}</p>

                      <div className="space-y-2 pt-2 border-t border-slate-200">
                        <p className="text-xs font-bold uppercase tracking-wider text-slate-700">What You Build & Master:</p>
                        <ul className="space-y-1.5 text-xs sm:text-sm text-slate-600">
                          {course.highlights.map((h, idx) => (
                            <li key={idx} className="flex items-start gap-2">
                              <CheckCircle2 className="h-4 w-4 text-[#F59E0B] shrink-0 mt-0.5" />
                              <span>{h}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                      <div className="flex flex-wrap gap-1.5">
                        {course.modes.map((m, idx) => (
                          <span key={idx} className="text-[11px] font-medium bg-white border border-slate-200 rounded px-2 py-0.5 text-slate-700">
                            {m}
                          </span>
                        ))}
                      </div>
                      <Button asChild size="sm" className="bg-[#172D4D] hover:bg-[#0B1528] text-white">
                        <Link href={`/contact?subject=Course%20Enrollment%20for%20${encodeURIComponent(course.title)}`}>
                          <span>Enroll in Course</span>
                          <ArrowRight className="h-3.5 w-3.5 ml-1" />
                        </Link>
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          </ScrollReveal>
        </section>

        {/* Universal Digital Credential Verification */}
        <Suspense fallback={null}>
          <CredentialVerificationSection />
        </Suspense>

        {/* Enrollment & Inquiries CTA */}
        <section className="relative overflow-hidden py-16 sm:py-20 bg-[#0B1528] text-white border-y border-white/10">
          <Image
            src="/images/learn/learn-hero.jpg"
            alt=""
            aria-hidden="true"
            fill
            sizes="100vw"
            className="object-cover object-center opacity-20 pointer-events-none"
          />
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B1528] via-[#0B1528]/85 to-[#0B1528]/75" />
          <HeroBlueprintGrid variant="dark" className="opacity-40" />
          <ScrollReveal className="mx-auto max-w-4xl px-4 text-center space-y-6 relative z-10">
            <span className="text-xs font-mono uppercase tracking-widest text-[#F59E0B]">
              Ready to level up your engineering skills?
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-bold">
              Join The Next Hands-on Batch at EI House
            </h2>
            <p className="text-sm sm:text-base text-slate-300 max-w-2xl mx-auto leading-relaxed">
              We offer personalized batch timings, college group discounts, and dedicated project mentoring.
              Speak with our training coordinator to review syllabus details and hardware kit options.
            </p>
            <div className="pt-2 flex flex-wrap justify-center gap-4">
              <Button asChild size="lg" className="bg-[#F59E0B] hover:bg-[#D97706] text-[#0B1528] font-bold ei-btn-glow">
                <Link href="/contact?subject=Institutional%20Batch%20Training%20Proposal">
                  <span>Institutional Batch &amp; Training Inquiry</span>
                  <Send className="h-4 w-4 ml-1.5" />
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg" className="text-white border-slate-700 hover:bg-slate-800">
                <Link href="/about">Learn About EI House</Link>
              </Button>
            </div>
          </ScrollReveal>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
