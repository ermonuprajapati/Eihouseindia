'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import { ShoppingBag, CheckCircle2, Lock, ArrowRight, Loader2, CreditCard, ShieldCheck } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { captureReturnUrl, useAuth } from '@/modules/auth/auth-context';
import { buildAuthHref } from '@/lib/redirect';
import { normalizeImageUrl } from '@/lib/image-utils';
import { getAuthenticatedJsonHeaders } from '@/lib/client-auth';
import { formatPaiseToInr, parseInrPriceToPaise } from '@/modules/payments/razorpay-shared';
import type { Product } from '@/types';

interface RazorpaySuccessPayload {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

interface RazorpayCheckoutInstance {
  open: () => void;
  on: (event: string, handler: (response: { error?: { description?: string } }) => void) => void;
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => RazorpayCheckoutInstance;
  }
}

let razorpayScriptPromise: Promise<boolean> | null = null;

function loadRazorpayCheckoutScript(): Promise<boolean> {
  if (typeof window === 'undefined') return Promise.resolve(false);
  if (typeof window.Razorpay === 'function') return Promise.resolve(true);
  if (razorpayScriptPromise) return razorpayScriptPromise;

  razorpayScriptPromise = new Promise((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://checkout.razorpay.com/v1/checkout.js"]'
    );
    if (existing) {
      existing.addEventListener('load', () => resolve(typeof window.Razorpay === 'function'));
      existing.addEventListener('error', () => {
        razorpayScriptPromise = null;
        resolve(false);
      });
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(typeof window.Razorpay === 'function');
    script.onerror = () => {
      razorpayScriptPromise = null;
      resolve(false);
    };
    document.body.appendChild(script);
  });

  return razorpayScriptPromise;
}

interface ProductOrderModalProps {
  product: Product | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ProductOrderModal({ product, open, onOpenChange }: ProductOrderModalProps) {
  const { firebaseUser, profile, loading: authLoading } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [address, setAddress] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [razorpayOpen, setRazorpayOpen] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<{
    receipt: string;
    orderId: string;
    paymentId: string;
    amountFormatted: string;
  } | null>(null);

  useEffect(() => {
    if (firebaseUser) {
      if (!name) setName(profile?.displayName || firebaseUser.displayName || '');
      if (!email) setEmail(profile?.email || firebaseUser.email || '');
    }
  }, [firebaseUser, profile, name, email]);

  if (!product) return null;

  const parsedQty = Math.min(500, Math.max(1, Math.floor(Number(quantity) || 1)));
  const unitPricePaise = parseInrPriceToPaise(product.price);
  const totalPaise = unitPricePaise ? unitPricePaise * parsedQty : null;
  const totalFormatted = totalPaise ? formatPaiseToInr(totalPaise) : product.price;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) {
      toast.error('Please sign in to place a direct hardware order.');
      return;
    }
    if (!product.inStock) {
      toast.error('This item is currently out of stock for online checkout.');
      return;
    }
    if (!name.trim() || !email.trim() || phone.trim().length < 7 || address.trim().length < 5) {
      toast.error('Please enter your name, email, phone number, and shipping address.');
      return;
    }

    setSubmitting(true);
    try {
      const scriptLoaded = await loadRazorpayCheckoutScript();
      if (!scriptLoaded || typeof window.Razorpay !== 'function') {
        throw new Error('Unable to load Razorpay Checkout. Please check your connection and try again.');
      }

      const authHeaders = await getAuthenticatedJsonHeaders();
      const orderRes = await fetch('/api/payments/razorpay/order', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          productId: product.id,
          quantity: parsedQty,
          customerName: name.trim(),
          customerEmail: email.trim(),
          customerPhone: phone.trim(),
          shippingAddress: address.trim(),
        }),
      });

      const orderJson = (await orderRes.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        keyId?: string;
        orderId?: string;
        amountPaise?: number;
        amountFormatted?: string;
        currency?: string;
        receipt?: string;
      };

      if (!orderRes.ok || !orderJson.ok || !orderJson.orderId || !orderJson.keyId) {
        throw new Error(orderJson.error || 'Failed to initiate Razorpay payment order.');
      }

      // Pause Radix Dialog focus trap while Razorpay modal is active
      setRazorpayOpen(true);

      const rzp = new window.Razorpay({
        key: orderJson.keyId,
        amount: orderJson.amountPaise,
        currency: orderJson.currency || 'INR',
        name: 'Engineering Innovation House',
        description: `${parsedQty}x ${product.name}`,
        order_id: orderJson.orderId,
        prefill: {
          name: name.trim(),
          email: email.trim(),
          contact: phone.trim(),
        },
        notes: {
          productId: product.id,
          receipt: orderJson.receipt || '',
        },
        theme: {
          color: '#172D4D',
        },
        modal: {
          ondismiss: () => {
            setRazorpayOpen(false);
            setSubmitting(false);
          },
        },
        handler: async (paymentResponse: RazorpaySuccessPayload) => {
          try {
            const verifyHeaders = await getAuthenticatedJsonHeaders();
            const verifyRes = await fetch('/api/payments/razorpay/verify', {
              method: 'POST',
              headers: verifyHeaders,
              body: JSON.stringify({
                razorpayOrderId: paymentResponse.razorpay_order_id,
                razorpayPaymentId: paymentResponse.razorpay_payment_id,
                razorpaySignature: paymentResponse.razorpay_signature,
              }),
            });

            const verifyJson = (await verifyRes.json().catch(() => ({}))) as {
              ok?: boolean;
              error?: string;
              receipt?: string;
              orderId?: string;
              paymentId?: string;
              amountFormatted?: string;
            };

            if (!verifyRes.ok || !verifyJson.ok) {
              throw new Error(verifyJson.error || 'Payment verification failed.');
            }

            setConfirmedOrder({
              receipt: verifyJson.receipt || orderJson.receipt || '',
              orderId: verifyJson.orderId || paymentResponse.razorpay_order_id,
              paymentId: verifyJson.paymentId || paymentResponse.razorpay_payment_id,
              amountFormatted: verifyJson.amountFormatted || totalFormatted,
            });
            toast.success('Payment confirmed! Official receipt sent to your email.');
          } catch (verifyErr) {
            toast.error(
              verifyErr instanceof Error
                ? verifyErr.message
                : 'Payment captured, but verification failed. Please contact admin@eihouseindia.in.'
            );
          } finally {
            setRazorpayOpen(false);
            setSubmitting(false);
          }
        },
      });

      rzp.on('payment.failed', (failure) => {
        setRazorpayOpen(false);
        setSubmitting(false);
        toast.error(failure?.error?.description || 'Payment failed or was cancelled.');
      });

      rzp.open();
    } catch (error) {
      setRazorpayOpen(false);
      setSubmitting(false);
      toast.error(error instanceof Error ? error.message : 'Failed to start payment.');
    }
  };

  const resetAndClose = () => {
    setRazorpayOpen(false);
    setSubmitting(false);
    onOpenChange(false);
    setTimeout(() => {
      setConfirmedOrder(null);
      setName('');
      setEmail('');
      setPhone('');
      setQuantity('1');
      setAddress('');
    }, 200);
  };

  return (
    <Dialog open={open && !razorpayOpen} onOpenChange={(nextOpen) => { if (!nextOpen) resetAndClose(); }}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#172D4D]/10 text-[#172D4D]">
              <ShoppingBag className="h-4 w-4" />
            </span>
            <DialogTitle className="text-xl font-bold text-[#0B1528]">Direct Hardware Order</DialogTitle>
          </div>
          <DialogDescription className="text-xs text-slate-500">
            Direct bench dispatch from EI House India lab with verified quality inspection &amp; secure Razorpay checkout.
          </DialogDescription>
        </DialogHeader>

        {confirmedOrder ? (
          <div className="space-y-4 py-5 text-center">
            <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
            <div className="space-y-1.5">
              <h4 className="text-lg font-bold text-[#0B1528]">Payment Confirmed &amp; Order Placed!</h4>
              <p className="text-sm text-slate-600">
                Thank you, <strong>{name}</strong>. Your payment of{' '}
                <strong>{confirmedOrder.amountFormatted}</strong> for{' '}
                <strong>{parsedQty}x {product.name}</strong> is confirmed. Official receipt sent to{' '}
                <strong>{email}</strong>.
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-left text-xs text-slate-700 space-y-1 font-mono">
              <div><strong>Order Ref:</strong> {confirmedOrder.receipt}</div>
              <div><strong>Razorpay Order:</strong> {confirmedOrder.orderId}</div>
              <div><strong>Payment ID:</strong> {confirmedOrder.paymentId}</div>
            </div>
            <div className="pt-2">
              <Button onClick={resetAndClose} variant="primary">
                Done
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Product summary card */}
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                {(product.images?.[0] || product.imageUrl) ? (
                  <div className="h-12 w-12 rounded-lg bg-white border border-slate-200 overflow-hidden shrink-0 flex items-center justify-center p-1 relative">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={normalizeImageUrl(product.images?.[0] || product.imageUrl)}
                      alt={product.name}
                      onError={(e) => {
                        (e.target as HTMLElement).style.display = 'none';
                      }}
                      className="h-full w-full object-contain"
                    />
                    {product.images && product.images.length > 1 && (
                      <span className="absolute bottom-0 right-0 text-[8px] font-mono bg-[#172D4D] text-white px-1 rounded-tl">
                        {product.images.length}
                      </span>
                    )}
                  </div>
                ) : (
                  <div className="h-12 w-12 rounded-lg bg-white border border-slate-200 flex items-center justify-center shrink-0 text-slate-400">
                    <ShoppingBag className="h-5 w-5" />
                  </div>
                )}
                <div className="space-y-0.5 min-w-0">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#F59E0B]">
                    {product.category}
                  </span>
                  <p className="font-semibold text-sm text-[#0B1528] line-clamp-1">{product.name}</p>
                </div>
              </div>
              <div className="text-right shrink-0">
                <p className="text-base font-extrabold text-[#0B1528]">{totalFormatted}</p>
                <span className="text-[10px] text-emerald-600 font-semibold">
                  {parsedQty > 1 ? `${product.price} × ${parsedQty} · ` : ''}Taxes Included
                </span>
              </div>
            </div>

            {/* Online Form or Auth Gate */}
            {authLoading ? (
              <div className="flex items-center justify-center py-10 text-slate-500 gap-2">
                <Loader2 className="h-5 w-5 animate-spin" />
                <span className="text-sm">Checking authentication status...</span>
              </div>
            ) : !firebaseUser ? (
              <div className="rounded-xl border border-amber-200/80 bg-amber-50/50 p-5 space-y-4">
                <div className="flex items-start gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-100 text-amber-800 shrink-0">
                    <Lock className="h-5 w-5" />
                  </span>
                  <div className="space-y-1">
                    <h3 className="font-semibold text-sm text-[#0B1528]">Account Sign-In Required</h3>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      To lock component inventory, calculate shipping, and generate your official order tracking reference, please sign in.
                    </p>
                  </div>
                </div>
                <div className="flex flex-col sm:flex-row items-center gap-2 pt-1">
                  {(() => {
                    const basePath =
                      typeof window !== 'undefined' && !window.location.pathname.startsWith('/auth')
                        ? window.location.pathname
                        : '/products';
                    const params = new URLSearchParams(
                      typeof window !== 'undefined' ? window.location.search : ''
                    );
                    params.set('action', 'order');
                    params.set('productId', product.id);
                    const orderReturnUrl = `${basePath}?${params.toString()}`;
                    return (
                      <>
                        <Button asChild size="sm" className="w-full sm:w-auto bg-[#172D4D] hover:bg-[#0B1528] text-white">
                          <Link
                            href={buildAuthHref('/auth/login', orderReturnUrl)}
                            onClick={() => captureReturnUrl(orderReturnUrl)}
                          >
                            <span>Sign In to Order</span>
                            <ArrowRight className="h-3.5 w-3.5 ml-1" />
                          </Link>
                        </Button>
                        <Button asChild variant="outline" size="sm" className="w-full sm:w-auto">
                          <Link
                            href={buildAuthHref('/auth/register', orderReturnUrl)}
                            onClick={() => captureReturnUrl(orderReturnUrl)}
                          >
                            <span>Create Free Account</span>
                          </Link>
                        </Button>
                      </>
                    );
                  })()}
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-3.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label htmlFor="order-name" className="text-xs font-medium">Your Name *</Label>
                    <Input
                      id="order-name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Rahul Sharma"
                      required
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="order-email" className="text-xs font-medium">Email Address *</Label>
                    <Input
                      id="order-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="rahul@example.com"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label htmlFor="order-phone" className="text-xs font-medium">Phone Number *</Label>
                    <Input
                      id="order-phone"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98765 43210"
                      required
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="order-qty" className="text-xs font-medium">Quantity</Label>
                    <Input
                      id="order-qty"
                      type="number"
                      min={1}
                      max={500}
                      value={quantity}
                      onChange={(e) => setQuantity(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <Label htmlFor="order-address" className="text-xs font-medium">Shipping Address &amp; Pincode *</Label>
                  <Textarea
                    id="order-address"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="e.g. Flat 4B, MG Road, Pune, Maharashtra - 411001"
                    rows={2}
                    required
                  />
                </div>

                {!product.inStock && (
                  <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                    Currently out of stock for direct checkout. Please submit a bulk/procurement inquiry below.
                  </p>
                )}

                <div className="pt-2 flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                    <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                    <span>Secured by Razorpay</span>
                  </span>
                  <div className="flex items-center gap-2">
                    <Button type="button" variant="outline" size="sm" onClick={resetAndClose}>
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      variant="primary"
                      size="sm"
                      disabled={submitting || !product.inStock || !unitPricePaise}
                    >
                      <CreditCard className="h-3.5 w-3.5 mr-1.5" />
                      <span>
                        {submitting ? 'Opening Checkout...' : `Pay ${totalFormatted} with Razorpay`}
                      </span>
                    </Button>
                  </div>
                </div>

                <div className="pt-2 text-center border-t border-slate-100">
                  <p className="text-[11px] text-slate-500">
                    Ordering 50+ units, institutional lab kits, or custom hardware R&amp;D?{' '}
                    <Link
                      href={`/contact?subject=Bulk%20Hardware%20Procurement%20for%20${encodeURIComponent(product.name)}`}
                      className="font-semibold text-[#172D4D] hover:underline"
                      onClick={resetAndClose}
                    >
                      Submit Bulk Procurement Inquiry →
                    </Link>
                  </p>
                </div>
              </form>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
