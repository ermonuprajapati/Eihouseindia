import 'server-only';
import crypto from 'node:crypto';
import { getAdminDb } from '@/config/firebase-admin';
import { sendEditorialEmail } from '@/modules/email/email-service';
import { DEFAULT_HARDWARE_PRODUCTS } from '@/modules/products/default-products';
import { formatPaiseToInr, parseInrPriceToPaise } from '@/modules/payments/razorpay-shared';

const RAZORPAY_API_BASE = 'https://api.razorpay.com/v1';
const RAZORPAY_TIMEOUT_MS = 10000;

export interface RazorpayCredentials {
  keyId: string;
  keySecret: string;
  webhookSecret: string;
}

export interface AuthoritativeStoreProduct {
  id: string;
  name: string;
  price: string;
  unitPricePaise: number;
  inStock: boolean;
}

export interface StoreOrderRecord {
  razorpayOrderId: string;
  receipt: string;
  userId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddress: string;
  productId: string;
  productName: string;
  quantity: number;
  unitPricePaise: number;
  amountPaise: number;
  currency: 'INR';
  status: 'CREATED' | 'PAID' | 'FAILED';
  razorpayPaymentId?: string;
  verifiedVia?: 'checkout' | 'webhook';
  receiptEmailSent?: boolean;
  createdAt: string;
  updatedAt: string;
  paidAt?: string;
}

/**
 * Reads Razorpay server credentials from environment variables.
 * Never exposes `keySecret` or `webhookSecret` to clients.
 */
export function getRazorpayCredentials(): RazorpayCredentials {
  const keyId = (
    process.env.RAZORPAY_KEY_ID ||
    process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID ||
    ''
  ).trim();
  const keySecret = (process.env.RAZORPAY_KEY_SECRET || '').trim();
  const webhookSecret = (process.env.RAZORPAY_WEBHOOK_SECRET || '').trim();

  return { keyId, keySecret, webhookSecret };
}

export function isRazorpayCheckoutConfigured(creds = getRazorpayCredentials()): boolean {
  return Boolean(creds.keyId && creds.keySecret);
}

/**
 * Resolves a Store product and its authoritative unit price in paise on the server.
 * Checks Firestore `products/{productId}` first; falls back to `DEFAULT_HARDWARE_PRODUCTS`
 * only when the Firestore `products` collection is empty (matching `fetchProducts()`).
 */
export async function resolveStoreProductAuthoritative(
  productId: string
): Promise<AuthoritativeStoreProduct | null> {
  const trimmedId = productId.trim();
  if (!trimmedId || trimmedId.length > 128) return null;

  const adminDb = getAdminDb();
  if (adminDb) {
    try {
      const docSnap = await adminDb.collection('products').doc(trimmedId).get();
      if (docSnap.exists) {
        const data = docSnap.data() || {};
        const price = String(data.price || '');
        const unitPricePaise = parseInrPriceToPaise(price);
        if (!unitPricePaise) return null;
        return {
          id: docSnap.id,
          name: String(data.name || ''),
          price,
          unitPricePaise,
          inStock: data.inStock !== false,
        };
      }

      const anyProductSnap = await adminDb.collection('products').limit(1).get();
      if (!anyProductSnap.empty) {
        return null;
      }
    } catch {
      // Fall back to curated defaults if Firestore read fails transiently
    }
  }

  const fallback = DEFAULT_HARDWARE_PRODUCTS.find((p) => p.id === trimmedId);
  if (!fallback) return null;
  const unitPricePaise = parseInrPriceToPaise(fallback.price);
  if (!unitPricePaise) return null;

  return {
    id: fallback.id,
    name: fallback.name,
    price: fallback.price,
    unitPricePaise,
    inStock: fallback.inStock,
  };
}

export async function createRazorpayOrder(params: {
  amountPaise: number;
  receipt: string;
  notes: Record<string, string>;
}): Promise<
  | { ok: true; orderId: string; amount: number; currency: string; receipt: string }
  | { ok: false; statusCode: number; message: string }
> {
  const creds = getRazorpayCredentials();
  if (!isRazorpayCheckoutConfigured(creds)) {
    return {
      ok: false,
      statusCode: 503,
      message: 'Razorpay payment gateway is not configured on the server.',
    };
  }

  const authToken = Buffer.from(`${creds.keyId}:${creds.keySecret}`, 'utf8').toString('base64');
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), RAZORPAY_TIMEOUT_MS);

  try {
    const res = await fetch(`${RAZORPAY_API_BASE}/orders`, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${authToken}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        amount: params.amountPaise,
        currency: 'INR',
        receipt: params.receipt.slice(0, 40),
        notes: params.notes,
      }),
      cache: 'no-store',
      signal: controller.signal,
    });

    const contentType = (res.headers.get('content-type') || '').toLowerCase();
    if (!contentType.includes('application/json')) {
      return {
        ok: false,
        statusCode: 502,
        message: 'Unexpected response from Razorpay order gateway.',
      };
    }

    const json = (await res.json()) as Record<string, unknown>;
    if (!res.ok || typeof json.id !== 'string') {
      const rzpError =
        json.error && typeof json.error === 'object'
          ? String((json.error as Record<string, unknown>).description || '')
          : '';
      return {
        ok: false,
        statusCode: res.status >= 400 && res.status < 500 ? 400 : 502,
        message: rzpError || 'Failed to create Razorpay payment order.',
      };
    }

    return {
      ok: true,
      orderId: json.id,
      amount: Number(json.amount || params.amountPaise),
      currency: String(json.currency || 'INR'),
      receipt: String(json.receipt || params.receipt),
    };
  } catch (err) {
    const isTimeout = err instanceof Error && err.name === 'AbortError';
    return {
      ok: false,
      statusCode: isTimeout ? 504 : 502,
      message: isTimeout
        ? 'Razorpay order request timed out. Please try again.'
        : 'Unable to reach Razorpay payment gateway.',
    };
  } finally {
    clearTimeout(timeoutId);
  }
}

function timingSafeHexEqual(expectedHex: string, candidateHex: string): boolean {
  const expected = expectedHex.trim().toLowerCase();
  const candidate = candidateHex.trim().toLowerCase();
  if (!/^[a-f0-9]+$/.test(expected) || !/^[a-f0-9]+$/.test(candidate)) {
    return false;
  }
  const a = Buffer.from(expected, 'hex');
  const b = Buffer.from(candidate, 'hex');
  if (a.length === 0 || a.length !== b.length) {
    return false;
  }
  return crypto.timingSafeEqual(a, b);
}

/**
 * Verifies Razorpay Checkout signature: HMAC-SHA256(`${orderId}|${paymentId}`, keySecret).
 */
export function verifyRazorpayPaymentSignature(params: {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
  keySecret?: string;
}): boolean {
  const secret = (params.keySecret ?? getRazorpayCredentials().keySecret).trim();
  if (!secret || !params.razorpayOrderId || !params.razorpayPaymentId || !params.razorpaySignature) {
    return false;
  }

  const expected = crypto
    .createHmac('sha256', secret)
    .update(`${params.razorpayOrderId}|${params.razorpayPaymentId}`, 'utf8')
    .digest('hex');

  return timingSafeHexEqual(expected, params.razorpaySignature);
}

/**
 * Verifies Razorpay Webhook `x-razorpay-signature`: HMAC-SHA256(rawBody, webhookSecret).
 */
export function verifyRazorpayWebhookSignature(params: {
  rawBody: string;
  signature: string;
  webhookSecret?: string;
}): boolean {
  const secret = (params.webhookSecret ?? getRazorpayCredentials().webhookSecret).trim();
  if (!secret || !params.rawBody || !params.signature) {
    return false;
  }

  const expected = crypto
    .createHmac('sha256', secret)
    .update(params.rawBody, 'utf8')
    .digest('hex');

  return timingSafeHexEqual(expected, params.signature);
}

/**
 * Marks a stored Razorpay order as PAID idempotently and dispatches the customer receipt email once.
 */
export async function markStoreOrderPaidAndNotify(params: {
  order: StoreOrderRecord;
  razorpayPaymentId: string;
  verifiedVia: 'checkout' | 'webhook';
}): Promise<{ alreadyPaid: boolean }> {
  const { order, razorpayPaymentId, verifiedVia } = params;
  const adminDb = getAdminDb();
  const nowIso = new Date().toISOString();
  const alreadyPaid = order.status === 'PAID';

  if (adminDb) {
    await adminDb
      .collection('storeOrders')
      .doc(order.razorpayOrderId)
      .set(
        {
          status: 'PAID',
          razorpayPaymentId,
          verifiedVia: order.verifiedVia || verifiedVia,
          paidAt: order.paidAt || nowIso,
          updatedAt: nowIso,
        },
        { merge: true }
      );
  }

  if (!order.receiptEmailSent) {
    const amountFormatted = formatPaiseToInr(order.amountPaise);
    const emailRes = await sendEditorialEmail({
      to: order.customerEmail,
      event: 'PAYMENT_RECEIPT',
      recipientName: order.customerName,
      orderId: order.receipt,
      amount: amountFormatted,
      currency: order.currency,
      courseName: `${order.quantity}x ${order.productName}`,
      fromAccount: 'admin',
    }).catch(() => ({ sent: false }));

    if (emailRes.sent && adminDb) {
      await adminDb
        .collection('storeOrders')
        .doc(order.razorpayOrderId)
        .set({ receiptEmailSent: true, updatedAt: new Date().toISOString() }, { merge: true })
        .catch(() => undefined);
    }

    // Notify admin desk of paid store order for dispatch
    await sendEditorialEmail({
      to: '',
      event: 'ADMIN_CONTACT_INQUIRY',
      recipientName: 'EI House Store Desk',
      senderName: order.customerName,
      senderEmail: order.customerEmail,
      subject: `Paid Store Order ${order.receipt}: ${order.quantity}x ${order.productName} (${amountFormatted})`,
      message: `Order Ref: ${order.receipt}
Razorpay Order ID: ${order.razorpayOrderId}
Razorpay Payment ID: ${razorpayPaymentId}
Amount Paid: ${amountFormatted}
Product: ${order.productName}
Quantity: ${order.quantity}
Customer Phone: ${order.customerPhone || 'Not provided'}
Shipping Address: ${order.shippingAddress || 'Not provided'}`,
    }).catch(() => undefined);
  }

  return { alreadyPaid };
}
