'use client';

import React, { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';

export interface ScrollRevealProps {
  children: React.ReactNode;
  className?: string;
  /** Optional stagger delay in milliseconds */
  delay?: number;
}

/**
 * Lightweight, zero-dependency, GPU-composited scroll-reveal wrapper.
 * Automatically skips animation when already in the viewport or when
 * the user prefers reduced motion, ensuring CLS = 0 and fast paint.
 */
export function ScrollReveal({ children, className, delay = 0 }: ScrollRevealProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (
      typeof window === 'undefined' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      !('IntersectionObserver' in window)
    ) {
      setVisible(true);
      return;
    }

    const checkInView = () => {
      const rect = el.getBoundingClientRect();
      return rect.top <= window.innerHeight + 60;
    };

    if (checkInView()) {
      setVisible(true);
      return;
    }

    let cleanedUp = false;
    const reveal = () => {
      if (cleanedUp) return;
      cleanedUp = true;
      setVisible(true);
      observer.disconnect();
      window.removeEventListener('scroll', onScroll);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting || entry.boundingClientRect.top <= window.innerHeight + 60) {
            reveal();
            break;
          }
        }
      },
      { threshold: 0.01, rootMargin: '0px 0px 60px 0px' }
    );

    const onScroll = () => {
      if (checkInView()) {
        reveal();
      }
    };

    observer.observe(el);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      cleanedUp = true;
      observer.disconnect();
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  return (
    <div
      ref={ref}
      className={cn('ei-reveal', visible && 'ei-reveal-visible', className)}
      style={delay > 0 ? { transitionDelay: `${delay}ms` } : undefined}
    >
      {children}
    </div>
  );
}
