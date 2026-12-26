interface RateBucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, RateBucket>();
const MAX_BUCKETS = 5000;

/**
 * Extracts a normalized client IP string from common proxy headers for rate limiting.
 */
export function getClientIp(request: Request): string {
  const cfConnectingIp = request.headers.get('cf-connecting-ip')?.trim();
  if (cfConnectingIp) return cfConnectingIp.slice(0, 64);
  const forwardedFor = request.headers.get('x-forwarded-for');
  if (forwardedFor) {
    const first = forwardedFor.split(',')[0]?.trim();
    if (first) return first.slice(0, 64);
  }
  const realIp = request.headers.get('x-real-ip')?.trim();
  if (realIp) return realIp.slice(0, 64);
  return 'unknown';
}

/**
 * Bounded in-memory fixed-window rate limiter.
 * Returns `{ allowed: true, remaining }` or `{ allowed: false, retryAfterSec }`.
 */
export function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number
): { allowed: boolean; remaining: number; retryAfterSec: number } {
  const now = Date.now();
  const existing = buckets.get(key);

  if (!existing || now >= existing.resetAt) {
    if (buckets.size >= MAX_BUCKETS) {
      const oldestKey = buckets.keys().next().value;
      if (oldestKey) buckets.delete(oldestKey);
    }
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return {
      allowed: true,
      remaining: Math.max(0, limit - 1),
      retryAfterSec: Math.ceil(windowMs / 1000),
    };
  }

  if (existing.count >= limit) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSec: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    };
  }

  existing.count += 1;
  return {
    allowed: true,
    remaining: Math.max(0, limit - existing.count),
    retryAfterSec: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
  };
}

export function resetRateLimitStore(): void {
  buckets.clear();
}

export interface DistributedRateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSec: number;
  backend: 'upstash-redis' | 'memory-fallback';
}

function getUpstashConfig(): { url: string; token: string } | null {
  const url = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  if (!url || !token) return null;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:') return null;
    return { url: url.replace(/\/+$/, ''), token };
  } catch {
    return null;
  }
}

export function isDistributedRateLimitConfigured(): boolean {
  return getUpstashConfig() !== null;
}

/**
 * Shared Redis/Upstash REST fixed-window rate limiter when `UPSTASH_REDIS_REST_URL` and
 * `UPSTASH_REDIS_REST_TOKEN` are configured; safely falls back to in-memory `checkRateLimit` otherwise.
 */
export async function checkDistributedRateLimit(
  key: string,
  limit: number,
  windowMs: number
): Promise<DistributedRateLimitResult> {
  const cfg = getUpstashConfig();
  if (!cfg) {
    return {
      ...checkRateLimit(key, limit, windowMs),
      backend: 'memory-fallback',
    };
  }

  const redisKey = `rl:${key}`;
  try {
    const res = await fetch(`${cfg.url}/pipeline`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${cfg.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify([
        ['INCR', redisKey],
        ['PTTL', redisKey],
      ]),
      signal: AbortSignal.timeout(1500),
    });

    if (!res.ok) {
      throw new Error(`Upstash HTTP ${res.status}`);
    }
    const pipeline = (await res.json()) as Array<{ result?: number }>;
    const count = Number(pipeline?.[0]?.result);
    let pttl = Number(pipeline?.[1]?.result);

    if (!Number.isFinite(count) || count < 1) {
      throw new Error('Unexpected Upstash INCR response');
    }

    if (!Number.isFinite(pttl) || pttl < 0) {
      await fetch(`${cfg.url}/pexpire/${encodeURIComponent(redisKey)}/${windowMs}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${cfg.token}` },
        signal: AbortSignal.timeout(1000),
      }).catch(() => undefined);
      pttl = windowMs;
    }

    return {
      allowed: count <= limit,
      remaining: Math.max(0, limit - count),
      retryAfterSec: Math.max(1, Math.ceil(pttl / 1000)),
      backend: 'upstash-redis',
    };
  } catch {
    return {
      ...checkRateLimit(key, limit, windowMs),
      backend: 'memory-fallback',
    };
  }
}
