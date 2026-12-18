import type { Metadata } from 'next';
import { permanentRedirect } from 'next/navigation';
import { buildPageSocialMetadata } from '@/lib/seo';

export const metadata: Metadata = buildPageSocialMetadata({
  title: 'Technical Articles — Electronics, Embedded Systems, PCB & Robotics',
  description:
    'Explore peer-reviewed articles across electronics components, semiconductor technology, embedded systems, robotics, and AI.',
  path: '/articles',
  image: '/images/hero-semiconductor.jpg',
  imageWidth: 1376,
  imageHeight: 768,
  imageAlt: 'EI House Engineering Blog & Technical Dispatches',
});

export default function BlogIndexPage() {
  permanentRedirect('/articles');
}
