import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getAdminDb } from '@/config/firebase-admin';
import { requireAuth } from '@/lib/access-control';
import { safeApiError } from '@/lib/api-error';
import { checkDistributedRateLimit } from '@/lib/rate-limit';
import { formatPaiseToInr } from '@/modules/payments/razorpay-shared';
import {
  isRazorpayCheckoutConfigured,
  markStoreOrderPaidAndNotify,
  verifyRazorpayPaymentSignature,
  type StoreOrderRecord,
} from '@/modules/payments/razorpay-store';

export const dynamic = 'force-dynamic';

const NO_STORE_HEADERS = {
  'Cache-Control': 'no-store, max-age=0',
  'X-Robots-Tag': 'noindex, nofollow',
};

const verifyPaymentSchema = z.object({
  razorpayOrderId: z
    .string()
    .trim()
    .regex(/^order_[A-Za-z0-9]+$/, 'Invalid Razorpay order ID.'),
  razorpayPaymentId: z
    .string()
    .trim()
    .regex(/^pay_[A-Za-z0-9]+$/, 'Invalid Razorpay payment ID.'),
  razorpaySignature: z
    .string()
    .trim()
    .regex(/^[a-fA-F0-9]{32,256}$/, 'Invalid payment signature format.'),
});

export async function POST(request: Request) {
  const authResult = await requireAuth(request);
  if (!authResult.success) {
    authResult.response.headers.set('X-Robots-Tag', 'noindex, nofollow');
    return authResult.response;
  }

  const { actor } = authResult;
  const rate = await checkDistributedRateLimit(`rzp-verify:${actor.uid}`, 20, 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: 'Too many verification requests. Please wait a moment.' },
      {
        status: 429,
        headers: { ...NO_STORE_HEADERS, 'Retry-After': String(rate.retryAfterSec) },
      }
    );
  }

  if (!isRazorpayCheckoutConfigured()) {
    return NextResponse.json(
      { error: 'Razorpay payment gateway is not configured on the server.' },
      { status: 503, headers: NO_STORE_HEADERS }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: 'Invalid JSON request body.' },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  const parsed = verifyPaymentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Invalid payment verification payload.' },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  const { razorpayOrderId, razorpayPaymentId, razorpaySignature } = parsed.data;
  const adminDb = getAdminDb();
  if (!adminDb) {
    return NextResponse.json(
      { error: 'Order database service is temporarily unavailable.' },
      { status: 503, headers: NO_STORE_HEADERS }
    );
  }

  try {
    const orderSnap = await adminDb.collection('storeOrders').doc(razorpayOrderId).get();
    if (!orderSnap.exists) {
      return NextResponse.json(
        { error: 'Store order was not found.' },
        { status: 404, headers: NO_STORE_HEADERS }
      );
    }

    const order = orderSnap.data() as StoreOrderRecord;
    if (order.userId !== actor.uid && actor.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Forbidden: Order does not belong to the signed-in account.' },
        { status: 403, headers: NO_STORE_HEADERS }
      );
    }

    const signatureValid = verifyRazorpayPaymentSignature({
      razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature,
    });

    if (!signatureValid) {
      return NextResponse.json(
        { error: 'Payment signature verification failed.' },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const { alreadyPaid } = await markStoreOrderPaidAndNotify({
      order,
      razorpayPaymentId,
      verifiedVia: 'checkout',
    });

    return NextResponse.json(
      {
        ok: true,
        alreadyVerified: alreadyPaid,
        orderId: razorpayOrderId,
        paymentId: razorpayPaymentId,
        receipt: order.receipt,
        amountFormatted: formatPaiseToInr(order.amountPaise),
      },
      { status: 200, headers: NO_STORE_HEADERS }
    );
  } catch (dbErr) {
    return safeApiError(dbErr, 'Failed to verify store payment.', 'payments/razorpay/verify', 500, {
      headers: NO_STORE_HEADERS,
    });
  }
}
