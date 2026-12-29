import crypto from 'node:crypto';
import { NextResponse } from 'next/server';

export function safeApiError(
  err: unknown,
  fallback: string,
  context: string,
  status = 500,
  options?: {
    headers?: HeadersInit;
    extra?: Record<string, unknown>;
  }
) {
  const requestId =
    typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);
  const errorName = err instanceof Error ? err.name : 'UnknownError';
  const errorCode =
    err && typeof err === 'object' && 'code' in err && typeof (err as { code?: unknown }).code === 'string'
      ? (err as { code: string }).code.slice(0, 64)
      : undefined;

  console.error(
    `[${context}] requestId=${requestId} error=${errorName}${errorCode ? ` code=${errorCode}` : ''}`
  );

  return NextResponse.json(
    {
      error: fallback,
      requestId,
      ...(options?.extra || {}),
    },
    {
      status,
      ...(options?.headers ? { headers: options.headers } : {}),
    }
  );
}
