'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  Linkedin,
  MessageCircle,
  RotateCcw,
  Share2,
  Sparkles,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import type { CertificateVerificationResponse } from '@/modules/certificates/certificate-shared';
import {
  buildCredentialCaptions,
  buildSocialShareUrls,
} from '@/modules/certificates/credential-sharing';

export interface CredentialSharePanelProps {
  credential: CertificateVerificationResponse;
  credentialUrl: string;
}

export function CredentialSharePanel({ credential, credentialUrl }: CredentialSharePanelProps) {
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedCaptionId, setCopiedCaptionId] = useState<string | null>(null);

  const shareUrls = useMemo(
    () => buildSocialShareUrls(credential, credentialUrl),
    [credential, credentialUrl]
  );

  const defaultCaptions = useMemo(
    () => buildCredentialCaptions(credential, credentialUrl),
    [credential, credentialUrl]
  );

  const [editedCaptions, setEditedCaptions] = useState<Record<string, string>>(() =>
    Object.fromEntries(defaultCaptions.map((c) => [c.id, c.text]))
  );

  useEffect(() => {
    setEditedCaptions(Object.fromEntries(defaultCaptions.map((c) => [c.id, c.text])));
  }, [defaultCaptions]);

  if (!credential.valid || credential.status !== 'VALID') {
    return null;
  }

  const copyText = (text: string, onSuccess: () => void) => {
    if (typeof navigator === 'undefined' || !navigator.clipboard) return;
    navigator.clipboard
      .writeText(text)
      .then(onSuccess)
      .catch(() => undefined);
  };

  const activeWhatsAppText = editedCaptions['concise-whatsapp'] ?? defaultCaptions[2]?.text ?? '';
  const customWhatsAppShareUrl = activeWhatsAppText
    ? `https://wa.me/?text=${encodeURIComponent(activeWhatsAppText)}`
    : shareUrls.whatsAppShareUrl;

  return (
    <div className="space-y-6">
      {/* Primary Social & Profile Actions */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-bold text-[#0B1528] flex items-center gap-2">
              <Share2 className="h-4 w-4 text-[#1D4ED8]" />
              <span>Share Your Verified Credential</span>
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Add to your LinkedIn profile or share this permanent verification page on social platforms.
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() =>
              copyText(credentialUrl, () => {
                setCopiedLink(true);
                setTimeout(() => setCopiedLink(false), 2000);
              })
            }
            className="self-start sm:self-auto shrink-0 border-slate-300 text-slate-700"
          >
            {copiedLink ? (
              <>
                <Check className="h-3.5 w-3.5 mr-1.5 text-emerald-600" />
                <span className="text-emerald-700">Link Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5 mr-1.5" />
                <span>Copy Verification Link</span>
              </>
            )}
          </Button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          <Button
            asChild
            size="sm"
            className="bg-[#0A66C2] hover:bg-[#004182] text-white font-semibold justify-center"
          >
            <a
              href={shareUrls.linkedInAddToProfileUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              <Linkedin className="h-4 w-4 mr-1.5 shrink-0" />
              <span>Add to LinkedIn</span>
              <ExternalLink className="h-3 w-3 ml-1.5 shrink-0 opacity-80" />
            </a>
          </Button>

          <Button
            asChild
            variant="outline"
            size="sm"
            className="border-slate-300 hover:bg-slate-50 text-slate-800 font-semibold justify-center"
          >
            <a href={shareUrls.linkedInShareUrl} target="_blank" rel="noopener noreferrer">
              <Linkedin className="h-4 w-4 mr-1.5 text-[#0A66C2] shrink-0" />
              <span>Share on LinkedIn</span>
            </a>
          </Button>

          <Button
            asChild
            variant="outline"
            size="sm"
            className="border-emerald-300 bg-emerald-50/50 hover:bg-emerald-50 text-emerald-900 font-semibold justify-center"
          >
            <a href={customWhatsAppShareUrl} target="_blank" rel="noopener noreferrer">
              <MessageCircle className="h-4 w-4 mr-1.5 text-emerald-600 shrink-0" />
              <span>Share on WhatsApp</span>
            </a>
          </Button>

          <Button
            asChild
            variant="outline"
            size="sm"
            className="border-blue-200 bg-blue-50/40 hover:bg-blue-50 text-blue-900 font-semibold justify-center"
          >
            <a href={shareUrls.facebookShareUrl} target="_blank" rel="noopener noreferrer">
              <Share2 className="h-4 w-4 mr-1.5 text-blue-600 shrink-0" />
              <span>Share on Facebook</span>
            </a>
          </Button>
        </div>
        <p className="text-[11px] text-slate-500">
          Each button opens the platform&apos;s standard share composer so you can review and publish manually.
        </p>
      </div>

      {/* Editable Professional Captions */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-4">
        <div className="space-y-1">
          <h3 className="font-display text-base font-bold text-[#0B1528] flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[#F59E0B]" />
            <span>Editable Professional Captions</span>
          </h3>
          <p className="text-xs text-slate-600">
            Customize any caption below with official Engineering Innovation House (EI House) attribution before copying or sharing.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3">
          {defaultCaptions.map((caption) => {
            const isCopied = copiedCaptionId === caption.id;
            const currentText = editedCaptions[caption.id] ?? caption.text;
            const isModified = currentText !== caption.text;
            return (
              <div
                key={caption.id}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label
                    htmlFor={`caption-editor-${caption.id}`}
                    className="text-xs font-bold uppercase tracking-wider text-[#172D4D]"
                  >
                    {caption.label}
                  </label>
                  <div className="flex items-center gap-2">
                    {isModified && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          setEditedCaptions((prev) => ({ ...prev, [caption.id]: caption.text }))
                        }
                        className="h-7 text-xs text-slate-600 hover:text-[#0B1528]"
                      >
                        <RotateCcw className="h-3 w-3 mr-1" />
                        <span>Reset</span>
                      </Button>
                    )}
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        copyText(currentText, () => {
                          setCopiedCaptionId(caption.id);
                          setTimeout(() => setCopiedCaptionId(null), 2000);
                        })
                      }
                      className="h-7 text-xs bg-white border-slate-300"
                    >
                      {isCopied ? (
                        <>
                          <Check className="h-3 w-3 mr-1 text-emerald-600" />
                          <span className="text-emerald-700">Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3 mr-1" />
                          <span>Copy Caption</span>
                        </>
                      )}
                    </Button>
                  </div>
                </div>
                <Textarea
                  id={`caption-editor-${caption.id}`}
                  aria-label={`${caption.label} editable caption`}
                  rows={caption.id === 'concise-whatsapp' ? 3 : 5}
                  value={currentText}
                  onChange={(e) =>
                    setEditedCaptions((prev) => ({
                      ...prev,
                      [caption.id]: e.target.value,
                    }))
                  }
                  className="text-xs text-slate-700 font-sans leading-relaxed bg-white border-slate-200"
                />
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
