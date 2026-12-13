import { NextResponse } from 'next/server';
import { getAdminDb } from '@/config/firebase-admin';
import {
  getRazorpayCredentials,
  markStoreOrderPaidAndNotify,
  verifyRazorpayWebhookSignature,
  type StoreOrderRecord,
} from '@/modules/payments/razorpay-store';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const { webhookSecret } = getRazorpayCredentials();
  if (!webhookSecret) {
    return NextResponse.json(
      { error: 'Razorpay webhook secret is not configured on the server.' },
      { status: 503 }
    );
  }

  const rawBody = await request.text();
  const signature = request.headers.get('x-razorpay-signature') || '';
  if (!signature || !verifyRazorpayWebhookSignature({ rawBody, signature, webhookSecret })) {
    return NextResponse.json({ error: 'Invalid Razorpay webhook signature.' }, { status: 401 });
  }

  let eventPayload: Record<string, unknown>;
  try {
    eventPayload = JSON.parse(rawBody) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON webhook body.' }, { status: 400 });
  }

  const eventType = String(eventPayload.event || '');
  const payloadObj = (eventPayload.payload || {}) as Record<string, unknown>;
  const paymentEntity = (
    (payloadObj.payment as Record<string, unknown> | undefined)?.entity || {}
  ) as Record<string, unknown>;
  const orderEntity = (
    (payloadObj.order as Record<string, unknown> | undefined)?.entity || {}
  ) as Record<string, unknown>;

  const razorpayOrderId = String(paymentEntity.order_id || orderEntity.id || '').trim();
  const razorpayPaymentId = String(paymentEntity.id || '').trim();

  if (!razorpayOrderId) {
    return NextResponse.json({ received: true, ignored: true }, { status: 200 });
  }

  const adminDb = getAdminDb();
  if (!adminDb) {
    return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 });
  }

  const orderSnap = await adminDb.collection('storeOrders').doc(razorpayOrderId).get();
  if (!orderSnap.exists) {
    return NextResponse.json({ received: true, ignored: true }, { status: 200 });
  }

  const order = orderSnap.data() as StoreOrderRecord;

  if (eventType === 'payment.captured' || eventType === 'order.paid') {
    await markStoreOrderPaidAndNotify({
      order,
      razorpayPaymentId: razorpayPaymentId || order.razorpayPaymentId || 'webhook_captured',
      verifiedVia: 'webhook',
    });
  } else if (eventType === 'payment.failed' && order.status !== 'PAID') {
    await adminDb
      .collection('storeOrders')
      .doc(razorpayOrderId)
      .set(
        {
          status: 'FAILED',
          razorpayPaymentId: razorpayPaymentId || undefined,
          updatedAt: new Date().toISOString(),
        },
        { merge: true }
      );
  }

  return NextResponse.json({ received: true }, { status: 200 });
}
