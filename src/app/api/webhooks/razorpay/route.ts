import { NextResponse } from 'next/server';
import { getAdminDb } from '@/config/firebase-admin';
import { safeApiError } from '@/lib/api-error';
import {
  getRazorpayCredentials,
  markStoreOrderPaidAndNotify,
  verifyRazorpayWebhookSignature,
  type StoreOrderRecord,
} from '@/modules/payments/razorpay-store';

export const dynamic = 'force-dynamic';
const MAX_WEBHOOK_BYTES = 256 * 1024;

export async function POST(request: Request) {
  const { webhookSecret } = getRazorpayCredentials();
  if (!webhookSecret) {
    return NextResponse.json(
      { error: 'Razorpay webhook secret is not configured on the server.' },
      { status: 503 }
    );
  }

  let rawBody = '';
  try {
    rawBody = await request.text();
  } catch {
    return NextResponse.json({ error: 'Unable to read webhook payload.' }, { status: 400 });
  }

  if (Buffer.byteLength(rawBody, 'utf8') > MAX_WEBHOOK_BYTES) {
    return NextResponse.json({ error: 'Webhook payload exceeds size limit.' }, { status: 413 });
  }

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

  if (!razorpayOrderId || !/^[a-zA-Z0-9_-]{1,128}$/.test(razorpayOrderId)) {
    return NextResponse.json({ received: true, ignored: true }, { status: 200 });
  }

  const adminDb = getAdminDb();
  if (!adminDb) {
    return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 });
  }

  try {
    const orderSnap = await adminDb.collection('storeOrders').doc(razorpayOrderId).get();
    if (!orderSnap.exists) {
      return NextResponse.json({ received: true, ignored: true }, { status: 200 });
    }

    const order = orderSnap.data() as StoreOrderRecord;

    if (eventType === 'payment.captured' || eventType === 'order.paid') {
      const entityAmount = Number(paymentEntity.amount ?? orderEntity.amount ?? NaN);
      const entityCurrency = String(paymentEntity.currency ?? orderEntity.currency ?? '').trim().toUpperCase();
      if (Number.isFinite(entityAmount) && entityAmount < order.amountPaise) {
        console.warn('[webhooks/razorpay] Amount mismatch ignored for order:', razorpayOrderId);
        return NextResponse.json({ received: true, ignored: true }, { status: 200 });
      }
      if (entityCurrency && order.currency && entityCurrency !== order.currency.toUpperCase()) {
        console.warn('[webhooks/razorpay] Currency mismatch ignored for order:', razorpayOrderId);
        return NextResponse.json({ received: true, ignored: true }, { status: 200 });
      }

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
  } catch (err) {
    return safeApiError(err, 'Failed to process Razorpay webhook.', 'webhooks/razorpay', 500);
  }
}
