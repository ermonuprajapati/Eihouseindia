import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getAdminDb } from '@/config/firebase-admin';
import { requireAuth } from '@/lib/access-control';
import { safeApiError } from '@/lib/api-error';
import { checkDistributedRateLimit } from '@/lib/rate-limit';
import { formatPaiseToInr } from '@/modules/payments/razorpay-shared';
import {
  createRazorpayOrder,
  getRazorpayCredentials,
  isRazorpayCheckoutConfigured,
  resolveStoreProductAuthoritative,
  type StoreOrderRecord,
} from '@/modules/payments/razorpay-store';

export const dynamic = 'force-dynamic';

const NO_STORE_HEADERS = {
  'Cache-Control': 'no-store, max-age=0',
  'X-Robots-Tag': 'noindex, nofollow',
};

const createOrderSchema = z.object({
  productId: z.string().trim().min(1).max(128),
  quantity: z.coerce.number().int().min(1).max(500),
  customerName: z.string().trim().min(2, 'Please enter your full name.').max(120),
  customerEmail: z.string().trim().email('Please enter a valid email address.').max(160),
  customerPhone: z
    .string()
    .trim()
    .min(7, 'Please enter a valid phone number for courier updates.')
    .max(25),
  shippingAddress: z
    .string()
    .trim()
    .min(5, 'Please enter your shipping city, address, and pincode.')
    .max(500),
});

export async function POST(request: Request) {
  const authResult = await requireAuth(request);
  if (!authResult.success) {
    authResult.response.headers.set('X-Robots-Tag', 'noindex, nofollow');
    return authResult.response;
  }

  const { actor } = authResult;
  const rate = await checkDistributedRateLimit(`rzp-order:${actor.uid}`, 15, 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: 'Too many order requests. Please wait a moment and try again.' },
      {
        status: 429,
        headers: { ...NO_STORE_HEADERS, 'Retry-After': String(rate.retryAfterSec) },
      }
    );
  }

  const creds = getRazorpayCredentials();
  if (!isRazorpayCheckoutConfigured(creds)) {
    return NextResponse.json(
      {
        error: 'Online Razorpay checkout is not configured yet on the server.',
        code: 'PAYMENT_NOT_CONFIGURED',
      },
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

  const parsed = createOrderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Invalid order details.' },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  const { productId, quantity, customerName, customerEmail, customerPhone, shippingAddress } =
    parsed.data;

  const product = await resolveStoreProductAuthoritative(productId);
  if (!product) {
    return NextResponse.json(
      { error: 'Selected product was not found in the Store catalog.' },
      { status: 404, headers: NO_STORE_HEADERS }
    );
  }

  if (!product.inStock) {
    return NextResponse.json(
      { error: 'This product is currently out of stock for direct checkout.' },
      { status: 409, headers: NO_STORE_HEADERS }
    );
  }

  const adminDb = getAdminDb();
  if (!adminDb) {
    return NextResponse.json(
      { error: 'Order database service is temporarily unavailable.' },
      { status: 503, headers: NO_STORE_HEADERS }
    );
  }

  const amountPaise = product.unitPricePaise * quantity;
  const receipt = `EIH-ORD-${Date.now().toString(36).toUpperCase()}`;

  const orderRes = await createRazorpayOrder({
    amountPaise,
    receipt,
    notes: {
      productId: product.id,
      productName: product.name.slice(0, 100),
      quantity: String(quantity),
      userId: actor.uid,
    },
  });

  if (!orderRes.ok) {
    console.warn('[payments/razorpay/order] Gateway rejected order:', orderRes.statusCode);
    const clientMsg =
      orderRes.statusCode === 400
        ? 'Invalid payment order request.'
        : orderRes.statusCode === 504
          ? 'Payment gateway timed out. Please try again.'
          : 'Unable to initialize payment order with gateway.';
    return NextResponse.json(
      { error: clientMsg },
      { status: orderRes.statusCode, headers: NO_STORE_HEADERS }
    );
  }

  const nowIso = new Date().toISOString();
  const orderRecord: StoreOrderRecord = {
    razorpayOrderId: orderRes.orderId,
    receipt: orderRes.receipt,
    userId: actor.uid,
    customerName,
    customerEmail,
    customerPhone,
    shippingAddress,
    productId: product.id,
    productName: product.name,
    quantity,
    unitPricePaise: product.unitPricePaise,
    amountPaise: orderRes.amount,
    currency: 'INR',
    status: 'CREATED',
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  try {
    await adminDb.collection('storeOrders').doc(orderRes.orderId).set(orderRecord);
  } catch (dbErr) {
    return safeApiError(dbErr, 'Unable to record order. Please try again.', 'payments/razorpay/order', 500, {
      headers: NO_STORE_HEADERS,
    });
  }

  return NextResponse.json(
    {
      ok: true,
      keyId: creds.keyId,
      orderId: orderRes.orderId,
      amountPaise: orderRes.amount,
      amountFormatted: formatPaiseToInr(orderRes.amount),
      currency: orderRes.currency,
      receipt: orderRes.receipt,
      productName: product.name,
      quantity,
    },
    { status: 200, headers: NO_STORE_HEADERS }
  );
}
