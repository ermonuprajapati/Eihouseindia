'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import { ShoppingBag, Send, CheckCircle2, Lock, ArrowRight, Loader2, ShieldCheck } from 'lucide-react';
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
import { useAuth } from '@/modules/auth/auth-context';
import { submitContactInquiry } from '@/modules/posts/post-service';
import { normalizeImageUrl } from '@/lib/image-utils';
import { getAuthenticatedJsonHeaders } from '@/lib/client-auth';
import type { Product } from '@/types';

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
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (firebaseUser) {
      if (!name) setName(profile?.displayName || firebaseUser.displayName || '');
      if (!email) setEmail(profile?.email || firebaseUser.email || '');
    }
  }, [firebaseUser, profile, name, email]);

  if (!product) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) {
      toast.error('Please sign in to place a direct hardware order.');
      return;
    }
    if (!name.trim() || !email.trim()) {
      toast.error('Please enter your name and email address.');
      return;
    }

    setSubmitting(true);
    try {
      const subject = `Direct Hardware Order: ${product.name} (Qty: ${quantity})`;
      const message = `Product: ${product.name}
Price: ${product.price}
Quantity: ${quantity}
Customer Phone: ${phone || 'Not provided'}
Shipping City/Address: ${address || 'Not provided'}`;

      await submitContactInquiry({
        name: name.trim(),
        email: email.trim(),
        subject,
        message,
      });

      // Non-blocking email dispatch
      const authHeaders = await getAuthenticatedJsonHeaders();
      fetch('/api/notifications/email', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          event: 'ADMIN_CONTACT_INQUIRY',
          recipientName: 'Monu Prajapati',
          senderName: name.trim(),
          senderEmail: email.trim(),
          subject,
          message,
        }),
      }).catch(() => undefined);

      setSubmitted(true);
      toast.success('Order placed! Our dispatch desk will contact you with shipping ETA.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to submit order.');
    } finally {
      setSubmitting(false);
    }
  };

  const resetAndClose = () => {
    onOpenChange(false);
    setTimeout(() => {
      setSubmitted(false);
      setName('');
      setEmail('');
      setPhone('');
      setQuantity('1');
      setAddress('');
    }, 200);
  };

  return (
    <Dialog open={open} onOpenChange={resetAndClose}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#172D4D]/10 text-[#172D4D]">
              <ShoppingBag className="h-4 w-4" />
            </span>
            <DialogTitle className="text-xl font-bold text-[#0B1528]">Direct Hardware Order</DialogTitle>
          </div>
          <DialogDescription className="text-xs text-slate-500">
            Direct bench dispatch from EI House India lab with verified quality inspection &amp; fast courier tracking.
          </DialogDescription>
        </DialogHeader>

        {submitted ? (
          <div className="space-y-4 py-6 text-center">
            <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
            <div className="space-y-1">
              <h4 className="text-lg font-bold text-[#0B1528]">Order Request Confirmed!</h4>
              <p className="text-sm text-slate-600">
                Thank you, <strong>{name}</strong>. Your hardware order for <strong>{quantity}x {product.name}</strong> has been allocated. Our dispatch desk will send tracking details and tax invoice to <strong>{email}</strong> within 4-8 hours.
              </p>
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
                <p className="text-base font-extrabold text-[#0B1528]">{product.price}</p>
                <span className="text-[10px] text-emerald-600 font-semibold">Taxes Included</span>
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
                  <Button asChild size="sm" className="w-full sm:w-auto bg-[#172D4D] hover:bg-[#0B1528] text-white">
                    <Link href={`/auth/login?redirect=${encodeURIComponent('/products?action=order&productId=' + product.id)}`}>
                      <span>Sign In to Order</span>
                      <ArrowRight className="h-3.5 w-3.5 ml-1" />
                    </Link>
                  </Button>
                  <Button asChild variant="outline" size="sm" className="w-full sm:w-auto">
                    <Link href={`/auth/register?redirect=${encodeURIComponent('/products?action=order&productId=' + product.id)}`}>
                      <span>Create Free Account</span>
                    </Link>
                  </Button>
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
                    <Label htmlFor="order-phone" className="text-xs font-medium">Phone Number (Courier &amp; Tracking)</Label>
                    <Input
                      id="order-phone"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98765 43210"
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
                  <Label htmlFor="order-address" className="text-xs font-medium">Shipping City &amp; Pincode</Label>
                  <Textarea
                    id="order-address"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="e.g. Pune, Maharashtra - 411001"
                    rows={2}
                  />
                </div>

                <div className="pt-2 flex justify-end gap-2">
                  <Button type="button" variant="outline" size="sm" onClick={resetAndClose}>
                    Cancel
                  </Button>
                  <Button type="submit" variant="primary" size="sm" disabled={submitting}>
                    <Send className="h-3.5 w-3.5 mr-1" />
                    <span>{submitting ? 'Placing Order...' : 'Confirm & Place Order'}</span>
                  </Button>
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
