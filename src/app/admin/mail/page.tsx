'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { format, formatDistanceToNow } from 'date-fns';
import {
  Mail,
  Inbox,
  Send,
  Star,
  Trash2,
  RefreshCw,
  Search,
  X,
  ShieldAlert,
  SlidersHorizontal,
  FileText,
  Copy,
  Zap,
  Users,
  CheckCheck,
  PenSquare,
  ArchiveX,
  CornerUpLeft,
  Plus,
  BookmarkPlus,
  Pencil,
  Ban,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  Sparkles,
  ShieldCheck,
  Filter,
} from 'lucide-react';
import { toast } from 'sonner';
import { sanitizeEmailHtml } from '@/lib/html-sanitizer';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useAuth } from '@/modules/auth/auth-context';
import {
  fetchAdminEmails,
  sendAdminMail,
  updateAdminEmailStatus,
  deleteAdminEmail,
  simulateInboundEmail,
  syncInboundEmails,
  fetchCustomMailTemplates,
  saveCustomMailTemplate,
  deleteCustomMailTemplate,
  fetchMailDeliverability,
  unsuppressEmailAddress,
  validateEmailRecipientsInput,
  getOfficialEmailSignature,
  normalizeReplySubject,
  PRESET_MAIL_TEMPLATES,
  SENDER_ACCOUNTS,
  type DeliverabilityMetrics,
  type MailTemplate,
  type SenderAccountType,
  type SuppressedRecipientRecord,
} from '@/modules/admin/mail-service';
import { getInquiriesForAdmin } from '@/modules/admin/admin-service';
import type { AdminEmailMessage, ContactInquiryItem, EmailFolder } from '@/types';

/* ─────────────────────────── helpers ─────────────────────────── */
function getInitials(str: string) {
  const name = str.replace(/<.*?>/, '').trim();
  const parts = name.split(/[\s@]+/);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return (name[0] ?? '?').toUpperCase();
}

function avatarColor(str: string) {
  const colors = [
    'bg-violet-500', 'bg-blue-500', 'bg-emerald-500',
    'bg-orange-500', 'bg-pink-500', 'bg-cyan-500', 'bg-indigo-500',
  ];
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) | 0;
  return colors[Math.abs(h) % colors.length];
}

function getDeliveryStatusBadge(
  deliveryStatus?: string,
  folder?: EmailFolder,
  bounceReason?: string
): { label: string; className: string; tooltip?: string } | null {
  const normalized = (deliveryStatus || '').trim().toLowerCase();
  if (normalized === 'suppressed') {
    return {
      label: 'Suppressed',
      className: 'bg-rose-100 text-rose-800 border-rose-300',
      tooltip: bounceReason || 'Suppressed by Resend provider suppression list',
    };
  }
  if (normalized === 'bounced') {
    return {
      label: 'Bounced',
      className: 'bg-red-100 text-red-700 border-red-200',
      tooltip: bounceReason || 'Recipient email hard-bounced',
    };
  }
  if (normalized === 'complained') {
    return {
      label: 'Complained',
      className: 'bg-amber-100 text-amber-800 border-amber-200',
      tooltip: bounceReason || 'Recipient marked email as spam',
    };
  }
  if (normalized === 'opened') {
    return {
      label: 'Opened',
      className: 'bg-blue-100 text-blue-700 border-blue-200',
      tooltip: 'Recipient opened email',
    };
  }
  if (normalized === 'clicked') {
    return {
      label: 'Clicked',
      className: 'bg-blue-100 text-blue-700 border-blue-200',
      tooltip: 'Recipient clicked a link in email',
    };
  }
  if (normalized === 'delivered') {
    return {
      label: 'Delivered',
      className: 'bg-emerald-100 text-emerald-700 border-emerald-200',
      tooltip: 'Confirmed delivered to recipient mail server',
    };
  }
  if (normalized === 'sent' || folder === 'sent') {
    return {
      label: 'Sent',
      className: 'bg-slate-100 text-slate-700 border-slate-200',
      tooltip: 'Dispatched via Resend',
    };
  }
  return null;
}

/* ─────────────────────────── component ─────────────────────────── */
export default function AdminMailPage() {
  const router = useRouter();
  const { firebaseUser, profile, loading: authLoading, isEditor, isAdmin } = useAuth();

  const [currentFolder, setCurrentFolder] = useState<EmailFolder | 'inquiries' | 'suppressions'>('inbox');
  const [filterType, setFilterType] = useState<'all' | 'unread' | 'starred' | 'delivered' | 'bounced' | 'suppressed'>('all');
  const [selectedIdentity, setSelectedIdentity] = useState<'all' | SenderAccountType>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [emails, setEmails] = useState<AdminEmailMessage[]>([]);
  const [inquiries, setInquiries] = useState<ContactInquiryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [resendConfigured, setResendConfigured] = useState(true);
  const [selectedEmail, setSelectedEmail] = useState<AdminEmailMessage | null>(null);
  const [selectedInquiry, setSelectedInquiry] = useState<ContactInquiryItem | null>(null);

  const [composeOpen, setComposeOpen] = useState(false);
  const [composeFromAccount, setComposeFromAccount] = useState<SenderAccountType>('info');
  const [composeTo, setComposeTo] = useState('');
  const [composeCc, setComposeCc] = useState('');
  const [composeBcc, setComposeBcc] = useState('');
  const [composeSubject, setComposeSubject] = useState('');
  const [composeBody, setComposeBody] = useState('');
  const [showCcBcc, setShowCcBcc] = useState(false);
  const [sendingEmail, setSendingEmail] = useState(false);
  const [selectedTemplateId, setSelectedTemplateId] = useState('blank');
  const [isReplyingCompose, setIsReplyingCompose] = useState(false);
  const [customTemplates, setCustomTemplates] = useState<MailTemplate[]>([]);

  const [templateModalOpen, setTemplateModalOpen] = useState(false);
  const [editingTemplateId, setEditingTemplateId] = useState<string | null>(null);
  const [tmplTitle, setTmplTitle] = useState('');
  const [tmplCategory, setTmplCategory] = useState('Custom');
  const [tmplAccount, setTmplAccount] = useState<SenderAccountType>('info');
  const [tmplSubject, setTmplSubject] = useState('');
  const [tmplBody, setTmplBody] = useState('');
  const [savingTemplate, setSavingTemplate] = useState(false);
  const [deletingTemplateId, setDeletingTemplateId] = useState<string | null>(null);

  const [quickReplyFromAccount, setQuickReplyFromAccount] = useState<SenderAccountType>('info');
  const [quickReplySubject, setQuickReplySubject] = useState('');
  const [quickReplyText, setQuickReplyText] = useState('');
  const [quickReplyIncludeSignature, setQuickReplyIncludeSignature] = useState(true);
  const [sendingQuickReply, setSendingQuickReply] = useState(false);
  const [previewMode, setPreviewMode] = useState<'html' | 'text'>('html');
  const [setupModalOpen, setSetupModalOpen] = useState(false);
  const [simulating, setSimulating] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [includeSignature, setIncludeSignature] = useState(true);
  const [deliverability, setDeliverability] = useState<DeliverabilityMetrics>({
    totalSent: 0,
    delivered: 0,
    opened: 0,
    bounced: 0,
    complained: 0,
    suppressedCount: 0,
    deliveredRate: 0,
  });
  const [suppressions, setSuppressions] = useState<SuppressedRecipientRecord[]>([]);
  const [restoringEmail, setRestoringEmail] = useState<string | null>(null);

  /* ─── data loading ─── */
  const loadData = useCallback(async (showToast = false, runSync = true) => {
    try {
      setLoading(true);
      if (runSync) {
        try { await syncInboundEmails(); } catch { /* ignore */ }
      }
      const [mailRes, inqRes, customTmplsRes, delivRes] = await Promise.all([
        fetchAdminEmails({ folder: 'all' }),
        getInquiriesForAdmin().catch(() => []),
        fetchCustomMailTemplates().catch(() => []),
        fetchMailDeliverability().catch(() => null),
      ]);
      setEmails(mailRes.emails || []);
      setResendConfigured(mailRes.resendConfigured);
      setInquiries(inqRes || []);
      setCustomTemplates(customTmplsRes || []);
      if (delivRes) {
        setDeliverability(delivRes.metrics);
        setSuppressions(delivRes.suppressions);
      }
      if (showToast) toast.success('Inbox refreshed');
    } catch {
      toast.error('Could not refresh mail data');
    } finally {
      setLoading(false);
    }
  }, []);

  const handleManualSync = async () => {
    try {
      setSyncing(true);
      const res = await syncInboundEmails();
      toast[res.syncedCount > 0 ? 'success' : 'info'](
        res.syncedCount > 0 ? `${res.syncedCount} new email(s) synced` : 'Already up to date'
      );
      await loadData(false, false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Sync failed');
    } finally {
      setSyncing(false);
    }
  };

  useEffect(() => {
    if (!authLoading && !firebaseUser) router.replace('/auth/login?redirect=%2Fadmin%2Fmail');
    if (firebaseUser && isEditor) void loadData(false, true);
  }, [firebaseUser, isEditor, authLoading, router, loadData]);

  /* ─── derived data ─── */
  const counts = useMemo(() => ({
    unreadInbox: emails.filter(m => m.folder === 'inbox' && m.status === 'unread').length,
    totalInbox: emails.filter(m => m.folder === 'inbox').length,
    totalSent: emails.filter(m => m.folder === 'sent').length,
    totalStarred: emails.filter(m => Boolean(m.isStarred) && m.folder !== 'trash').length,
    totalTrash: emails.filter(m => m.folder === 'trash').length,
    pendingInquiries: inquiries.filter(i => i.status === 'PENDING').length,
  }), [emails, inquiries]);

  const displayedEmails = useMemo(() => {
    let list = emails;
    if (currentFolder !== 'inquiries' && currentFolder !== 'suppressions') {
      list = list.filter(m => (m.folder || 'inbox') === currentFolder);
    }
    if (selectedIdentity !== 'all') {
      const targetAddr = SENDER_ACCOUNTS[selectedIdentity].email.toLowerCase();
      list = list.filter((m) => {
        const fromLower = (m.from || '').toLowerCase();
        const toLower = (m.to || '').toLowerCase();
        const replyToLower = (m.replyTo || '').toLowerCase();
        return (
          fromLower.includes(targetAddr) ||
          toLower.includes(targetAddr) ||
          replyToLower.includes(targetAddr) ||
          (Array.isArray(m.tags) && m.tags.includes(selectedIdentity))
        );
      });
    }
    if (filterType === 'unread') {
      list = list.filter(m => m.status === 'unread');
    } else if (filterType === 'starred') {
      list = list.filter(m => Boolean(m.isStarred));
    } else if (filterType === 'delivered') {
      list = list.filter(m =>
        ['delivered', 'opened', 'clicked'].includes((m.deliveryStatus || '').toLowerCase())
      );
    } else if (filterType === 'bounced') {
      list = list.filter(m =>
        ['bounced', 'complained'].includes((m.deliveryStatus || '').toLowerCase())
      );
    } else if (filterType === 'suppressed') {
      list = list.filter(m =>
        (m.deliveryStatus || '').toLowerCase() === 'suppressed'
      );
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter(m =>
        m.subject?.toLowerCase().includes(q) ||
        m.from?.toLowerCase().includes(q) ||
        m.to?.toLowerCase().includes(q) ||
        m.bodyText?.toLowerCase().includes(q)
      );
    }
    return list;
  }, [emails, currentFolder, selectedIdentity, filterType, searchQuery]);

  const displayedSuppressions = useMemo(() => {
    if (!searchQuery.trim()) return suppressions;
    const q = searchQuery.toLowerCase().trim();
    return suppressions.filter(
      (s) =>
        s.email.toLowerCase().includes(q) ||
        s.reason.toLowerCase().includes(q) ||
        (s.bounceReason || '').toLowerCase().includes(q)
    );
  }, [suppressions, searchQuery]);

  const toValidation = useMemo(() => validateEmailRecipientsInput(composeTo), [composeTo]);
  const ccValidation = useMemo(() => validateEmailRecipientsInput(composeCc), [composeCc]);
  const bccValidation = useMemo(() => validateEmailRecipientsInput(composeBcc), [composeBcc]);
  const hasInvalidRecipients =
    toValidation.hasInvalid || ccValidation.hasInvalid || bccValidation.hasInvalid;

  const displayedInquiries = useMemo(() => {
    let list = inquiries;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter(i =>
        i.subject?.toLowerCase().includes(q) || i.email?.toLowerCase().includes(q) ||
        i.name?.toLowerCase().includes(q) || i.message?.toLowerCase().includes(q)
      );
    }
    return list;
  }, [inquiries, searchQuery]);

  /* ─── actions ─── */
  const handleSelectEmail = async (email: AdminEmailMessage) => {
    setSelectedEmail(email);
    setSelectedInquiry(null);
    setQuickReplySubject(normalizeReplySubject(email.subject));
    setQuickReplyText('');
    if (email.status === 'unread') {
      try {
        await updateAdminEmailStatus(email.id, { status: 'read' });
        setEmails(prev => prev.map(m => m.id === email.id ? { ...m, status: 'read' } : m));
      } catch { /* quiet */ }
    }
  };

  const handleToggleStar = async (e: React.MouseEvent, email: AdminEmailMessage) => {
    e.stopPropagation();
    const newStar = !email.isStarred;
    try {
      await updateAdminEmailStatus(email.id, { isStarred: newStar });
      setEmails(prev => prev.map(m => m.id === email.id ? { ...m, isStarred: newStar } : m));
      if (selectedEmail?.id === email.id) setSelectedEmail(prev => prev ? { ...prev, isStarred: newStar } : null);
    } catch { toast.error('Could not update star'); }
  };

  const handleMoveToTrash = async (email: AdminEmailMessage) => {
    try {
      if (email.folder === 'trash') {
        await deleteAdminEmail(email.id);
        setEmails(prev => prev.filter(m => m.id !== email.id));
        if (selectedEmail?.id === email.id) setSelectedEmail(null);
        toast.success('Permanently deleted');
      } else {
        await updateAdminEmailStatus(email.id, { folder: 'trash' });
        setEmails(prev => prev.map(m => m.id === email.id ? { ...m, folder: 'trash' } : m));
        if (selectedEmail?.id === email.id) setSelectedEmail(null);
        toast.success('Moved to trash');
      }
    } catch { toast.error('Action failed'); }
  };

  const handleRestoreFromTrash = async (email: AdminEmailMessage) => {
    try {
      await updateAdminEmailStatus(email.id, { folder: 'inbox' });
      setEmails(prev => prev.map(m => m.id === email.id ? { ...m, folder: 'inbox' } : m));
      if (selectedEmail?.id === email.id) setSelectedEmail(prev => prev ? { ...prev, folder: 'inbox' } : null);
      toast.success('Restored to Inbox');
    } catch { toast.error('Restore failed'); }
  };

  const resetComposeFields = useCallback((defaultAcc?: SenderAccountType) => {
    const resolvedAccount =
      defaultAcc || (selectedIdentity !== 'all' ? selectedIdentity : 'info');
    setComposeFromAccount(resolvedAccount);
    setComposeTo('');
    setComposeCc('');
    setComposeBcc('');
    setComposeSubject('');
    setComposeBody('');
    setShowCcBcc(false);
    setSelectedTemplateId('blank');
    setIsReplyingCompose(false);
    setIncludeSignature(true);
  }, [selectedIdentity]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== 'c' || e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || target?.isContentEditable) {
        return;
      }
      if (composeOpen || templateModalOpen || setupModalOpen) return;
      e.preventDefault();
      resetComposeFields();
      setComposeOpen(true);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [composeOpen, templateModalOpen, setupModalOpen, resetComposeFields]);

  const allAvailableTemplates = useMemo(
    () => [...customTemplates, ...PRESET_MAIL_TEMPLATES],
    [customTemplates]
  );

  const handleTemplateSelect = (tmplId: string) => {
    setSelectedTemplateId(tmplId);
    const tmpl = allAvailableTemplates.find(t => t.id === tmplId);
    if (tmpl && tmpl.id !== 'blank') {
      if (!isReplyingCompose || !composeSubject.trim()) {
        setComposeSubject(tmpl.subject);
      }
      setComposeBody(tmpl.bodyText);
      if (tmpl.defaultAccount) {
        setComposeFromAccount(tmpl.defaultAccount);
        toast.info(`Sender account set to ${SENDER_ACCOUNTS[tmpl.defaultAccount].email} (${SENDER_ACCOUNTS[tmpl.defaultAccount].role})`);
      }
    }
  };

  const openCustomTemplateModal = (prefill?: {
    id?: string | null;
    title?: string;
    category?: string;
    defaultAccount?: SenderAccountType;
    subject?: string;
    bodyText?: string;
  }) => {
    setEditingTemplateId(prefill?.id ?? null);
    setTmplTitle(prefill?.title ?? '');
    setTmplCategory(prefill?.category ?? 'Custom');
    setTmplAccount(prefill?.defaultAccount ?? 'info');
    setTmplSubject(prefill?.subject ?? '');
    setTmplBody(prefill?.bodyText ?? '');
    setTemplateModalOpen(true);
  };

  const handleSaveCustomTemplate = async (applyToComposer = false) => {
    if (!tmplTitle.trim() || !tmplBody.trim()) {
      toast.error('Please enter both Template Name and Message Body.');
      return;
    }
    try {
      setSavingTemplate(true);
      const res = await saveCustomMailTemplate({
        id: editingTemplateId || undefined,
        title: tmplTitle.trim(),
        category: tmplCategory.trim() || 'Custom',
        defaultAccount: tmplAccount,
        subject: tmplSubject.trim(),
        bodyText: tmplBody.trim(),
      });
      setCustomTemplates(res.templates);
      toast.success(
        res.persistedRemotely
          ? 'Custom template saved'
          : 'Custom template saved locally'
      );
      if (applyToComposer) {
        setSelectedTemplateId(res.template.id);
        if (!isReplyingCompose || !composeSubject.trim()) {
          setComposeSubject(res.template.subject);
        }
        setComposeBody(res.template.bodyText);
        if (res.template.defaultAccount) {
          setComposeFromAccount(res.template.defaultAccount);
        }
        setTemplateModalOpen(false);
        setComposeOpen(true);
      } else {
        setEditingTemplateId(null);
        setTmplTitle('');
        setTmplCategory('Custom');
        setTmplAccount('info');
        setTmplSubject('');
        setTmplBody('');
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not save template');
    } finally {
      setSavingTemplate(false);
    }
  };

  const handleDeleteCustomTemplate = async (id: string) => {
    try {
      setDeletingTemplateId(id);
      const updated = await deleteCustomMailTemplate(id);
      setCustomTemplates(updated);
      if (selectedTemplateId === id) setSelectedTemplateId('blank');
      if (editingTemplateId === id) {
        setEditingTemplateId(null);
        setTmplTitle('');
        setTmplSubject('');
        setTmplBody('');
      }
      toast.success('Custom template deleted');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not delete template');
    } finally {
      setDeletingTemplateId(null);
    }
  };

  const handleOpenReply = (email: AdminEmailMessage) => {
    setIsReplyingCompose(true);
    setSelectedTemplateId('blank');
    setComposeTo(email.from);
    setComposeSubject(normalizeReplySubject(email.subject));
    setComposeBody(`\n\n— On ${format(new Date(email.createdAt), 'PPP p')}, ${email.from} wrote:\n> ${email.bodyText.replace(/\n/g, '\n> ')}`);
    setComposeOpen(true);
  };

  const handleSendEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!composeTo || !composeSubject || !composeBody) {
      toast.error('Fill in To, Subject, and Message body.');
      return;
    }
    if (toValidation.validEmails.length === 0 || hasInvalidRecipients) {
      toast.error('Please fix invalid recipient email address(es) before sending.');
      return;
    }
    try {
      setSendingEmail(true);
      const signature = includeSignature ? getOfficialEmailSignature(composeFromAccount) : null;
      const bodyWithSigText = signature ? `${composeBody}${signature.text}` : composeBody;
      const bodyHtmlContent = `<div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;font-size:15px;line-height:1.65;color:#1e293b;">${composeBody.replace(/\n/g, '<br/>')}${signature ? signature.html : ''}<hr style="border:0;border-top:1px solid #e2e8f0;margin:28px 0;"/><p style="font-size:12px;color:#94a3b8;margin:0;">Sent via EI HOUSE INDIA (${SENDER_ACCOUNTS[composeFromAccount].email})</p></div>`;

      const res = await sendAdminMail({
        to: toValidation.validEmails.join(', '),
        subject: composeSubject,
        fromAccount: composeFromAccount,
        bodyHtml: bodyHtmlContent,
        bodyText: bodyWithSigText,
        cc: ccValidation.validEmails.length > 0 ? ccValidation.validEmails.join(', ') : undefined,
        bcc: bccValidation.validEmails.length > 0 ? bccValidation.validEmails.join(', ') : undefined,
      });
      if (res.email) setEmails(prev => [res.email!, ...prev]);
      toast.success('Email dispatched ✓');
      setComposeOpen(false);
      resetComposeFields();
      setCurrentFolder('sent');
      void fetchMailDeliverability().then((delivRes) => {
        setDeliverability(delivRes.metrics);
        setSuppressions(delivRes.suppressions);
      }).catch(() => undefined);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to send');
    } finally {
      setSendingEmail(false);
    }
  };

  const handleRestoreSuppression = async (email: string) => {
    try {
      setRestoringEmail(email);
      const res = await unsuppressEmailAddress(email);
      toast.success(res.message || `${email} restored`);
      setSuppressions((prev) => prev.filter((s) => s.email !== email));
      const delivRes = await fetchMailDeliverability().catch(() => null);
      if (delivRes) {
        setDeliverability(delivRes.metrics);
        setSuppressions(delivRes.suppressions);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not restore suppressed email');
    } finally {
      setRestoringEmail(null);
    }
  };

  const handleSendQuickReply = async () => {
    if (!selectedEmail || !quickReplyText.trim()) return;
    try {
      setSendingQuickReply(true);
      const signature = quickReplyIncludeSignature
        ? getOfficialEmailSignature(quickReplyFromAccount)
        : null;
      const replyBodyText = signature ? `${quickReplyText}${signature.text}` : quickReplyText;
      const res = await sendAdminMail({
        to: selectedEmail.from,
        subject: quickReplySubject.trim() || normalizeReplySubject(selectedEmail.subject),
        fromAccount: quickReplyFromAccount,
        bodyHtml: `<div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;font-size:15px;line-height:1.65;color:#1e293b;">${quickReplyText.replace(/\n/g, '<br/>')}${signature ? signature.html : ''}<hr style="border:0;border-top:1px solid #e2e8f0;margin:24px 0;"/><blockquote style="border-left:3px solid #cbd5e1;padding-left:14px;color:#64748b;margin:0;">${selectedEmail.bodyText.replace(/\n/g, '<br/>')}</blockquote></div>`,
        bodyText: replyBodyText,
        inReplyTo: selectedEmail.id,
      });
      if (res.email) setEmails(prev => [res.email!, ...prev]);
      setQuickReplyText('');
      toast.success('Reply sent ✓');
      void fetchMailDeliverability().then((delivRes) => {
        setDeliverability(delivRes.metrics);
        setSuppressions(delivRes.suppressions);
      }).catch(() => undefined);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Reply failed');
    } finally {
      setSendingQuickReply(false);
    }
  };

  const handleSimulateInbound = async () => {
    try {
      setSimulating(true);
      const simEmail = await simulateInboundEmail();
      setEmails(prev => [simEmail, ...prev]);
      setCurrentFolder('inbox');
      setSelectedEmail(simEmail);
      toast.success('Test email arrived in Inbox');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Simulation failed');
    } finally {
      setSimulating(false);
    }
  };

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast.success(`${label} copied`);
  };

  /* ─── auth guards ─── */
  if (authLoading) {
    return (
      <div className="flex-1 flex flex-col bg-[#F5F7FA]">
        <main className="flex-1 max-w-[1700px] mx-auto px-4 sm:px-6 py-6 w-full space-y-4">
          <Skeleton className="h-12 w-full rounded-xl" />
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <Skeleton className="h-20 rounded-xl" />
            <Skeleton className="h-20 rounded-xl" />
            <Skeleton className="h-20 rounded-xl" />
            <Skeleton className="h-20 rounded-xl" />
          </div>
          <Skeleton className="h-[600px] w-full rounded-2xl" />
        </main>
      </div>
    );
  }

  if (!firebaseUser || !isEditor || !profile) {
    return (
      <div className="flex-1 flex flex-col bg-[#F5F7FA]">
        <main className="flex-1 flex items-center justify-center px-4">
          <div className="text-center space-y-4 max-w-sm bg-white border border-slate-200 rounded-2xl p-8 shadow-sm">
            <div className="mx-auto h-14 w-14 rounded-full bg-red-100 flex items-center justify-center">
              <ShieldAlert className="h-7 w-7 text-red-600" />
            </div>
            <h1 className="text-xl font-bold text-slate-900">Access Restricted</h1>
            <p className="text-sm text-slate-500">Admin or Editor role is required to access the Mail Suite.</p>
            <Button asChild variant="outline" size="sm">
              <Link href="/admin">Return to Dashboard</Link>
            </Button>
          </div>
        </main>
      </div>
    );
  }

  /* ─── nav items ─── */
  const navItems = [
    { id: 'inbox' as const,        label: 'Inbox',             icon: Inbox,  count: counts.unreadInbox,           countColor: 'bg-blue-600 text-white' },
    { id: 'sent' as const,         label: 'Sent',              icon: Send,   count: counts.totalSent,              countColor: 'bg-slate-200 text-slate-700' },
    { id: 'starred' as const,      label: 'Starred',           icon: Star,   count: counts.totalStarred,           countColor: 'bg-amber-100 text-amber-700' },
    { id: 'inquiries' as const,    label: 'Inquiries',         icon: Users,  count: counts.pendingInquiries,       countColor: 'bg-orange-500 text-white' },
    { id: 'suppressions' as const, label: 'Suppression Vault', icon: Ban,    count: deliverability.suppressedCount, countColor: 'bg-red-100 text-red-700' },
    { id: 'trash' as const,        label: 'Trash',             icon: Trash2, count: counts.totalTrash,             countColor: 'bg-slate-200 text-slate-600' },
  ] as const;

  const statusFilterChips: Array<{ id: typeof filterType; label: string }> = [
    { id: 'all', label: 'All' },
    { id: 'delivered', label: 'Delivered' },
    { id: 'bounced', label: 'Bounced' },
    { id: 'suppressed', label: 'Suppressed' },
    { id: 'unread', label: 'Unread' },
  ];

  const identityTabs: Array<{ id: 'all' | SenderAccountType; label: string; dot?: string }> = [
    { id: 'all', label: 'All Accounts' },
    { id: 'founder', label: 'founder@eihouseindia.in', dot: 'bg-amber-500' },
    { id: 'admin', label: 'admin@eihouseindia.in', dot: 'bg-purple-500' },
    { id: 'info', label: 'info@eihouseindia.in', dot: 'bg-blue-500' },
  ];

  /* ─── main render ─── */
  return (
    <div className="flex-1 flex flex-col bg-[#F5F7FA]">
      <main className="flex-1 flex flex-col">
        {/* ── Unified Command Header & Mailbox Switcher ── */}
        <div className="bg-white border-b border-slate-200/90 px-4 sm:px-6 py-2.5">
          <div className="max-w-[1720px] mx-auto flex flex-wrap items-center justify-between gap-3">
            {/* Left: Mail Suite Title + Active Mailbox Switcher */}
            <div className="flex flex-wrap items-center gap-3 min-w-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="h-8 w-8 rounded-lg bg-[#0B1528] flex items-center justify-center shrink-0 shadow-sm">
                  <Mail className="h-4 w-4 text-blue-400" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold tracking-tight text-slate-900">Mail Suite</span>
                    {resendConfigured && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                        Resend Connected
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <span className="hidden lg:inline-block h-5 w-px bg-slate-200" />

              {/* Segmented Mailbox / Identity Switcher */}
              <div
                role="tablist"
                aria-label="Mailbox identity switcher"
                className="inline-flex items-center gap-1 bg-slate-100/90 p-1 rounded-lg border border-slate-200/80 overflow-x-auto max-w-full"
              >
                {identityTabs.map((tab) => {
                  const active = selectedIdentity === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => {
                        setSelectedIdentity(tab.id);
                        if (tab.id !== 'all') {
                          setComposeFromAccount(tab.id);
                          setQuickReplyFromAccount(tab.id);
                        }
                      }}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all whitespace-nowrap cursor-pointer ${
                        active
                          ? 'bg-white text-slate-900 shadow-sm ring-1 ring-slate-200/80'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {tab.dot && <span className={`h-1.5 w-1.5 rounded-full ${tab.dot}`} />}
                      <span className={tab.id !== 'all' ? 'font-mono text-[10.5px]' : ''}>{tab.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right: single primary Compose + Sync + DNS/Webhook Setup */}
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => void handleManualSync()}
                disabled={syncing || loading}
                title="Sync inbound messages from Resend"
                className="h-8 px-2.5 rounded-lg text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 disabled:opacity-50 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <RefreshCw className={`h-3.5 w-3.5 text-slate-500 ${syncing ? 'animate-spin' : ''}`} />
                <span>{syncing ? 'Syncing…' : 'Sync'}</span>
              </button>
              <button
                type="button"
                onClick={() => void loadData(true, false)}
                disabled={loading}
                title="Refresh mailbox & telemetry"
                className="h-8 w-8 rounded-lg text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 disabled:opacity-50 inline-flex items-center justify-center transition-colors cursor-pointer"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              </button>
              <button
                type="button"
                onClick={() => setSetupModalOpen(true)}
                title="DNS & Webhook Setup"
                className="h-8 px-2.5 rounded-lg text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <SlidersHorizontal className="h-3.5 w-3.5 text-slate-500" />
                <span className="hidden sm:inline">DNS / Webhook</span>
              </button>
              <button
                type="button"
                onClick={() => { resetComposeFields(); setComposeOpen(true); }}
                className="h-8 px-3.5 rounded-lg text-xs font-semibold text-white bg-[#0B1528] hover:bg-[#172847] inline-flex items-center gap-2 transition-colors shadow-sm cursor-pointer"
              >
                <PenSquare className="h-3.5 w-3.5 text-blue-300" />
                <span>Compose</span>
                <kbd className="hidden sm:inline-flex items-center justify-center h-4 px-1 rounded bg-white/15 text-[10px] font-mono text-slate-200 border border-white/15">
                  C
                </kbd>
              </button>
            </div>
          </div>
        </div>

        {/* ── Executive Telemetry Strip (Interactive Click-to-Filter KPI Cards) ── */}
        <div className="bg-[#F5F7FA] border-b border-slate-200/90 px-4 sm:px-6 py-2.5">
          <div className="max-w-[1720px] mx-auto grid grid-cols-2 lg:grid-cols-4 gap-3">
            <button
              type="button"
              onClick={() => {
                setCurrentFolder('sent');
                setFilterType('all');
                setSelectedEmail(null);
                setSelectedInquiry(null);
              }}
              className="group text-left rounded-xl bg-white border border-slate-200/90 border-t-2 border-t-slate-800 hover:border-slate-300 px-3.5 py-2.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-all cursor-pointer"
            >
              <div className="flex items-center justify-between">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Total Dispatched</p>
                <Send className="h-3.5 w-3.5 text-slate-400 group-hover:text-slate-700 transition-colors" />
              </div>
              <div className="mt-1 flex items-baseline justify-between">
                <p className="text-lg font-bold text-slate-900 tabular-nums">{deliverability.totalSent}</p>
                <span className="text-[10px] font-medium text-slate-400 group-hover:text-slate-600">View Sent &rarr;</span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                setCurrentFolder('sent');
                setFilterType('delivered');
                setSelectedEmail(null);
                setSelectedInquiry(null);
              }}
              className="group text-left rounded-xl bg-white border border-slate-200/90 border-t-2 border-t-emerald-500 hover:border-emerald-300 px-3.5 py-2.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-all cursor-pointer"
            >
              <div className="flex items-center justify-between">
                <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">Delivered Rate</p>
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
              </div>
              <div className="mt-1 flex items-baseline justify-between">
                <p className="text-lg font-bold text-emerald-700 tabular-nums">
                  {deliverability.deliveredRate}%
                  <span className="ml-1.5 text-[11px] font-medium text-slate-400">({deliverability.delivered})</span>
                </p>
                <span className="text-[10px] font-medium text-emerald-600 opacity-80 group-hover:opacity-100">Filter &rarr;</span>
              </div>
              <div className="mt-1.5 h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-700 ease-out"
                  style={{ width: `${Math.min(100, Math.max(0, deliverability.deliveredRate))}%` }}
                />
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                setCurrentFolder('sent');
                setFilterType('bounced');
                setSelectedEmail(null);
                setSelectedInquiry(null);
              }}
              className={`group text-left rounded-xl bg-white border border-t-2 border-t-red-500 px-3.5 py-2.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-all cursor-pointer ${
                filterType === 'bounced' && currentFolder === 'sent'
                  ? 'border-red-400 ring-1 ring-red-200'
                  : 'border-slate-200/90 hover:border-red-300'
              }`}
            >
              <div className="flex items-center justify-between">
                <p className="text-[10px] font-bold uppercase tracking-wider text-red-600">Bounced</p>
                <AlertTriangle className="h-3.5 w-3.5 text-red-500" />
              </div>
              <div className="mt-1 flex items-baseline justify-between">
                <p className="text-lg font-bold text-red-700 tabular-nums">{deliverability.bounced}</p>
                <span className="text-[10px] font-medium text-red-600">Filter Bounced &rarr;</span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                setCurrentFolder('suppressions');
                setFilterType('all');
                setSelectedEmail(null);
                setSelectedInquiry(null);
              }}
              className={`group text-left rounded-xl bg-white border border-t-2 border-t-amber-500 px-3.5 py-2.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-all cursor-pointer ${
                currentFolder === 'suppressions'
                  ? 'border-amber-400 ring-1 ring-amber-200'
                  : 'border-slate-200/90 hover:border-amber-300'
              }`}
            >
              <div className="flex items-center justify-between">
                <p className="text-[10px] font-bold uppercase tracking-wider text-amber-700">Suppressed Vault</p>
                <Ban className="h-3.5 w-3.5 text-amber-600" />
              </div>
              <div className="mt-1 flex items-baseline justify-between">
                <p className="text-lg font-bold text-slate-900 tabular-nums">{deliverability.suppressedCount}</p>
                <span className="text-[10px] font-semibold text-blue-600 group-hover:underline">Open Vault &rarr;</span>
              </div>
            </button>
          </div>
        </div>

        {/* ── 3-Column High-Density Split Workspace ── */}
        <div className="flex-1 max-w-[1720px] w-full mx-auto flex overflow-hidden border-x border-slate-200/80 bg-white" style={{ height: 'calc(100vh - 208px)' }}>

          {/* Pane 1: Left Navigation Rail */}
          <aside className="w-56 shrink-0 flex flex-col bg-slate-50/60 border-r border-slate-200/90 py-3.5 overflow-y-auto">
            <div className="px-3 mb-2">
              <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 px-1.5">Folders</p>
            </div>

            {/* Folder navigation */}
            <nav className="px-2 space-y-0.5">
              {navItems.map(({ id, label, icon: Icon, count, countColor }) => {
                const active =
                  currentFolder === id ||
                  (id === 'starred' &&
                    filterType === 'starred' &&
                    currentFolder !== 'inquiries' &&
                    currentFolder !== 'suppressions' &&
                    currentFolder !== 'trash');
                const handleClick = () => {
                  if (id === 'starred') {
                    setCurrentFolder('inbox');
                    setFilterType('starred');
                  } else {
                    setCurrentFolder(id as EmailFolder | 'inquiries' | 'suppressions');
                    setFilterType('all');
                    setSelectedEmail(null);
                    setSelectedInquiry(null);
                  }
                };
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={handleClick}
                    className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-[13px] transition-all cursor-pointer group ${
                      active
                        ? 'bg-white text-slate-900 font-semibold shadow-sm ring-1 ring-slate-200/90'
                        : 'text-slate-600 hover:bg-white/70 hover:text-slate-900'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 truncate">
                      <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-blue-600' : 'text-slate-400 group-hover:text-slate-600'}`} />
                      <span className="truncate">{label}</span>
                    </span>
                    {count > 0 && (
                      <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full min-w-[20px] text-center tabular-nums ${countColor}`}>
                        {count > 99 ? '99+' : count}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            {/* Quick Status Filter Chips */}
            {currentFolder !== 'inquiries' && currentFolder !== 'suppressions' && (
              <div className="px-3 pt-5 mt-3 border-t border-slate-200/80">
                <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-2 px-1 flex items-center gap-1.5">
                  <Filter className="h-3 w-3" />
                  Quick Status
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {statusFilterChips.map((chip) => {
                    const active = filterType === chip.id;
                    return (
                      <button
                        key={chip.id}
                        type="button"
                        onClick={() => setFilterType(chip.id)}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#0B1528] text-white border-[#0B1528]'
                            : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300 hover:text-slate-900'
                        }`}
                      >
                        {chip.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Sender identities */}
            <div className="mt-auto px-3 pt-5">
              <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-2 px-1">Identities</p>
              <div className="space-y-1.5">
                {(['founder', 'admin', 'info'] as const).map((key) => {
                  const acc = SENDER_ACCOUNTS[key];
                  const colorMap = { info: 'bg-blue-500', admin: 'bg-purple-500', founder: 'bg-amber-500' };
                  const isActiveIdentity = selectedIdentity === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => {
                        const next = isActiveIdentity ? 'all' : key;
                        setSelectedIdentity(next);
                        if (next !== 'all') {
                          setComposeFromAccount(next);
                          setQuickReplyFromAccount(next);
                        }
                      }}
                      className={`w-full text-left p-2 rounded-lg border transition-all cursor-pointer ${
                        isActiveIdentity
                          ? 'bg-white border-blue-300 ring-1 ring-blue-100'
                          : 'bg-white/60 border-slate-200/80 hover:bg-white'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 mb-0.5">
                        <span className={`h-2 w-2 rounded-full shrink-0 ${colorMap[key]}`} />
                        <span className="text-[11px] font-bold text-slate-800">{acc.role}</span>
                      </div>
                      <span className="text-[10px] text-slate-500 block truncate font-mono">{acc.email}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </aside>

          {/* Pane 2: Middle Message List */}
          <section className="w-80 xl:w-96 shrink-0 flex flex-col bg-white border-r border-slate-200/90 overflow-hidden">
            {/* Search bar */}
            <div className="p-3 border-b border-slate-100">
              <div className="relative">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-400 pointer-events-none" />
                <input
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  placeholder="Search sender, subject, or body…"
                  className="w-full h-9 pl-8 pr-8 rounded-lg bg-slate-100/90 text-xs text-slate-900 placeholder-slate-400 outline-none focus:ring-2 focus:ring-blue-500/25 focus:bg-white transition-all border border-transparent focus:border-slate-200"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>

            {/* Filter summary bar */}
            {currentFolder !== 'inquiries' && currentFolder !== 'suppressions' && (
              <div className="px-3 py-2 border-b border-slate-100 flex items-center gap-1 overflow-x-auto">
                {(['all', 'delivered', 'bounced', 'suppressed', 'unread', 'starred'] as const).map(ft => (
                  <button
                    key={ft}
                    type="button"
                    onClick={() => setFilterType(ft)}
                    className={`px-2 py-1 rounded-md text-[10.5px] font-semibold capitalize transition-colors cursor-pointer whitespace-nowrap ${
                      filterType === ft
                        ? 'bg-slate-900 text-white'
                        : 'text-slate-500 hover:bg-slate-100'
                    }`}
                  >
                    {ft}
                  </button>
                ))}
                <span className="ml-auto text-[11px] text-slate-400 tabular-nums pl-1">
                  {displayedEmails.length}
                </span>
              </div>
            )}

            {/* Scroll area */}
            <div className="flex-1 overflow-y-auto">
              {loading ? (
                <div className="p-3 space-y-3">
                  {[...Array(6)].map((_, i) => (
                    <div key={i} className="flex gap-3 items-start">
                      <Skeleton className="h-9 w-9 rounded-full shrink-0" />
                      <div className="flex-1 space-y-1.5">
                        <Skeleton className="h-3.5 w-3/4" />
                        <Skeleton className="h-3 w-full" />
                        <Skeleton className="h-3 w-2/3" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : currentFolder === 'suppressions' ? (
                displayedSuppressions.length === 0 ? (
                  <EmptyState icon={CheckCircle2} title="No suppressed addresses" subtitle="All recipients are currently clear to receive email." />
                ) : (
                  displayedSuppressions.map((item) => (
                    <div key={item.email} className="px-4 py-3.5 border-b border-slate-100 hover:bg-slate-50/70">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-900 truncate font-mono">{item.email}</span>
                        <span className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded-full border ${
                          item.reason === 'complained'
                            ? 'bg-amber-100 text-amber-800 border-amber-200'
                            : 'bg-red-100 text-red-700 border-red-200'
                        }`}>
                          {item.reason}
                        </span>
                      </div>
                      {item.bounceReason && (
                        <p className="text-[11px] text-red-600 line-clamp-2 mt-1">{item.bounceReason}</p>
                      )}
                      {item.updatedAt && (
                        <p className="text-[10px] text-slate-400 mt-1">
                          Updated {formatDistanceToNow(new Date(item.updatedAt), { addSuffix: true })}
                        </p>
                      )}
                    </div>
                  ))
                )
              ) : currentFolder === 'inquiries' ? (
                displayedInquiries.length === 0 ? (
                  <EmptyState icon={Users} title="No inquiries" subtitle="Website contact form submissions will appear here." />
                ) : (
                  displayedInquiries.map(inq => {
                    const isSelected = selectedInquiry?.id === inq.id;
                    return (
                      <button
                        key={inq.id}
                        type="button"
                        onClick={() => { setSelectedInquiry(inq); setSelectedEmail(null); }}
                        className={`w-full text-left px-4 py-3.5 border-b border-slate-100 transition-colors cursor-pointer group ${
                          isSelected ? 'bg-blue-50/80' : 'hover:bg-slate-50/80'
                        }`}
                      >
                        <div className="flex gap-3 items-start">
                          <div className={`h-9 w-9 rounded-full shrink-0 flex items-center justify-center text-white text-xs font-bold ${avatarColor(inq.email)}`}>
                            {getInitials(inq.name)}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-semibold text-slate-900 truncate">{inq.name}</span>
                              <span className="text-[10px] text-slate-400 shrink-0">
                                {formatDistanceToNow(new Date(inq.createdAt), { addSuffix: true })}
                              </span>
                            </div>
                            <p className="text-xs text-slate-700 font-medium truncate mt-0.5">{inq.subject}</p>
                            <p className="text-xs text-slate-400 line-clamp-1 mt-0.5">{inq.message}</p>
                            <span className={`mt-1.5 inline-block text-[10px] px-2 py-0.5 rounded-full font-semibold ${
                              inq.status === 'REPLIED' ? 'bg-emerald-100 text-emerald-700' : 'bg-orange-100 text-orange-700'
                            }`}>{inq.status}</span>
                          </div>
                        </div>
                      </button>
                    );
                  })
                )
              ) : displayedEmails.length === 0 ? (
                <EmptyState
                  icon={Inbox}
                  title={`No messages in ${currentFolder}`}
                  subtitle={currentFolder === 'inbox' ? 'Sync from Resend or simulate an inbound email to get started.' : ''}
                />
              ) : (
                displayedEmails.map(email => {
                  const isSelected = selectedEmail?.id === email.id;
                  const isUnread = email.status === 'unread';
                  const displayName = email.folder === 'sent' ? email.to : email.from;
                  return (
                    <button
                      key={email.id}
                      type="button"
                      onClick={() => void handleSelectEmail(email)}
                      className={`w-full text-left px-4 py-3.5 border-b border-slate-100 transition-colors cursor-pointer group relative ${
                        isSelected
                          ? 'bg-blue-50/80'
                          : isUnread
                          ? 'bg-white hover:bg-slate-50/80'
                          : 'bg-slate-50/40 hover:bg-slate-50/80'
                      }`}
                    >
                      {isUnread && !isSelected && (
                        <span className="absolute left-1.5 top-1/2 -translate-y-1/2 h-1.5 w-1.5 rounded-full bg-blue-600" />
                      )}
                      <div className="flex gap-3 items-start">
                        <div className={`h-9 w-9 rounded-full shrink-0 flex items-center justify-center text-white text-xs font-bold ${avatarColor(displayName)}`}>
                          {getInitials(displayName)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-1">
                            <span className={`text-xs truncate ${isUnread ? 'font-bold text-slate-900' : 'font-medium text-slate-700'}`}>
                              {email.folder === 'sent' ? `To: ${email.to.split(',')[0].trim()}` : email.from.replace(/<.*>/, '').trim() || email.from}
                            </span>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={e => void handleToggleStar(e, email)}
                                className={`transition-opacity cursor-pointer ${email.isStarred ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}
                              >
                                <Star className={`h-3.5 w-3.5 ${email.isStarred ? 'fill-amber-400 text-amber-400' : 'text-slate-300 hover:text-amber-400'}`} />
                              </button>
                              <span className="text-[10px] text-slate-400 tabular-nums">
                                {formatDistanceToNow(new Date(email.createdAt), { addSuffix: false })}
                              </span>
                            </div>
                          </div>
                          <div className="flex items-center justify-between gap-2 mt-0.5">
                            <p className={`text-xs truncate ${isUnread ? 'font-semibold text-slate-900' : 'text-slate-700'}`}>
                              {email.subject}
                            </p>
                            {(() => {
                              const badge = getDeliveryStatusBadge(
                                email.deliveryStatus,
                                email.folder,
                                email.bounceReason
                              );
                              return badge ? (
                                <span
                                  title={badge.tooltip}
                                  className={`shrink-0 text-[9px] font-bold px-1.5 py-0.5 rounded-full border ${badge.className}`}
                                >
                                  {badge.label}
                                </span>
                              ) : null;
                            })()}
                          </div>
                          <p className="text-[11px] text-slate-400 line-clamp-1 mt-0.5">
                            {email.bodyText || 'No preview available'}
                          </p>
                        </div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </section>

          {/* Pane 3: Reading / detail pane */}
          <section className="flex-1 flex flex-col bg-white overflow-hidden">
            {currentFolder === 'suppressions' ? (
              /* ── Suppression & Bounce Vault ── */
              <div className="flex flex-col h-full">
                <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-slate-100 bg-slate-50/70">
                  <div>
                    <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                      <Ban className="h-4 w-4 text-red-600" />
                      Suppression &amp; Bounce Vault ({displayedSuppressions.length})
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Addresses that hard-bounced or filed spam complaints are automatically blocked prior to send to protect domain reputation.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void loadData(true, false)}
                    className="h-8 px-3 rounded-lg text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 flex items-center gap-1.5 cursor-pointer"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Refresh Vault
                  </button>
                </div>
                <div className="flex-1 overflow-y-auto p-6">
                  {displayedSuppressions.length === 0 ? (
                    <EmptyState
                      icon={CheckCircle2}
                      title="No suppressed recipients"
                      subtitle="Your outbound suppression list is clean. Any future Resend hard-bounce or complaint events will appear here automatically."
                    />
                  ) : (
                    <div className="overflow-hidden rounded-xl border border-slate-200">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
                          <tr>
                            <th className="px-4 py-3">Recipient Email</th>
                            <th className="px-4 py-3">Reason</th>
                            <th className="px-4 py-3">Diagnostic / Bounce Detail</th>
                            <th className="px-4 py-3">Recorded</th>
                            <th className="px-4 py-3 text-right">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 bg-white">
                          {displayedSuppressions.map((item) => (
                            <tr key={item.email} className="hover:bg-slate-50/70">
                              <td className="px-4 py-3 font-mono font-semibold text-slate-900">{item.email}</td>
                              <td className="px-4 py-3">
                                <span className={`inline-flex text-[10px] font-bold uppercase px-2 py-0.5 rounded-full border ${
                                  item.reason === 'complained'
                                    ? 'bg-amber-100 text-amber-800 border-amber-200'
                                    : 'bg-red-100 text-red-700 border-red-200'
                                }`}>
                                  {item.reason}
                                </span>
                              </td>
                              <td className="px-4 py-3 text-slate-600 max-w-md">
                                {item.bounceReason || 'Suppressed via Resend webhook event'}
                              </td>
                              <td className="px-4 py-3 text-slate-400 whitespace-nowrap">
                                {item.updatedAt ? format(new Date(item.updatedAt), 'MMM d, yyyy · h:mm a') : '—'}
                              </td>
                              <td className="px-4 py-3 text-right">
                                {isAdmin ? (
                                  <button
                                    type="button"
                                    disabled={restoringEmail === item.email}
                                    onClick={() => void handleRestoreSuppression(item.email)}
                                    className="inline-flex items-center gap-1.5 h-7 px-3 rounded-lg text-[11px] font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 disabled:opacity-50 cursor-pointer"
                                  >
                                    <RotateCcw className="h-3 w-3" />
                                    {restoringEmail === item.email ? 'Restoring…' : 'Restore / Unsuppress'}
                                  </button>
                                ) : (
                                  <span className="text-[11px] text-slate-400">Admin only</span>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            ) : selectedInquiry ? (
              /* ── Inquiry detail ── */
              <div className="flex flex-col h-full">
                {/* Toolbar */}
                <div className="flex items-center gap-2 px-6 py-3 border-b border-slate-100 bg-slate-50/50">
                  <span className="text-xs px-2.5 py-1 rounded-full font-semibold bg-orange-100 text-orange-700 border border-orange-200/60">
                    Website Inquiry
                  </span>
                  <div className="ml-auto flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setIsReplyingCompose(true);
                        setSelectedTemplateId('blank');
                        setComposeTo(selectedInquiry.email);
                        setComposeSubject(normalizeReplySubject(selectedInquiry.subject));
                        setComposeBody(`Dear ${selectedInquiry.name},\n\nThank you for contacting EI HOUSE INDIA.\n\n\n\nWarm regards,\nEI HOUSE Editorial & Support Team`);
                        setComposeOpen(true);
                      }}
                      className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-lg text-xs font-semibold text-white bg-[#0B1528] hover:bg-[#1a2d4d] transition-colors cursor-pointer"
                    >
                      <CornerUpLeft className="h-3.5 w-3.5" />
                      Reply via Email
                    </button>
                  </div>
                </div>
                {/* Content */}
                <div className="flex-1 overflow-y-auto px-8 py-7 space-y-6">
                  <div>
                    <h2 className="text-xl font-bold text-slate-900">{selectedInquiry.subject}</h2>
                    <p className="text-xs text-slate-500 mt-1">{format(new Date(selectedInquiry.createdAt), 'PPPP · p')}</p>
                  </div>
                  <div className="flex items-center gap-4 py-4 border-y border-slate-100">
                    <div className={`h-10 w-10 rounded-full flex items-center justify-center text-white font-bold text-sm ${avatarColor(selectedInquiry.email)}`}>
                      {getInitials(selectedInquiry.name)}
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{selectedInquiry.name}</p>
                      <p className="text-xs text-slate-500 font-mono">{selectedInquiry.email}</p>
                    </div>
                  </div>
                  <div className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap bg-slate-50 rounded-xl p-5 border border-slate-100">
                    {selectedInquiry.message}
                  </div>
                </div>
              </div>
            ) : selectedEmail ? (
              /* ── Email detail ── */
              <div className="flex flex-col h-full">
                {/* Toolbar */}
                <div className="flex items-center gap-2 px-6 py-3 border-b border-slate-100 bg-slate-50/40 flex-wrap">
                  <div className="flex items-center gap-1.5">
                    <ToolbarBtn icon={CornerUpLeft} label="Reply" onClick={() => handleOpenReply(selectedEmail)} />
                    <ToolbarBtn
                      icon={Star}
                      label={selectedEmail.isStarred ? 'Starred' : 'Star'}
                      active={selectedEmail.isStarred}
                      onClick={e => void handleToggleStar(e, selectedEmail)}
                    />
                    {selectedEmail.folder === 'trash' ? (
                      <ToolbarBtn icon={Inbox} label="Restore" onClick={() => void handleRestoreFromTrash(selectedEmail)} />
                    ) : (
                      <ToolbarBtn icon={ArchiveX} label="Trash" danger onClick={() => void handleMoveToTrash(selectedEmail)} />
                    )}
                  </div>
                  {/* View toggle */}
                  <div className="ml-auto flex items-center gap-1 bg-slate-100 p-0.5 rounded-lg">
                    <button
                      type="button"
                      onClick={() => setPreviewMode('html')}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${previewMode === 'html' ? 'bg-white shadow-sm text-slate-900' : 'text-slate-500'}`}
                    >HTML</button>
                    <button
                      type="button"
                      onClick={() => setPreviewMode('text')}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${previewMode === 'text' ? 'bg-white shadow-sm text-slate-900' : 'text-slate-500'}`}
                    >Plain</button>
                  </div>
                  {(() => {
                    const badge = getDeliveryStatusBadge(
                      selectedEmail.deliveryStatus,
                      selectedEmail.folder,
                      selectedEmail.bounceReason
                    );
                    return badge ? (
                      <span
                        title={badge.tooltip}
                        className={`inline-flex items-center text-[10px] font-bold px-2 py-0.5 rounded-full border ${badge.className}`}
                      >
                        {badge.label}
                      </span>
                    ) : null;
                  })()}
                  {selectedEmail.status === 'read' && (
                    <span className="inline-flex items-center gap-1 text-[10px] text-slate-400">
                      <CheckCheck className="h-3 w-3" /> Read
                    </span>
                  )}
                </div>

                {/* Subject & meta */}
                <div className="px-7 py-5 border-b border-slate-100">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                    <h2 className="text-xl font-bold text-slate-900 leading-snug">{selectedEmail.subject}</h2>
                    <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0">
                      <ShieldCheck className="h-3 w-3 text-emerald-600" />
                      DKIM / DMARC Active
                    </span>
                  </div>
                  {(selectedEmail.deliveryStatus === 'bounced' ||
                    selectedEmail.deliveryStatus === 'complained' ||
                    selectedEmail.deliveryStatus === 'suppressed' ||
                    selectedEmail.bounceReason) && (
                    <div
                      className={`mb-3 rounded-xl border px-4 py-3 text-xs flex flex-wrap items-center justify-between gap-3 ${
                        selectedEmail.deliveryStatus === 'suppressed'
                          ? 'border-amber-300 bg-amber-50/90 text-amber-950'
                          : 'border-red-200 bg-red-50/90 text-red-900'
                      }`}
                    >
                      <div className="flex items-start gap-2.5 min-w-0">
                        {selectedEmail.deliveryStatus === 'suppressed' ? (
                          <Ban className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
                        ) : (
                          <AlertTriangle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
                        )}
                        <div className="min-w-0">
                          <p className="font-bold">
                            {selectedEmail.deliveryStatus === 'suppressed'
                              ? 'Delivery Blocked (Suppressed)'
                              : `Delivery Alert (${selectedEmail.deliveryStatus || 'bounced'})`}
                          </p>
                          <p
                            className={`mt-0.5 break-words ${
                              selectedEmail.deliveryStatus === 'suppressed' ? 'text-amber-800' : 'text-red-700'
                            }`}
                          >
                            {selectedEmail.bounceReason ||
                              (selectedEmail.deliveryStatus === 'suppressed'
                                ? 'Suppressed by Resend provider suppression list.'
                                : 'Recipient mail server rejected or complained about this dispatch.')}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const targetRecipient = (selectedEmail.to || '').split(',')[0].trim();
                          setCurrentFolder('suppressions');
                          setFilterType('all');
                          setSelectedEmail(null);
                          setSelectedInquiry(null);
                          if (targetRecipient) setSearchQuery(targetRecipient);
                        }}
                        className={`shrink-0 h-7 px-3 rounded-lg text-[11px] font-semibold bg-white border inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                          selectedEmail.deliveryStatus === 'suppressed'
                            ? 'text-amber-900 hover:bg-amber-100 border-amber-300'
                            : 'text-red-800 hover:bg-red-100 border-red-200'
                        }`}
                      >
                        <Ban className="h-3 w-3" />
                        Open Suppression Vault
                      </button>
                    </div>
                  )}
                  <div className="flex items-start gap-4">
                    <div className={`h-10 w-10 rounded-full shrink-0 flex items-center justify-center text-white text-sm font-bold ${avatarColor(selectedEmail.from)}`}>
                      {getInitials(selectedEmail.from)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-semibold text-slate-900">
                          {selectedEmail.from.replace(/<.*>/, '').trim() || selectedEmail.from}
                        </span>
                        <span className="text-xs text-slate-400 font-mono">
                          {'<'}{selectedEmail.from.match(/<(.+)>/)?.[1] ?? selectedEmail.from}{'>'}
                        </span>
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5 flex flex-wrap gap-x-3">
                        <span>To: <span className="text-slate-700">{selectedEmail.to}</span></span>
                        {selectedEmail.cc && <span>CC: {selectedEmail.cc}</span>}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-xs text-slate-500">{format(new Date(selectedEmail.createdAt), 'MMM d, yyyy')}</p>
                      <p className="text-[11px] text-slate-400">{format(new Date(selectedEmail.createdAt), 'h:mm a')}</p>
                    </div>
                  </div>
                </div>

                {/* Body */}
                <div className="flex-1 overflow-y-auto px-7 py-6">
                  {previewMode === 'html' && selectedEmail.bodyHtml ? (
                    <iframe
                      title="Email message preview"
                      sandbox=""
                      srcDoc={sanitizeEmailHtml(selectedEmail.bodyHtml)}
                      className="w-full min-h-[420px] rounded-lg border border-slate-200 bg-white"
                    />
                  ) : (
                    <div className="whitespace-pre-wrap text-sm text-slate-700 leading-relaxed font-sans">
                      {selectedEmail.bodyText || selectedEmail.bodyHtml.replace(/<[^>]*>?/gm, '')}
                    </div>
                  )}
                </div>

                {/* Quick reply */}
                <div className="border-t border-slate-200 bg-white px-6 py-4">
                  <div className="border border-slate-200 rounded-xl overflow-hidden focus-within:ring-2 focus-within:ring-blue-500/20 focus-within:border-blue-400 transition-all">
                    <div className="flex flex-wrap items-center justify-between gap-2 px-3 pt-2.5 pb-1.5 bg-slate-50/80 border-b border-slate-100">
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] text-slate-500 font-medium">Reply as:</span>
                        <select
                          value={quickReplyFromAccount}
                          onChange={e => setQuickReplyFromAccount(e.target.value as SenderAccountType)}
                          className="text-[11px] text-slate-700 font-semibold bg-transparent border-none outline-none cursor-pointer pr-1"
                        >
                          <option value="info">info@eihouseindia.in &bull; System &amp; Inquiries</option>
                          <option value="admin">admin@eihouseindia.in &bull; Admin &amp; Billing (Receipts)</option>
                          <option value="founder">founder@eihouseindia.in &bull; Monu Prajapati (VIP &amp; Executive)</option>
                        </select>
                      </div>
                      <select
                        value=""
                        onChange={e => {
                          const tmpl = allAvailableTemplates.find(t => t.id === e.target.value);
                          if (tmpl && tmpl.id !== 'blank') {
                            setQuickReplyText(prev => prev.trim() ? `${prev}\n\n${tmpl.bodyText}` : tmpl.bodyText);
                            if (tmpl.defaultAccount) setQuickReplyFromAccount(tmpl.defaultAccount);
                          }
                        }}
                        className="text-[11px] text-blue-700 font-medium bg-white border border-slate-200 rounded-md px-2 py-0.5 outline-none cursor-pointer"
                      >
                        <option value="">Insert template…</option>
                        {customTemplates.length > 0 && (
                          <optgroup label="Custom Templates">
                            {customTemplates.map(t => (
                              <option key={t.id} value={t.id}>{t.title}</option>
                            ))}
                          </optgroup>
                        )}
                        <optgroup label="Preset Templates">
                          {PRESET_MAIL_TEMPLATES.filter(t => t.id !== 'blank').map(t => (
                            <option key={t.id} value={t.id}>{t.title}</option>
                          ))}
                        </optgroup>
                      </select>
                    </div>
                    <div className="flex items-center gap-2 px-3 py-1.5 bg-slate-50/40 border-b border-slate-100">
                      <label htmlFor="quick-reply-subject" className="text-[11px] text-slate-500 font-medium shrink-0">
                        Subject:
                      </label>
                      <input
                        id="quick-reply-subject"
                        type="text"
                        value={quickReplySubject}
                        onChange={e => setQuickReplySubject(e.target.value)}
                        placeholder={normalizeReplySubject(selectedEmail.subject)}
                        className="flex-1 text-xs font-medium text-slate-800 bg-transparent border-none outline-none"
                      />
                    </div>
                    <textarea
                      value={quickReplyText}
                      onChange={e => setQuickReplyText(e.target.value)}
                      placeholder="Write a reply…"
                      rows={4}
                      className="w-full px-4 py-3 text-sm text-slate-800 placeholder-slate-400 resize-none outline-none bg-white"
                    />
                    <div className="flex items-center justify-between px-3 pb-3 pt-1 gap-2 flex-wrap">
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => setQuickReplyIncludeSignature((prev) => !prev)}
                          className={`inline-flex items-center gap-1.5 text-[11px] font-semibold px-2 py-1 rounded-md border transition-colors cursor-pointer ${
                            quickReplyIncludeSignature
                              ? 'bg-blue-50 text-blue-700 border-blue-200'
                              : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          <Sparkles className="h-3 w-3" />
                          {quickReplyIncludeSignature ? 'Signature: ON' : 'Add Signature'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenReply(selectedEmail)}
                          className="text-xs text-slate-500 hover:text-slate-800 transition-colors cursor-pointer font-medium"
                        >
                          Open full composer ↗
                        </button>
                      </div>
                      <button
                        type="button"
                        disabled={!quickReplyText.trim() || sendingQuickReply}
                        onClick={() => void handleSendQuickReply()}
                        className="inline-flex items-center gap-1.5 h-8 px-4 rounded-lg text-xs font-semibold text-white bg-[#0B1528] hover:bg-[#1a2d4d] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                      >
                        <Send className="h-3.5 w-3.5" />
                        {sendingQuickReply ? 'Sending…' : 'Send Reply'}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              /* ── Empty state ── */
              <div className="flex-1 flex flex-col items-center justify-center text-center px-6 select-none">
                <div className="h-16 w-16 rounded-2xl bg-gradient-to-br from-slate-100 to-slate-200 flex items-center justify-center mb-4">
                  <Mail className="h-8 w-8 text-slate-400 stroke-[1.5]" />
                </div>
                <h3 className="text-base font-semibold text-slate-700">Select a message</h3>
                <p className="text-sm text-slate-400 mt-1 max-w-xs leading-relaxed">
                  Choose a message from the list to read, reply, star or delete.
                </p>
                <div className="flex gap-2 mt-6">
                  <button
                    type="button"
                    onClick={() => { resetComposeFields(); setComposeOpen(true); }}
                    className="inline-flex items-center gap-2 h-9 px-4 rounded-lg text-xs font-semibold text-white bg-[#0B1528] hover:bg-[#1a2d4d] transition-colors cursor-pointer"
                  >
                    <PenSquare className="h-3.5 w-3.5" />
                    Compose
                  </button>
                </div>
              </div>
            )}
          </section>
        </div>
      </main>

      {/* ── Compose Modal ── */}
      <Dialog open={composeOpen} onOpenChange={setComposeOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto p-0 gap-0 rounded-2xl">
          {/* Header */}
          <div className="px-6 pt-5 pb-4 border-b border-slate-100">
            <DialogTitle className="text-base font-bold text-slate-900 flex items-center justify-between">
              <span className="flex items-center gap-2">
                <PenSquare className="h-5 w-5 text-blue-600" />
                New Message
              </span>
              <span className="text-xs font-normal text-slate-400">
                via <strong className="text-slate-600 font-semibold">{SENDER_ACCOUNTS[composeFromAccount].email}</strong>
              </span>
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500 mt-0.5">
              Dispatch official communications through EI HOUSE Resend infrastructure.
            </DialogDescription>
          </div>

          <form onSubmit={handleSendEmail} className="px-6 py-5 space-y-4">
            {/* From account selector */}
            <div>
              <p className="text-xs font-semibold text-slate-600 mb-2">Send from Account</p>
              <div className="grid grid-cols-3 gap-2">
                {(['info', 'admin', 'founder'] as const).map(key => {
                  const acc = SENDER_ACCOUNTS[key];
                  const sel = composeFromAccount === key;
                  const dotColor = { info: 'bg-blue-500', admin: 'bg-purple-500', founder: 'bg-amber-500' }[key];
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setComposeFromAccount(key)}
                      className={`text-left p-3 rounded-xl border-2 transition-all cursor-pointer ${
                        sel ? 'border-blue-500 bg-blue-50/60 shadow-sm' : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 mb-0.5">
                        <span className={`h-2 w-2 rounded-full ${dotColor}`} />
                        <span className="text-xs font-bold text-slate-800">{acc.badge}</span>
                      </div>
                      <p className="text-[11px] font-medium text-slate-600 truncate">{acc.role}</p>
                      <p className="text-[10px] font-mono text-slate-400 truncate mt-0.5">{acc.email}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Template */}
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                <label className="text-xs font-semibold text-slate-600">Mail Template (Preset &amp; Custom)</label>
                <div className="flex items-center gap-2">
                  {(composeSubject.trim() || composeBody.trim()) && (
                    <button
                      type="button"
                      onClick={() =>
                        openCustomTemplateModal({
                          title: '',
                          category: 'Custom',
                          defaultAccount: composeFromAccount,
                          subject: composeSubject,
                          bodyText: composeBody,
                        })
                      }
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 hover:text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 px-2 py-0.5 rounded-md transition-colors cursor-pointer"
                    >
                      <BookmarkPlus className="h-3 w-3" />
                      Save Draft as Template
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => openCustomTemplateModal()}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-700 hover:text-blue-800 bg-blue-50 hover:bg-blue-100 border border-blue-200 px-2 py-0.5 rounded-md transition-colors cursor-pointer"
                  >
                    <Plus className="h-3 w-3" />
                    Write Custom Template
                  </button>
                </div>
              </div>
              <select
                value={selectedTemplateId}
                onChange={e => handleTemplateSelect(e.target.value)}
                className="w-full h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-800 outline-none focus:ring-2 focus:ring-blue-500/20"
              >
                {customTemplates.length > 0 && (
                  <optgroup label="Custom Saved Templates">
                    {customTemplates.map(t => (
                      <option key={t.id} value={t.id}>
                        [Custom{t.category ? ` · ${t.category}` : ''}] {t.title}
                      </option>
                    ))}
                  </optgroup>
                )}
                <optgroup label="Built-in Preset Templates">
                  {PRESET_MAIL_TEMPLATES.map(t => (
                    <option key={t.id} value={t.id}>
                      {t.defaultAccount ? `[${SENDER_ACCOUNTS[t.defaultAccount].badge}] ` : ''}{t.title}
                    </option>
                  ))}
                </optgroup>
              </select>
            </div>

            {/* To + CC/BCC toggle */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-slate-600">To <span className="text-red-500">*</span></label>
                <button type="button" onClick={() => setShowCcBcc(!showCcBcc)} className="text-xs text-blue-600 hover:underline cursor-pointer">
                  {showCcBcc ? 'Hide CC/BCC' : 'Add CC/BCC'}
                </button>
              </div>
              <Input type="text" required value={composeTo} onChange={e => setComposeTo(e.target.value)} placeholder="recipient@example.com (comma-separated for multiple)" className="text-sm" />
              {toValidation.chips.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {toValidation.chips.map((chip, idx) => (
                    <span
                      key={`${chip.raw}-${idx}`}
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-mono border ${
                        chip.valid
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-red-50 text-red-700 border-red-300 font-semibold'
                      }`}
                    >
                      {chip.valid ? '✓' : '✕'} {chip.raw}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {showCcBcc && (
              <div className="grid grid-cols-2 gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200">
                <div>
                  <label className="text-xs font-semibold text-slate-600 block mb-1.5">CC</label>
                  <Input type="text" value={composeCc} onChange={e => setComposeCc(e.target.value)} placeholder="cc@example.com" className="text-sm bg-white" />
                  {ccValidation.chips.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-1.5">
                      {ccValidation.chips.map((chip, idx) => (
                        <span
                          key={`cc-${chip.raw}-${idx}`}
                          className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-mono border ${
                            chip.valid ? 'bg-white text-slate-700 border-slate-200' : 'bg-red-50 text-red-700 border-red-300'
                          }`}
                        >
                          {chip.valid ? '✓' : '✕'} {chip.raw}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600 block mb-1.5">BCC</label>
                  <Input type="text" value={composeBcc} onChange={e => setComposeBcc(e.target.value)} placeholder="bcc@example.com" className="text-sm bg-white" />
                  {bccValidation.chips.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-1.5">
                      {bccValidation.chips.map((chip, idx) => (
                        <span
                          key={`bcc-${chip.raw}-${idx}`}
                          className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-mono border ${
                            chip.valid ? 'bg-white text-slate-700 border-slate-200' : 'bg-red-50 text-red-700 border-red-300'
                          }`}
                        >
                          {chip.valid ? '✓' : '✕'} {chip.raw}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            <div>
              <label className="text-xs font-semibold text-slate-600 block mb-1.5">Subject <span className="text-red-500">*</span></label>
              <Input type="text" required value={composeSubject} onChange={e => setComposeSubject(e.target.value)} placeholder="Email subject line…" className="text-sm" />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-slate-600">Message <span className="text-red-500">*</span></label>
                <button
                  type="button"
                  onClick={() => setIncludeSignature((prev) => !prev)}
                  className={`inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-md border transition-colors cursor-pointer ${
                    includeSignature
                      ? 'bg-blue-50 text-blue-700 border-blue-200'
                      : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <Sparkles className="h-3 w-3" />
                  {includeSignature ? 'Official EI HOUSE Signature: ON' : 'Insert Official EI HOUSE Signature'}
                </button>
              </div>
              <Textarea
                required
                rows={8}
                value={composeBody}
                onChange={e => setComposeBody(e.target.value)}
                placeholder="Write your message…"
                className="text-sm font-sans resize-y"
              />
              {includeSignature && (
                <div className="mt-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] text-slate-600 whitespace-pre-line font-sans">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-0.5">
                    Signature Preview ({SENDER_ACCOUNTS[composeFromAccount].email})
                  </span>
                  {getOfficialEmailSignature(composeFromAccount).text.trim()}
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setComposeOpen(false)}
                className="h-9 px-4 rounded-lg text-sm font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 transition-colors cursor-pointer"
              >
                Discard
              </button>
              <button
                type="submit"
                disabled={sendingEmail || hasInvalidRecipients}
                className="h-9 px-5 rounded-lg text-sm font-semibold text-white bg-[#0B1528] hover:bg-[#1a2d4d] disabled:opacity-50 flex items-center gap-2 transition-colors cursor-pointer"
              >
                <Send className="h-3.5 w-3.5" />
                {sendingEmail ? 'Sending…' : 'Send Email'}
              </button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* ── Custom Template Writer & Manager Modal ── */}
      <Dialog open={templateModalOpen} onOpenChange={setTemplateModalOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base font-bold text-slate-900">
              <FileText className="h-5 w-5 text-blue-600" />
              {editingTemplateId ? 'Edit Custom Mail Template' : 'Write Custom Mail Template'}
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              Create reusable email templates alongside built-in presets for quick replies and outreach.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-1">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <Label htmlFor="custom-tmpl-title" className="text-xs font-semibold text-slate-700">
                  Template Name <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="custom-tmpl-title"
                  value={tmplTitle}
                  onChange={e => setTmplTitle(e.target.value)}
                  placeholder="e.g. Lab Workshop Follow-up"
                  className="mt-1 text-sm"
                />
              </div>
              <div>
                <Label htmlFor="custom-tmpl-category" className="text-xs font-semibold text-slate-700">
                  Category
                </Label>
                <Input
                  id="custom-tmpl-category"
                  value={tmplCategory}
                  onChange={e => setTmplCategory(e.target.value)}
                  placeholder="e.g. Support, Partnerships, Courses"
                  className="mt-1 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <Label htmlFor="custom-tmpl-account" className="text-xs font-semibold text-slate-700">
                  Default Sender Account
                </Label>
                <select
                  id="custom-tmpl-account"
                  value={tmplAccount}
                  onChange={e => setTmplAccount(e.target.value as SenderAccountType)}
                  className="mt-1 w-full h-9 rounded-md border border-slate-200 bg-white px-3 text-xs text-slate-800 outline-none focus:ring-2 focus:ring-blue-500/20"
                >
                  <option value="info">info@eihouseindia.in (System &amp; Inquiries)</option>
                  <option value="admin">admin@eihouseindia.in (Admin &amp; Billing)</option>
                  <option value="founder">founder@eihouseindia.in (Founder / VIP)</option>
                </select>
              </div>
              <div>
                <Label htmlFor="custom-tmpl-subject" className="text-xs font-semibold text-slate-700">
                  Default Subject
                </Label>
                <Input
                  id="custom-tmpl-subject"
                  value={tmplSubject}
                  onChange={e => setTmplSubject(e.target.value)}
                  placeholder="Subject line when composing fresh mail"
                  className="mt-1 text-sm"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="custom-tmpl-body" className="text-xs font-semibold text-slate-700">
                Template Message Body <span className="text-red-500">*</span>
              </Label>
              <Textarea
                id="custom-tmpl-body"
                rows={7}
                value={tmplBody}
                onChange={e => setTmplBody(e.target.value)}
                placeholder="Write your reusable email template content…"
                className="mt-1 text-sm font-sans resize-y"
              />
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
              {editingTemplateId && (
                <button
                  type="button"
                  onClick={() => openCustomTemplateModal()}
                  className="h-9 px-3 rounded-lg text-xs font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 cursor-pointer"
                >
                  New Blank Template
                </button>
              )}
              <button
                type="button"
                disabled={savingTemplate}
                onClick={() => void handleSaveCustomTemplate(false)}
                className="h-9 px-4 rounded-lg text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 disabled:opacity-50 cursor-pointer"
              >
                {savingTemplate ? 'Saving…' : editingTemplateId ? 'Update Template' : 'Save Template'}
              </button>
              <button
                type="button"
                disabled={savingTemplate}
                onClick={() => void handleSaveCustomTemplate(true)}
                className="h-9 px-4 rounded-lg text-xs font-semibold text-white bg-[#0B1528] hover:bg-[#1a2d4d] disabled:opacity-50 cursor-pointer"
              >
                {savingTemplate ? 'Saving…' : 'Save & Apply to Composer'}
              </button>
            </div>

            {customTemplates.length > 0 && (
              <div className="pt-3 border-t border-slate-200 space-y-2">
                <p className="text-xs font-bold text-slate-700">
                  Saved Custom Templates ({customTemplates.length})
                </p>
                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                  {customTemplates.map(t => (
                    <div
                      key={t.id}
                      className="flex items-start justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-bold text-slate-900 truncate">{t.title}</span>
                          {t.category && (
                            <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-blue-100 text-blue-700">
                              {t.category}
                            </span>
                          )}
                          {t.defaultAccount && (
                            <span className="text-[10px] font-mono text-slate-500">
                              {SENDER_ACCOUNTS[t.defaultAccount].email}
                            </span>
                          )}
                        </div>
                        {t.subject && (
                          <p className="text-[11px] font-medium text-slate-600 truncate mt-0.5">
                            Subject: {t.subject}
                          </p>
                        )}
                        <p className="text-[11px] text-slate-500 line-clamp-1 mt-0.5">{t.bodyText}</p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            handleTemplateSelect(t.id);
                            setTemplateModalOpen(false);
                            setComposeOpen(true);
                          }}
                          className="h-7 px-2.5 rounded-md text-[11px] font-semibold bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 cursor-pointer"
                        >
                          Use
                        </button>
                        <button
                          type="button"
                          title="Edit template"
                          onClick={() =>
                            openCustomTemplateModal({
                              id: t.id,
                              title: t.title,
                              category: t.category,
                              defaultAccount: t.defaultAccount,
                              subject: t.subject,
                              bodyText: t.bodyText,
                            })
                          }
                          className="h-7 w-7 rounded-md flex items-center justify-center bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer"
                        >
                          <Pencil className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          title="Delete template"
                          disabled={deletingTemplateId === t.id}
                          onClick={() => void handleDeleteCustomTemplate(t.id)}
                          className="h-7 w-7 rounded-md flex items-center justify-center bg-white border border-red-200 text-red-600 hover:bg-red-50 disabled:opacity-50 cursor-pointer"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* ── DNS / Webhook Setup Modal ── */}
      <Dialog open={setupModalOpen} onOpenChange={setSetupModalOpen}>
        <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base font-bold text-slate-900">
              <SlidersHorizontal className="h-5 w-5 text-blue-600" />
              Resend Inbound Setup
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              Two steps to receive incoming emails directly in this inbox.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <SetupStep
              step={1}
              title="Add Webhook in Resend"
              subtitle="Resend Dashboard → Webhooks → Add Endpoint"
              color="blue"
            >
              <div className="flex items-center gap-2 mt-2 bg-white border border-slate-200 rounded-lg p-2.5">
                <code className="flex-1 text-[11px] font-mono text-slate-700 break-all select-all">
                  https://eihouseindia.in/api/webhooks/resend
                </code>
                <button
                  type="button"
                  onClick={() => copyToClipboard('https://eihouseindia.in/api/webhooks/resend', 'Webhook URL')}
                  className="shrink-0 h-7 px-2.5 rounded-md text-xs font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 flex items-center gap-1 cursor-pointer transition-colors"
                >
                  <Copy className="h-3 w-3" /> Copy
                </button>
              </div>
              <p className="text-[11px] text-blue-700 mt-1.5">Events to select: <code className="bg-blue-100 px-1 rounded">email.received</code> + any delivery tracking events</p>
            </SetupStep>

            <SetupStep
              step={2}
              title="DNS MX Record"
              subtitle="Domain Registrar → DNS Management"
              color="slate"
            >
              <div className="mt-2 overflow-hidden rounded-lg border border-slate-200">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 text-slate-500 font-semibold">
                    <tr>{['Type', 'Host', 'Priority', 'Value'].map(h => <th key={h} className="px-3 py-2">{h}</th>)}</tr>
                  </thead>
                  <tbody>
                    <tr className="font-mono text-[11px]">
                      <td className="px-3 py-2 font-bold text-slate-900">MX</td>
                      <td className="px-3 py-2 text-slate-600">@</td>
                      <td className="px-3 py-2 text-slate-600">10</td>
                      <td className="px-3 py-2 text-blue-700">receive-apne1.forge.rmta.net</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </SetupStep>

            <div className="flex items-center justify-between p-4 rounded-xl bg-emerald-50 border border-emerald-200">
              <div>
                <p className="text-xs font-bold text-emerald-900">Test it now</p>
                <p className="text-[11px] text-emerald-700 mt-0.5">Simulate an inbound email instantly</p>
              </div>
              <button
                type="button"
                disabled={simulating}
                onClick={() => { setSetupModalOpen(false); void handleSimulateInbound(); }}
                className="h-8 px-4 rounded-lg text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Zap className="h-3.5 w-3.5" /> {simulating ? 'Simulating…' : 'Simulate'}
              </button>
            </div>
          </div>

          <DialogFooter>
            <button
              type="button"
              onClick={() => setSetupModalOpen(false)}
              className="h-9 px-5 rounded-lg text-sm font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 transition-colors cursor-pointer"
            >
              Close
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

/* ─────────────── small reusable sub-components ─────────────── */
function EmptyState({ icon: Icon, title, subtitle }: { icon: React.ElementType; title: string; subtitle?: string }) {
  return (
    <div className="flex flex-col items-center justify-center h-full py-16 px-6 text-center select-none">
      <div className="h-12 w-12 rounded-full bg-slate-100 flex items-center justify-center mb-3">
        <Icon className="h-6 w-6 text-slate-300" />
      </div>
      <p className="text-sm font-semibold text-slate-600">{title}</p>
      {subtitle && <p className="text-xs text-slate-400 mt-1 max-w-[220px] leading-relaxed">{subtitle}</p>}
    </div>
  );
}

function ToolbarBtn({
  icon: Icon, label, onClick, active = false, danger = false,
}: {
  icon: React.ElementType;
  label: string;
  onClick: (e: React.MouseEvent) => void;
  active?: boolean;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={label}
      className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-xs font-medium transition-colors cursor-pointer border ${
        danger
          ? 'text-red-600 border-red-200 bg-red-50 hover:bg-red-100'
          : active
          ? 'text-amber-600 border-amber-200 bg-amber-50'
          : 'text-slate-600 border-slate-200 bg-white hover:bg-slate-50'
      }`}
    >
      <Icon className="h-3.5 w-3.5" />
      {label}
    </button>
  );
}

function SetupStep({
  step, title, subtitle, color, children,
}: {
  step: number;
  title: string;
  subtitle: string;
  color: 'blue' | 'slate';
  children: React.ReactNode;
}) {
  const bg = color === 'blue' ? 'bg-blue-50 border-blue-200' : 'bg-white border-slate-200';
  const numBg = color === 'blue' ? 'bg-blue-600' : 'bg-slate-700';
  return (
    <div className={`p-4 rounded-xl border ${bg}`}>
      <div className="flex items-start gap-3">
        <span className={`h-6 w-6 rounded-full ${numBg} text-white text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5`}>{step}</span>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-bold text-slate-900">{title}</p>
          <p className="text-[11px] text-slate-500 mt-0.5">{subtitle}</p>
          {children}
        </div>
      </div>
    </div>
  );
}
