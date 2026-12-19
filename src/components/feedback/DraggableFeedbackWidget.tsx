'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { usePathname } from 'next/navigation';
import { MessageSquareHeart, X, GripHorizontal, Star, Send, CheckCircle2, Loader2, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/modules/auth/auth-context';
import type { FeedbackCategory } from '@/types';

const CATEGORY_OPTIONS: { id: FeedbackCategory; label: string }[] = [
  { id: 'VIRTUAL_LAB', label: 'Virtual Simulation Lab (/engineering-lab)' },
  { id: 'STORE', label: 'Component Store & Hardware (/products)' },
  { id: 'LEARN', label: 'Courses & STEM Curriculum (/learn)' },
  { id: 'BLOG', label: 'Technical Blog & Articles (/blog)' },
  { id: 'PROJECTS', label: 'Projects Repository & Docs (/projects)' },
  { id: 'ENGINEERING_SERVICES', label: 'Engineering & PCB Services (/services)' },
  { id: 'LAB_FRANCHISE', label: 'Institutional & Lab Franchise (/partnerships)' },
  { id: 'COMMUNITY', label: 'Engineer Community & Network (/community)' },
  { id: 'GENERAL', label: 'General Platform & Performance' },
];

function resolveCategoryFromPath(pathname: string): FeedbackCategory {
  if (pathname.startsWith('/engineering-lab')) return 'VIRTUAL_LAB';
  if (pathname.startsWith('/products')) return 'STORE';
  if (pathname.startsWith('/learn')) return 'LEARN';
  if (pathname.startsWith('/blog') || pathname.startsWith('/articles')) return 'BLOG';
  if (pathname.startsWith('/projects')) return 'PROJECTS';
  if (pathname.startsWith('/services')) return 'ENGINEERING_SERVICES';
  if (pathname.startsWith('/partnerships')) return 'LAB_FRANCHISE';
  if (pathname.startsWith('/community')) return 'COMMUNITY';
  return 'GENERAL';
}

export function DraggableFeedbackWidget() {
  const pathname = usePathname();
  const { firebaseUser, profile } = useAuth();

  const [open, setOpen] = useState(false);
  const [category, setCategory] = useState<FeedbackCategory>('GENERAL');
  const [rating, setRating] = useState<number>(5);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [message, setMessage] = useState('');
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  // Dragging coordinates
  const [pos, setPos] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef<{ mouseX: number; mouseY: number; posX: number; posY: number }>({
    mouseX: 0,
    mouseY: 0,
    posX: 0,
    posY: 0,
  });

  const popupRef = useRef<HTMLDivElement>(null);
  const POPUP_WIDTH = 340;
  const POPUP_HEIGHT = 440;

  // Initialize position and auto-select category based on pathname
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const effectiveWidth = Math.min(POPUP_WIDTH, window.innerWidth - 16);
      const initialX = Math.max(8, window.innerWidth - effectiveWidth - 24);
      const initialY = Math.max(16, window.innerHeight - POPUP_HEIGHT - 32);
      setPos({ x: initialX, y: initialY });
    }
  }, []);

  useEffect(() => {
    if (pathname) {
      setCategory(resolveCategoryFromPath(pathname));
    }
  }, [pathname]);

  useEffect(() => {
    if (firebaseUser) {
      if (!email) setEmail(profile?.email || firebaseUser.email || '');
      if (!name) setName(profile?.displayName || firebaseUser.displayName || '');
    }
  }, [firebaseUser, profile, email, name]);

  // Drag handlers
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    // Only drag from the header handle
    setIsDragging(true);
    dragStartRef.current = {
      mouseX: e.clientX,
      mouseY: e.clientY,
      posX: pos.x,
      posY: pos.y,
    };
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!isDragging) return;
      const dx = e.clientX - dragStartRef.current.mouseX;
      const dy = e.clientY - dragStartRef.current.mouseY;

      let newX = dragStartRef.current.posX + dx;
      let newY = dragStartRef.current.posY + dy;

      // Clamping within viewport
      const viewportW = typeof window !== 'undefined' ? window.innerWidth : 800;
      const effectiveWidth = Math.min(POPUP_WIDTH, viewportW - 16);
      const maxX = Math.max(8, viewportW - effectiveWidth - 8);
      const maxY = Math.max(8, (typeof window !== 'undefined' ? window.innerHeight : 600) - POPUP_HEIGHT - 8);

      newX = Math.min(Math.max(8, newX), maxX);
      newY = Math.min(Math.max(8, newY), maxY);

      setPos({ x: newX, y: newY });
    },
    [isDragging]
  );

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    setIsDragging(false);
    try {
      (e.target as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {
      // Ignore
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim() || message.trim().length < 3) {
      toast.error('Please enter at least a brief feedback note.');
      return;
    }

    setSubmitting(true);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (firebaseUser) {
        const token = await firebaseUser.getIdToken().catch(() => null);
        if (token) {
          headers.Authorization = `Bearer ${token}`;
        }
      }
      const res = await fetch('/api/feedback', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          category,
          rating,
          message: message.trim(),
          userName: name.trim() || undefined,
          pageUrl: pathname?.startsWith('/credentials') ? '/credentials/[redacted]' : pathname || '/',
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Failed to submit feedback.');
      }

      setSubmitted(true);
      toast.success('Thank you! Your feedback has been received.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to submit feedback.');
    } finally {
      setSubmitting(false);
    }
  };

  const resetForm = () => {
    setMessage('');
    setSubmitted(false);
    setOpen(false);
  };

  return (
    <>
      {/* Small, compact trigger button at bottom-right */}
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="fixed bottom-5 right-5 z-40 flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#172D4D] text-white text-xs font-semibold shadow-lg hover:bg-[#0B1528] hover:shadow-xl transition-all border border-blue-500/20 cursor-pointer active:scale-95 select-none"
          title="Share Feedback & Suggestions"
        >
          <MessageSquareHeart className="h-3.5 w-3.5 text-[#F59E0B]" />
          <span>Feedback</span>
        </button>
      )}

      {/* User-Draggable Feedback Popup */}
      {open && (
        <div
          ref={popupRef}
          style={{
            position: 'fixed',
            left: `${pos.x}px`,
            top: `${pos.y}px`,
            width: 'min(340px, calc(100vw - 1rem))',
            zIndex: 60,
          }}
          className="rounded-2xl border border-slate-700/60 bg-[#0B1528]/95 text-slate-200 shadow-2xl backdrop-blur-md overflow-hidden select-none animate-in fade-in zoom-in-95 duration-150"
        >
          {/* Draggable Header Handle */}
          <div
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            className={`flex items-center justify-between px-3.5 py-2.5 bg-[#172D4D]/90 border-b border-slate-700/60 transition-colors ${
              isDragging ? 'cursor-grabbing bg-[#1E3A8A]' : 'cursor-grab'
            }`}
          >
            <div className="flex items-center gap-2 text-xs font-bold text-white tracking-wide">
              <GripHorizontal className="h-4 w-4 text-slate-400" />
              <Sparkles className="h-3.5 w-3.5 text-[#F59E0B]" />
              <span>Feedback &amp; Suggestions</span>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="p-1 rounded-md text-slate-400 hover:text-white hover:bg-slate-700/50 cursor-pointer transition-colors"
              aria-label="Close feedback widget"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Body Content */}
          <div className="p-4 space-y-3.5 text-xs">
            {submitted ? (
              <div className="py-6 text-center space-y-3">
                <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-400" />
                <div className="space-y-1">
                  <h4 className="font-bold text-sm text-white">Feedback Received!</h4>
                  <p className="text-xs text-slate-300 leading-relaxed max-w-xs mx-auto">
                    Thank you for helping us refine EI House. Our engineering and editorial desks review every submission.
                  </p>
                </div>
                <div className="pt-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={resetForm}
                    className="border-slate-700 text-slate-200 hover:bg-slate-800"
                  >
                    Close
                  </Button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-3">
                {/* Service Category */}
                <div className="space-y-1">
                  <Label htmlFor="fb-category" className="text-[11px] font-semibold text-slate-300">
                    Service Area
                  </Label>
                  <select
                    id="fb-category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value as FeedbackCategory)}
                    className="w-full h-8 rounded-lg bg-[#070D18] border border-slate-700 px-2 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-[#1D4ED8]"
                  >
                    {CATEGORY_OPTIONS.map((opt) => (
                      <option key={opt.id} value={opt.id} className="bg-[#0B1528] text-slate-200">
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Rating */}
                <div className="space-y-1">
                  <Label className="text-[11px] font-semibold text-slate-300 flex items-center justify-between">
                    <span>Experience Rating</span>
                    <span className="text-[10px] text-[#F59E0B] font-mono">{rating} / 5 Stars</span>
                  </Label>
                  <div className="flex items-center gap-1.5 pt-0.5">
                    {[1, 2, 3, 4, 5].map((star) => {
                      const active = (hoverRating || rating) >= star;
                      return (
                        <button
                          key={star}
                          type="button"
                          onMouseEnter={() => setHoverRating(star)}
                          onMouseLeave={() => setHoverRating(0)}
                          onClick={() => setRating(star)}
                          className="p-1 text-slate-500 hover:text-[#F59E0B] transition-colors cursor-pointer"
                          aria-label={`${star} Star`}
                        >
                          <Star
                            className={`h-5 w-5 ${
                              active ? 'fill-[#F59E0B] text-[#F59E0B]' : 'text-slate-600'
                            }`}
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Message Textarea */}
                <div className="space-y-1">
                  <Label htmlFor="fb-message" className="text-[11px] font-semibold text-slate-300">
                    Your Feedback or Feature Request *
                  </Label>
                  <Textarea
                    id="fb-message"
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Tell us what you liked, report a bug, or suggest a new tool..."
                    rows={3}
                    className="bg-[#070D18] border-slate-700 text-xs text-slate-200 placeholder:text-slate-500 resize-none"
                    required
                  />
                </div>

                {/* Optional Email */}
                <div className="space-y-1">
                  <Label htmlFor="fb-email" className="text-[11px] font-semibold text-slate-300 flex items-center justify-between">
                    <span>Email (Optional for follow-up)</span>
                    {firebaseUser && <span className="text-[10px] text-emerald-400">Auto-filled</span>}
                  </Label>
                  <Input
                    id="fb-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="h-8 bg-[#070D18] border-slate-700 text-xs text-slate-200 placeholder:text-slate-500"
                  />
                </div>

                {/* Actions */}
                <div className="pt-1 flex items-center justify-between">
                  <span className="text-[10px] text-slate-400">
                    Drag header to move
                  </span>
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => setOpen(false)}
                      className="h-7 text-xs border-slate-700 text-slate-300 hover:bg-slate-800"
                    >
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      size="sm"
                      disabled={submitting}
                      className="h-7 text-xs bg-[#1D4ED8] hover:bg-[#1E40AF] text-white font-semibold flex items-center gap-1"
                    >
                      {submitting ? (
                        <>
                          <Loader2 className="h-3 w-3 animate-spin" />
                          <span>Sending...</span>
                        </>
                      ) : (
                        <>
                          <Send className="h-3 w-3" />
                          <span>Submit</span>
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}
