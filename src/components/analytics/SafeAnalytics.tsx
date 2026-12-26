'use client';

import React from 'react';
import { Analytics, type BeforeSendEvent } from '@vercel/analytics/next';

function isCredentialPathname(pathname: string): boolean {
  return pathname === '/credentials' || pathname.startsWith('/credentials/');
}

export function redactCredentialUrl(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl, 'https://eihouseindia.in');
    if (isCredentialPathname(parsed.pathname)) {
      return `${parsed.origin}/credentials/[redacted]`;
    }
    if (parsed.searchParams.has('verify') || parsed.searchParams.has('token')) {
      parsed.searchParams.delete('verify');
      parsed.searchParams.delete('token');
      return parsed.toString();
    }
    return rawUrl;
  } catch {
    return /^\/credentials(?:\/|$|\?)/i.test(rawUrl) ? '/credentials/[redacted]' : rawUrl;
  }
}

export function isSuppressedAnalyticsUrl(rawUrl: string): boolean {
  if (!rawUrl) return false;
  try {
    const parsed = new URL(rawUrl, 'https://eihouseindia.in');
    if (isCredentialPathname(parsed.pathname)) return true;
    if (parsed.searchParams.has('verify') || parsed.searchParams.has('token')) return true;
    return /(?:^|[?&])(verify|token)=/i.test(parsed.search);
  } catch {
    if (/^\/credentials(?:\/|$|\?)/i.test(rawUrl)) return true;
    if (/(?:^|[?&])(verify|token)=/i.test(rawUrl)) return true;
    return false;
  }
}

export function SafeAnalytics() {
  const isVercelDeployment = Boolean(
    process.env.NEXT_PUBLIC_VERCEL_ENV || process.env.NEXT_PUBLIC_VERCEL_URL
  );
  if (!isVercelDeployment) {
    return null;
  }

  return (
    <Analytics
      beforeSend={(event: BeforeSendEvent) => {
        if (isSuppressedAnalyticsUrl(event.url)) {
          return null;
        }
        return {
          ...event,
          url: redactCredentialUrl(event.url),
        };
      }}
    />
  );
}
