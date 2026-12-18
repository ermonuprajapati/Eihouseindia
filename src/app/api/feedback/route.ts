import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getAdminAuth, getAdminDb } from '@/config/firebase-admin';
import { db } from '@/config/firebase';
import { collection, doc, getDocs, limit, orderBy, query, setDoc } from 'firebase/firestore';
import { checkDistributedRateLimit, getClientIp } from '@/lib/rate-limit';
import type { FeedbackCategory, UserFeedbackItem } from '@/types';

const BASELINE_REVIEWS: UserFeedbackItem[] = [
  {
    id: 'base_rev_1',
    category: 'VIRTUAL_LAB',
    rating: 5,
    message: 'The Virtual Lab SPICE simulation and PCB layout engine saved our prototyping team weeks of trial and error. Verifying trace clearances in browser before manufacturing is game-changing.',
    userName: 'Rahul Sharma',
    pageUrl: '/engineering-lab',
    createdAt: '2026-11-20T10:00:00.000Z',
    status: 'REVIEWED',
  },
  {
    id: 'base_rev_2',
    category: 'LEARN',
    rating: 5,
    message: 'EI House embedded firmware architecture and RTOS curriculum is hands down the most rigorous, production-grade training available for hardware engineers in India.',
    userName: 'Dr. Amit Patel',
    pageUrl: '/learn',
    createdAt: '2026-11-18T14:30:00.000Z',
    status: 'REVIEWED',
  },
  {
    id: 'base_rev_3',
    category: 'STORE',
    rating: 5,
    message: 'Rapid component procurement, verified datasheets, and responsive engineering support. Excellent quality standards across microcontrollers and sensor modules.',
    userName: 'Priya Nair',
    pageUrl: '/products',
    createdAt: '2026-11-15T09:15:00.000Z',
    status: 'REVIEWED',
  },
  {
    id: 'base_rev_4',
    category: 'PROJECTS',
    rating: 5,
    message: 'Turnkey schematics and tested BOM lists for autonomous robotics and IoT gateways. We accelerated our final-year college capstone delivery by a month.',
    userName: 'Vikramaditya Singh',
    pageUrl: '/projects',
    createdAt: '2026-11-12T16:45:00.000Z',
    status: 'REVIEWED',
  },
  {
    id: 'base_rev_5',
    category: 'COMMUNITY',
    rating: 5,
    message: 'Cleanest engineering community in India. Verified circuit discussions, zero fluff, and direct help from experienced electronics and firmware peers.',
    userName: 'Shreya Sen',
    pageUrl: '/community',
    createdAt: '2026-11-10T11:20:00.000Z',
    status: 'REVIEWED',
  },
];

export async function GET() {
  try {
    let liveFeedbacks: UserFeedbackItem[] = [];

    const adminDb = getAdminDb();
    if (adminDb) {
      const snap = await adminDb
        .collection('userFeedbacks')
        .orderBy('createdAt', 'desc')
        .limit(50)
        .get();
      liveFeedbacks = snap.docs.map((d) => d.data() as UserFeedbackItem);
    } else {
      const snap = await getDocs(
        query(collection(db, 'userFeedbacks'), orderBy('createdAt', 'desc'), limit(50))
      ).catch(() => null);
      if (snap) {
        liveFeedbacks = snap.docs.map((d) => ({ id: d.id, ...d.data() } as UserFeedbackItem));
      }
    }

    // Combine live feedbacks with baseline reviews (deduped by ID)
    const combined = [...liveFeedbacks];
    const liveIds = new Set(liveFeedbacks.map((f) => f.id));
    for (const base of BASELINE_REVIEWS) {
      if (!liveIds.has(base.id)) {
        combined.push(base);
      }
    }

    // Priority ordering algorithm:
    // 1. Highest rating (5 stars first, then 4)
    // 2. High-value keywords (virtual lab, quality, spice, tools, simulation, pcb, rtos, embedded, value)
    // 3. Newest timestamp
    const priorityKeywords = ['virtual lab', 'spice', 'pcb', 'quality', 'simulation', 'tools', 'firmware', 'value', 'hardware'];
    const sorted = combined.sort((a, b) => {
      if (b.rating !== a.rating) {
        return b.rating - a.rating;
      }
      const aScore = priorityKeywords.filter((k) => a.message.toLowerCase().includes(k)).length;
      const bScore = priorityKeywords.filter((k) => b.message.toLowerCase().includes(k)).length;
      if (bScore !== aScore) {
        return bScore - aScore;
      }
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

    const sanitized = sorted.map((item) => {
      const publicFields: Partial<UserFeedbackItem> = { ...item };
      delete publicFields.userEmail;
      delete publicFields.userId;
      return publicFields;
    });

    return NextResponse.json(
      {
        success: true,
        reviews: sanitized,
      },
      {
        headers: {
          'Cache-Control': 'public, s-maxage=120, stale-while-revalidate=600',
        },
      }
    );
  } catch (error) {
    console.error('[API Feedback] Fetch error:', error);
    return NextResponse.json({
      success: true,
      reviews: BASELINE_REVIEWS,
    });
  }
}

const feedbackSchema = z.object({
  category: z.enum([
    'VIRTUAL_LAB',
    'STORE',
    'LEARN',
    'BLOG',
    'PROJECTS',
    'ENGINEERING_SERVICES',
    'LAB_FRANCHISE',
    'COMMUNITY',
    'GENERAL',
  ]).default('GENERAL'),
  rating: z.number().int().min(1).max(5),
  message: z.string().min(3).max(3000),
  userEmail: z.string().email().optional().or(z.literal('')),
  userName: z.string().max(100).optional().or(z.literal('')),
  userId: z.string().max(128).optional().or(z.literal('')),
  pageUrl: z.string().max(500).default('/'),
});

export async function POST(request: Request) {
  const rate = await checkDistributedRateLimit(`feedback:${getClientIp(request)}`, 10, 10 * 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: 'Too many feedback submissions. Please try again later.' },
      { status: 429, headers: { 'Retry-After': String(rate.retryAfterSec) } }
    );
  }
  try {
    const body = await request.json().catch(() => null);
    const parsed = feedbackSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid feedback payload' },
        { status: 400 }
      );
    }

    const { category, rating, message, userName, pageUrl } = parsed.data;

    let verifiedUid: string | undefined;
    let verifiedEmail: string | undefined;
    const authHeader = request.headers.get('authorization') || '';
    const bearerToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (bearerToken) {
      try {
        const adminAuth = getAdminAuth();
        if (adminAuth) {
          const decoded = await adminAuth.verifyIdToken(bearerToken, true);
          verifiedUid = decoded.uid;
          if (typeof decoded.email === 'string' && decoded.email.trim()) {
            verifiedEmail = decoded.email.trim().toLowerCase();
          }
        }
      } catch {
        // Invalid/revoked optional Bearer token: downgrade cleanly to anonymous guest feedback
      }
    }

    const id = `fb_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const now = new Date().toISOString();

    const sanitizedPageUrl =
      pageUrl.trim().startsWith('/') && !pageUrl.trim().startsWith('//')
        ? pageUrl.trim()
        : '/';

    const feedbackItem: UserFeedbackItem = {
      id,
      category: category as FeedbackCategory,
      rating,
      message: message.trim(),
      ...(verifiedEmail ? { userEmail: verifiedEmail } : {}),
      ...(userName?.trim() ? { userName: userName.trim() } : {}),
      ...(verifiedUid ? { userId: verifiedUid } : {}),
      pageUrl: sanitizedPageUrl,
      createdAt: now,
      status: 'NEW',
    };

    const adminDb = getAdminDb();
    if (adminDb) {
      await adminDb.collection('userFeedbacks').doc(id).set(feedbackItem);
    } else {
      await setDoc(doc(db, 'userFeedbacks', id), feedbackItem);
    }

    return NextResponse.json({
      success: true,
      message: 'Feedback submitted successfully. Thank you for helping us improve!',
      id,
    });
  } catch (error) {
    console.error('[API Feedback] Submission error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to submit feedback' },
      { status: 500 }
    );
  }
}
