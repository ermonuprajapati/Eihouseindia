'use client';

import React from 'react';
import { Analytics, type BeforeSendEvent } from '@vercel/analytics/next';

export function redactCredentialUrl(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl, 'https://eihouseindia.in');
    if (parsed.pathname.startsWith('/credentials')) {
      return `${parsed.origin}/credentials/[redacted]`;
    }
    if (parsed.searchParams.has('verify') || parsed.searchParams.has('token')) {
      parsed.searchParams.delete('verify');
      parsed.searchParams.delete('token');
      return parsed.toString();
    }
    return rawUrl;
  } catch {
    return rawUrl.includes('/credentials') ? '/credentials/[redacted]' : rawUrl;
  }
}

export function SafeAnalytics() {
  return (
    <Analytics
      beforeSend={(event: BeforeSendEvent) => {
        if (event.url.includes('/credentials')) {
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
