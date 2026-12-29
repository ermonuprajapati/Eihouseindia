'use client';

import React, { useEffect, useState, useCallback, useMemo } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { format } from 'date-fns';
import {
  Award,
  BarChart3,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Command,
  CornerDownLeft,
  Cpu,
  Edit3,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  Files,
  Flag,
  FolderOpen,
  FolderTree,
  Image as ImageIcon,
  Inbox,
  LayoutDashboard,
  Mail,
  Menu,
  MessageCircle,
  MessageSquare,
  MessageSquareWarning,
  Plus,
  RefreshCw,
  Search,
  Settings,
  ShieldAlert,
  ShieldCheck,
  ShoppingBag,
  Star,
  Tag as TagIcon,
  Trash2,
  Truck,
  Upload,
  User,
  Users,
  Video,
  Wrench,
  X,
  XCircle,
  Zap,
  ArrowRight,
  Send,
} from 'lucide-react';
import { toast } from 'sonner';
import type { ComponentTemplate } from '@/modules/engineering-lab/circuit-engine/component-catalog';

const UserTrafficAnalytics = dynamic(
  () => import('@/components/admin/UserTrafficAnalytics').then((m) => m.UserTrafficAnalytics),
  { ssr: false }
);
const AdminWebinarsManager = dynamic(
  () => import('@/components/admin/AdminWebinarsManager').then((m) => m.AdminWebinarsManager),
  { ssr: false }
);
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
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
  deleteCategoryAdmin,
  deleteFeedbackAdmin,
  deleteInquiryAdmin,
  deletePostAdmin,
  deleteTagAdmin,
  getAdminDashboardStats,
  getAllTagsAdmin,
  getAllUsersForAdmin,
  getCommentsForAdmin,
  getFeedbacksForAdmin,
  getInquiriesForAdmin,
  getMediaLibraryAdmin,
  getModerationLogsAdmin,
  getPostsForAdmin,
  getReportsForAdmin,
  getSiteSettingsClient,
  moderateCommentAdmin,
  moderatePostDecision,
  replyToInquiryAdmin,
  resolveReportAdmin,
  saveCategoryAdmin,
  saveSiteSettingsAdmin,
  seedInitialCategories,
  togglePostFeatured,
  updateUserRoleAndStatus,
  type AdminDashboardStats,
} from '@/modules/admin/admin-service';
import { fetchCategories } from '@/modules/categories/category-service';
import { deleteEditorialMedia, uploadEditorialImage } from '@/modules/storage/storage-service';
import { normalizeImageUrl } from '@/lib/image-utils';
import {
  fetchCustomMailTemplates,
  fetchMailDeliverability,
  normalizeReplySubject,
  type AdminAuditLogRecord,
  type DeliverabilityMetrics,
  type MailTemplate,
} from '@/modules/admin/mail-service';
import {
  deleteProductAdmin,
  fetchProducts,
  saveProductAdmin,
  toggleProductStockAdmin,
} from '@/modules/products/product-service';
import {
  deleteSupplierAdmin,
  fetchSuppliers,
  saveSupplierAdmin,
  seedInitialSuppliers,
} from '@/modules/suppliers/supplier-service';
import {
  fetchTools,
  deleteToolAdmin,
  getToolLogoUrl,
} from '@/modules/tools/tool-service';
import {
  fetchLibraryItems,
  deleteLibraryItemAdmin,
  getLibraryLogoUrl,
} from '@/modules/library/library-service';
const ToolAdminModal = dynamic(
  () => import('@/components/tools/ToolAdminModal').then((m) => m.ToolAdminModal),
  { ssr: false }
);
const LibraryAdminModal = dynamic(
  () => import('@/components/library/LibraryAdminModal').then((m) => m.LibraryAdminModal),
  { ssr: false }
);
const DatasheetAdminModal = dynamic(
  () => import('@/components/datasheets/DatasheetAdminModal').then((m) => m.DatasheetAdminModal),
  { ssr: false }
);
import {
  fetchDatasheets,
  deleteDatasheetAdmin,
  DEFAULT_DATASHEETS,
} from '@/modules/datasheets/datasheet-service';
import { categorySchema, slugify } from '@/lib/validation';
import { getAuthenticatedJsonHeaders } from '@/lib/client-auth';
import {
  DEFAULT_WEBINAR_CONFIG,
  sanitizeGoogleFormUrl,
  webinarAdminPayloadSchema,
  type WebinarConfig,
} from '@/modules/webinar/webinar-config';
import {
  getWebinarConfigClient,
  saveWebinarConfigClient,
} from '@/modules/webinar/webinar-service';
import type {
  Category,
  Comment,
  ComponentDatasheet,
  ContactInquiryItem,
  EngineeringTool,
  LibraryItem,
  MediaItem,
  ModerationLog,
  Post,
  Product,
  ReportItem,
  SiteSettings,
  Tag,
  TrustedSupplier,
  UserFeedbackItem,
  UserProfile,
  UserRole,
} from '@/types';

type AdminSection =
  | 'dashboard'
  | 'mail'
  | 'credentials'
  | 'all-articles'
  | 'products'
  | 'tools'
  | 'library'
  | 'datasheets'
  | 'suppliers'
  | 'inquiries'
  | 'feedback'
  | 'pending'
  | 'published'
  | 'rejected'
  | 'users'
  | 'categories'
  | 'tags'
  | 'comments'
  | 'media'
  | 'reports'
  | 'analytics'
  | 'settings'
  | 'engineering-lab'
  | 'webinars';

export default function AdminPanelPage() {
  const router = useRouter();
  const { firebaseUser, profile, loading: authLoading, isAdmin, isEditor, effectiveRole } = useAuth();

  const [section, setSection] = useState<AdminSection>('dashboard');
  const [loadingData, setLoadingData] = useState(true);

  // Engineering Lab Admin filters
  const [labCatalog, setLabCatalog] = useState<ComponentTemplate[]>([]);
  const [labSearchTerm, setLabSearchTerm] = useState('');
  const [labCategoryFilter, setLabCategoryFilter] = useState('all');
  const [labStatusFilter, setLabStatusFilter] = useState('all');
  const [selectedLabComp, setSelectedLabComp] = useState<ComponentTemplate | null>(null);

  useEffect(() => {
    if (section === 'engineering-lab' && labCatalog.length === 0) {
      fetch('/data/catalog/admin-catalog-manifest.json')
        .then((r) => (r.ok ? (r.json() as Promise<{ shards?: { file: string }[] }>) : null))
        .then((manifest) => {
          const urls =
            manifest?.shards && manifest.shards.length > 0
              ? manifest.shards.map((s) => `/data/catalog/${s.file}`)
              : [0, 1, 2, 3].map((i) => `/data/catalog/admin-catalog-${i}.json`);
          return Promise.all(
            urls.map((url) =>
              fetch(url).then((r) => (r.ok ? (r.json() as Promise<ComponentTemplate[]>) : []))
            )
          );
        })
        .then((shards) => setLabCatalog(shards.flat()))
        .catch(() => undefined);
    }
  }, [section, labCatalog.length]);
  const [stats, setStats] = useState<AdminDashboardStats | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [tags, setTags] = useState<Tag[]>([]);
  const [comments, setComments] = useState<Comment[]>([]);
  const [media, setMedia] = useState<MediaItem[]>([]);
  const [reports, setReports] = useState<ReportItem[]>([]);
  const [logs, setLogs] = useState<ModerationLog[]>([]);
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [webinarConfig, setWebinarConfig] = useState<WebinarConfig>(DEFAULT_WEBINAR_CONFIG);
  const [savingWebinar, setSavingWebinar] = useState(false);

  // Moderation modal state
  const [modModal, setModModal] = useState<{
    post: Post;
    decision: 'REJECT' | 'REQUEST_CHANGES';
  } | null>(null);
  const [modReason, setModReason] = useState('');
  const [submittingMod, setSubmittingMod] = useState(false);

  // Delete post modal state
  const [deletePostTarget, setDeletePostTarget] = useState<Post | null>(null);
  const [deleteReason, setDeleteReason] = useState('');
  const [deletingPost, setDeletingPost] = useState(false);

  // Products state
  const [productsList, setProductsList] = useState<Product[]>([]);
  const [productModal, setProductModal] = useState<{
    id?: string;
    name: string;
    slug: string;
    category: string;
    badge: string;
    price: string;
    mrp: string;
    imageUrl: string;
    images: string[];
    inStock: boolean;
    features: string;
    description: string;
    relatedBlogSlug: string;
    relatedBlogTitle: string;
    suppliers: Array<{
      id?: string;
      name: string;
      logoUrl: string;
      url: string;
      price: string;
      badge: string;
    }>;
    isNew: boolean;
  } | null>(null);
  const [deleteProductTarget, setDeleteProductTarget] = useState<Product | null>(null);
  const [uploadingProdImage, setUploadingProdImage] = useState(false);
  const [savingProduct, setSavingProduct] = useState(false);
  const [deletingProduct, setDeletingProduct] = useState(false);
  const [newImageUrlInput, setNewImageUrlInput] = useState('');
  const [blogSearchQuery, setBlogSearchQuery] = useState('');
  const [blogAuthorFilter, setBlogAuthorFilter] = useState('ALL');
  const [blogCategoryFilter, setBlogCategoryFilter] = useState('ALL');

  // Category modal state
  const [catForm, setCatForm] = useState<{
    id: string;
    name: string;
    slug: string;
    description: string;
    order: number;
    isNew: boolean;
  } | null>(null);

  // Inquiries state
  const [inquiries, setInquiries] = useState<ContactInquiryItem[]>([]);
  const [replyInquiryTarget, setReplyInquiryTarget] = useState<ContactInquiryItem | null>(null);
  const [replySubject, setReplySubject] = useState('');
  const [replyMessageText, setReplyMessageText] = useState('');
  const [customMailTemplates, setCustomMailTemplates] = useState<MailTemplate[]>([]);
  const [sendingReply, setSendingReply] = useState(false);
  const [deleteInquiryTarget, setDeleteInquiryTarget] = useState<ContactInquiryItem | null>(null);
  const [deletingInquiry, setDeletingInquiry] = useState(false);
  const [inquiryFilter, setInquiryFilter] = useState<'ALL' | 'PENDING' | 'REPLIED'>('ALL');
  const [expandedInquiryId, setExpandedInquiryId] = useState<string | null>(null);

  // User Feedback state
  const [feedbacks, setFeedbacks] = useState<UserFeedbackItem[]>([]);
  const [deleteFeedbackTarget, setDeleteFeedbackTarget] = useState<UserFeedbackItem | null>(null);
  const [deletingFeedback, setDeletingFeedback] = useState(false);
  const [feedbackCategoryFilter, setFeedbackCategoryFilter] = useState<string>('ALL');

  // Verified Suppliers state
  const [suppliersList, setSuppliersList] = useState<TrustedSupplier[]>([]);
  const [supplierModal, setSupplierModal] = useState<{
    id?: string;
    name: string;
    url: string;
    logoUrl: string;
    category: string;
    badge: string;
    description: string;
    order: number;
    featured: boolean;
    isNew: boolean;
  } | null>(null);
  const [deleteSupplierTarget, setDeleteSupplierTarget] = useState<TrustedSupplier | null>(null);
  const [savingSupplier, setSavingSupplier] = useState(false);
  const [deletingSupplier, setDeletingSupplier] = useState(false);
  const [uploadingSupplierLogo, setUploadingSupplierLogo] = useState(false);

  // Tools & Software Directory state
  const [toolsList, setToolsList] = useState<EngineeringTool[]>([]);
  const [toolModal, setToolModal] = useState<(Partial<EngineeringTool> & { isNew?: boolean }) | null>(null);
  const [deleteToolTarget, setDeleteToolTarget] = useState<EngineeringTool | null>(null);
  const [deletingTool, setDeletingTool] = useState(false);

  // Library state
  const [libraryList, setLibraryList] = useState<LibraryItem[]>([]);
  const [libraryModal, setLibraryModal] = useState<(Partial<LibraryItem> & { isNew?: boolean }) | null>(null);
  const [deleteLibraryTarget, setDeleteLibraryTarget] = useState<LibraryItem | null>(null);
  const [deletingLibrary, setDeletingLibrary] = useState(false);

  // Datasheets state
  const [datasheetsList, setDatasheetsList] = useState<ComponentDatasheet[]>(DEFAULT_DATASHEETS);
  const [datasheetModal, setDatasheetModal] = useState<(Partial<ComponentDatasheet> & { isNew?: boolean }) | null>(null);
  const [mailMetrics, setMailMetrics] = useState<DeliverabilityMetrics | null>(null);
  const [recentSecurityAudits, setRecentSecurityAudits] = useState<AdminAuditLogRecord[]>([]);

  // Executive Navigation, Command Palette (Ctrl+K), Popular Articles & Audit Explorer UI state
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [commandQuery, setCommandQuery] = useState('');
  const [commandSelectedIdx, setCommandSelectedIdx] = useState(0);
  const [popularSearchQuery, setPopularSearchQuery] = useState('');
  const [popularFilterMode, setPopularFilterMode] = useState<'ALL' | 'FEATURED' | 'STANDARD'>('ALL');
  const [auditFilterCategory, setAuditFilterCategory] = useState<'ALL' | 'MAIL' | 'SUPPRESSIONS' | 'MODERATION_ROLES'>('ALL');
  const [auditSearchQuery, setAuditSearchQuery] = useState('');

  const loadAllAdminData = useCallback(async (showSpinner = false) => {
    if (!firebaseUser || !isEditor) return;
    if (showSpinner) {
      setLoadingData(true);
    }
    try {
      const [
        statsRes,
        postsRes,
        catsRes,
        tagsRes,
        commentsRes,
        mediaRes,
        reportsRes,
        logsRes,
        settingsRes,
        usersRes,
        productsRes,
        inquiriesRes,
        suppliersRes,
        toolsRes,
        libraryRes,
        datasheetsRes,
        feedbacksRes,
        customTemplatesRes,
        webinarRes,
        deliverabilityRes,
      ] = await Promise.all([
        getAdminDashboardStats().catch(() => null),
        getPostsForAdmin().catch(() => []),
        fetchCategories(),
        getAllTagsAdmin().catch(() => []),
        getCommentsForAdmin().catch(() => []),
        getMediaLibraryAdmin().catch(() => []),
        getReportsForAdmin().catch(() => []),
        getModerationLogsAdmin().catch(() => []),
        getSiteSettingsClient(),
        isAdmin ? getAllUsersForAdmin().catch(() => []) : Promise.resolve([]),
        fetchProducts().catch(() => []),
        getInquiriesForAdmin().catch(() => []),
        fetchSuppliers().catch(() => []),
        fetchTools().catch(() => []),
        fetchLibraryItems().catch(() => []),
        fetchDatasheets().catch(() => DEFAULT_DATASHEETS),
        getFeedbacksForAdmin().catch(() => []),
        fetchCustomMailTemplates().catch(() => []),
        isAdmin ? getWebinarConfigClient().catch(() => DEFAULT_WEBINAR_CONFIG) : Promise.resolve(DEFAULT_WEBINAR_CONFIG),
        fetchMailDeliverability({ includeAudits: isAdmin }).catch(() => null),
      ]);

      setStats(statsRes);
      setPosts(postsRes);
      setCategories(catsRes);
      setTags(tagsRes);
      setComments(commentsRes);
      setMedia(mediaRes);
      setReports(reportsRes);
      setLogs(logsRes);
      setSettings(settingsRes);
      setWebinarConfig(webinarRes);
      setUsers(usersRes);
      setProductsList(productsRes || []);
      setInquiries(inquiriesRes || []);
      setSuppliersList(suppliersRes || []);
      setToolsList(toolsRes || []);
      setLibraryList(libraryRes || []);
      setDatasheetsList(datasheetsRes || DEFAULT_DATASHEETS);
      setFeedbacks(feedbacksRes || []);
      setCustomMailTemplates(customTemplatesRes || []);
      setMailMetrics(deliverabilityRes?.metrics || null);
      setRecentSecurityAudits(deliverabilityRes?.recentAudits || []);

      if (typeof window !== 'undefined') {
        const params = new URLSearchParams(window.location.search);
        const reqSection = params.get('section') as AdminSection | null;
        if (reqSection) {
          setSection(reqSection);
        }
        const editProdId = params.get('editProduct');
        if (editProdId && productsRes) {
          const prod = productsRes.find((p) => p.id === editProdId);
          if (prod) {
            const prodImages = Array.isArray(prod.images) && prod.images.length > 0
              ? prod.images
              : (prod.imageUrl ? [prod.imageUrl] : []);
            setProductModal({
              id: prod.id,
              name: prod.name,
              slug: prod.slug,
              category: prod.category,
              badge: prod.badge || '',
              price: prod.price,
              mrp: prod.mrp || '',
              imageUrl: prodImages[0] || prod.imageUrl || '',
              images: prodImages,
              inStock: prod.inStock,
              features: (prod.features || []).join('\n'),
              description: prod.description || '',
              suppliers: (prod.suppliers || []).map((s) => ({
                id: s.id,
                name: s.name,
                logoUrl: s.logoUrl || '',
                url: s.url,
                price: s.price || '',
                badge: s.badge || '',
              })),
              relatedBlogSlug: prod.relatedBlogSlug || '',
              relatedBlogTitle: prod.relatedBlogTitle || '',
              isNew: false,
            });
            window.history.replaceState({}, '', '/admin');
          }
        }
        const editSupId = params.get('editSupplier');
        if (editSupId && suppliersRes) {
          const sup = suppliersRes.find((s) => s.id === editSupId);
          if (sup) {
            setSupplierModal({
              id: sup.id,
              name: sup.name,
              url: sup.url,
              logoUrl: sup.logoUrl || '',
              category: sup.category || 'Electronics & Sensors',
              badge: sup.badge || '',
              description: sup.description || '',
              order: sup.order ?? 1,
              featured: sup.featured ?? true,
              isNew: false,
            });
            window.history.replaceState({}, '', '/admin');
          }
        }
      }
    } finally {
      setLoadingData(false);
    }
  }, [firebaseUser, isAdmin, isEditor]);

  useEffect(() => {
    if (!authLoading && !firebaseUser) {
      router.replace('/auth/login?redirect=%2Fadmin');
    }
  }, [authLoading, firebaseUser, router]);

  useEffect(() => {
    if (firebaseUser && isEditor) {
      void Promise.resolve().then(() => loadAllAdminData(false));
    }
  }, [firebaseUser, isEditor, loadAllAdminData]);

  const pendingPosts = useMemo(() => posts.filter((p) => p.status === 'PENDING'), [posts]);
  const publishedPosts = useMemo(() => posts.filter((p) => p.status === 'PUBLISHED'), [posts]);
  const rejectedPosts = useMemo(() => posts.filter((p) => p.status === 'REJECTED'), [posts]);
  const pendingInquiries = useMemo(() => inquiries.filter((i) => i.status === 'PENDING'), [inquiries]);
  const repliedInquiries = useMemo(() => inquiries.filter((i) => i.status === 'REPLIED'), [inquiries]);

  const filteredInquiries = useMemo(
    () =>
      inquiries.filter((i) => {
        if (inquiryFilter === 'PENDING') return i.status === 'PENDING';
        if (inquiryFilter === 'REPLIED') return i.status === 'REPLIED';
        return true;
      }),
    [inquiries, inquiryFilter]
  );

  const filteredFeedbacks = useMemo(
    () =>
      feedbacks.filter((fb) => {
        if (feedbackCategoryFilter === 'ALL') return true;
        return fb.category === feedbackCategoryFilter;
      }),
    [feedbacks, feedbackCategoryFilter]
  );

  const navGroups = useMemo<
    Array<{
      groupLabel: string;
      items: Array<{
        id: AdminSection;
        label: string;
        icon: React.ElementType;
        count?: number;
        adminOnly?: boolean;
        badgeTone?: 'amber' | 'red' | 'emerald' | 'neutral';
      }>;
    }>
  >(
    () => [
      {
        groupLabel: 'COMMAND & TELEMETRY',
        items: [
          { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
          { id: 'mail', label: 'Mail & Resend Inbox', icon: Mail },
          { id: 'credentials', label: 'Digital Credentials', icon: Award, adminOnly: true },
          { id: 'analytics', label: 'Traffic & Analytics', icon: BarChart3 },
        ],
      },
      {
        groupLabel: 'EDITORIAL ENGINE',
        items: [
          { id: 'all-articles', label: 'All Articles', icon: Files, count: posts.length },
          { id: 'published', label: 'Published Articles', icon: CheckCircle2, count: publishedPosts.length, badgeTone: 'emerald' },
          { id: 'pending', label: 'Pending Reviews', icon: Clock, count: pendingPosts.length, badgeTone: pendingPosts.length > 0 ? 'amber' : 'neutral' },
          { id: 'rejected', label: 'Rejected Articles', icon: XCircle, count: rejectedPosts.length, badgeTone: rejectedPosts.length > 0 ? 'red' : 'neutral' },
          { id: 'comments', label: 'Comments', icon: MessageSquare, count: comments.length },
          { id: 'media', label: 'Media Library', icon: ImageIcon, count: media.length },
          { id: 'categories', label: 'Categories', icon: FolderTree, adminOnly: true, count: categories.length },
          { id: 'tags', label: 'Tags', icon: TagIcon, count: tags.length },
        ],
      },
      {
        groupLabel: 'ENGINEERING ECOSYSTEM',
        items: [
          { id: 'engineering-lab', label: 'Engineering Lab Ecosystem', icon: Cpu, count: labCatalog.length > 0 ? labCatalog.length : undefined },
          { id: 'tools', label: 'Engineering Tools', icon: Wrench, count: toolsList.length },
          { id: 'library', label: 'Engineering Library', icon: BookOpen, count: libraryList.length },
          { id: 'datasheets', label: 'Datasheet Finder', icon: FileSpreadsheet, count: datasheetsList.length },
          { id: 'products', label: 'Store Products (EI House)', icon: ShoppingBag, count: productsList.length },
          { id: 'suppliers', label: 'Suppliers (Not in Store)', icon: Truck, count: suppliersList.length },
          { id: 'webinars', label: 'Webinars & Events', icon: Video },
        ],
      },
      {
        groupLabel: 'GOVERNANCE & SYSTEM',
        items: [
          { id: 'users', label: 'Users Management', icon: Users, adminOnly: true, count: users.length > 0 ? users.length : undefined },
          { id: 'inquiries', label: 'Inquiries', icon: Inbox, count: pendingInquiries.length, badgeTone: pendingInquiries.length > 0 ? 'amber' : 'neutral' },
          { id: 'feedback', label: 'User Feedback', icon: MessageCircle, count: feedbacks.length },
          { id: 'reports', label: 'Reports', icon: Flag, count: reports.length, badgeTone: reports.length > 0 ? 'red' : 'neutral' },
          { id: 'settings', label: 'Website Settings', icon: Settings, adminOnly: true },
        ],
      },
    ],
    [
      posts.length,
      publishedPosts.length,
      pendingPosts.length,
      rejectedPosts.length,
      comments.length,
      media.length,
      categories.length,
      tags.length,
      labCatalog.length,
      toolsList.length,
      libraryList.length,
      datasheetsList.length,
      productsList.length,
      suppliersList.length,
      users.length,
      pendingInquiries.length,
      feedbacks.length,
      reports.length,
    ]
  );

  const handleSelectNavSection = useCallback(
    (targetId: AdminSection) => {
      setMobileNavOpen(false);
      if (targetId === 'mail') {
        router.push('/admin/mail');
        return;
      }
      if (targetId === 'credentials') {
        router.push('/admin/credentials');
        return;
      }
      setSection(targetId);
    },
    [router]
  );

  const commandActions = useMemo(() => {
    const baseActions: Array<{
      id: string;
      label: string;
      group: string;
      hint: string;
      icon: React.ElementType;
      run: () => void;
    }> = [
      {
        id: 'action:new-article',
        label: 'Write & Publish Article',
        group: 'QUICK ACTIONS',
        hint: '/dashboard/editor',
        icon: Edit3,
        run: () => router.push('/dashboard/editor'),
      },
      {
        id: 'action:mail-suite',
        label: 'Open Mail Suite',
        group: 'QUICK ACTIONS',
        hint: '/admin/mail',
        icon: Mail,
        run: () => router.push('/admin/mail'),
      },
    ];
    if (isAdmin) {
      baseActions.push({
        id: 'action:credentials',
        label: 'Open Digital Credentials',
        group: 'QUICK ACTIONS',
        hint: '/admin/credentials',
        icon: Award,
        run: () => router.push('/admin/credentials'),
      });
    }

    const sectionItems = navGroups.flatMap((group) =>
      group.items
        .filter((item) => !item.adminOnly || isAdmin)
        .map((item) => ({
          id: `sec:${item.id}`,
          label: item.label,
          group: group.groupLabel,
          hint: item.id === 'mail' ? '/admin/mail' : item.id === 'credentials' ? '/admin/credentials' : `Tab · ${item.id}`,
          icon: item.icon,
          run: () => handleSelectNavSection(item.id),
        }))
    );

    const all = [...baseActions, ...sectionItems];
    const q = commandQuery.trim().toLowerCase();
    if (!q) return all;
    return all.filter(
      (a) =>
        a.label.toLowerCase().includes(q) ||
        a.group.toLowerCase().includes(q) ||
        a.hint.toLowerCase().includes(q)
    );
  }, [commandQuery, isAdmin, router, navGroups, handleSelectNavSection]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandPaletteOpen((prev) => !prev);
        setCommandQuery('');
        setCommandSelectedIdx(0);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const filteredPopularArticles = useMemo(() => {
    const base = stats?.popularArticles?.length
      ? stats.popularArticles
      : publishedPosts.slice(0, 8);
    const q = popularSearchQuery.trim().toLowerCase();
    return base.filter((post) => {
      if (popularFilterMode === 'FEATURED' && !post.featured) return false;
      if (popularFilterMode === 'STANDARD' && post.featured) return false;
      if (!q) return true;
      return (
        post.title.toLowerCase().includes(q) ||
        (post.authorName || post.authorUsername || '').toLowerCase().includes(q) ||
        (post.categoryName || '').toLowerCase().includes(q) ||
        post.slug.toLowerCase().includes(q)
      );
    });
  }, [stats?.popularArticles, publishedPosts, popularSearchQuery, popularFilterMode]);

  const filteredSecurityAudits = useMemo(() => {
    const q = auditSearchQuery.trim().toLowerCase();
    return recentSecurityAudits.filter((audit) => {
      const actionUpper = (audit.action || '').toUpperCase();
      if (auditFilterCategory === 'MAIL' && !actionUpper.includes('MAIL')) return false;
      if (auditFilterCategory === 'SUPPRESSIONS' && !actionUpper.includes('SUPPRESSION')) return false;
      if (
        auditFilterCategory === 'MODERATION_ROLES' &&
        !actionUpper.includes('POST_') &&
        !actionUpper.includes('ROLE') &&
        !actionUpper.includes('CREDENTIAL')
      ) {
        return false;
      }
      if (!q) return true;
      return (
        actionUpper.toLowerCase().includes(q) ||
        (audit.target || '').toLowerCase().includes(q) ||
        (audit.actorEmail || audit.actorUid || '').toLowerCase().includes(q)
      );
    });
  }, [recentSecurityAudits, auditFilterCategory, auditSearchQuery]);

  if (authLoading) {
    return (
      <div className="flex-1 flex flex-col bg-[#F5F7FA]">
        <main className="flex-1 mx-auto w-full max-w-7xl px-4 py-10 space-y-6">
          <Skeleton className="h-10 w-64" />
          <Skeleton className="h-96 w-full rounded-xl" />
        </main>
      </div>
    );
  }

  if (!firebaseUser || !isEditor || !profile) {
    return (
      <div className="flex-1 flex flex-col bg-[#F5F7FA]">
        <main className="flex-1 mx-auto max-w-2xl px-4 py-20 text-center space-y-4">
          <ShieldAlert className="h-10 w-10 text-red-700 mx-auto" />
          <h1 className="font-display text-3xl font-semibold text-[#0B1528]">
            Editorial Access Required
          </h1>
          <p className="text-sm text-slate-600">
            This console is restricted to verified EIHOUSE INDIA Editors and Administrators.
          </p>
          <Button asChild variant="outline">
            <Link href="/dashboard">Return to Author Dashboard</Link>
          </Button>
        </main>
      </div>
    );
  }

  const handleApprove = async (post: Post) => {
    try {
      await moderatePostDecision({
        post,
        decision: 'APPROVE',
        actor: profile,
        actorRole: effectiveRole,
      });
      // Non-blocking author email trigger
      const authHeaders = await getAuthenticatedJsonHeaders();
      const targetUser = users.find((u) => u.uid === post.authorId);
      if (targetUser?.email) {
        fetch('/api/notifications/email', {
          method: 'POST',
          headers: authHeaders,
          body: JSON.stringify({
            to: targetUser.email,
            event: 'ARTICLE_APPROVED',
            recipientName: targetUser.displayName,
            articleTitle: post.title,
            articleSlug: post.slug,
          }),
        }).catch(() => undefined);
      }
      // Revalidate public cache
      fetch('/api/revalidate', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({ slug: post.slug }),
      }).catch(() => undefined);

      toast.success(`Published "${post.title}".`);
      loadAllAdminData();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Approval failed.');
    }
  };

  const handleModModalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!modModal) return;
    setSubmittingMod(true);
    try {
      await moderatePostDecision({
        post: modModal.post,
        decision: modModal.decision,
        reason: modReason,
        actor: profile,
        actorRole: effectiveRole,
      });
      const targetUser = users.find((u) => u.uid === modModal.post.authorId);
      if (targetUser?.email) {
        const authHeaders = await getAuthenticatedJsonHeaders();
        fetch('/api/notifications/email', {
          method: 'POST',
          headers: authHeaders,
          body: JSON.stringify({
            to: targetUser.email,
            event: modModal.decision === 'REJECT' ? 'ARTICLE_REJECTED' : 'CHANGES_REQUESTED',
            recipientName: targetUser.displayName,
            articleTitle: modModal.post.title,
            reason: modReason,
          }),
        }).catch(() => undefined);
      }
      toast.success(
        modModal.decision === 'REJECT' ? 'Submission rejected.' : 'Changes requested.'
      );
      setModModal(null);
      setModReason('');
      loadAllAdminData();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Moderation failed.');
    } finally {
      setSubmittingMod(false);
    }
  };

  const handleConfirmDeletePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deletePostTarget || !profile) return;
    setDeletingPost(true);
    try {
      await deletePostAdmin({
        post: deletePostTarget,
        actor: profile,
        actorRole: effectiveRole,
        reason: deleteReason.trim() || 'Deleted by admin from Admin Console.',
      });
      toast.success('Article permanently deleted.');
      setDeletePostTarget(null);
      setDeleteReason('');
      loadAllAdminData();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to delete article.');
    } finally {
      setDeletingPost(false);
    }
  };

  const handleToggleProductStock = async (prod: Product) => {
    if (!profile) return;
    try {
      await toggleProductStockAdmin(prod.id, !prod.inStock, profile, effectiveRole);
      toast.success(prod.inStock ? 'Product marked Out of Stock.' : 'Product marked In Stock.');
      loadAllAdminData();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to update stock status.');
    }
  };

  const handleProductMultipleImagesUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0 || !profile || !productModal) return;
    setUploadingProdImage(true);
    try {
      const fileArray = Array.from(files);
      const uploadPromises = fileArray.map((file) => uploadEditorialImage(file, profile.uid));
      const uploadedMediaItems = await Promise.all(uploadPromises);
      const newUrls = uploadedMediaItems.map((item) => item.url);

      setProductModal((prev) => {
        if (!prev) return null;
        const existing = Array.isArray(prev.images) && prev.images.length > 0
          ? prev.images
          : (prev.imageUrl ? [prev.imageUrl] : []);
        const combined = [...existing, ...newUrls];
        return {
          ...prev,
          imageUrl: combined[0] || '',
          images: combined,
        };
      });
      toast.success(`${newUrls.length} image(s) uploaded to Cloudinary.`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to upload product image(s).');
    } finally {
      setUploadingProdImage(false);
      e.target.value = '';
    }
  };

  const handleRemoveProductImage = (indexToRemove: number) => {
    setProductModal((prev) => {
      if (!prev) return null;
      const existing = Array.isArray(prev.images) && prev.images.length > 0
        ? prev.images
        : (prev.imageUrl ? [prev.imageUrl] : []);
      const updated = existing.filter((_, idx) => idx !== indexToRemove);
      return {
        ...prev,
        imageUrl: updated[0] || '',
        images: updated,
      };
    });
    toast.info('Image removed from product list.');
  };

  const handleSetCoverProductImage = (indexToCover: number) => {
    setProductModal((prev) => {
      if (!prev) return null;
      const existing = Array.isArray(prev.images) && prev.images.length > 0
        ? [...prev.images]
        : (prev.imageUrl ? [prev.imageUrl] : []);
      if (indexToCover >= 0 && indexToCover < existing.length) {
        const [selected] = existing.splice(indexToCover, 1);
        existing.unshift(selected);
      }
      return {
        ...prev,
        imageUrl: existing[0] || '',
        images: existing,
      };
    });
    toast.success('Cover image updated.');
  };

  const handleAddProductImageUrl = () => {
    if (!newImageUrlInput.trim() || !productModal) return;
    const url = normalizeImageUrl(newImageUrlInput.trim());
    if (!url) return;
    setProductModal((prev) => {
      if (!prev) return null;
      const existing = Array.isArray(prev.images) && prev.images.length > 0
        ? prev.images
        : (prev.imageUrl ? [prev.imageUrl] : []);
      const combined = [...existing, url];
      return {
        ...prev,
        imageUrl: combined[0] || '',
        images: combined,
      };
    });
    setNewImageUrlInput('');
    toast.success('Image URL added.');
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!productModal || !profile) return;
    if (!productModal.name.trim() || !productModal.price.trim()) {
      toast.error('Please enter product name and price.');
      return;
    }
    setSavingProduct(true);
    try {
      const featuresList = productModal.features
        .split('\n')
        .map((f) => f.trim())
        .filter((f) => f.length > 0);

      const imagesToSave = Array.isArray(productModal.images) && productModal.images.length > 0
        ? productModal.images
        : (productModal.imageUrl.trim() ? [productModal.imageUrl.trim()] : []);

      await saveProductAdmin(
        {
          id: productModal.id,
          name: productModal.name.trim(),
          slug: productModal.slug.trim() || slugify(productModal.name),
          category: productModal.category.trim() || 'General Hardware',
          badge: productModal.badge.trim() || undefined,
          price: productModal.price.trim(),
          mrp: productModal.mrp.trim() || undefined,
          imageUrl: imagesToSave[0] || productModal.imageUrl.trim() || undefined,
          images: imagesToSave,
          inStock: productModal.inStock,
          features: featuresList,
          description: productModal.description.trim() || undefined,
          relatedBlogSlug: productModal.relatedBlogSlug.trim() || undefined,
          relatedBlogTitle: productModal.relatedBlogTitle.trim() || undefined,
          suppliers: productModal.suppliers
            .filter((s) => s.name.trim().length > 0 && s.url.trim().length > 0)
            .map((s) => ({
              id: s.id || `sup_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
              name: s.name.trim(),
              logoUrl: s.logoUrl.trim() || undefined,
              url: s.url.trim(),
              price: s.price.trim() || undefined,
              badge: s.badge.trim() || undefined,
            })),
        },
        profile,
        effectiveRole
      );
      toast.success(productModal.isNew ? 'Product added successfully!' : 'Product updated successfully!');
      setProductModal(null);
      loadAllAdminData();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to save product.');
    } finally {
      setSavingProduct(false);
    }
  };

  const handleConfirmDeleteProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deleteProductTarget || !profile) return;
    setDeletingProduct(true);
    try {
      await deleteProductAdmin(deleteProductTarget.id, deleteProductTarget.name, profile, effectiveRole);
      toast.success('Product deleted.');
      setDeleteProductTarget(null);
      loadAllAdminData();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to delete product.');
    } finally {
      setDeletingProduct(false);
    }
  };



  const handleCategorySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catForm) return;
    const parsed = categorySchema.safeParse({
      name: catForm.name,
      slug: slugify(catForm.slug || catForm.name),
      description: catForm.description,
      order: Number(catForm.order),
    });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message || 'Invalid category data.');
      return;
    }

    const catId = catForm.isNew ? parsed.data.slug : catForm.id;
    try {
      await saveCategoryAdmin(
        {
          id: catId,
          name: parsed.data.name,
          slug: parsed.data.slug,
          description: parsed.data.description,
          order: parsed.data.order,
        },
        catForm.isNew,
        profile
      );
      toast.success(catForm.isNew ? 'Category created.' : 'Category updated.');
      setCatForm(null);
      loadAllAdminData();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not save category.');
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    try {
      await saveSiteSettingsAdmin(
        {
          siteName: settings.siteName,
          tagline: settings.tagline,
          description: settings.description,
          contactEmail: settings.contactEmail,
          allowRegistrations: settings.allowRegistrations,
          requireEmailVerification: settings.requireEmailVerification,
          maintenanceMode: settings.maintenanceMode,
        },
        profile
      );
      toast.success('Website settings saved.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to save settings.');
    }
  };

  const persistWebinarViaAdminApi = async (
    payload: {
      action: 'save' | 'clear';
      isActive: boolean;
      formUrl: string;
      title: string;
      dateBadge: string;
      description: string;
    }
  ) => {
    if (!firebaseUser) return;
    const parsed = webinarAdminPayloadSchema.safeParse(payload);
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message || 'Invalid webinar configuration.');
      return;
    }

    setSavingWebinar(true);
    try {
      const idToken = await firebaseUser.getIdToken();
      const res = await fetch('/api/admin/webinar', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify(payload),
      });

      if (res.status === 503) {
        // Fallback when local server lacks Admin SDK credentials (still protected by firestore.rules isAdmin())
        const saved = await saveWebinarConfigClient(
          payload.action === 'clear'
            ? { ...DEFAULT_WEBINAR_CONFIG, isActive: false, formUrl: '' }
            : {
                isActive: payload.isActive,
                formUrl: payload.formUrl,
                title: payload.title,
                dateBadge: payload.dateBadge,
                description: payload.description,
              }
        );
        setWebinarConfig(saved);
        toast.success(
          payload.action === 'clear'
            ? 'Webinar registration form cleared & hidden.'
            : 'Webinar registration form saved.'
        );
        return;
      }

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.error || 'Failed to update webinar registration form.');
        return;
      }
      if (data.config) {
        setWebinarConfig(data.config as WebinarConfig);
      }
      toast.success(
        payload.action === 'clear'
          ? 'Webinar registration form removed & hidden.'
          : 'Webinar registration form saved.'
      );
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to update webinar registration form.');
    } finally {
      setSavingWebinar(false);
    }
  };

  const handleSaveWebinar = async (e: React.FormEvent) => {
    e.preventDefault();
    await persistWebinarViaAdminApi({
      action: 'save',
      isActive: webinarConfig.isActive,
      formUrl: webinarConfig.formUrl,
      title: webinarConfig.title,
      dateBadge: webinarConfig.dateBadge,
      description: webinarConfig.description,
    });
  };

  const handleRemoveWebinar = async () => {
    await persistWebinarViaAdminApi({
      action: 'clear',
      isActive: false,
      formUrl: '',
      title: DEFAULT_WEBINAR_CONFIG.title,
      dateBadge: DEFAULT_WEBINAR_CONFIG.dateBadge,
      description: DEFAULT_WEBINAR_CONFIG.description,
    });
  };

  const extractPhoneFromText = (text: string): string | null => {
    const match = text.match(/(?:\+91[\-\s]?)?[6789]\d{9}/);
    if (!match) return null;
    const digits = match[0].replace(/\D/g, '');
    return digits.length === 10 ? `91${digits}` : digits;
  };

  const handleOpenReplyModal = (inquiry: ContactInquiryItem) => {
    setReplyInquiryTarget(inquiry);
    setReplySubject(normalizeReplySubject(inquiry.subject));
    setReplyMessageText('');
  };

  const handleSendInquiryReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyInquiryTarget || !profile || !replyMessageText.trim()) return;
    setSendingReply(true);
    try {
      await replyToInquiryAdmin({
        inquiry: replyInquiryTarget,
        replyMessage: replyMessageText.trim(),
        replySubject: replySubject.trim() || normalizeReplySubject(replyInquiryTarget.subject),
        actor: profile,
        actorRole: effectiveRole,
      });
      toast.success(`Reply email sent to ${replyInquiryTarget.email}`);
      setReplyInquiryTarget(null);
      setReplySubject('');
      setReplyMessageText('');
      loadAllAdminData(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to send reply.');
    } finally {
      setSendingReply(false);
    }
  };

  const handleConfirmDeleteInquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deleteInquiryTarget || !profile) return;
    setDeletingInquiry(true);
    try {
      await deleteInquiryAdmin({
        inquiryId: deleteInquiryTarget.id,
        actor: profile,
        actorRole: effectiveRole,
      });
      toast.success('Inquiry permanently deleted.');
      setDeleteInquiryTarget(null);
      loadAllAdminData(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to delete inquiry.');
    } finally {
      setDeletingInquiry(false);
    }
  };

  const handleConfirmDeleteFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deleteFeedbackTarget) return;
    setDeletingFeedback(true);
    try {
      await deleteFeedbackAdmin(deleteFeedbackTarget.id);
      toast.success('Feedback entry permanently deleted.');
      setDeleteFeedbackTarget(null);
      loadAllAdminData(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to delete feedback.');
    } finally {
      setDeletingFeedback(false);
    }
  };

  const handleSupplierLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !profile || !supplierModal) return;
    setUploadingSupplierLogo(true);
    try {
      const mediaItem = await uploadEditorialImage(file, profile.uid);
      setSupplierModal((prev) => (prev ? { ...prev, logoUrl: mediaItem.url } : null));
      toast.success('Supplier logo uploaded to Cloudinary.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Upload failed.');
    } finally {
      setUploadingSupplierLogo(false);
    }
  };

  const handleSupplierSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supplierModal || !profile) return;
    if (!supplierModal.name.trim()) {
      toast.error('Supplier name is required.');
      return;
    }
    if (!supplierModal.url.trim()) {
      toast.error('Supplier website URL is required.');
      return;
    }
    setSavingSupplier(true);
    try {
      await saveSupplierAdmin(
        {
          id: supplierModal.id,
          name: supplierModal.name.trim(),
          url: supplierModal.url.trim(),
          logoUrl: supplierModal.logoUrl.trim(),
          category: supplierModal.category.trim() || 'General Hardware',
          badge: supplierModal.badge.trim(),
          description: supplierModal.description.trim(),
          order: Number(supplierModal.order) || 1,
          featured: supplierModal.featured,
        },
        supplierModal.isNew,
        profile,
        effectiveRole
      );
      toast.success(supplierModal.isNew ? 'New verified supplier added!' : 'Supplier details updated!');
      setSupplierModal(null);
      loadAllAdminData(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to save supplier.');
    } finally {
      setSavingSupplier(false);
    }
  };

  const handleConfirmDeleteSupplier = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deleteSupplierTarget || !profile) return;
    setDeletingSupplier(true);
    try {
      await deleteSupplierAdmin(deleteSupplierTarget.id, profile, effectiveRole);
      toast.success('Supplier removed from directory.');
      setDeleteSupplierTarget(null);
      loadAllAdminData(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to delete supplier.');
    } finally {
      setDeletingSupplier(false);
    }
  };

  const handleConfirmDeleteTool = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deleteToolTarget || !profile) return;
    setDeletingTool(true);
    try {
      await deleteToolAdmin(deleteToolTarget.id, profile, effectiveRole);
      toast.success('Tool deleted from catalog.');
      setDeleteToolTarget(null);
      loadAllAdminData(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to delete tool.');
    } finally {
      setDeletingTool(false);
    }
  };

  const handleConfirmDeleteLibrary = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deleteLibraryTarget || !profile) return;
    setDeletingLibrary(true);
    try {
      await deleteLibraryItemAdmin(deleteLibraryTarget.id, profile, effectiveRole);
      toast.success('Resource removed from library.');
      setDeleteLibraryTarget(null);
      loadAllAdminData(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to delete library resource.');
    } finally {
      setDeletingLibrary(false);
    }
  };

  const renderSidebarNav = () => (
    <div className="space-y-4">
      {navGroups.map((group) => {
        const visibleItems = group.items.filter((item) => !item.adminOnly || isAdmin);
        if (visibleItems.length === 0) return null;
        return (
          <div key={group.groupLabel} className="space-y-1">
            <p className="px-2.5 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
              {group.groupLabel}
            </p>
            <div className="space-y-0.5">
              {visibleItems.map((item) => {
                const Icon = item.icon;
                const active = section === item.id;
                const toneClasses =
                  item.badgeTone === 'amber'
                    ? 'bg-amber-100 text-amber-800'
                    : item.badgeTone === 'red'
                      ? 'bg-red-100 text-red-700'
                      : item.badgeTone === 'emerald'
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-slate-100 text-slate-600';

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectNavSection(item.id)}
                    className={`relative w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-[13px] font-medium transition-all cursor-pointer group ${
                      active
                        ? 'bg-[#0B1528] text-white shadow-sm'
                        : 'text-slate-700 hover:bg-slate-100/90 hover:text-slate-900'
                    }`}
                  >
                    {active && (
                      <span className="absolute left-0 top-1.5 bottom-1.5 w-1 rounded-r-full bg-blue-500" />
                    )}
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon
                        className={`h-4 w-4 shrink-0 ${
                          active ? 'text-blue-400' : 'text-slate-400 group-hover:text-slate-600'
                        }`}
                      />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {typeof item.count === 'number' && (
                      <span
                        className={`shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                          active ? 'bg-white/15 text-white' : toneClasses
                        }`}
                      >
                        {item.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );

  const renderPostsTable = (list: Post[]) => (
    <div className="overflow-x-auto rounded-xl border border-slate-200/90 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
      <table className="w-full md:table-fixed text-left text-xs sm:text-sm">
        <thead className="border-b border-slate-200 bg-slate-50/90 text-[11px] uppercase tracking-wider font-semibold text-slate-500">
          <tr>
            <th className="px-4 py-3 md:w-[37%]">Article</th>
            <th className="px-3 py-3 md:w-[14%]">Author</th>
            <th className="px-3 py-3 hidden md:table-cell md:w-[13%]">Category</th>
            <th className="px-3 py-3 md:w-[11%]">Status</th>
            <th className="px-3 py-3 text-right md:w-[7%]">Views</th>
            <th className="px-4 py-3 text-right md:w-[18%]">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {list.length === 0 ? (
            <tr>
              <td colSpan={6} className="px-4 py-8 text-center text-slate-500 text-xs">
                No articles match this queue or filter.
              </td>
            </tr>
          ) : (
            list.map((post) => {
              const statusPill =
                post.status === 'PUBLISHED'
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : post.status === 'PENDING'
                    ? 'bg-amber-50 text-amber-800 border-amber-200'
                    : post.status === 'REJECTED'
                      ? 'bg-red-50 text-red-700 border-red-200'
                      : 'bg-slate-100 text-slate-700 border-slate-200';
              return (
                <tr key={post.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="px-4 py-3 min-w-0">
                    <p className="font-semibold text-[#0B1528] truncate" title={post.title}>
                      {post.title}
                    </p>
                    <p className="text-[11px] font-mono text-slate-400 truncate" title={`/${post.slug}`}>
                      /{post.slug}
                    </p>
                    {post.rejectionReason && (
                      <p className="mt-1 text-[11px] text-red-700 truncate" title={post.rejectionReason}>
                        Note: {post.rejectionReason}
                      </p>
                    )}
                  </td>
                  <td className="px-3 py-3 min-w-0">
                    <p className="text-xs text-slate-700 font-medium truncate" title={post.authorName || post.authorUsername}>
                      {post.authorName || post.authorUsername}
                    </p>
                  </td>
                  <td className="px-3 py-3 hidden md:table-cell min-w-0">
                    <p className="text-xs text-slate-600 truncate" title={post.categoryName || post.categoryId}>
                      {post.categoryName || post.categoryId}
                    </p>
                  </td>
                  <td className="px-3 py-3 whitespace-nowrap">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold border ${statusPill}`}>
                      {post.status}
                    </span>
                  </td>
                  <td className="px-3 py-3 text-right font-mono text-xs tabular-nums text-slate-600 whitespace-nowrap">
                    {post.viewCount || 0}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex flex-wrap items-center justify-end gap-1">
                      {post.status !== 'PUBLISHED' && (
                        <button
                          type="button"
                          onClick={() => void handleApprove(post)}
                          title="Approve & Publish"
                          className="inline-flex items-center gap-1 h-7 px-2 rounded-md text-[11px] font-semibold bg-emerald-600 hover:bg-emerald-700 text-white whitespace-nowrap cursor-pointer transition-colors"
                        >
                          <CheckCircle2 className="h-3 w-3" />
                          <span>Approve</span>
                        </button>
                      )}
                      {post.status === 'PENDING' && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              setModModal({ post, decision: 'REQUEST_CHANGES' });
                              setModReason('');
                            }}
                            title="Request Changes"
                            className="inline-flex items-center gap-1 h-7 px-2 rounded-md text-[11px] font-semibold bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 whitespace-nowrap cursor-pointer transition-colors"
                          >
                            <MessageSquareWarning className="h-3 w-3" />
                            <span className="hidden xl:inline">Revise</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setModModal({ post, decision: 'REJECT' });
                              setModReason('');
                            }}
                            title="Reject Article"
                            className="inline-flex items-center gap-1 h-7 px-2 rounded-md text-[11px] font-semibold bg-red-600 hover:bg-red-700 text-white whitespace-nowrap cursor-pointer transition-colors"
                          >
                            <XCircle className="h-3 w-3" />
                            <span className="hidden xl:inline">Reject</span>
                          </button>
                        </>
                      )}
                      {post.status === 'PUBLISHED' && (
                        <button
                          type="button"
                          onClick={() =>
                            togglePostFeatured(post, !post.featured, profile, effectiveRole).then(() => {
                              toast.success(post.featured ? 'Unfeatured article.' : 'Marked as featured.');
                              loadAllAdminData();
                            })
                          }
                          title={post.featured ? 'Unfeature article' : 'Feature article'}
                          className={`inline-flex items-center gap-1 h-7 px-2 rounded-md text-[11px] font-semibold border whitespace-nowrap cursor-pointer transition-colors ${
                            post.featured
                              ? 'bg-[#0B1528] text-amber-300 border-[#0B1528]'
                              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          <Star className={`h-3 w-3 ${post.featured ? 'fill-amber-300 text-amber-300' : ''}`} />
                          <span>{post.featured ? 'Featured' : 'Feature'}</span>
                        </button>
                      )}
                      <Link
                        href={`/dashboard/editor/${post.id}`}
                        title="Edit Article"
                        className="inline-flex items-center h-7 px-2 rounded-md text-[11px] font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 whitespace-nowrap transition-colors"
                      >
                        Edit
                      </Link>
                      <button
                        type="button"
                        onClick={() => {
                          setDeletePostTarget(post);
                          setDeleteReason('');
                        }}
                        title="Delete Article"
                        className="inline-flex items-center justify-center h-7 w-7 rounded-md text-red-600 hover:text-red-700 hover:bg-red-50 border border-transparent hover:border-red-200 whitespace-nowrap cursor-pointer transition-colors"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );

  const publishedRatio =
    (stats?.totalArticles ?? posts.length) > 0
      ? Math.round(
          ((stats?.publishedArticles ?? publishedPosts.length) /
            Math.max(1, stats?.totalArticles ?? posts.length)) *
            1000
        ) / 10
      : 0;
  const pendingCount = stats?.pendingArticles ?? pendingPosts.length;

  return (
    <div className="flex-1 flex flex-col bg-[#F5F7FA] min-w-0 overflow-x-hidden">
      <div className="flex-1 mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8 min-w-0">
        {/* Executive Command Header */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-200/90 pb-5 mb-6">
          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-mono font-bold uppercase tracking-[0.14em] text-blue-700">
                {effectiveRole} Editorial Console
              </span>
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-[10.5px] font-semibold text-emerald-700">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Production Environment
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-50 border border-blue-200 text-[10.5px] font-semibold text-blue-700">
                <ShieldCheck className="h-3 w-3 text-blue-600" />
                Firestore Rules Enforced
              </span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0B1528]">
              EIHOUSE INDIA Administration
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden inline-flex items-center gap-1.5 h-9 px-3 rounded-lg text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 shadow-xs cursor-pointer"
            >
              <Menu className="h-4 w-4 text-slate-600" />
              <span>Sections</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setCommandPaletteOpen(true);
                setCommandQuery('');
                setCommandSelectedIdx(0);
              }}
              className="inline-flex items-center gap-2 h-9 px-3 rounded-lg text-xs font-medium text-slate-600 bg-white border border-slate-200 hover:border-slate-300 hover:text-slate-900 shadow-xs transition-colors cursor-pointer"
            >
              <Command className="h-3.5 w-3.5 text-slate-400" />
              <span>Quick Jump</span>
              <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200 font-mono text-[10px] font-semibold text-slate-600">
                Ctrl+K
              </kbd>
            </button>

            <Button variant="outline" size="sm" onClick={() => void loadAllAdminData()} className="h-9 bg-white">
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Refresh</span>
            </Button>
            <Button asChild variant="primary" size="sm" className="h-9 bg-[#0B1528] hover:bg-[#172847]">
              <Link href="/dashboard/editor">
                <Plus className="h-3.5 w-3.5" />
                <span>Write &amp; Publish Article</span>
              </Link>
            </Button>
          </div>
        </div>

        {/* Mobile/Tablet Slide-Over Navigation Drawer */}
        {mobileNavOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div
              className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"
              onClick={() => setMobileNavOpen(false)}
            />
            <div className="relative z-10 w-72 max-w-[85vw] bg-white h-full border-r border-slate-200 p-4 overflow-y-auto shadow-xl flex flex-col">
              <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-100">
                <span className="font-mono text-xs font-bold uppercase tracking-wider text-slate-900">
                  Admin Navigation
                </span>
                <button
                  type="button"
                  onClick={() => setMobileNavOpen(false)}
                  className="h-7 w-7 rounded-md flex items-center justify-center text-slate-500 hover:bg-slate-100 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              {renderSidebarNav()}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Sticky Categorized Executive Sidebar (Desktop) */}
          <aside className="hidden lg:block lg:col-span-3 lg:sticky lg:top-16">
            <nav className="rounded-2xl border border-slate-200/90 bg-white p-3 shadow-[0_1px_3px_rgba(15,23,42,0.03)] max-h-[calc(100vh-5.5rem)] overflow-y-auto">
              {renderSidebarNav()}
            </nav>
          </aside>

          {/* Main Admin Viewport */}
          <div className="lg:col-span-9 space-y-6 min-w-0">
            {loadingData && !stats && posts.length === 0 ? (
              <div className="space-y-4">
                <Skeleton className="h-10 w-48" />
                <Skeleton className="h-96 w-full rounded-2xl" />
              </div>
            ) : (
              <>
                {section === 'dashboard' && (
                  <div className="space-y-7">
                    {/* Next-Gen Interactive KPI Telemetry Grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                      <button
                        type="button"
                        onClick={() => setSection(isAdmin ? 'users' : 'analytics')}
                        className="group text-left rounded-xl border border-slate-200/90 border-t-2 border-t-slate-800 bg-white p-4 hover:border-slate-300 shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-all cursor-pointer"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-slate-500">Total Users</span>
                          <span className="h-7 w-7 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center">
                            <Users className="h-3.5 w-3.5" />
                          </span>
                        </div>
                        <p className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums">
                          {stats?.totalUsers ?? 0}
                        </p>
                        <div className="mt-2 flex items-center justify-between text-[11px]">
                          <span className="text-slate-400">Active Directory</span>
                          <span className="font-semibold text-blue-600 opacity-80 group-hover:opacity-100">
                            Manage &rarr;
                          </span>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => setSection('all-articles')}
                        className="group text-left rounded-xl border border-slate-200/90 border-t-2 border-t-blue-600 bg-white p-4 hover:border-blue-300 shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-all cursor-pointer"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-slate-500">Total Articles</span>
                          <span className="h-7 w-7 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                            <Files className="h-3.5 w-3.5" />
                          </span>
                        </div>
                        <p className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums">
                          {stats?.totalArticles ?? posts.length}
                        </p>
                        <div className="mt-2 flex items-center justify-between text-[11px]">
                          <span className="text-slate-400">Editorial Corpus</span>
                          <span className="font-semibold text-blue-600 opacity-80 group-hover:opacity-100">
                            Browse All &rarr;
                          </span>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => setSection('published')}
                        className="group text-left rounded-xl border border-slate-200/90 border-t-2 border-t-emerald-500 bg-white p-4 hover:border-emerald-300 shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-all cursor-pointer"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-slate-500">Published Articles</span>
                          <span className="h-7 w-7 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                          </span>
                        </div>
                        <p className="mt-2 font-mono text-2xl font-bold text-emerald-700 tabular-nums">
                          {stats?.publishedArticles ?? publishedPosts.length}
                        </p>
                        <div className="mt-2 flex items-center justify-between text-[11px]">
                          <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 font-semibold border border-emerald-200">
                            {publishedRatio}% Live Ratio
                          </span>
                          <span className="font-semibold text-emerald-700 opacity-80 group-hover:opacity-100">
                            View Live &rarr;
                          </span>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => setSection('pending')}
                        className="group text-left rounded-xl border border-slate-200/90 border-t-2 border-t-amber-500 bg-white p-4 hover:border-amber-300 shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-all cursor-pointer"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-slate-500">Pending Review</span>
                          <span className="h-7 w-7 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
                            <Clock className="h-3.5 w-3.5" />
                          </span>
                        </div>
                        <p className="mt-2 font-mono text-2xl font-bold text-amber-700 tabular-nums">
                          {pendingCount}
                        </p>
                        <div className="mt-2 flex items-center justify-between text-[11px]">
                          <span
                            className={`inline-flex items-center px-1.5 py-0.5 rounded font-semibold border ${
                              pendingCount > 0
                                ? 'bg-amber-50 text-amber-800 border-amber-200'
                                : 'bg-slate-50 text-slate-500 border-slate-200'
                            }`}
                          >
                            {pendingCount > 0 ? 'Action Needed' : 'Queue Clear'}
                          </span>
                          <span className="font-semibold text-amber-700 opacity-80 group-hover:opacity-100">
                            Review &rarr;
                          </span>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => setSection('rejected')}
                        className="group text-left rounded-xl border border-slate-200/90 border-t-2 border-t-red-500 bg-white p-4 hover:border-red-300 shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-all cursor-pointer"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-slate-500">Rejected Articles</span>
                          <span className="h-7 w-7 rounded-lg bg-red-50 text-red-600 flex items-center justify-center">
                            <XCircle className="h-3.5 w-3.5" />
                          </span>
                        </div>
                        <p className="mt-2 font-mono text-2xl font-bold text-red-700 tabular-nums">
                          {stats?.rejectedArticles ?? rejectedPosts.length}
                        </p>
                        <div className="mt-2 flex items-center justify-between text-[11px]">
                          <span className="text-slate-400">Needs Revision</span>
                          <span className="font-semibold text-red-600 opacity-80 group-hover:opacity-100">
                            Inspect &rarr;
                          </span>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => setSection('comments')}
                        className="group text-left rounded-xl border border-slate-200/90 border-t-2 border-t-indigo-500 bg-white p-4 hover:border-indigo-300 shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-all cursor-pointer"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-slate-500">Total Comments</span>
                          <span className="h-7 w-7 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
                            <MessageSquare className="h-3.5 w-3.5" />
                          </span>
                        </div>
                        <p className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums">
                          {stats?.totalComments ?? comments.length}
                        </p>
                        <div className="mt-2 flex items-center justify-between text-[11px]">
                          <span className="text-slate-400">Community Discussion</span>
                          <span className="font-semibold text-indigo-600 opacity-80 group-hover:opacity-100">
                            Moderate &rarr;
                          </span>
                        </div>
                      </button>

                      {/* Sleek Dark-Accented Interactive Live User Traffic Telemetry Card */}
                      <div className="sm:col-span-2 xl:col-span-3 rounded-2xl bg-[#090E1A] border border-slate-800 p-5 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
                        <div className="space-y-1.5 min-w-0">
                          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-400">
                            <span className="relative flex h-2 w-2">
                              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400" />
                            </span>
                            <span className="uppercase tracking-wider font-mono text-[11px]">
                              Live User Traffic Telemetry
                            </span>
                          </div>
                          <p className="font-display text-lg font-bold text-white">
                            Visitor Telemetry, Page Engagement &amp; Device Intelligence
                          </p>
                          <p className="text-xs text-slate-400">
                            Jump directly into real-time traffic views across rolling time windows.
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          {(['24H', '30D', '3M'] as const).map((windowLabel) => (
                            <button
                              key={windowLabel}
                              type="button"
                              onClick={() => setSection('analytics')}
                              className="h-8 px-3 rounded-lg bg-slate-800/90 hover:bg-blue-600 text-xs font-mono font-bold text-slate-200 hover:text-white border border-slate-700 hover:border-blue-500 transition-colors cursor-pointer"
                            >
                              {windowLabel}
                            </button>
                          ))}
                          <button
                            type="button"
                            onClick={() => setSection('analytics')}
                            className="h-8 px-3.5 rounded-lg bg-white text-[#090E1A] hover:bg-slate-100 text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                          >
                            <span>Open Analytics</span>
                            <ArrowRight className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Security & Mail Health Status Widget */}
                    <div className="rounded-2xl border border-slate-200/90 bg-white overflow-hidden shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
                      <div className="bg-[#090E1A] px-5 py-4 flex flex-wrap items-center justify-between gap-3 border-b border-slate-800">
                        <div className="flex items-center gap-3">
                          <div className="h-9 w-9 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center">
                            <ShieldCheck className="h-5 w-5 text-emerald-400" />
                          </div>
                          <div>
                            <h2 className="font-display text-sm sm:text-base font-bold text-white tracking-tight">
                              Security &amp; Mail Health Status
                            </h2>
                            <p className="text-[11px] text-slate-400">
                              Zero-trust runtime protections, bounce suppression shield, and immutable audit telemetry.
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                            All Guards Online
                          </span>
                          <Link
                            href="/admin/mail"
                            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 transition-colors"
                          >
                            <span>Open Mail Suite</span>
                            <ArrowRight className="h-3.5 w-3.5" />
                          </Link>
                        </div>
                      </div>

                      <div className="p-5 space-y-5">
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                          <div className="rounded-xl border border-slate-200/90 border-t-2 border-t-emerald-500 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
                            <div className="flex items-center justify-between gap-2">
                              <p className="text-xs font-bold text-slate-900">Zero-Trust Token Auth</p>
                              <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                                Active
                              </span>
                            </div>
                            <p className="mt-1.5 text-[11px] text-slate-500">
                              Verified Firebase Bearer + Role Claims + Distributed Rate Limits
                            </p>
                          </div>

                          <div className="rounded-xl border border-slate-200/90 border-t-2 border-t-blue-500 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
                            <div className="flex items-center justify-between gap-2">
                              <p className="text-xs font-bold text-slate-900">Suppression Shield Active</p>
                              <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                                Guarded
                              </span>
                            </div>
                            <p className="mt-1.5 text-[11px] text-slate-500">
                              {mailMetrics
                                ? `${mailMetrics.suppressedCount} suppressed · ${mailMetrics.deliveredRate}% delivered (${mailMetrics.totalSent} sent)`
                                : 'Pre-send bounce & complaint blocker'}
                            </p>
                            {mailMetrics && (
                              <div className="mt-2 h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                                <div
                                  className="h-full rounded-full bg-gradient-to-r from-blue-600 to-emerald-500 transition-all duration-700"
                                  style={{ width: `${Math.min(100, Math.max(0, mailMetrics.deliveredRate))}%` }}
                                />
                              </div>
                            )}
                          </div>

                          <div className="rounded-xl border border-slate-200/90 border-t-2 border-t-indigo-500 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
                            <div className="flex items-center justify-between gap-2">
                              <p className="text-xs font-bold text-slate-900">Webhook Signature Guard</p>
                              <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                                Enforced
                              </span>
                            </div>
                            <p className="mt-1.5 text-[11px] text-slate-500">
                              Svix HMAC + Live DMARC/SPF + Bounce Telemetry
                            </p>
                          </div>
                        </div>

                        {isAdmin && (
                          <div className="pt-4 border-t border-slate-100 space-y-3">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <p className="text-xs font-bold uppercase tracking-wider text-slate-600">
                                  Recent Admin Security Audit Logs
                                </p>
                                <span className="text-[10.5px] text-slate-400 font-mono bg-slate-100 px-2 py-0.5 rounded">
                                  firestore://adminAuditLogs
                                </span>
                              </div>
                              <div className="relative w-full sm:w-56">
                                <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
                                <input
                                  type="text"
                                  value={auditSearchQuery}
                                  onChange={(e) => setAuditSearchQuery(e.target.value)}
                                  placeholder="Search target or actor…"
                                  className="w-full h-7 pl-8 pr-7 rounded-lg bg-slate-100 text-xs text-slate-800 placeholder-slate-400 outline-none focus:bg-white focus:ring-2 focus:ring-blue-500/20 border border-slate-200"
                                />
                                {auditSearchQuery && (
                                  <button
                                    type="button"
                                    onClick={() => setAuditSearchQuery('')}
                                    className="absolute right-2 top-1.5 text-slate-400 hover:text-slate-700 cursor-pointer"
                                  >
                                    <X className="h-3.5 w-3.5" />
                                  </button>
                                )}
                              </div>
                            </div>

                            {/* Interactive Audit Filter Chips */}
                            <div className="flex flex-wrap items-center gap-1.5">
                              {([
                                { id: 'ALL', label: 'All Events' },
                                { id: 'MAIL', label: 'Mail Dispatch' },
                                { id: 'SUPPRESSIONS', label: 'Suppressions' },
                                { id: 'MODERATION_ROLES', label: 'Moderation & Roles' },
                              ] as const).map((chip) => {
                                const active = auditFilterCategory === chip.id;
                                return (
                                  <button
                                    key={chip.id}
                                    type="button"
                                    onClick={() => setAuditFilterCategory(chip.id)}
                                    className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-colors cursor-pointer ${
                                      active
                                        ? 'bg-[#0B1528] text-white border-[#0B1528]'
                                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                                    }`}
                                  >
                                    {chip.label}
                                  </button>
                                );
                              })}
                            </div>

                            {filteredSecurityAudits.length === 0 ? (
                              <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-4 text-xs text-slate-500">
                                {recentSecurityAudits.length === 0
                                  ? 'No security audit events recorded yet. Admin mail dispatches, suppression edits, role updates, and credential actions appear here automatically.'
                                  : 'No security audit logs match the selected filter or search query.'}
                              </div>
                            ) : (
                              <div className="overflow-x-auto rounded-xl border border-slate-200">
                                <table className="w-full text-left text-xs">
                                  <thead className="bg-slate-50 text-[10.5px] uppercase tracking-wider text-slate-500 font-semibold border-b border-slate-200">
                                    <tr>
                                      <th className="px-3.5 py-2.5">Action</th>
                                      <th className="px-3.5 py-2.5">Target</th>
                                      <th className="px-3.5 py-2.5 hidden sm:table-cell">Actor</th>
                                      <th className="px-3.5 py-2.5 text-right">Timestamp</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-slate-100 bg-white">
                                    {filteredSecurityAudits.map((audit) => (
                                      <tr key={audit.id} className="hover:bg-slate-50/70">
                                        <td className="px-3.5 py-2.5 whitespace-nowrap">
                                          <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-slate-900 text-white">
                                            {audit.action}
                                          </span>
                                        </td>
                                        <td className="px-3.5 py-2.5 text-slate-800 font-medium max-w-[220px] truncate">
                                          {audit.target || '—'}
                                        </td>
                                        <td className="px-3.5 py-2.5 text-slate-500 hidden sm:table-cell truncate max-w-[200px]">
                                          {audit.actorEmail || audit.actorUid}
                                        </td>
                                        <td className="px-3.5 py-2.5 text-right text-slate-400 tabular-nums whitespace-nowrap">
                                          {audit.createdAt ? format(new Date(audit.createdAt), 'MMM d, HH:mm') : '—'}
                                        </td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <h2 className="font-display text-xl font-semibold text-[#0B1528]">
                          Recent Submissions Queue
                        </h2>
                        <button
                          type="button"
                          onClick={() => setSection('pending')}
                          className="text-xs font-semibold text-blue-600 hover:underline cursor-pointer"
                        >
                          View All Pending &rarr;
                        </button>
                      </div>
                      {renderPostsTable(stats?.recentSubmissions || pendingPosts.slice(0, 5))}
                    </div>

                    <div className="space-y-3">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <h2 className="font-display text-xl font-semibold text-[#0B1528]">
                          Popular Published Articles
                        </h2>
                        <div className="flex flex-wrap items-center gap-2">
                          <div className="relative w-full sm:w-56">
                            <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
                            <input
                              type="text"
                              value={popularSearchQuery}
                              onChange={(e) => setPopularSearchQuery(e.target.value)}
                              placeholder="Search title or author…"
                              className="w-full h-8 pl-8 pr-7 rounded-lg bg-white text-xs text-slate-800 placeholder-slate-400 outline-none focus:ring-2 focus:ring-blue-500/20 border border-slate-200"
                            />
                            {popularSearchQuery && (
                              <button
                                type="button"
                                onClick={() => setPopularSearchQuery('')}
                                className="absolute right-2 top-2 text-slate-400 hover:text-slate-700 cursor-pointer"
                              >
                                <X className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                          <div className="inline-flex items-center gap-1 bg-white border border-slate-200 rounded-lg p-0.5">
                            {([
                              { id: 'ALL', label: 'All' },
                              { id: 'FEATURED', label: 'Featured' },
                              { id: 'STANDARD', label: 'Standard' },
                            ] as const).map((chip) => (
                              <button
                                key={chip.id}
                                type="button"
                                onClick={() => setPopularFilterMode(chip.id)}
                                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                                  popularFilterMode === chip.id
                                    ? 'bg-[#0B1528] text-white'
                                    : 'text-slate-600 hover:bg-slate-100'
                                }`}
                              >
                                {chip.label}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                      {renderPostsTable(filteredPopularArticles)}
                    </div>
                  </div>
                )}

                {section === 'pending' && (
                  <div className="space-y-4">
                    <h2 className="font-display text-2xl font-semibold text-[#0B1528]">
                      Pending Editorial Reviews
                    </h2>
                    {renderPostsTable(pendingPosts)}
                  </div>
                )}

                {section === 'all-articles' && (
                  <div className="space-y-4">
                    <h2 className="font-display text-2xl font-semibold text-[#0B1528]">
                      All Articles ({posts.length})
                    </h2>
                    {renderPostsTable(posts)}
                  </div>
                )}

                {section === 'products' && (
                  <div className="space-y-4">
                    {/* Link banner to Suppliers Directory */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl border border-amber-200 bg-amber-50/70 text-amber-900 shadow-xs">
                      <div className="space-y-0.5">
                        <p className="text-xs font-bold uppercase tracking-wider text-amber-800 flex items-center gap-1.5">
                          <ShoppingBag className="h-4 w-4" />
                          <span>Jo Product hamare paas nahi hai uske Suppliers manage karein</span>
                        </p>
                        <p className="text-xs text-amber-700">
                          Hamare store par jo specialized components nahi hain, unke verified external suppliers (Robu, Quartz, DigiKey, etc.) ko Suppliers Directory se Add, Edit aur Delete karein.
                        </p>
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
                        className="border-amber-400 bg-white hover:bg-amber-100 text-amber-900 text-xs shrink-0 font-semibold"
                        onClick={() => setSection('suppliers')}
                      >
                        Manage Verified Suppliers ({suppliersList.length}) →
                      </Button>
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div>
                        <h2 className="font-display text-2xl font-semibold text-[#0B1528]">
                          Store Products (EI House Hardware) ({productsList.length})
                        </h2>
                        <p className="text-xs text-slate-500">
                          Manage products manufactured and stocked directly by EI House (in stock status, prices, direct pre-orders &amp; WhatsApp orders).
                        </p>
                      </div>
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => {
                          setBlogSearchQuery('');
                          setBlogAuthorFilter('ALL');
                          setBlogCategoryFilter('ALL');
                          setProductModal({
                            name: '',
                            slug: '',
                            category: 'EI House Original Boards',
                            badge: 'New',
                            price: '₹',
                            mrp: '',
                            imageUrl: '',
                            images: [],
                            inStock: true,
                            features: '',
                            description: '',
                            suppliers: [],
                            relatedBlogSlug: '',
                            relatedBlogTitle: '',
                            isNew: true,
                          });
                        }}
                      >
                        <Plus className="h-4 w-4 mr-1.5" />
                        <span>Add New Product</span>
                      </Button>
                    </div>

                    <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
                      <table className="w-full text-left text-sm">
                        <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                          <tr>
                            <th className="px-4 py-3">Product</th>
                            <th className="px-4 py-3">Category</th>
                            <th className="px-4 py-3">Price / MRP</th>
                            <th className="px-4 py-3 text-center">In Stock?</th>
                            <th className="px-4 py-3 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {productsList.length === 0 ? (
                            <tr>
                              <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                                No products in store catalog yet. Click &ldquo;Add New Product&rdquo; above.
                              </td>
                            </tr>
                          ) : (
                            productsList.map((prod) => (
                              <tr key={prod.id} className="hover:bg-slate-50/70">
                                <td className="px-4 py-3 max-w-xs">
                                  <div className="flex items-center gap-3">
                                    {prod.imageUrl ? (
                                      <div className="h-10 w-10 relative rounded bg-slate-100 shrink-0 border border-slate-200 overflow-hidden">
                                        {/* eslint-disable-next-line @next/next/no-img-element */}
                                        <img src={prod.imageUrl} alt={prod.name} className="h-full w-full object-contain p-0.5" />
                                      </div>
                                    ) : (
                                      <div className="h-10 w-10 rounded bg-slate-100 flex items-center justify-center text-slate-400 shrink-0 border border-slate-200">
                                        <ShoppingBag className="h-4 w-4" />
                                      </div>
                                    )}
                                    <div className="min-w-0">
                                      <div className="flex items-center gap-1.5">
                                        <p className="font-medium text-[#0B1528] truncate">{prod.name}</p>
                                        <button
                                          type="button"
                                          onClick={() => {
                                            const prodImages = Array.isArray(prod.images) && prod.images.length > 0
                                              ? prod.images
                                              : (prod.imageUrl ? [prod.imageUrl] : []);
                                            setBlogSearchQuery('');
                                            setBlogAuthorFilter('ALL');
                                            setBlogCategoryFilter('ALL');
                                            setProductModal({
                                              id: prod.id,
                                              name: prod.name,
                                              slug: prod.slug,
                                              category: prod.category,
                                              badge: prod.badge || '',
                                              price: prod.price,
                                              mrp: prod.mrp || '',
                                              imageUrl: prodImages[0] || prod.imageUrl || '',
                                              images: prodImages,
                                              inStock: prod.inStock,
                                              features: (prod.features || []).join('\n'),
                                              description: prod.description || '',
                                              suppliers: (prod.suppliers || []).map((s) => ({
                                                id: s.id,
                                                name: s.name,
                                                logoUrl: s.logoUrl || '',
                                                url: s.url,
                                                price: s.price || '',
                                                badge: s.badge || '',
                                              })),
                                              relatedBlogSlug: prod.relatedBlogSlug || '',
                                              relatedBlogTitle: prod.relatedBlogTitle || '',
                                              isNew: false,
                                            });
                                          }}
                                          className="shrink-0 text-[10px] font-semibold text-blue-600 hover:underline bg-blue-50 border border-blue-200 px-1.5 py-0.2 rounded cursor-pointer"
                                        >
                                          Edit
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => setDeleteProductTarget(prod)}
                                          className="shrink-0 text-[10px] font-semibold text-red-600 hover:underline bg-red-50 border border-red-200 px-1.5 py-0.2 rounded cursor-pointer"
                                        >
                                          Delete
                                        </button>
                                      </div>
                                      <div className="flex items-center gap-1.5 flex-wrap">
                                        {prod.badge && (
                                          <span className="text-[10px] bg-amber-50 text-amber-800 border border-amber-200 px-1.5 py-0.2 rounded font-semibold">
                                            {prod.badge}
                                          </span>
                                        )}
                                        {prod.images && prod.images.length > 1 && (
                                          <span className="text-[10px] bg-sky-50 text-sky-700 border border-sky-200 px-1.5 py-0.2 rounded font-semibold">
                                            {prod.images.length} photos
                                          </span>
                                        )}
                                        <span className="text-xs text-slate-400 font-mono">/{prod.slug}</span>
                                      </div>
                                    </div>
                                  </div>
                                </td>
                                <td className="px-4 py-3 text-slate-600 whitespace-nowrap text-xs">
                                  {prod.category}
                                </td>
                                <td className="px-4 py-3 text-slate-800 whitespace-nowrap text-xs">
                                  <span className="font-bold">{prod.price}</span>
                                  {prod.mrp && <span className="text-slate-400 line-through ml-1.5">{prod.mrp}</span>}
                                </td>
                                <td className="px-4 py-3 text-center whitespace-nowrap">
                                  <div className="flex items-center justify-center gap-2">
                                    <Switch
                                      checked={prod.inStock}
                                      onCheckedChange={() => handleToggleProductStock(prod)}
                                    />
                                    <span className={`text-xs font-semibold ${prod.inStock ? 'text-emerald-700' : 'text-rose-600'}`}>
                                      {prod.inStock ? 'In Stock' : 'Out of Stock'}
                                    </span>
                                  </div>
                                </td>
                                <td className="px-4 py-3 text-right whitespace-nowrap space-x-2">
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => {
                                      const prodImages = Array.isArray(prod.images) && prod.images.length > 0
                                        ? prod.images
                                        : (prod.imageUrl ? [prod.imageUrl] : []);

                                      setBlogSearchQuery('');
                                      setBlogAuthorFilter('ALL');
                                      setBlogCategoryFilter('ALL');
                                      setProductModal({
                                        id: prod.id,
                                        name: prod.name,
                                        slug: prod.slug,
                                        category: prod.category,
                                        badge: prod.badge || '',
                                        price: prod.price,
                                        mrp: prod.mrp || '',
                                        imageUrl: prodImages[0] || prod.imageUrl || '',
                                        images: prodImages,
                                        inStock: prod.inStock,
                                        features: (prod.features || []).join('\n'),
                                        description: prod.description || '',
                                        suppliers: (prod.suppliers || []).map((s) => ({
                                          id: s.id,
                                          name: s.name,
                                          logoUrl: s.logoUrl || '',
                                          url: s.url,
                                          price: s.price || '',
                                          badge: s.badge || '',
                                        })),
                                        relatedBlogSlug: prod.relatedBlogSlug || '',
                                        relatedBlogTitle: prod.relatedBlogTitle || '',
                                        isNew: false,
                                      });
                                    }}
                                  >
                                    Edit
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    className="text-red-600 hover:text-red-700 hover:bg-red-50"
                                    onClick={() => setDeleteProductTarget(prod)}
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                    <span>Delete</span>
                                  </Button>
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {section === 'tools' && (
                  <div className="space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div>
                        <h2 className="font-display text-2xl font-semibold text-[#0B1528] flex items-center gap-2">
                          <Wrench className="h-6 w-6 text-primary" />
                          Engineering Software &amp; Tools Directory ({toolsList.length})
                        </h2>
                        <p className="text-xs text-slate-500">
                          Manage recommended engineering software, simulators, CAD suites, and interactive solvers. Control official website links and license models.
                        </p>
                      </div>
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() =>
                          setToolModal({
                            name: '',
                            slug: '',
                            domain: 'Electronics & Embedded',
                            category: 'Electronics',
                            mainApplication: '',
                            officialWebsite: '',
                            licenseType: 'Free',
                            platform: 'Desktop (Windows / Mac / Linux)',
                            badge: 'Recommended',
                            summary: '',
                            description: '',
                            toolType: 'software',
                            externalUrl: '',
                            calculatorKey: '',
                            featured: false,
                            order: toolsList.length + 1,
                            tags: [],
                            isNew: true,
                          })
                        }
                      >
                        <Plus className="h-4 w-4 mr-1.5" />
                        <span>Add New Software / Tool</span>
                      </Button>
                    </div>

                    <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
                      <table className="w-full text-left text-sm">
                        <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                          <tr>
                            <th className="px-4 py-3">Tool / Software Name</th>
                            <th className="px-4 py-3">Category</th>
                            <th className="px-4 py-3">Main Application</th>
                            <th className="px-4 py-3">License &amp; Platform</th>
                            <th className="px-4 py-3">Official Website</th>
                            <th className="px-4 py-3 text-center">Order</th>
                            <th className="px-4 py-3 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {toolsList.length === 0 ? (
                            <tr>
                              <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                                No software or tools configured yet. Click &ldquo;Add New Software / Tool&rdquo; above.
                              </td>
                            </tr>
                          ) : (
                            toolsList.map((tool) => (
                              <tr key={tool.id} className="hover:bg-slate-50/70">
                                <td className="px-4 py-3 max-w-xs">
                                  <div className="flex items-start gap-2.5">
                                    <div className="h-8 w-8 rounded-lg border border-slate-200 bg-white p-1 shrink-0 flex items-center justify-center overflow-hidden mt-0.5">
                                      {/* eslint-disable-next-line @next/next/no-img-element */}
                                      <img
                                        src={getToolLogoUrl(tool)}
                                        alt={tool.name}
                                        className="max-h-full max-w-full object-contain"
                                      />
                                    </div>
                                    <div className="space-y-0.5 min-w-0 flex-1">
                                      <div className="flex items-center gap-1.5 flex-wrap">
                                        <p className="font-semibold text-[#0B1528] truncate">{tool.name}</p>
                                        <button
                                          type="button"
                                          onClick={() => setToolModal({ ...tool, isNew: false })}
                                          className="text-[10px] font-semibold text-blue-600 hover:underline bg-blue-50 border border-blue-200 px-1.5 py-0.2 rounded cursor-pointer"
                                        >
                                          Edit
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => setDeleteToolTarget(tool)}
                                          className="text-[10px] font-semibold text-red-600 hover:underline bg-red-50 border border-red-200 px-1.5 py-0.2 rounded cursor-pointer"
                                        >
                                          Delete
                                        </button>
                                        {tool.featured && (
                                          <span className="text-[10px] bg-amber-100 text-amber-800 border border-amber-300 px-1.5 py-0.2 rounded font-semibold">
                                            Top 12 Featured
                                          </span>
                                        )}
                                      </div>
                                      <p className="text-xs text-slate-500 line-clamp-1">{tool.summary}</p>
                                    </div>
                                  </div>
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap text-xs">
                                  <span className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded font-medium">
                                    {tool.category || tool.domain}
                                  </span>
                                </td>
                                <td className="px-4 py-3 text-xs text-slate-600 max-w-xs truncate">
                                  {tool.mainApplication || '—'}
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap text-xs">
                                  <div className="space-y-1">
                                    <span className="inline-block text-[10px] font-semibold px-2 py-0.5 rounded border bg-blue-50 text-blue-700 border-blue-200">
                                      {tool.licenseType || 'Free'}
                                    </span>
                                    <p className="text-[11px] text-slate-400 truncate max-w-[140px]">
                                      {tool.platform || 'Cross-Platform'}
                                    </p>
                                  </div>
                                </td>
                                <td className="px-4 py-3 text-xs max-w-xs">
                                  {tool.officialWebsite ? (
                                    <a
                                      href={tool.officialWebsite}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="text-primary hover:underline truncate block max-w-[150px]"
                                    >
                                      {tool.officialWebsite}
                                    </a>
                                  ) : tool.calculatorKey ? (
                                    <span className="font-mono text-emerald-700 font-medium">
                                      Solver: {tool.calculatorKey}
                                    </span>
                                  ) : (
                                    <span className="text-slate-400 italic">Built-in</span>
                                  )}
                                </td>
                                <td className="px-4 py-3 text-center font-mono text-xs text-slate-500">
                                  {tool.order ?? 1}
                                </td>
                                <td className="px-4 py-3 text-right whitespace-nowrap space-x-2">
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => setToolModal({ ...tool, isNew: false })}
                                  >
                                    Edit
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    className="text-red-600 hover:text-red-700 hover:bg-red-50"
                                    onClick={() => setDeleteToolTarget(tool)}
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                    <span>Delete</span>
                                  </Button>
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {section === 'library' && (
                  <div className="space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div>
                        <h2 className="font-display text-2xl font-semibold text-[#0B1528] flex items-center gap-2">
                          <BookOpen className="h-6 w-6 text-primary" />
                          Engineering Library &amp; Resources ({libraryList.length})
                        </h2>
                        <p className="text-xs text-slate-500">
                          Manage pinouts, datasheets, open-source firmware drivers, schematics, and mechanical CAD standards.
                        </p>
                      </div>
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() =>
                          setLibraryModal({
                            title: '',
                            slug: '',
                            domain: 'Electronics & Embedded',
                            category: 'Datasheet & Pinout',
                            badge: 'New',
                            summary: '',
                            description: '',
                            imageUrl: '',
                            iconUrl: '',
                            fileUrl: '',
                            externalUrl: '',
                            fileFormat: 'PDF Reference',
                            fileSize: '1.2 MB',
                            version: 'v1.0',
                            authorOrSource: 'EI House Hardware Lab',
                            tags: [],
                            featured: false,
                            order: libraryList.length + 1,
                            isNew: true,
                          })
                        }
                      >
                        <Plus className="h-4 w-4 mr-1.5" />
                        <span>Add New Resource</span>
                      </Button>
                    </div>

                    <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
                      <table className="w-full text-left text-sm">
                        <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                          <tr>
                            <th className="px-4 py-3">Resource Title</th>
                            <th className="px-4 py-3">Domain</th>
                            <th className="px-4 py-3">Category</th>
                            <th className="px-4 py-3">Format / Size</th>
                            <th className="px-4 py-3 text-center">Order</th>
                            <th className="px-4 py-3 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {libraryList.length === 0 ? (
                            <tr>
                              <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                                No library items configured yet. Click &ldquo;Add New Resource&rdquo; above.
                              </td>
                            </tr>
                          ) : (
                            libraryList.map((item) => (
                              <tr key={item.id} className="hover:bg-slate-50/70">
                                <td className="px-4 py-3 max-w-sm">
                                  <div className="flex items-start gap-2.5">
                                    <div className="h-8 w-8 rounded-lg border border-slate-200 bg-white p-1 shrink-0 flex items-center justify-center overflow-hidden mt-0.5">
                                      {/* eslint-disable-next-line @next/next/no-img-element */}
                                      <img
                                        src={getLibraryLogoUrl(item)}
                                        alt={item.title}
                                        className="max-h-full max-w-full object-contain"
                                      />
                                    </div>
                                    <div className="space-y-0.5 min-w-0 flex-1">
                                      <div className="flex items-center gap-1.5 flex-wrap">
                                        <p className="font-semibold text-[#0B1528] truncate">{item.title}</p>
                                        <button
                                          type="button"
                                          onClick={() => setLibraryModal({ ...item, isNew: false })}
                                          className="text-[10px] font-semibold text-blue-600 hover:underline bg-blue-50 border border-blue-200 px-1.5 py-0.2 rounded cursor-pointer"
                                        >
                                          Edit
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => setDeleteLibraryTarget(item)}
                                          className="text-[10px] font-semibold text-red-600 hover:underline bg-red-50 border border-red-200 px-1.5 py-0.2 rounded cursor-pointer"
                                        >
                                          Delete
                                        </button>
                                        {item.badge && (
                                          <span className="text-[10px] bg-amber-50 text-amber-800 border border-amber-200 px-1.5 py-0.2 rounded font-semibold">
                                            {item.badge}
                                          </span>
                                        )}
                                      </div>
                                      <p className="text-xs text-slate-500 line-clamp-1">{item.summary}</p>
                                    </div>
                                  </div>
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap text-xs">
                                  <span className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded font-medium">
                                    {item.domain}
                                  </span>
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap text-xs font-semibold text-primary">
                                  {item.category}
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap text-xs text-slate-600">
                                  <span className="font-mono">{item.fileFormat}</span>
                                  {item.fileSize && <span className="text-slate-400 ml-1">({item.fileSize})</span>}
                                </td>
                                <td className="px-4 py-3 text-center font-mono text-xs text-slate-500">
                                  {item.order ?? 1}
                                </td>
                                <td className="px-4 py-3 text-right whitespace-nowrap space-x-2">
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => setLibraryModal({ ...item, isNew: false })}
                                  >
                                    Edit
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    className="text-red-600 hover:text-red-700 hover:bg-red-50"
                                    onClick={() => setDeleteLibraryTarget(item)}
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                    <span>Delete</span>
                                  </Button>
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {section === 'datasheets' && (
                  <div className="space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-2">
                          <h2 className="font-display text-2xl font-semibold text-[#0B1528] flex items-center gap-2">
                            <Cpu className="h-6 w-6 text-primary" />
                            Component Datasheets ({datasheetsList.length})
                          </h2>
                          <Button
                            asChild
                            variant="outline"
                            size="sm"
                            className="text-xs h-7 gap-1 border-slate-300"
                          >
                            <Link href="/datasheets" target="_blank" rel="noopener noreferrer">
                              <span>View Public Portal</span>
                              <ExternalLink className="h-3 w-3 text-slate-400" />
                            </Link>
                          </Button>
                        </div>
                        <p className="text-xs text-slate-500">
                          Catalog of verified electronic component datasheets with official AllDataSheet &amp; manufacturer links.
                        </p>
                      </div>

                      <Button
                        size="sm"
                        onClick={() =>
                          setDatasheetModal({
                            isNew: true,
                            category: 'Operational Amplifiers',
                            mountingType: 'Through Hole',
                            verified: true,
                            featured: false,
                          })
                        }
                        className="bg-[#172D4D] hover:bg-[#0B1528] text-white shrink-0 font-semibold gap-1.5 shadow-2xs"
                      >
                        <Plus className="h-4 w-4" />
                        <span>Add Component Datasheet</span>
                      </Button>
                    </div>

                    <div className="rounded-lg border border-slate-200 bg-white overflow-hidden shadow-2xs">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-50 text-slate-700 font-bold uppercase tracking-wider border-b border-slate-200">
                          <tr>
                            <th className="px-4 py-3">Part Number</th>
                            <th className="px-4 py-3">Manufacturer</th>
                            <th className="px-4 py-3">Category</th>
                            <th className="px-4 py-3">Package / Pins</th>
                            <th className="px-4 py-3 text-center">Status</th>
                            <th className="px-4 py-3 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {datasheetsList.length === 0 ? (
                            <tr>
                              <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                                No datasheets found. Click &quot;Add Component Datasheet&quot; above to create one.
                              </td>
                            </tr>
                          ) : (
                            datasheetsList.map((item) => (
                              <tr key={item.id} className="hover:bg-slate-50/70">
                                <td className="px-4 py-3">
                                  <div className="flex items-center gap-2">
                                    <span className="font-mono font-bold text-sm text-[#0B1528]">
                                      {item.partNumber}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => setDatasheetModal({ ...item, isNew: false })}
                                      className="text-[10px] font-semibold text-blue-600 hover:underline bg-blue-50 border border-blue-200 px-1.5 py-0.2 rounded cursor-pointer"
                                    >
                                      Edit
                                    </button>
                                    <button
                                      type="button"
                                      onClick={async () => {
                                        if (!profile) return;
                                        if (confirm(`Are you sure you want to permanently delete datasheet for "${item.partNumber}"?`)) {
                                          try {
                                            await deleteDatasheetAdmin(item.id, item.partNumber, profile, effectiveRole);
                                            setDatasheetsList((prev) => prev.filter((d) => d.id !== item.id));
                                            toast.success(`Datasheet for "${item.partNumber}" deleted.`);
                                          } catch (err) {
                                            toast.error(err instanceof Error ? err.message : 'Failed to delete datasheet.');
                                          }
                                        }
                                      }}
                                      className="text-[10px] font-semibold text-red-600 hover:underline bg-red-50 border border-red-200 px-1.5 py-0.2 rounded cursor-pointer"
                                    >
                                      Delete
                                    </button>
                                    {item.featured && (
                                      <span className="text-[10px] font-bold text-amber-700 bg-amber-50 border border-amber-200 px-1 py-0.2 rounded">
                                        ★ Featured
                                      </span>
                                    )}
                                  </div>
                                </td>
                                <td className="px-4 py-3 font-semibold text-slate-700">
                                  {item.manufacturer}
                                </td>
                                <td className="px-4 py-3">
                                  <span className="rounded bg-slate-100 text-slate-700 px-2 py-0.5 text-[10px] font-medium border border-slate-200">
                                    {item.category}
                                  </span>
                                </td>
                                <td className="px-4 py-3 text-slate-600 font-mono text-[11px]">
                                  {item.package || '—'}{item.pinCount ? ` (${item.pinCount}P)` : ''}
                                </td>
                                <td className="px-4 py-3 text-center">
                                  {item.verified ? (
                                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded">
                                      <ShieldCheck className="h-3 w-3 text-emerald-600" />
                                      Verified
                                    </span>
                                  ) : (
                                    <span className="text-[10px] text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded">
                                      Unverified
                                    </span>
                                  )}
                                </td>
                                <td className="px-4 py-3 text-right whitespace-nowrap space-x-1.5">
                                  <Button
                                    asChild
                                    size="sm"
                                    variant="outline"
                                    className="h-7 text-xs border-slate-300"
                                  >
                                    <a
                                      href={item.datasheetUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      title="Open Datasheet"
                                    >
                                      <FileText className="h-3 w-3 text-slate-500" />
                                      <span className="hidden sm:inline">PDF</span>
                                    </a>
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    className="h-7 text-xs border-slate-300"
                                    onClick={() => setDatasheetModal({ ...item, isNew: false })}
                                  >
                                    <Edit3 className="h-3 w-3 text-slate-500" />
                                    <span>Edit</span>
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    className="h-7 text-xs text-red-600 hover:text-red-700 hover:bg-red-50 gap-1"
                                    onClick={async () => {
                                      if (!profile) return;
                                      if (confirm(`Are you sure you want to permanently delete datasheet for "${item.partNumber}"?`)) {
                                        try {
                                          await deleteDatasheetAdmin(item.id, item.partNumber, profile, effectiveRole);
                                          setDatasheetsList((prev) => prev.filter((d) => d.id !== item.id));
                                          toast.success(`Datasheet for "${item.partNumber}" deleted.`);
                                        } catch (err) {
                                          toast.error(err instanceof Error ? err.message : 'Failed to delete datasheet.');
                                        }
                                      }
                                    }}
                                  >
                                    <Trash2 className="h-3 w-3" />
                                    <span className="hidden sm:inline">Delete</span>
                                  </Button>
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {section === 'engineering-lab' && (
                  <div className="space-y-6">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-2">
                          <h2 className="font-display text-2xl font-semibold text-[#0B1528] flex items-center gap-2">
                            <Cpu className="h-6 w-6 text-primary" />
                            Engineering Lab Ecosystem ({labCatalog.length} Verified Components)
                          </h2>
                          <Button
                            asChild
                            variant="outline"
                            size="sm"
                            className="text-xs h-7 gap-1 border-slate-300"
                          >
                            <Link href="/engineering-lab" target="_blank" rel="noopener noreferrer">
                              <span>Open Engineering Lab</span>
                              <ExternalLink className="h-3 w-3 text-slate-400" />
                            </Link>
                          </Button>
                        </div>
                        <p className="text-xs text-slate-500 mt-1">
                          Central verification and curation console for all electronics, embedded MCU, digital logic, and industrial components.
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-300 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer shadow-sm">
                          <Upload className="h-3.5 w-3.5 text-slate-500" />
                          <span>Validate Manifest JSON</span>
                          <input
                            type="file"
                            accept="application/json"
                            className="hidden"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (!file) return;
                              const reader = new FileReader();
                              reader.onload = (event) => {
                                try {
                                  const parsed = JSON.parse(event.target?.result as string);
                                  if (Array.isArray(parsed) && parsed.length > 0) {
                                    toast.success(`Validated manifest containing ${parsed.length} components.`);
                                  } else {
                                    toast.error('Invalid component manifest structure: expected array.');
                                  }
                                } catch {
                                  toast.error('Malformed JSON manifest file.');
                                }
                              };
                              reader.readAsText(file);
                            }}
                          />
                        </label>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            const blob = new Blob([JSON.stringify(labCatalog, null, 2)], {
                              type: 'application/json',
                            });
                            const url = URL.createObjectURL(blob);
                            const a = document.createElement('a');
                            a.href = url;
                            a.download = `ei_house_component_catalog_${new Date().toISOString().slice(0, 10)}.json`;
                            a.click();
                            URL.revokeObjectURL(url);
                            toast.success(`Exported ${labCatalog.length} verified components manifest.`);
                          }}
                        >
                          <FileText className="h-4 w-4 mr-1.5 text-slate-500" />
                          <span>Export Catalog JSON</span>
                        </Button>
                      </div>
                    </div>

                    {/* Architectural Solver & Hardware Telemetry Cards */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                      <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
                        <div className="text-xs font-semibold uppercase text-slate-500">MNA SPICE Solvers</div>
                        <div className="mt-1 text-2xl font-bold text-emerald-600 font-mono">
                          {labCatalog.filter((c) => c.simulationStatus === 'full_mna').length}
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5">Nodal matrix transient analysis</div>
                      </div>

                      <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
                        <div className="text-xs font-semibold uppercase text-slate-500">MCU Target Boards</div>
                        <div className="mt-1 text-2xl font-bold text-purple-600 font-mono">
                          {labCatalog.filter((c) => c.simulationStatus === 'transpiled_mcu').length}
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5">AVR, ESP32, STM32, RP2040</div>
                      </div>

                      <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
                        <div className="text-xs font-semibold uppercase text-slate-500">Behavioral ICs</div>
                        <div className="mt-1 text-2xl font-bold text-blue-600 font-mono">
                          {labCatalog.filter((c) => c.simulationStatus === 'behavioral').length}
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5">Digital logic &amp; state machines</div>
                      </div>

                      <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
                        <div className="text-xs font-semibold uppercase text-slate-500">IPC Footprints</div>
                        <div className="mt-1 text-2xl font-bold text-cyan-600 font-mono">
                          {labCatalog.length}
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5">IPC-7351 2D PCB &amp; 3D models</div>
                      </div>
                    </div>

                    {/* Filter and Search Bar */}
                    <div className="flex flex-col sm:flex-row gap-3">
                      <div className="relative flex-1">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                        <Input
                          placeholder="Search component by name, MPN (e.g. 1N4148, NE555), or designator..."
                          value={labSearchTerm}
                          onChange={(e) => setLabSearchTerm(e.target.value)}
                          className="pl-9 bg-white"
                        />
                      </div>
                      <select
                        value={labCategoryFilter}
                        onChange={(e) => setLabCategoryFilter(e.target.value)}
                        className="rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700"
                      >
                        <option value="all">All Categories</option>
                        <option value="passive">Passives</option>
                        <option value="power">Power Sources</option>
                        <option value="semiconductors">Semiconductors</option>
                        <option value="analog_ics">Analog ICs</option>
                        <option value="digital_logic">Digital Logic</option>
                        <option value="microcontrollers">Microcontrollers</option>
                        <option value="sensors">Sensors</option>
                        <option value="displays">Displays</option>
                        <option value="actuators">Actuators</option>
                        <option value="switches">Industrial Switches</option>
                        <option value="relays_contactors">Relays & Contactors</option>
                        <option value="protection">Circuit Protection</option>
                        <option value="motor_control">Motor Control & VFD</option>
                        <option value="plc_automation">PLC Automation</option>
                        <option value="instruments">Virtual Instruments</option>
                        <option value="industrial">Industrial Electrical</option>
                      </select>

                      <select
                        value={labStatusFilter}
                        onChange={(e) => setLabStatusFilter(e.target.value)}
                        className="rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700"
                      >
                        <option value="all">All Simulation Tiers</option>
                        <option value="full_mna">SPICE MNA</option>
                        <option value="transpiled_mcu">MCU VM</option>
                        <option value="behavioral">Behavioral</option>
                        <option value="design_only">CAD Only</option>
                      </select>
                    </div>

                    {/* Components Table */}
                    <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
                      <table className="w-full text-left text-sm">
                        <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                          <tr>
                            <th className="px-4 py-3">Component / Part</th>
                            <th className="px-4 py-3">Category</th>
                            <th className="px-4 py-3">Simulation Status</th>
                            <th className="px-4 py-3">Pins</th>
                            <th className="px-4 py-3">IPC Footprint</th>
                            <th className="px-4 py-3 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 font-mono text-xs">
                          {labCatalog.filter((c) => {
                            if (labSearchTerm) {
                              const q = labSearchTerm.toLowerCase();
                              const matchName = c.name.toLowerCase().includes(q);
                              const matchType = c.type.toLowerCase().includes(q);
                              const matchMpn = c.manufacturerPartNumber?.toLowerCase().includes(q);
                              if (!matchName && !matchType && !matchMpn) return false;
                            }
                            if (labCategoryFilter !== 'all' && c.category !== labCategoryFilter) return false;
                            if (labStatusFilter !== 'all' && c.simulationStatus !== labStatusFilter) return false;
                            return true;
                          }).map((comp) => (
                            <tr key={comp.type} className="hover:bg-slate-50/80 transition-colors">
                              <td className="px-4 py-3">
                                <div className="font-sans font-semibold text-slate-900">{comp.name}</div>
                                <div className="text-[11px] text-slate-500 flex items-center gap-2 mt-0.5">
                                  <span className="font-mono text-emerald-600 font-bold">{comp.type}</span>
                                  {comp.manufacturerPartNumber && (
                                    <span className="bg-slate-100 px-1.5 py-0.2 rounded border border-slate-200">
                                      MPN: {comp.manufacturerPartNumber}
                                    </span>
                                  )}
                                </div>
                              </td>
                              <td className="px-4 py-3 capitalize text-slate-700">
                                {comp.category.replace(/_/g, ' ')}
                                {comp.subCategory && (
                                  <div className="text-[10px] text-slate-400">
                                    {comp.subCategory.replace(/_/g, ' ')}
                                  </div>
                                )}
                              </td>
                              <td className="px-4 py-3">
                                {comp.simulationStatus === 'full_mna' && (
                                  <span className="inline-flex items-center gap-1 rounded bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 border border-emerald-200">
                                    <Zap className="h-3 w-3" />
                                    SPICE MNA
                                  </span>
                                )}
                                {comp.simulationStatus === 'transpiled_mcu' && (
                                  <span className="inline-flex items-center gap-1 rounded bg-purple-50 px-2 py-0.5 text-[11px] font-semibold text-purple-700 border border-purple-200">
                                    <Cpu className="h-3 w-3" />
                                    MCU VM
                                  </span>
                                )}
                                {comp.simulationStatus === 'behavioral' && (
                                  <span className="inline-flex items-center rounded bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-700 border border-blue-200">
                                    Behavioral
                                  </span>
                                )}
                                {comp.simulationStatus === 'design_only' && (
                                  <span className="inline-flex items-center rounded bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600 border border-slate-200">
                                    CAD Only
                                  </span>
                                )}
                              </td>
                              <td className="px-4 py-3 text-slate-600 font-bold">
                                {comp.pins.length} Pins
                              </td>
                              <td className="px-4 py-3 text-slate-600 text-[11px]">
                                {comp.footprint.split(':')[1] || comp.footprint}
                              </td>
                              <td className="px-4 py-3 text-right">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="h-7 text-xs text-slate-700 hover:text-primary mr-1"
                                  onClick={() => setSelectedLabComp(comp)}
                                >
                                  <span>Inspect</span>
                                </Button>
                                <Button
                                  asChild
                                  variant="ghost"
                                  size="sm"
                                  className="h-7 text-xs text-primary"
                                >
                                  <Link href={`/engineering-lab?add=${comp.type}`} target="_blank">
                                    <span>Simulate</span>
                                    <ExternalLink className="h-3 w-3 ml-1" />
                                  </Link>
                                </Button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {/* Admin Component Spec Inspection Dialog */}
                    {selectedLabComp && (
                      <Dialog open={!!selectedLabComp} onOpenChange={(open) => !open && setSelectedLabComp(null)}>
                        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto font-sans">
                          <DialogHeader>
                            <DialogTitle className="flex items-center gap-2 text-base font-bold text-[#0B1528]">
                              <Cpu className="h-5 w-5 text-primary" />
                              <span>{selectedLabComp.name}</span>
                            </DialogTitle>
                            <DialogDescription className="text-xs text-slate-500 font-mono">
                              Type: {selectedLabComp.type} | MPN: {selectedLabComp.manufacturerPartNumber || 'Generic'}
                            </DialogDescription>
                          </DialogHeader>

                          <div className="space-y-4 text-xs">
                            <div className="grid grid-cols-2 gap-3 bg-slate-50 p-3 rounded-lg border border-slate-200">
                              <div>
                                <span className="font-semibold text-slate-500">Category:</span>
                                <p className="text-slate-800 capitalize mt-0.5">{selectedLabComp.category.replace(/_/g, ' ')}</p>
                              </div>
                              <div>
                                <span className="font-semibold text-slate-500">Designator Prefix:</span>
                                <p className="font-mono font-bold text-emerald-600 mt-0.5">{selectedLabComp.designatorPrefix}</p>
                              </div>
                              <div>
                                <span className="font-semibold text-slate-500">Package Type:</span>
                                <p className="text-slate-800 mt-0.5">{selectedLabComp.packageType || 'THT'}</p>
                              </div>
                              <div>
                                <span className="font-semibold text-slate-500">Simulation Status:</span>
                                <p className="font-mono text-purple-700 font-bold mt-0.5">{selectedLabComp.simulationStatus || 'full_mna'}</p>
                              </div>
                            </div>

                            <div>
                              <span className="font-semibold text-slate-700">Description:</span>
                              <p className="text-slate-600 mt-0.5 leading-relaxed">{selectedLabComp.description}</p>
                            </div>

                            <div className="space-y-1.5">
                              <span className="font-semibold text-slate-700">IPC Footprint &amp; 3D Model:</span>
                              <div className="bg-slate-900 text-slate-200 font-mono p-2.5 rounded text-[11px] space-y-1">
                                <div><strong className="text-slate-400">Footprint:</strong> {selectedLabComp.footprint}</div>
                                <div><strong className="text-slate-400">3D Asset:</strong> {selectedLabComp.model3d || 'Procedural WebGL render'}</div>
                              </div>
                            </div>

                            <div className="space-y-1.5">
                              <span className="font-semibold text-slate-700">Pin Assignment Mapping ({selectedLabComp.pins.length} Terminals):</span>
                              <div className="grid grid-cols-2 gap-1.5 max-h-40 overflow-y-auto bg-slate-50 p-2 rounded border border-slate-200 font-mono text-[11px]">
                                {selectedLabComp.pins.map((pin) => (
                                  <div key={pin.id} className="flex items-center justify-between bg-white px-2 py-1 rounded border border-slate-200">
                                    <span className="font-bold text-slate-700">Pin {pin.id}: {pin.name}</span>
                                    <span className="text-[10px] uppercase text-emerald-600 bg-emerald-50 px-1 rounded">{pin.pinType}</span>
                                  </div>
                                ))}
                              </div>
                            </div>

                            <div className="space-y-1.5">
                              <span className="font-semibold text-slate-700">Default Parameters:</span>
                              <div className="bg-slate-50 p-2.5 rounded border border-slate-200 font-mono text-[11px] text-slate-700">
                                <pre className="whitespace-pre-wrap">{JSON.stringify(selectedLabComp.defaultParams, null, 2)}</pre>
                              </div>
                            </div>
                          </div>

                          <DialogFooter className="flex justify-between items-center sm:justify-between pt-2 border-t border-slate-200">
                            <Button asChild size="sm" variant="outline" className="text-xs">
                              <Link href={`/engineering-lab?add=${selectedLabComp.type}`} target="_blank">
                                <span>Test in Simulator</span>
                                <ExternalLink className="h-3 w-3 ml-1" />
                              </Link>
                            </Button>
                            <Button size="sm" variant="secondary" onClick={() => setSelectedLabComp(null)}>
                              Close
                            </Button>
                          </DialogFooter>
                        </DialogContent>
                      </Dialog>
                    )}
                  </div>
                )}

                {section === 'suppliers' && (
                  <div className="space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-2">
                          <h2 className="font-display text-2xl font-semibold text-[#0B1528] flex items-center gap-2">
                            <ShoppingBag className="h-6 w-6 text-primary" />
                            Suppliers Directory ({suppliersList.length})
                          </h2>
                          <span className="text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded">
                            Jo products hamare paas nahi hain
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 mt-1">
                          Store page ke &ldquo;Looking for Components Not Available in Our Store?&rdquo; section ke trusted suppliers ko yahan se Add, Edit aur Delete karein.
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            if (!profile) return;
                            seedInitialSuppliers(profile, effectiveRole).then(() => {
                              toast.success('Seeded 18 default suppliers in Firestore.');
                              loadAllAdminData(false);
                            });
                          }}
                        >
                          Sync Default 18 Suppliers
                        </Button>
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={() =>
                            setSupplierModal({
                              name: '',
                              url: '',
                              logoUrl: '',
                              category: 'Electronics & Sensors',
                              badge: 'Verified Silicon',
                              description: '',
                              order: suppliersList.length + 1,
                              featured: true,
                              isNew: true,
                            })
                          }
                        >
                          <Plus className="h-4 w-4 mr-1.5" />
                          <span>Add New Supplier</span>
                        </Button>
                      </div>
                    </div>

                    <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white shadow-sm">
                      <table className="w-full text-left text-sm">
                        <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                          <tr>
                            <th className="px-4 py-3">Supplier Logo &amp; Name</th>
                            <th className="px-4 py-3">Website URL</th>
                            <th className="px-4 py-3">Category &amp; Trust Badge</th>
                            <th className="px-4 py-3">Description</th>
                            <th className="px-4 py-3 text-center">Order</th>
                            <th className="px-4 py-3 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {suppliersList.length === 0 ? (
                            <tr>
                              <td colSpan={6} className="px-4 py-12 text-center text-slate-500">
                                No suppliers configured yet. Click &ldquo;Add New Supplier&rdquo; above.
                              </td>
                            </tr>
                          ) : (
                            suppliersList.map((sup) => (
                              <tr key={sup.id} className="hover:bg-slate-50/70 transition">
                                <td className="px-4 py-3 align-top min-w-[180px]">
                                  <div className="flex items-center gap-2.5">
                                    <div className="h-9 w-16 relative rounded bg-slate-50 p-1 border border-slate-200 flex items-center justify-center shrink-0">
                                      {sup.logoUrl ? (
                                        // eslint-disable-next-line @next/next/no-img-element
                                        <img
                                          src={sup.logoUrl}
                                          alt={sup.name}
                                          className="max-h-full max-w-full object-contain"
                                        />
                                      ) : (
                                        <span className="text-xs font-bold text-slate-500">
                                          {sup.name.slice(0, 3)}
                                        </span>
                                      )}
                                    </div>
                                    <div className="flex items-center gap-1.5 flex-wrap">
                                      <span className="font-semibold text-[#0B1528]">{sup.name}</span>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setSupplierModal({
                                            id: sup.id,
                                            name: sup.name,
                                            url: sup.url,
                                            logoUrl: sup.logoUrl || '',
                                            category: sup.category || 'General',
                                            badge: sup.badge || '',
                                            description: sup.description || '',
                                            order: sup.order ?? 1,
                                            featured: sup.featured ?? false,
                                            isNew: false,
                                          })
                                        }
                                        className="text-[10px] font-semibold text-blue-600 hover:underline bg-blue-50 border border-blue-200 px-1.5 py-0.2 rounded cursor-pointer"
                                      >
                                        Edit
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setDeleteSupplierTarget(sup)}
                                        className="text-[10px] font-semibold text-red-600 hover:underline bg-red-50 border border-red-200 px-1.5 py-0.2 rounded cursor-pointer"
                                      >
                                        Delete
                                      </button>
                                    </div>
                                  </div>
                                </td>

                                <td className="px-4 py-3 align-top max-w-xs">
                                  <a
                                    href={sup.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-xs text-primary hover:underline flex items-center gap-1 truncate"
                                  >
                                    <span className="truncate">{sup.url}</span>
                                    <ArrowRight className="h-3 w-3 shrink-0" />
                                  </a>
                                </td>

                                <td className="px-4 py-3 align-top whitespace-nowrap">
                                  <span className="text-xs font-medium text-slate-700 block">
                                    {sup.category || 'General'}
                                  </span>
                                  {sup.badge && (
                                    <span className="inline-block mt-1 text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                                      {sup.badge}
                                    </span>
                                  )}
                                </td>

                                <td className="px-4 py-3 align-top max-w-xs text-xs text-slate-600">
                                  <p className="line-clamp-2">{sup.description || '—'}</p>
                                </td>

                                <td className="px-4 py-3 align-top text-center font-mono text-xs text-slate-500">
                                  {sup.order ?? 1}
                                </td>

                                <td className="px-4 py-3 align-top text-right whitespace-nowrap">
                                  <div className="flex items-center justify-end gap-1.5">
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      className="h-8 text-xs"
                                      onClick={() =>
                                        setSupplierModal({
                                          id: sup.id,
                                          name: sup.name,
                                          url: sup.url,
                                          logoUrl: sup.logoUrl || '',
                                          category: sup.category || 'Electronics & Sensors',
                                          badge: sup.badge || '',
                                          description: sup.description || '',
                                          order: sup.order ?? 1,
                                          featured: sup.featured ?? true,
                                          isNew: false,
                                        })
                                      }
                                    >
                                      Edit
                                    </Button>
                                    <Button
                                      size="sm"
                                      variant="ghost"
                                      className="h-8 text-red-600 hover:text-red-700 hover:bg-red-50"
                                      onClick={() => setDeleteSupplierTarget(sup)}
                                      title="Delete supplier"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </Button>
                                  </div>
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {section === 'webinars' && (
                  <AdminWebinarsManager onOpenSettingsTab={() => setSection('settings')} />
                )}

                {section === 'mail' && (
                  <div className="space-y-6">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div>
                        <h2 className="font-display text-2xl font-semibold text-[#0B1528] flex items-center gap-2">
                          <Mail className="h-6 w-6 text-primary" />
                          EI HOUSE Mail Suite &amp; Resend Inbox
                        </h2>
                        <p className="text-xs text-slate-500">
                          Complete email workstation for sending and receiving official communications via Resend API and Inbound Webhooks.
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button asChild className="bg-[#0B1528] text-white hover:bg-[#162746]">
                          <Link href="/admin/mail">
                            <Mail className="h-4 w-4 mr-2" />
                            Open Dedicated Mail Client
                            <ArrowRight className="h-4 w-4 ml-2" />
                          </Link>
                        </Button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                      <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-2">
                        <div className="flex items-center justify-between text-xs text-slate-500">
                          <span>Sender Address</span>
                          <span className="text-emerald-700 font-semibold">Active</span>
                        </div>
                        <p className="font-mono text-sm font-bold text-slate-800">
                          info@eihouseindia.in
                        </p>
                        <p className="text-[11px] text-slate-500">
                          Official domain sender for all editorial updates and notifications.
                        </p>
                      </div>

                      <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-2">
                        <div className="flex items-center justify-between text-xs text-slate-500">
                          <span>Inbound Webhook</span>
                          <span className="text-blue-700 font-semibold">Ready</span>
                        </div>
                        <p className="font-mono text-xs font-semibold text-slate-800 truncate">
                          /api/webhooks/resend
                        </p>
                        <p className="text-[11px] text-slate-500">
                          Captures inbound emails sent to your domain and files them directly in the inbox.
                        </p>
                      </div>

                      <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-2">
                        <div className="flex items-center justify-between text-xs text-slate-500">
                          <span>Mail Engine</span>
                          <span className="text-purple-700 font-semibold">Resend API</span>
                        </div>
                        <p className="font-sans text-sm font-bold text-slate-800">
                          RESEND_API_MAIN
                        </p>
                        <p className="text-[11px] text-slate-500">
                          Full rich-text composer, template library, and direct quick-reply workflow.
                        </p>
                      </div>
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-white p-8 text-center space-y-4">
                      <div className="mx-auto w-12 h-12 rounded-full bg-blue-50 flex items-center justify-center text-blue-600">
                        <Mail className="h-6 w-6" />
                      </div>
                      <h3 className="text-lg font-bold text-slate-900">Dedicated Full-Screen Email Interface</h3>
                      <p className="text-xs text-slate-500 max-w-lg mx-auto leading-relaxed">
                        Access folders (Inbox, Sent, Starred, Inquiries, Trash), compose with pre-built editorial templates, test with instant inbound simulation, and review raw HTML or plain text messages.
                      </p>
                      <div className="pt-2">
                        <Button asChild size="lg" className="bg-[#0B1528] text-white hover:bg-[#162746]">
                          <Link href="/admin/mail">
                            <Mail className="h-4 w-4 mr-2" />
                            Launch EI HOUSE Mail Suite (/admin/mail)
                            <ArrowRight className="h-4 w-4 ml-2" />
                          </Link>
                        </Button>
                      </div>
                    </div>
                  </div>
                )}

                {section === 'inquiries' && (
                  <div className="space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div>
                        <h2 className="font-display text-2xl font-semibold text-[#0B1528] flex items-center gap-2">
                          <Inbox className="h-6 w-6 text-primary" />
                          Customer Inquiries &amp; Order Messages ({inquiries.length})
                        </h2>
                        <p className="text-xs text-slate-500">
                          Review messages received from the Contact page and Store Product inquiry modal. Reply directly via email or WhatsApp.
                        </p>
                      </div>

                      <div className="inline-flex rounded-lg border border-slate-200 bg-white p-1 text-xs">
                        <button
                          type="button"
                          onClick={() => setInquiryFilter('ALL')}
                          className={`rounded px-3 py-1.5 font-medium transition ${
                            inquiryFilter === 'ALL'
                              ? 'bg-[#0B1528] text-white'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          All ({inquiries.length})
                        </button>
                        <button
                          type="button"
                          onClick={() => setInquiryFilter('PENDING')}
                          className={`rounded px-3 py-1.5 font-medium transition ${
                            inquiryFilter === 'PENDING'
                              ? 'bg-amber-500 text-white'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          Pending ({pendingInquiries.length})
                        </button>
                        <button
                          type="button"
                          onClick={() => setInquiryFilter('REPLIED')}
                          className={`rounded px-3 py-1.5 font-medium transition ${
                            inquiryFilter === 'REPLIED'
                              ? 'bg-emerald-600 text-white'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          Replied ({repliedInquiries.length})
                        </button>
                      </div>
                    </div>

                    <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white shadow-sm">
                      <table className="w-full text-left text-sm">
                        <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                          <tr>
                            <th className="px-4 py-3">Customer Details</th>
                            <th className="px-4 py-3">Subject &amp; Message</th>
                            <th className="px-4 py-3">Date &amp; Status</th>
                            <th className="px-4 py-3 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {filteredInquiries.length === 0 ? (
                            <tr>
                              <td colSpan={4} className="px-4 py-12 text-center text-slate-500">
                                <Inbox className="mx-auto h-8 w-8 text-slate-300 mb-2" />
                                No customer inquiries in this filter.
                              </td>
                            </tr>
                          ) : (
                            filteredInquiries.map((inq) => {
                              const phone = extractPhoneFromText(`${inq.subject} ${inq.message}`);
                              const isExpanded = expandedInquiryId === inq.id;

                              return (
                                <React.Fragment key={inq.id}>
                                  <tr className="hover:bg-slate-50/70 transition">
                                    <td className="px-4 py-3 align-top min-w-[200px]">
                                      <p className="font-semibold text-[#0B1528]">{inq.name || 'Anonymous Visitor'}</p>
                                      <div className="flex items-center gap-1.5 mt-1">
                                        <button
                                          type="button"
                                          onClick={() => handleOpenReplyModal(inq)}
                                          className="text-[10px] font-semibold text-blue-600 hover:underline bg-blue-50 border border-blue-200 px-1.5 py-0.2 rounded cursor-pointer"
                                        >
                                          Reply
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => setDeleteInquiryTarget(inq)}
                                          className="text-[10px] font-semibold text-red-600 hover:underline bg-red-50 border border-red-200 px-1.5 py-0.2 rounded cursor-pointer"
                                        >
                                          Delete
                                        </button>
                                      </div>
                                      <a
                                        href={`mailto:${inq.email}`}
                                        className="text-xs text-primary hover:underline flex items-center gap-1 mt-0.5"
                                      >
                                        <Mail className="h-3 w-3" />
                                        <span>{inq.email}</span>
                                      </a>
                                      {phone && (
                                        <span className="inline-flex items-center gap-1 mt-1 text-[11px] font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                                          <MessageCircle className="h-3 w-3" /> +{phone}
                                        </span>
                                      )}
                                    </td>

                                    <td className="px-4 py-3 align-top max-w-md">
                                      <div className="flex items-start justify-between gap-2">
                                        <p className="font-medium text-[#0B1528] text-sm">
                                          {inq.subject || 'Inquiry'}
                                        </p>
                                        <button
                                          type="button"
                                          onClick={() => setExpandedInquiryId(isExpanded ? null : inq.id)}
                                          className="text-slate-400 hover:text-slate-600"
                                          title={isExpanded ? 'Collapse' : 'Expand full message'}
                                        >
                                          {isExpanded ? (
                                            <ChevronUp className="h-4 w-4" />
                                          ) : (
                                            <ChevronDown className="h-4 w-4" />
                                          )}
                                        </button>
                                      </div>

                                      <p className="mt-1 text-xs text-slate-600 line-clamp-2">
                                        {inq.message}
                                      </p>

                                      {inq.status === 'REPLIED' && inq.replyMessage && !isExpanded && (
                                        <div className="mt-2 text-[11px] text-emerald-800 bg-emerald-50/80 rounded px-2 py-1 border border-emerald-200/60 truncate">
                                          <strong>Replied:</strong> {inq.replyMessage}
                                        </div>
                                      )}
                                    </td>

                                    <td className="px-4 py-3 align-top whitespace-nowrap">
                                      <p className="text-xs text-slate-500">
                                        {inq.createdAt ? format(new Date(inq.createdAt), 'MMM d, yyyy h:mm a') : '—'}
                                      </p>
                                      <div className="mt-1.5">
                                        {inq.status === 'REPLIED' ? (
                                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 border border-emerald-200">
                                            <CheckCircle2 className="h-3 w-3" />
                                            Replied
                                          </span>
                                        ) : (
                                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700 border border-amber-200">
                                            Pending
                                          </span>
                                        )}
                                      </div>
                                      {inq.repliedBy && (
                                        <p className="mt-1 text-[10px] text-slate-400">
                                          by {inq.repliedBy}
                                        </p>
                                      )}
                                    </td>

                                    <td className="px-4 py-3 align-top text-right whitespace-nowrap">
                                      <div className="flex items-center justify-end gap-1.5">
                                        <Button
                                          size="sm"
                                          variant="primary"
                                          onClick={() => handleOpenReplyModal(inq)}
                                          className="h-8 text-xs"
                                        >
                                          <Send className="h-3 w-3 mr-1" />
                                          {inq.status === 'REPLIED' ? 'Reply Again' : 'Reply Email'}
                                        </Button>

                                        {phone && (
                                          <a
                                            href={`https://wa.me/${phone}?text=${encodeURIComponent(
                                              `Hello ${inq.name}, thank you for reaching out to EI HOUSE INDIA regarding your inquiry "${inq.subject}". How can we help you today?`
                                            )}`}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="inline-flex items-center gap-1 h-8 px-2.5 rounded text-xs font-medium bg-[#25D366] text-white hover:bg-[#1EBE5D] transition shadow-xs"
                                            title="Reply directly on WhatsApp"
                                          >
                                            <MessageCircle className="h-3.5 w-3.5" />
                                            <span>WhatsApp</span>
                                          </a>
                                        )}

                                        <Button
                                          size="sm"
                                          variant="ghost"
                                          className="h-8 text-red-600 hover:text-red-700 hover:bg-red-50"
                                          onClick={() => setDeleteInquiryTarget(inq)}
                                          title="Delete inquiry"
                                        >
                                          <Trash2 className="h-3.5 w-3.5" />
                                        </Button>
                                      </div>
                                    </td>
                                  </tr>

                                  {isExpanded && (
                                    <tr className="bg-slate-50/50">
                                      <td colSpan={4} className="px-6 py-4 border-t border-slate-100">
                                        <div className="space-y-3">
                                          <div>
                                            <p className="text-xs font-semibold text-slate-700 uppercase tracking-wide">
                                              Full Customer Inquiry:
                                            </p>
                                            <div className="mt-1.5 bg-white p-3 rounded border border-slate-200 text-sm text-slate-800 whitespace-pre-wrap">
                                              {inq.message}
                                            </div>
                                          </div>

                                          {inq.replyMessage && (
                                            <div className="bg-emerald-50/70 border border-emerald-200 rounded p-3">
                                              <p className="text-xs font-semibold text-emerald-800 uppercase tracking-wide flex items-center justify-between">
                                                <span>Admin Response:</span>
                                                {inq.repliedAt && (
                                                  <span className="text-[11px] font-normal text-emerald-600">
                                                    Sent {format(new Date(inq.repliedAt), 'MMM d, yyyy h:mm a')}
                                                  </span>
                                                )}
                                              </p>
                                              <div className="mt-1 text-sm text-slate-800 whitespace-pre-wrap">
                                                {inq.replyMessage}
                                              </div>
                                            </div>
                                          )}
                                        </div>
                                      </td>
                                    </tr>
                                  )}
                                </React.Fragment>
                              );
                            })
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {section === 'feedback' && (
                  <div className="space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div>
                        <h2 className="font-display text-2xl font-semibold text-[#0B1528] flex items-center gap-2">
                          <Star className="h-6 w-6 text-amber-500 fill-amber-400" />
                          User Feedback &amp; Service Ratings ({feedbacks.length})
                        </h2>
                        <p className="text-xs text-slate-500">
                          Review feedback and ratings submitted across all EI House services (Virtual Lab, Store, Learn, Blog, Projects, and Services).
                        </p>
                      </div>

                      <div className="flex items-center gap-2 flex-wrap">
                        {feedbacks.length > 0 && (
                          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-amber-200 bg-amber-50 text-xs font-semibold text-amber-800">
                            <Star className="h-4 w-4 fill-amber-400 text-amber-500" />
                            Avg: {(feedbacks.reduce((acc, curr) => acc + curr.rating, 0) / feedbacks.length).toFixed(1)} / 5.0
                          </div>
                        )}
                        <select
                          value={feedbackCategoryFilter}
                          onChange={(e) => setFeedbackCategoryFilter(e.target.value)}
                          className="h-9 rounded-lg border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-700 shadow-xs focus:border-[#1D4ED8] focus:outline-hidden"
                        >
                          <option value="ALL">All Services ({feedbacks.length})</option>
                          <option value="VIRTUAL_LAB">Virtual Lab</option>
                          <option value="STORE">Store Products</option>
                          <option value="LEARN">Courses &amp; Learn</option>
                          <option value="BLOG">Articles &amp; Blog</option>
                          <option value="PROJECTS">Hardware Projects</option>
                          <option value="ENGINEERING_SERVICES">Engineering Services</option>
                          <option value="LAB_FRANCHISE">Lab &amp; Franchise</option>
                          <option value="COMMUNITY">Community</option>
                          <option value="GENERAL">General Platform</option>
                        </select>
                      </div>
                    </div>

                    <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white shadow-sm">
                      <table className="w-full text-left text-sm">
                        <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                          <tr>
                            <th className="px-4 py-3">User &amp; Contact</th>
                            <th className="px-4 py-3">Service &amp; Rating</th>
                            <th className="px-4 py-3">Feedback Message</th>
                            <th className="px-4 py-3">Page &amp; Date</th>
                            <th className="px-4 py-3 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {filteredFeedbacks.length === 0 ? (
                            <tr>
                              <td colSpan={5} className="px-4 py-12 text-center text-slate-500">
                                <Star className="mx-auto h-8 w-8 text-slate-300 mb-2" />
                                No user feedback in this category.
                              </td>
                            </tr>
                          ) : (
                            filteredFeedbacks.map((fb) => (
                              <tr key={fb.id} className="hover:bg-slate-50/70 transition">
                                <td className="px-4 py-3 align-top min-w-[180px]">
                                  <p className="font-semibold text-[#0B1528] text-sm">
                                    {fb.userName || 'Anonymous User'}
                                  </p>
                                  {fb.userEmail ? (
                                    <a
                                      href={`mailto:${fb.userEmail}`}
                                      className="text-xs text-primary hover:underline flex items-center gap-1 mt-0.5"
                                    >
                                      <Mail className="h-3 w-3" />
                                      <span>{fb.userEmail}</span>
                                    </a>
                                  ) : (
                                    <span className="text-[11px] text-slate-400">No email provided</span>
                                  )}
                                  {fb.userId && (
                                    <span className="inline-block mt-1 font-mono text-[10px] text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded">
                                      UID: {fb.userId.slice(0, 8)}...
                                    </span>
                                  )}
                                </td>

                                <td className="px-4 py-3 align-top whitespace-nowrap min-w-[140px]">
                                  <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                                    {fb.category.replace(/_/g, ' ')}
                                  </span>
                                  <div className="flex items-center gap-0.5 mt-1.5">
                                    {[1, 2, 3, 4, 5].map((star) => (
                                      <Star
                                        key={star}
                                        className={`h-3.5 w-3.5 ${
                                          star <= fb.rating
                                            ? 'fill-amber-400 text-amber-500'
                                            : 'text-slate-200'
                                        }`}
                                      />
                                    ))}
                                    <span className="ml-1 text-xs font-semibold text-slate-700">
                                      {fb.rating}/5
                                    </span>
                                  </div>
                                </td>

                                <td className="px-4 py-3 align-top max-w-md">
                                  <p className="text-xs text-slate-800 whitespace-pre-wrap leading-relaxed">
                                    {fb.message}
                                  </p>
                                </td>

                                <td className="px-4 py-3 align-top whitespace-nowrap text-xs text-slate-500">
                                  <p>{fb.createdAt ? format(new Date(fb.createdAt), 'MMM d, yyyy h:mm a') : '—'}</p>
                                  {fb.pageUrl && (
                                    <p className="mt-1 font-mono text-[11px] text-slate-500 truncate max-w-[160px]" title={fb.pageUrl}>
                                      {fb.pageUrl}
                                    </p>
                                  )}
                                </td>

                                <td className="px-4 py-3 align-top text-right whitespace-nowrap">
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    className="h-8 text-red-600 hover:text-red-700 hover:bg-red-50"
                                    onClick={() => setDeleteFeedbackTarget(fb)}
                                    title="Delete feedback entry"
                                  >
                                    <Trash2 className="h-3.5 w-3.5 mr-1" />
                                    Delete
                                  </Button>
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {section === 'published' && (
                  <div className="space-y-4">
                    <h2 className="font-display text-2xl font-semibold text-[#0B1528]">
                      Published Articles ({publishedPosts.length})
                    </h2>
                    {renderPostsTable(publishedPosts)}
                  </div>
                )}

                {section === 'rejected' && (
                  <div className="space-y-4">
                    <h2 className="font-display text-2xl font-semibold text-[#0B1528]">
                      Rejected Articles ({rejectedPosts.length})
                    </h2>
                    {renderPostsTable(rejectedPosts)}
                  </div>
                )}

                {section === 'users' && isAdmin && (
                  <div className="space-y-4">
                    <h2 className="font-display text-2xl font-semibold text-[#0B1528]">
                      Users Management
                    </h2>
                    <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
                      <table className="w-full text-left text-sm">
                        <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                          <tr>
                            <th className="px-4 py-3">User</th>
                            <th className="px-4 py-3">Email</th>
                            <th className="px-4 py-3">Role</th>
                            <th className="px-4 py-3">Status</th>
                            <th className="px-4 py-3 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {users.map((u) => (
                            <tr key={u.uid}>
                              <td className="px-4 py-3">
                                <p className="font-medium text-[#0B1528]">{u.displayName}</p>
                                <p className="text-xs text-slate-500">@{u.username}</p>
                              </td>
                              <td className="px-4 py-3 text-slate-600">{u.email}</td>
                              <td className="px-4 py-3">
                                <select
                                  value={u.role}
                                  aria-label={`Role for ${u.displayName}`}
                                  onChange={(e) => {
                                    const nextRole = e.target.value as UserRole;
                                    updateUserRoleAndStatus({
                                      targetUser: u,
                                      role: nextRole,
                                      status: u.status,
                                      actor: profile,
                                    }).then(() => {
                                      toast.success(`Updated role to ${nextRole}.`);
                                      loadAllAdminData();
                                    });
                                  }}
                                  className="rounded border border-slate-200 px-2 py-1 text-xs"
                                >
                                  <option value="USER">USER</option>
                                  <option value="EDITOR">EDITOR</option>
                                  <option value="ADMIN">ADMIN</option>
                                </select>
                              </td>
                              <td className="px-4 py-3 text-xs font-semibold">
                                <span className={u.status === 'ACTIVE' ? 'text-emerald-700' : 'text-red-700'}>
                                  {u.status}
                                </span>
                              </td>
                              <td className="px-4 py-3 text-right">
                                <Button
                                  size="sm"
                                  variant={u.status === 'ACTIVE' ? 'destructive' : 'outline'}
                                  onClick={() =>
                                    updateUserRoleAndStatus({
                                      targetUser: u,
                                      role: u.role,
                                      status: u.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE',
                                      actor: profile,
                                    }).then(() => {
                                      toast.success(
                                        u.status === 'ACTIVE' ? 'User suspended.' : 'User restored.'
                                      );
                                      loadAllAdminData();
                                    })
                                  }
                                >
                                  {u.status === 'ACTIVE' ? 'Suspend' : 'Restore'}
                                </Button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {section === 'categories' && isAdmin && (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <h2 className="font-display text-2xl font-semibold text-[#0B1528]">
                        Editorial Categories
                      </h2>
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            seedInitialCategories(profile).then(() => {
                              toast.success('Seeded 10 initial categories in Firestore.');
                              loadAllAdminData();
                            })
                          }
                        >
                          Sync Default 10 Categories
                        </Button>
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={() =>
                            setCatForm({
                              id: '',
                              name: '',
                              slug: '',
                              description: '',
                              order: categories.length + 1,
                              isNew: true,
                            })
                          }
                        >
                          <Plus className="h-4 w-4" />
                          <span>New Category</span>
                        </Button>
                      </div>
                    </div>

                    <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
                      <table className="w-full text-left text-sm">
                        <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                          <tr>
                            <th className="px-4 py-3">Order</th>
                            <th className="px-4 py-3">Name</th>
                            <th className="px-4 py-3">Slug</th>
                            <th className="px-4 py-3 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {categories.map((cat) => (
                            <tr key={cat.id}>
                              <td className="px-4 py-3 font-mono tabular-nums">{cat.order}</td>
                              <td className="px-4 py-3 font-medium text-[#0B1528]">
                                <div className="flex items-center gap-2">
                                  <span>{cat.name}</span>
                                  <button
                                    type="button"
                                    onClick={() => setCatForm({ ...cat, isNew: false })}
                                    className="text-[10px] font-semibold text-blue-600 hover:underline bg-blue-50 border border-blue-200 px-1.5 py-0.2 rounded cursor-pointer"
                                  >
                                    Edit
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (confirm(`Delete category "${cat.name}"?`)) {
                                        deleteCategoryAdmin(cat.id, profile).then(() => {
                                          toast.success('Category deleted.');
                                          loadAllAdminData();
                                        });
                                      }
                                    }}
                                    className="text-[10px] font-semibold text-red-600 hover:underline bg-red-50 border border-red-200 px-1.5 py-0.2 rounded cursor-pointer"
                                  >
                                    Delete
                                  </button>
                                </div>
                              </td>
                              <td className="px-4 py-3 font-mono text-xs text-slate-500">{cat.slug}</td>
                              <td className="px-4 py-3 text-right space-x-2">
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => setCatForm({ ...cat, isNew: false })}
                                >
                                  Edit
                                </Button>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  className="text-red-700"
                                  onClick={() =>
                                    deleteCategoryAdmin(cat.id, profile).then(() => {
                                      toast.success('Category deleted.');
                                      loadAllAdminData();
                                    })
                                  }
                                >
                                  Delete
                                </Button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {section === 'tags' && (
                  <div className="space-y-4">
                    <h2 className="font-display text-2xl font-semibold text-[#0B1528]">
                      Tags ({tags.length})
                    </h2>
                    <div className="rounded-lg border border-slate-200 bg-white divide-y divide-slate-200">
                      {tags.length === 0 ? (
                        <p className="p-6 text-sm text-slate-500">No tags created yet.</p>
                      ) : (
                        tags.map((tag) => (
                          <div key={tag.id} className="px-4 py-3 flex items-center justify-between text-sm">
                            <div>
                              <span className="font-medium text-[#0B1528]">{tag.name}</span>
                              <span className="ml-2 font-mono text-xs text-slate-400">#{tag.slug}</span>
                            </div>
                            {isAdmin && (
                              <Button
                                size="sm"
                                variant="ghost"
                                className="text-red-700"
                                onClick={() =>
                                  deleteTagAdmin(tag.id).then(() => {
                                    toast.success('Tag removed.');
                                    loadAllAdminData();
                                  })
                                }
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            )}
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}

                {section === 'comments' && (
                  <div className="space-y-4">
                    <h2 className="font-display text-2xl font-semibold text-[#0B1528]">
                      Comments Moderation ({comments.length})
                    </h2>
                    <div className="rounded-lg border border-slate-200 bg-white divide-y divide-slate-200">
                      {comments.length === 0 ? (
                        <p className="p-6 text-sm text-slate-500">No reader comments yet.</p>
                      ) : (
                        comments.map((c) => (
                          <div key={c.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                            <div className="space-y-1">
                              <p className="text-xs text-slate-500">
                                <span className="font-semibold text-[#0B1528]">{c.authorName}</span> · {c.status}
                              </p>
                              <p className="text-sm text-slate-800">{c.content}</p>
                            </div>
                            <div className="flex gap-2 shrink-0">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() =>
                                  moderateCommentAdmin(
                                    c.id,
                                    c.status === 'VISIBLE' ? 'HIDDEN' : 'VISIBLE',
                                    profile,
                                    effectiveRole
                                  ).then(() => {
                                    toast.success('Comment visibility updated.');
                                    loadAllAdminData();
                                  })
                                }
                              >
                                {c.status === 'VISIBLE' ? 'Hide' : 'Restore'}
                              </Button>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}

                {section === 'media' && (
                  <div className="space-y-4">
                    <h2 className="font-display text-2xl font-semibold text-[#0B1528]">
                      Media Library ({media.length})
                    </h2>
                    {media.length === 0 ? (
                      <div className="rounded-lg border border-slate-200 bg-white p-6 text-sm text-slate-500">
                        No uploaded images recorded in Firebase Storage yet.
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                        {media.map((m) => (
                          <div key={m.id} className="rounded-lg border border-slate-200 bg-white overflow-hidden">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={m.url}
                              alt={m.fileName}
                              referrerPolicy="no-referrer"
                              className="aspect-[4/3] w-full object-cover bg-slate-100"
                            />
                            <div className="p-3 flex items-center justify-between gap-2 text-xs">
                              <span className="truncate text-slate-700">{m.fileName}</span>
                              {isAdmin && (
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  className="text-red-700"
                                  onClick={() =>
                                    deleteEditorialMedia(m).then(() => {
                                      toast.success('Media deleted.');
                                      loadAllAdminData();
                                    })
                                  }
                                >
                                  Delete
                                </Button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {section === 'reports' && (
                  <div className="space-y-4">
                    <h2 className="font-display text-2xl font-semibold text-[#0B1528]">
                      Content Reports ({reports.length})
                    </h2>
                    <div className="rounded-lg border border-slate-200 bg-white divide-y divide-slate-200">
                      {reports.length === 0 ? (
                        <p className="p-6 text-sm text-slate-500">No open or historical reports.</p>
                      ) : (
                        reports.map((rep) => (
                          <div key={rep.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                            <div className="space-y-1">
                              <p className="text-xs font-semibold text-slate-500">
                                {rep.targetType} · {rep.status}
                              </p>
                              <p className="text-sm font-medium text-[#0B1528]">
                                {rep.targetTitle || rep.targetId}
                              </p>
                              <p className="text-sm text-slate-700">{rep.reason}</p>
                            </div>
                            {rep.status === 'OPEN' && (
                              <div className="flex gap-2 shrink-0">
                                <Button
                                  size="sm"
                                  variant="primary"
                                  onClick={() =>
                                    resolveReportAdmin({
                                      reportId: rep.id,
                                      status: 'RESOLVED',
                                      resolutionNote: 'Reviewed and actioned by editorial desk.',
                                      actor: profile,
                                      actorRole: effectiveRole,
                                    }).then(() => {
                                      toast.success('Report resolved.');
                                      loadAllAdminData();
                                    })
                                  }
                                >
                                  Resolve
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() =>
                                    resolveReportAdmin({
                                      reportId: rep.id,
                                      status: 'DISMISSED',
                                      resolutionNote: 'No policy violation found.',
                                      actor: profile,
                                      actorRole: effectiveRole,
                                    }).then(() => {
                                      toast.success('Report dismissed.');
                                      loadAllAdminData();
                                    })
                                  }
                                >
                                  Dismiss
                                </Button>
                              </div>
                            )}
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}

                {section === 'analytics' && (
                  <div className="space-y-10">
                    <UserTrafficAnalytics users={users} />

                    <div className="space-y-4 pt-6 border-t border-slate-200">
                      <div>
                        <h2 className="font-display text-xl font-bold text-[#0B1528]">
                          Moderation &amp; Administrative Audit Logs
                        </h2>
                        <p className="text-xs text-slate-500">
                          Immutable security logs of actions taken by editors and administrators
                        </p>
                      </div>
                      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
                        <table className="w-full text-left text-sm">
                          <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                            <tr>
                              <th className="px-4 py-3">Timestamp</th>
                              <th className="px-4 py-3">Actor</th>
                              <th className="px-4 py-3">Action</th>
                              <th className="px-4 py-3">Target</th>
                              <th className="px-4 py-3">Details</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200">
                            {logs.length === 0 ? (
                              <tr>
                                <td colSpan={5} className="px-4 py-6 text-center text-slate-500">
                                  No moderation actions logged yet.
                                </td>
                              </tr>
                            ) : (
                              logs.map((log) => (
                                <tr key={log.id}>
                                  <td className="px-4 py-3 font-mono text-xs text-slate-500 whitespace-nowrap">
                                    {format(new Date(log.createdAt), 'MMM d, HH:mm')}
                                  </td>
                                  <td className="px-4 py-3 text-xs text-slate-700">
                                    {log.actorEmail || log.actorId} ({log.actorRole})
                                  </td>
                                  <td className="px-4 py-3 font-mono text-xs font-semibold text-[#0B1528]">
                                    {log.action}
                                  </td>
                                  <td className="px-4 py-3 font-mono text-xs text-slate-600">
                                    {log.targetType}:{log.targetId}
                                  </td>
                                  <td className="px-4 py-3 text-xs text-slate-600">{log.reason}</td>
                                </tr>
                              ))
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                )}

                {section === 'settings' && isAdmin && settings && (
                  <div className="space-y-8 max-w-2xl">
                    <form
                      onSubmit={handleSaveSettings}
                      className="rounded-lg border border-slate-200 bg-white p-6 space-y-5"
                    >
                      <h2 className="font-display text-2xl font-semibold text-[#0B1528]">
                        Website Settings
                      </h2>
                      <div className="space-y-2">
                        <Label htmlFor="set-name">Site Name</Label>
                        <Input
                          id="set-name"
                          value={settings.siteName}
                          onChange={(e) => setSettings({ ...settings, siteName: e.target.value })}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="set-tagline">Tagline</Label>
                        <Input
                          id="set-tagline"
                          value={settings.tagline}
                          onChange={(e) => setSettings({ ...settings, tagline: e.target.value })}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="set-desc">Meta Description</Label>
                        <Textarea
                          id="set-desc"
                          value={settings.description}
                          onChange={(e) => setSettings({ ...settings, description: e.target.value })}
                          rows={3}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="set-email">Editorial Contact Email</Label>
                        <Input
                          id="set-email"
                          value={settings.contactEmail}
                          onChange={(e) => setSettings({ ...settings, contactEmail: e.target.value })}
                        />
                      </div>

                      <div className="space-y-3 border-t border-slate-200 pt-4">
                        <div className="flex items-center justify-between">
                          <Label htmlFor="set-reg">Allow New Registrations</Label>
                          <Switch
                            id="set-reg"
                            checked={settings.allowRegistrations}
                            onCheckedChange={(v) =>
                              setSettings({ ...settings, allowRegistrations: v })
                            }
                          />
                        </div>
                        <div className="flex items-center justify-between">
                          <Label htmlFor="set-verify">Require Email Verification for Submissions</Label>
                          <Switch
                            id="set-verify"
                            checked={settings.requireEmailVerification}
                            onCheckedChange={(v) =>
                              setSettings({ ...settings, requireEmailVerification: v })
                            }
                          />
                        </div>
                        <div className="flex items-center justify-between">
                          <Label htmlFor="set-maint">Maintenance Mode</Label>
                          <Switch
                            id="set-maint"
                            checked={settings.maintenanceMode}
                            onCheckedChange={(v) => setSettings({ ...settings, maintenanceMode: v })}
                          />
                        </div>
                      </div>

                      <Button type="submit" variant="primary">
                        Save Website Settings
                      </Button>
                    </form>

                    {/* Webinar Registration Form Management Card */}
                    {(() => {
                      const trimmedLink = webinarConfig.formUrl.trim();
                      const isLinkValid =
                        trimmedLink.length > 0 && sanitizeGoogleFormUrl(trimmedLink) !== null;

                      return (
                        <form
                          onSubmit={handleSaveWebinar}
                          className="rounded-lg border border-slate-200 bg-white p-6 space-y-5"
                        >
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
                            <div className="space-y-1">
                              <h2 className="font-display text-xl font-semibold text-[#0B1528] flex items-center gap-2">
                                <Video className="h-5 w-5 text-[#1D4ED8]" />
                                <span>Webinar Registration Form</span>
                              </h2>
                              <p className="text-xs text-slate-500">
                                Publish your Google Form registration card cleanly on /learn, /community, and /webinar. Only Admin can publish or remove this form.
                              </p>
                            </div>
                            <span
                              className={`self-start sm:self-auto text-[11px] font-bold px-2.5 py-1 rounded-full border ${
                                webinarConfig.isActive && isLinkValid
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : 'bg-slate-100 text-slate-600 border-slate-200'
                              }`}
                            >
                              {webinarConfig.isActive && isLinkValid ? 'Active' : 'Hidden'}
                            </span>
                          </div>

                          <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
                            <div>
                              <Label htmlFor="webinar-active-switch" className="font-semibold text-[#0B1528]">
                                Active / Hidden
                              </Label>
                              <p className="text-xs text-slate-500">
                                Toggle visibility across /learn, /community, and /webinar.
                              </p>
                            </div>
                            <Switch
                              id="webinar-active-switch"
                              checked={webinarConfig.isActive}
                              onCheckedChange={(v) =>
                                setWebinarConfig((prev) => ({ ...prev, isActive: v }))
                              }
                            />
                          </div>

                          <div className="space-y-2">
                            <Label htmlFor="webinar-form-url">Google Form Link</Label>
                            <div className="flex gap-2">
                              <Input
                                id="webinar-form-url"
                                type="url"
                                placeholder="https://docs.google.com/forms/d/e/.../viewform"
                                value={webinarConfig.formUrl}
                                onChange={(e) =>
                                  setWebinarConfig((prev) => ({ ...prev, formUrl: e.target.value }))
                                }
                              />
                              <Button
                                type="button"
                                variant="outline"
                                onClick={() =>
                                  setWebinarConfig((prev) => ({
                                    ...prev,
                                    formUrl: '',
                                    isActive: false,
                                  }))
                                }
                              >
                                Clear Link
                              </Button>
                            </div>
                            {trimmedLink.length > 0 && !isLinkValid && (
                              <p className="text-xs font-medium text-red-600">
                                Invalid link: must start with https://docs.google.com/forms/
                              </p>
                            )}
                            {isLinkValid && (
                              <p className="text-xs font-medium text-emerald-700">
                                Verified HTTPS Google Form link ready for live registration.
                              </p>
                            )}
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div className="space-y-2">
                              <Label htmlFor="webinar-title-input">Webinar Title</Label>
                              <Input
                                id="webinar-title-input"
                                value={webinarConfig.title}
                                onChange={(e) =>
                                  setWebinarConfig((prev) => ({ ...prev, title: e.target.value }))
                                }
                              />
                            </div>
                            <div className="space-y-2">
                              <Label htmlFor="webinar-date-badge">Date / Time Badge</Label>
                              <Input
                                id="webinar-date-badge"
                                placeholder="e.g. Saturday, Dec 12 · 5:00 PM IST"
                                value={webinarConfig.dateBadge}
                                onChange={(e) =>
                                  setWebinarConfig((prev) => ({ ...prev, dateBadge: e.target.value }))
                                }
                              />
                            </div>
                          </div>

                          <div className="space-y-2">
                            <Label htmlFor="webinar-desc-input">Short Description</Label>
                            <Textarea
                              id="webinar-desc-input"
                              rows={3}
                              value={webinarConfig.description}
                              onChange={(e) =>
                                setWebinarConfig((prev) => ({ ...prev, description: e.target.value }))
                              }
                            />
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
                            <div className="flex flex-wrap items-center gap-2">
                              <Button type="submit" variant="primary" disabled={savingWebinar}>
                                {savingWebinar ? 'Saving...' : 'Save Changes'}
                              </Button>
                              <Button
                                type="button"
                                variant="outline"
                                className="text-red-600 border-red-200 hover:bg-red-50"
                                disabled={savingWebinar}
                                onClick={() => void handleRemoveWebinar()}
                              >
                                Remove / Hide Form
                              </Button>
                            </div>
                            <div className="flex items-center gap-3 text-xs">
                              <Link
                                href="/webinar"
                                target="_blank"
                                className="font-semibold text-[#1D4ED8] hover:underline inline-flex items-center gap-1"
                              >
                                <span>/webinar</span>
                                <ExternalLink className="h-3 w-3" />
                              </Link>
                              <Link
                                href="/learn"
                                target="_blank"
                                className="font-semibold text-slate-600 hover:underline inline-flex items-center gap-1"
                              >
                                <span>/learn</span>
                                <ExternalLink className="h-3 w-3" />
                              </Link>
                              <Link
                                href="/community"
                                target="_blank"
                                className="font-semibold text-slate-600 hover:underline inline-flex items-center gap-1"
                              >
                                <span>/community</span>
                                <ExternalLink className="h-3 w-3" />
                              </Link>
                            </div>
                          </div>
                        </form>
                      );
                    })()}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Reject / Request Changes Dialog */}
      <Dialog open={Boolean(modModal)} onOpenChange={(o) => !o && setModModal(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {modModal?.decision === 'REJECT' ? 'Reject Submission' : 'Request Editorial Changes'}
            </DialogTitle>
            <DialogDescription>
              Provide clear technical or editorial feedback for &ldquo;{modModal?.post.title}&rdquo;.
              This note is visible to the author and logged in moderationLogs.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleModModalSubmit} className="space-y-4">
            <Textarea
              value={modReason}
              onChange={(e) => setModReason(e.target.value)}
              placeholder="Explain required revisions or rejection reason..."
              rows={4}
              required
            />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setModModal(null)}>
                Cancel
              </Button>
              <Button
                type="submit"
                variant={modModal?.decision === 'REJECT' ? 'destructive' : 'primary'}
                disabled={submittingMod}
              >
                {submittingMod ? 'Saving...' : 'Confirm Decision'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Category Create/Edit Dialog */}
      <Dialog open={Boolean(catForm)} onOpenChange={(o) => !o && setCatForm(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{catForm?.isNew ? 'Create Category' : 'Edit Category'}</DialogTitle>
          </DialogHeader>
          {catForm && (
            <form onSubmit={handleCategorySubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="cat-name">Name</Label>
                <Input
                  id="cat-name"
                  value={catForm.name}
                  onChange={(e) =>
                    setCatForm({
                      ...catForm,
                      name: e.target.value,
                      slug: catForm.isNew ? slugify(e.target.value) : catForm.slug,
                    })
                  }
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="cat-slug">Slug</Label>
                <Input
                  id="cat-slug"
                  value={catForm.slug}
                  onChange={(e) => setCatForm({ ...catForm, slug: slugify(e.target.value) })}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="cat-order">Display Order</Label>
                <Input
                  id="cat-order"
                  type="number"
                  min={1}
                  max={100}
                  value={catForm.order}
                  onChange={(e) => setCatForm({ ...catForm, order: Number(e.target.value) })}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="cat-desc">Description</Label>
                <Textarea
                  id="cat-desc"
                  value={catForm.description}
                  onChange={(e) => setCatForm({ ...catForm, description: e.target.value })}
                  rows={3}
                  required
                />
              </div>
              <DialogFooter>
                {!catForm.isNew && (
                  <Button
                    type="button"
                    variant="destructive"
                    onClick={() => {
                      if (confirm(`Delete category "${catForm.name}"?`)) {
                        deleteCategoryAdmin(catForm.id, profile).then(() => {
                          toast.success('Category deleted.');
                          setCatForm(null);
                          loadAllAdminData();
                        });
                      }
                    }}
                    className="mr-auto"
                  >
                    <Trash2 className="h-4 w-4 mr-1" />
                    Delete
                  </Button>
                )}
                <Button type="button" variant="outline" onClick={() => setCatForm(null)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary">
                  Save Category
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Article Confirmation Dialog */}
      <Dialog open={Boolean(deletePostTarget)} onOpenChange={(o) => !o && setDeletePostTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="text-red-600 flex items-center gap-2">
              <Trash2 className="h-5 w-5" /> Delete Article Permanently
            </DialogTitle>
            <DialogDescription>
              Are you sure you want to delete &ldquo;{deletePostTarget?.title}&rdquo;?
              This will remove the post completely and cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleConfirmDeletePost} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="del-post-reason" className="text-xs text-slate-600">
                Reason (optional, recorded in audit logs):
              </Label>
              <Input
                id="del-post-reason"
                value={deleteReason}
                onChange={(e) => setDeleteReason(e.target.value)}
                placeholder="e.g. Duplicate article, outdated, author request..."
              />
            </div>
            <DialogFooter className="gap-2 sm:gap-0">
              <Button
                type="button"
                variant="outline"
                onClick={() => setDeletePostTarget(null)}
                disabled={deletingPost}
              >
                Cancel
              </Button>
              <Button type="submit" variant="destructive" disabled={deletingPost}>
                {deletingPost ? 'Deleting...' : 'Delete Article'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Product Add / Edit Dialog */}
      <Dialog open={Boolean(productModal)} onOpenChange={(o) => !o && setProductModal(null)}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          {productModal && (
            <form onSubmit={handleSaveProduct} className="space-y-5">
              <div className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white/95 backdrop-blur-sm pb-3 pt-1">
                <DialogHeader className="space-y-0.5 text-left">
                  <DialogTitle>
                    {productModal.isNew ? 'Add New Hardware Product' : `Edit Product: ${productModal.name}`}
                  </DialogTitle>
                  <DialogDescription className="text-xs text-slate-500">
                    Configure product details, stock availability, related blog tutorial, and product photos.
                  </DialogDescription>
                </DialogHeader>
                <div className="flex items-center gap-2">
                  {!productModal.isNew && productModal.id && (
                    <Button
                      type="button"
                      variant="destructive"
                      size="sm"
                      onClick={() => {
                        const targetProd =
                          productsList.find((p) => p.id === productModal.id) ||
                          ({
                            id: productModal.id,
                            name: productModal.name,
                          } as Product);
                        setProductModal(null);
                        setDeleteProductTarget(targetProd);
                      }}
                      disabled={savingProduct}
                      className="text-xs font-semibold h-8 gap-1 mr-1"
                      title="Delete this product"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Delete</span>
                    </Button>
                  )}
                  <Button type="button" variant="outline" size="sm" onClick={() => setProductModal(null)} disabled={savingProduct}>
                    Cancel
                  </Button>
                  <Button type="submit" variant="primary" size="sm" disabled={savingProduct}>
                    {savingProduct ? 'Saving...' : productModal.isNew ? 'Create Product' : 'Save Changes'}
                  </Button>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="prod-name">Product Name *</Label>
                  <Input
                    id="prod-name"
                    value={productModal.name}
                    onChange={(e) =>
                      setProductModal({
                        ...productModal,
                        name: e.target.value,
                        slug: productModal.isNew ? slugify(e.target.value) : productModal.slug,
                      })
                    }
                    placeholder="e.g. EI House ESP32-S3 Pro"
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="prod-slug">URL Slug *</Label>
                  <Input
                    id="prod-slug"
                    value={productModal.slug}
                    onChange={(e) =>
                      setProductModal({ ...productModal, slug: slugify(e.target.value) })
                    }
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="prod-cat">Category *</Label>
                  <Input
                    id="prod-cat"
                    value={productModal.category}
                    onChange={(e) =>
                      setProductModal({ ...productModal, category: e.target.value })
                    }
                    placeholder="e.g. Development Boards"
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="prod-price">Direct Price (INR) *</Label>
                  <Input
                    id="prod-price"
                    value={productModal.price}
                    onChange={(e) =>
                      setProductModal({ ...productModal, price: e.target.value })
                    }
                    placeholder="e.g. ₹899"
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="prod-mrp">MRP (Strikethrough)</Label>
                  <Input
                    id="prod-mrp"
                    value={productModal.mrp}
                    onChange={(e) =>
                      setProductModal({ ...productModal, mrp: e.target.value })
                    }
                    placeholder="e.g. ₹1,299"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                <div className="space-y-1.5">
                  <Label htmlFor="prod-badge">Badge (Optional)</Label>
                  <Input
                    id="prod-badge"
                    value={productModal.badge}
                    onChange={(e) =>
                      setProductModal({ ...productModal, badge: e.target.value })
                    }
                    placeholder="e.g. Bestseller, New Launch, Verified"
                  />
                </div>
                <div className="flex items-center gap-3 pt-6">
                  <Switch
                    id="prod-instock"
                    checked={productModal.inStock}
                    onCheckedChange={(v) =>
                      setProductModal({ ...productModal, inStock: v })
                    }
                  />
                  <Label htmlFor="prod-instock" className="cursor-pointer font-semibold text-sm">
                    {productModal.inStock ? 'In Stock (Direct Order Enabled)' : 'Out of Stock (Suppliers Only)'}
                  </Label>
                </div>
              </div>

              {/* Multiple Images Upload & Gallery */}
              <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label className="text-xs font-bold uppercase tracking-wider text-slate-700">
                      Product Images (Cloudinary CDN)
                    </Label>
                    <p className="text-[11px] text-slate-500">
                      Upload single or multiple photos (1 to 5+ angles). The first image is the main Cover Photo.
                    </p>
                  </div>
                  <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-200 text-slate-700">
                    {(productModal.images || (productModal.imageUrl ? [productModal.imageUrl] : [])).length} Images
                  </span>
                </div>

                {/* Upload Controls */}
                <div className="flex flex-col sm:flex-row gap-2">
                  <div className="flex-1">
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={handleProductMultipleImagesUpload}
                      disabled={uploadingProdImage}
                      className="text-xs file:mr-2 file:py-1.5 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-[#172D4D] file:text-white hover:file:bg-[#0B1528] cursor-pointer w-full"
                    />
                  </div>
                  <div className="flex gap-1.5">
                    <Input
                      type="url"
                      placeholder="Or paste image URL..."
                      value={newImageUrlInput}
                      onChange={(e) => setNewImageUrlInput(e.target.value)}
                      className="h-8 text-xs min-w-[180px]"
                    />
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={handleAddProductImageUrl}
                      className="h-8 text-xs shrink-0"
                    >
                      <Plus className="h-3.5 w-3.5 mr-1" />
                      Add URL
                    </Button>
                  </div>
                </div>

                {uploadingProdImage && (
                  <p className="text-xs font-semibold text-blue-600 animate-pulse">
                    Uploading images to Cloudinary CDN, please wait...
                  </p>
                )}

                {/* Image Previews Grid */}
                {(() => {
                  const currentImages = Array.isArray(productModal.images) && productModal.images.length > 0
                    ? productModal.images
                    : (productModal.imageUrl ? [productModal.imageUrl] : []);

                  if (currentImages.length === 0) {
                    return (
                      <div className="h-20 rounded-lg border border-dashed border-slate-300 bg-white flex flex-col items-center justify-center text-slate-400 text-xs">
                        <ShoppingBag className="h-6 w-6 mb-1 text-slate-300" />
                        <span>No images added yet. Click &quot;Choose Files&quot; above to add 1 to 5 images.</span>
                      </div>
                    );
                  }

                  return (
                    <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-2.5 pt-1">
                      {currentImages.map((imgUrl, idx) => (
                        <div
                          key={`prod-img-${idx}`}
                          className={`group relative rounded-lg border overflow-hidden bg-white p-1 flex flex-col items-center justify-between ${
                            idx === 0 ? 'border-amber-400 ring-2 ring-amber-400/30' : 'border-slate-200'
                          }`}
                        >
                          <div className="relative h-20 w-full overflow-hidden rounded bg-slate-50 flex items-center justify-center">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={imgUrl} alt={`Product ${idx + 1}`} className="h-full w-full object-contain" />
                          </div>

                          <div className="w-full flex items-center justify-between gap-1 pt-1.5 px-0.5">
                            {idx === 0 ? (
                              <span className="text-[10px] font-bold text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200">
                                ★ Cover
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleSetCoverProductImage(idx)}
                                className="text-[10px] text-slate-500 hover:text-amber-700 hover:underline"
                              >
                                Make Cover
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleRemoveProductImage(idx)}
                              className="text-slate-400 hover:text-red-600 p-0.5 rounded"
                              title="Delete image"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  );
                })()}
              </div>

              {/* Key Features & Description */}
              <div className="space-y-1.5">
                <Label htmlFor="prod-features">Key Specifications (One bullet point per line)</Label>
                <Textarea
                  id="prod-features"
                  value={productModal.features}
                  onChange={(e) =>
                    setProductModal({ ...productModal, features: e.target.value })
                  }
                  placeholder="Dual Core 240MHz Xtensa LX7&#10;Built-in 0.96&quot; OLED Display&#10;USB-C Native Debug &amp; OTG"
                  rows={3}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="prod-desc">Product Description (Optional)</Label>
                <Textarea
                  id="prod-desc"
                  value={productModal.description}
                  onChange={(e) =>
                    setProductModal({ ...productModal, description: e.target.value })
                  }
                  placeholder="Full engineering description and pinout details..."
                  rows={2}
                />
              </div>

              {/* Related Blog Tutorial / Guide */}
              <div className="space-y-3 rounded-xl border border-sky-200 bg-sky-50/60 p-4">
                <div className="flex items-center justify-between">
                  <Label htmlFor="prod-blog-select" className="text-xs font-semibold text-sky-950 flex items-center gap-1.5">
                    <BookOpen className="h-4 w-4 text-sky-600" />
                    <span>Related Blog Tutorial / Student Guide (Optional)</span>
                  </Label>
                  <span className="text-[10px] bg-sky-100 text-sky-800 border border-sky-200 px-2 py-0.5 rounded font-semibold">
                    Tutorial Link
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 leading-relaxed">
                  Agar is component ya development board ka koi practical blog ya tutorial website par published hai, to use Author Name, Category ya Title se filter karke select karein. Store page par product card par &ldquo;Read Blog&rdquo; ka button show hoga.
                </p>

                {(() => {
                  const getPostAuthorLabel = (p: Post) => {
                    if (p.authorName && p.authorName.trim()) return p.authorName.trim();
                    if (p.authorUsername && p.authorUsername.trim()) return p.authorUsername.trim();
                    const foundUser = users.find((u) => u.uid === p.authorId);
                    if (foundUser?.displayName) return foundUser.displayName;
                    if (foundUser?.username) return foundUser.username;
                    return 'Editorial Team';
                  };

                  const getPostCategoryLabel = (p: Post) => {
                    if (p.categoryName && p.categoryName.trim()) return p.categoryName.trim();
                    const foundCat = categories.find(
                      (c) => c.id === p.categoryId || c.slug === p.categoryId || c.slug === p.categorySlug
                    );
                    if (foundCat?.name) return foundCat.name;
                    if (p.categoryId && p.categoryId.trim()) return p.categoryId.trim();
                    return 'General';
                  };

                  const uniqueBlogAuthors = Array.from(
                    new Set(publishedPosts.map((p) => getPostAuthorLabel(p)))
                  ).sort((a, b) => a.localeCompare(b));

                  const uniqueBlogCategories = Array.from(
                    new Set([
                      ...categories.map((c) => c.name),
                      ...publishedPosts.map((p) => getPostCategoryLabel(p)),
                    ].filter(Boolean))
                  ).sort((a, b) => a.localeCompare(b));

                  const filteredBlogs = publishedPosts.filter((p) => {
                    const authorLabel = getPostAuthorLabel(p);
                    const catLabel = getPostCategoryLabel(p);

                    if (blogAuthorFilter !== 'ALL' && authorLabel !== blogAuthorFilter) {
                      return false;
                    }
                    if (blogCategoryFilter !== 'ALL' && catLabel !== blogCategoryFilter) {
                      return false;
                    }
                    if (!blogSearchQuery.trim()) return true;

                    const q = blogSearchQuery.toLowerCase().trim();
                    const haystack = `${p.title} ${p.slug} ${authorLabel} ${p.authorUsername || ''} ${catLabel} ${(p.tags || []).join(' ')}`.toLowerCase();
                    return haystack.includes(q);
                  });

                  const hasActiveBlogFilters =
                    blogSearchQuery.trim().length > 0 ||
                    blogAuthorFilter !== 'ALL' ||
                    blogCategoryFilter !== 'ALL';

                  const selectedBlogPost = productModal.relatedBlogSlug
                    ? publishedPosts.find((p) => p.slug === productModal.relatedBlogSlug)
                    : null;

                  // Ensure currently selected blog stays in dropdown options even if filtered out
                  const selectOptions =
                    selectedBlogPost && !filteredBlogs.some((p) => p.slug === selectedBlogPost.slug)
                      ? [selectedBlogPost, ...filteredBlogs]
                      : filteredBlogs;

                  return (
                    <div className="space-y-2.5">
                      {/* Search & Filter Controls (Keyword, Author Name, Category) */}
                      <div className="rounded-lg border border-sky-200/80 bg-white p-2.5 space-y-2 shadow-2xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-semibold text-slate-700 flex items-center gap-1">
                            <Search className="h-3 w-3 text-sky-600" />
                            <span>Search &amp; Filter Blogs ({filteredBlogs.length} of {publishedPosts.length})</span>
                          </span>
                          {hasActiveBlogFilters && (
                            <button
                              type="button"
                              onClick={() => {
                                setBlogSearchQuery('');
                                setBlogAuthorFilter('ALL');
                                setBlogCategoryFilter('ALL');
                              }}
                              className="text-[10px] font-semibold text-sky-700 hover:text-sky-900 underline cursor-pointer"
                            >
                              Reset Filters
                            </button>
                          )}
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                          {/* Keyword Search */}
                          <div className="relative">
                            <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                            <input
                              type="text"
                              value={blogSearchQuery}
                              onChange={(e) => setBlogSearchQuery(e.target.value)}
                              placeholder="Search title, author, tag..."
                              aria-label="Search blog articles"
                              className="h-8 w-full rounded-md border border-slate-300 bg-slate-50/60 pl-8 pr-7 text-xs text-slate-800 placeholder:text-slate-400 focus:border-sky-500 focus:bg-white focus:outline-none focus:ring-1 focus:ring-sky-500"
                            />
                            {blogSearchQuery && (
                              <button
                                type="button"
                                onClick={() => setBlogSearchQuery('')}
                                aria-label="Clear blog search"
                                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                              >
                                <X className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>

                          {/* Filter by Author Name */}
                          <div className="relative">
                            <select
                              aria-label="Filter blogs by Author Name"
                              value={blogAuthorFilter}
                              onChange={(e) => setBlogAuthorFilter(e.target.value)}
                              className="h-8 w-full rounded-md border border-slate-300 bg-slate-50/60 px-2.5 text-xs text-slate-800 focus:border-sky-500 focus:bg-white focus:outline-none focus:ring-1 focus:ring-sky-500"
                            >
                              <option value="ALL">👤 All Authors ({uniqueBlogAuthors.length})</option>
                              {uniqueBlogAuthors.map((author) => {
                                const count = publishedPosts.filter((p) => getPostAuthorLabel(p) === author).length;
                                return (
                                  <option key={author} value={author}>
                                    {author} ({count})
                                  </option>
                                );
                              })}
                            </select>
                          </div>

                          {/* Filter by Category */}
                          <div className="relative">
                            <select
                              aria-label="Filter blogs by Category"
                              value={blogCategoryFilter}
                              onChange={(e) => setBlogCategoryFilter(e.target.value)}
                              className="h-8 w-full rounded-md border border-slate-300 bg-slate-50/60 px-2.5 text-xs text-slate-800 focus:border-sky-500 focus:bg-white focus:outline-none focus:ring-1 focus:ring-sky-500"
                            >
                              <option value="ALL">📁 All Categories ({uniqueBlogCategories.length})</option>
                              {uniqueBlogCategories.map((cat) => {
                                const count = publishedPosts.filter((p) => getPostCategoryLabel(p) === cat).length;
                                return (
                                  <option key={cat} value={cat}>
                                    {cat} ({count})
                                  </option>
                                );
                              })}
                            </select>
                          </div>
                        </div>
                      </div>

                      {/* Dropdown Selector */}
                      <div className="space-y-1">
                        <label htmlFor="prod-blog-select" className="text-[11px] font-medium text-slate-700">
                          Choose from Filtered Articles:
                        </label>
                        <select
                          id="prod-blog-select"
                          value={productModal.relatedBlogSlug || ''}
                          onChange={(e) => {
                            const selectedSlug = e.target.value;
                            const matched = publishedPosts.find((p) => p.slug === selectedSlug);
                            setProductModal({
                              ...productModal,
                              relatedBlogSlug: selectedSlug,
                              relatedBlogTitle: matched ? matched.title : '',
                            });
                          }}
                          className="w-full text-xs rounded-md border border-slate-300 bg-white px-2.5 py-2 text-slate-800 shadow-sm focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500"
                        >
                          <option value="">-- No explicit link / Auto-match keyword --</option>
                          {selectOptions.map((p) => (
                            <option key={p.id || p.slug} value={p.slug}>
                              {p.title} — by {getPostAuthorLabel(p)} [{getPostCategoryLabel(p)}]
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Interactive Visual Filtered Results List (shows Author, Category & Title clearly) */}
                      {filteredBlogs.length > 0 ? (
                        <div className="max-h-40 overflow-y-auto divide-y divide-slate-100 rounded-lg border border-slate-200 bg-white shadow-2xs">
                          {filteredBlogs.slice(0, 25).map((p) => {
                            const isSelected = productModal.relatedBlogSlug === p.slug;
                            const authorLabel = getPostAuthorLabel(p);
                            const catLabel = getPostCategoryLabel(p);
                            return (
                              <button
                                key={p.id || p.slug}
                                type="button"
                                onClick={() =>
                                  setProductModal({
                                    ...productModal,
                                    relatedBlogSlug: isSelected ? '' : p.slug,
                                    relatedBlogTitle: isSelected ? '' : p.title,
                                  })
                                }
                                className={`w-full text-left px-3 py-2 flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                                  isSelected
                                    ? 'bg-sky-50/90 border-l-2 border-l-sky-600'
                                    : 'hover:bg-slate-50'
                                }`}
                              >
                                <div className="min-w-0 space-y-0.5">
                                  <p className="text-xs font-semibold text-[#0B1528] truncate">
                                    {p.title}
                                  </p>
                                  <div className="flex flex-wrap items-center gap-2 text-[10px] text-slate-500">
                                    <span className="inline-flex items-center gap-1 font-medium text-slate-700 bg-slate-100 px-1.5 py-0.2 rounded">
                                      <User className="h-2.5 w-2.5 text-sky-600" />
                                      {authorLabel}
                                    </span>
                                    <span className="inline-flex items-center gap-1 font-medium text-amber-800 bg-amber-50 border border-amber-200/70 px-1.5 py-0.2 rounded">
                                      <FolderOpen className="h-2.5 w-2.5 text-amber-600" />
                                      {catLabel}
                                    </span>
                                    <span className="font-mono text-slate-400 truncate">/blog/{p.slug}</span>
                                  </div>
                                </div>
                                <span
                                  className={`shrink-0 text-[10px] font-semibold px-2 py-0.5 rounded border ${
                                    isSelected
                                      ? 'bg-emerald-600 text-white border-emerald-600'
                                      : 'bg-white text-slate-600 border-slate-200 hover:border-sky-400 hover:text-sky-700'
                                  }`}
                                >
                                  {isSelected ? '✓ Selected' : 'Select'}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="rounded-lg border border-dashed border-slate-300 bg-white p-3 text-center text-xs text-slate-500">
                          No published blogs match the current Author / Category / Search filter.
                        </div>
                      )}

                      {productModal.relatedBlogSlug && (
                        <div className="space-y-1.5 pt-1 rounded-lg border border-sky-200 bg-white p-2.5">
                          <div className="flex items-center justify-between">
                            <label className="text-[11px] font-semibold text-sky-900">
                              Display Title / Button Text on Store Card:
                            </label>
                            <button
                              type="button"
                              onClick={() =>
                                setProductModal({
                                  ...productModal,
                                  relatedBlogSlug: '',
                                  relatedBlogTitle: '',
                                })
                              }
                              className="text-[10px] font-semibold text-red-600 hover:underline cursor-pointer"
                            >
                              Unlink Blog
                            </button>
                          </div>
                          <Input
                            value={productModal.relatedBlogTitle || ''}
                            onChange={(e) =>
                              setProductModal({ ...productModal, relatedBlogTitle: e.target.value })
                            }
                            placeholder="e.g. Getting Started with ESP32-S3 & Pinout Guide"
                            className="text-xs bg-white"
                          />
                          <p className="text-[10px] text-slate-500">
                            Destination URL: <code className="font-mono text-sky-700">/blog/{productModal.relatedBlogSlug}</code>
                          </p>
                        </div>
                      )}
                    </div>
                  );
                })()}
              </div>

              {/* Fulfillment Note */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3.5 space-y-1">
                <p className="text-xs font-semibold text-slate-800 flex items-center gap-1.5">
                  <ShoppingBag className="h-4 w-4 text-[#172D4D]" />
                  <span>EI House Direct Store Item</span>
                </p>
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  Yeh product EI House direct fulfill karta hai. Customer website ke Order Form aur WhatsApp se direct order karenge. Isme kisi external supplier link ki zaroorat nahi hai.
                </p>
              </div>

              <DialogFooter className="gap-2 sm:gap-0">
                <Button type="button" variant="outline" onClick={() => setProductModal(null)} disabled={savingProduct}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" disabled={savingProduct}>
                  {savingProduct ? 'Saving Product...' : productModal.isNew ? 'Create Product' : 'Save Changes'}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Product Confirmation Dialog */}
      <Dialog open={Boolean(deleteProductTarget)} onOpenChange={(o) => !o && setDeleteProductTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="text-red-600 flex items-center gap-2">
              <Trash2 className="h-5 w-5" /> Delete Product Permanently
            </DialogTitle>
            <DialogDescription>
              Are you sure you want to delete &ldquo;{deleteProductTarget?.name}&rdquo;?
              This will remove the product and its supplier links from the store catalog.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleConfirmDeleteProduct} className="space-y-4">
            <DialogFooter className="gap-2 sm:gap-0">
              <Button
                type="button"
                variant="outline"
                onClick={() => setDeleteProductTarget(null)}
                disabled={deletingProduct}
              >
                Cancel
              </Button>
              <Button type="submit" variant="destructive" disabled={deletingProduct}>
                {deletingProduct ? 'Deleting...' : 'Delete Product'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Inquiry Reply Dialog */}
      <Dialog open={Boolean(replyInquiryTarget)} onOpenChange={(o) => !o && setReplyInquiryTarget(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-[#0B1528]">
              <Send className="h-5 w-5 text-primary" />
              Reply to Customer Inquiry
            </DialogTitle>
            <DialogDescription>
              Sending official email response to <strong>{replyInquiryTarget?.name}</strong> ({replyInquiryTarget?.email}).
            </DialogDescription>
          </DialogHeader>

          {replyInquiryTarget && (
            <form onSubmit={handleSendInquiryReply} className="space-y-4">
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-2">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span className="font-semibold text-slate-700">Subject: {replyInquiryTarget.subject}</span>
                  <span>{replyInquiryTarget.createdAt ? format(new Date(replyInquiryTarget.createdAt), 'MMM d, yyyy') : ''}</span>
                </div>
                <div className="text-xs text-slate-700 bg-white p-2.5 rounded border border-slate-200/80 max-h-32 overflow-y-auto whitespace-pre-wrap">
                  {replyInquiryTarget.message}
                </div>
              </div>

              {replyInquiryTarget.replyMessage && (
                <div className="rounded-md border border-amber-200 bg-amber-50 p-2.5 text-xs text-amber-800">
                  <strong>Previous reply:</strong> {replyInquiryTarget.replyMessage}
                </div>
              )}

              <div className="space-y-1.5">
                <Label htmlFor="replySubjectInput" className="text-xs font-semibold text-slate-700">
                  Reply Subject *
                </Label>
                <Input
                  id="replySubjectInput"
                  value={replySubject}
                  onChange={(e) => setReplySubject(e.target.value)}
                  placeholder={normalizeReplySubject(replyInquiryTarget.subject)}
                  className="text-sm"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="replyText" className="text-xs font-semibold text-slate-700">
                    Your Response Message *
                  </Label>
                  <span className="text-[11px] text-slate-400">Will be emailed from official site address</span>
                </div>

                {/* Quick Templates */}
                <div className="flex flex-wrap gap-1.5 pb-1">
                  <button
                    type="button"
                    onClick={() =>
                      setReplyMessageText(
                        `Hello ${replyInquiryTarget.name},\n\nThank you for reaching out to EI HOUSE INDIA. We have received your query and would be glad to assist you. Our engineering team is currently looking into your request and will follow up shortly.`
                      )
                    }
                    className="text-[11px] bg-slate-100 hover:bg-slate-200 text-slate-700 px-2 py-0.5 rounded border border-slate-200 transition"
                  >
                    + Gratitude &amp; Follow-up
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setReplyMessageText(
                        `Hello ${replyInquiryTarget.name},\n\nThank you for your order inquiry! This item is currently available for dispatch. Please share your delivery address and contact number so we can calculate shipping and share payment details.`
                      )
                    }
                    className="text-[11px] bg-slate-100 hover:bg-slate-200 text-slate-700 px-2 py-0.5 rounded border border-slate-200 transition"
                  >
                    + Product Order Confirmation
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setReplyMessageText(
                        `Hello ${replyInquiryTarget.name},\n\nThank you for reaching out. We also provide direct purchase links to verified suppliers directly on our store page. Feel free to connect directly on our WhatsApp (+91 7080768737) for custom component requests.`
                      )
                    }
                    className="text-[11px] bg-slate-100 hover:bg-slate-200 text-slate-700 px-2 py-0.5 rounded border border-slate-200 transition"
                  >
                    + Verified Supplier Guidance
                  </button>
                  {customMailTemplates.map((tmpl) => (
                    <button
                      key={tmpl.id}
                      type="button"
                      onClick={() => setReplyMessageText(tmpl.bodyText)}
                      className="text-[11px] bg-blue-50 hover:bg-blue-100 text-blue-700 px-2 py-0.5 rounded border border-blue-200 transition"
                    >
                      + {tmpl.title}
                    </button>
                  ))}
                </div>

                <Textarea
                  id="replyText"
                  rows={6}
                  value={replyMessageText}
                  onChange={(e) => setReplyMessageText(e.target.value)}
                  placeholder="Type your official reply to the customer..."
                  className="font-sans text-sm"
                  required
                />
              </div>

              <DialogFooter className="gap-2 sm:gap-0">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setReplyInquiryTarget(null)}
                  disabled={sendingReply}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  disabled={sendingReply || !replyMessageText.trim()}
                >
                  <Send className="h-4 w-4 mr-1.5" />
                  {sendingReply ? 'Dispatching Email...' : 'Send Reply via Email'}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Inquiry Confirmation Dialog */}
      <Dialog open={Boolean(deleteInquiryTarget)} onOpenChange={(o) => !o && setDeleteInquiryTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="text-red-600 flex items-center gap-2">
              <Trash2 className="h-5 w-5" /> Delete Customer Inquiry
            </DialogTitle>
            <DialogDescription>
              Are you sure you want to permanently delete the inquiry from &ldquo;{deleteInquiryTarget?.name}&rdquo; ({deleteInquiryTarget?.email})?
              This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleConfirmDeleteInquiry} className="space-y-4">
            <DialogFooter className="gap-2 sm:gap-0">
              <Button
                type="button"
                variant="outline"
                onClick={() => setDeleteInquiryTarget(null)}
                disabled={deletingInquiry}
              >
                Cancel
              </Button>
              <Button type="submit" variant="destructive" disabled={deletingInquiry}>
                {deletingInquiry ? 'Deleting...' : 'Delete Inquiry'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete User Feedback Confirmation Dialog */}
      <Dialog open={Boolean(deleteFeedbackTarget)} onOpenChange={(o) => !o && setDeleteFeedbackTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="text-red-600 flex items-center gap-2">
              <Trash2 className="h-5 w-5" /> Delete User Feedback
            </DialogTitle>
            <DialogDescription>
              Are you sure you want to permanently delete this feedback entry from &ldquo;{deleteFeedbackTarget?.userName || deleteFeedbackTarget?.userEmail || 'Anonymous User'}&rdquo;?
              This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleConfirmDeleteFeedback} className="space-y-4">
            <DialogFooter className="gap-2 sm:gap-0">
              <Button
                type="button"
                variant="outline"
                onClick={() => setDeleteFeedbackTarget(null)}
                disabled={deletingFeedback}
              >
                Cancel
              </Button>
              <Button type="submit" variant="destructive" disabled={deletingFeedback}>
                {deletingFeedback ? 'Deleting...' : 'Delete Feedback'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Supplier Add/Edit Dialog */}
      <Dialog open={Boolean(supplierModal)} onOpenChange={(o) => !o && setSupplierModal(null)}>
        <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto p-0 gap-0">
          {supplierModal && (
            <form onSubmit={handleSupplierSubmit}>
              {/* Sticky Top Action Bar */}
              <div className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white/95 backdrop-blur-sm px-6 py-4">
                <DialogHeader className="space-y-0.5 text-left">
                  <DialogTitle className="flex items-center gap-2 text-base font-bold text-[#0B1528]">
                    <ShoppingBag className="h-5 w-5 text-primary" />
                    <span>{supplierModal?.isNew ? 'Add Verified Component Supplier' : `Edit: ${supplierModal.name}`}</span>
                  </DialogTitle>
                  <DialogDescription className="text-xs text-slate-500">
                    Trusted suppliers directory for the Store page.
                  </DialogDescription>
                </DialogHeader>

                <div className="flex items-center gap-2">
                  {!supplierModal.isNew && supplierModal.id && (
                    <Button
                      type="button"
                      variant="destructive"
                      size="sm"
                      onClick={() => {
                        const targetSup =
                          suppliersList.find((s) => s.id === supplierModal.id) ||
                          ({
                            id: supplierModal.id,
                            name: supplierModal.name,
                          } as TrustedSupplier);
                        setSupplierModal(null);
                        setDeleteSupplierTarget(targetSup);
                      }}
                      disabled={savingSupplier}
                      className="text-xs font-semibold h-8 gap-1 mr-1"
                      title="Delete this supplier"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Delete</span>
                    </Button>
                  )}
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setSupplierModal(null)}
                    disabled={savingSupplier}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" variant="primary" size="sm" disabled={savingSupplier}>
                    {savingSupplier
                      ? 'Saving...'
                      : supplierModal.isNew
                      ? 'Add Supplier'
                      : 'Save Changes'}
                  </Button>
                </div>
              </div>

              <div className="p-6 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <Label htmlFor="supName">Supplier Name *</Label>
                    <Input
                      id="supName"
                      value={supplierModal.name}
                      onChange={(e) => setSupplierModal({ ...supplierModal, name: e.target.value })}
                      placeholder="e.g. Robu.in, Quartz, DigiKey"
                      required
                    />
                  </div>

                  <div className="space-y-1">
                    <Label htmlFor="supUrl">Website URL *</Label>
                    <Input
                      id="supUrl"
                      type="url"
                      value={supplierModal.url}
                      onChange={(e) => setSupplierModal({ ...supplierModal, url: e.target.value })}
                      placeholder="https://robu.in"
                      required
                    />
                  </div>
                </div>

                {/* Logo Upload & URL */}
                <div className="space-y-1.5 p-3 rounded-lg border border-slate-200 bg-slate-50">
                  <Label className="text-xs font-semibold text-slate-700">Supplier Logo</Label>
                  <div className="flex items-center gap-3">
                    {supplierModal.logoUrl ? (
                      <div className="h-10 w-24 relative rounded bg-white p-1 border border-slate-200 flex items-center justify-center shrink-0">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={supplierModal.logoUrl}
                          alt="Logo Preview"
                          className="max-h-full max-w-full object-contain"
                        />
                      </div>
                    ) : (
                      <div className="h-10 w-24 rounded bg-slate-200 text-slate-400 text-xs flex items-center justify-center shrink-0">
                        No Logo
                      </div>
                    )}

                    <div className="flex-1 space-y-1">
                      <Input
                        type="file"
                        accept="image/*"
                        onChange={handleSupplierLogoUpload}
                        disabled={uploadingSupplierLogo}
                        className="text-xs"
                      />
                      <Input
                        value={supplierModal.logoUrl}
                        onChange={(e) => setSupplierModal({ ...supplierModal, logoUrl: e.target.value })}
                        placeholder="Or paste Direct Image URL"
                        className="text-xs"
                      />
                    </div>
                  </div>
                  {uploadingSupplierLogo && (
                    <p className="text-[11px] text-blue-600">Uploading logo to Cloudinary...</p>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <Label htmlFor="supCategory">Specialty / Category</Label>
                    <Input
                      id="supCategory"
                      value={supplierModal.category}
                      onChange={(e) => setSupplierModal({ ...supplierModal, category: e.target.value })}
                      placeholder="e.g. Sensors & Discrete ICs, Robotics"
                    />
                  </div>

                  <div className="space-y-1">
                    <Label htmlFor="supBadge">Trust Badge</Label>
                    <Input
                      id="supBadge"
                      value={supplierModal.badge}
                      onChange={(e) => setSupplierModal({ ...supplierModal, badge: e.target.value })}
                      placeholder="e.g. Fast Shipping in India, Prime Delivery"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <Label htmlFor="supDesc">Brief Description / What they sell</Label>
                  <Textarea
                    id="supDesc"
                    rows={2}
                    value={supplierModal.description}
                    onChange={(e) => setSupplierModal({ ...supplierModal, description: e.target.value })}
                    placeholder="e.g. Best store for Arduino, Raspberry Pi, sensors, and LiPo batteries with pan-India dispatch."
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <Label htmlFor="supOrder">Display Order</Label>
                    <Input
                      id="supOrder"
                      type="number"
                      value={supplierModal.order}
                      onChange={(e) => setSupplierModal({ ...supplierModal, order: Number(e.target.value) })}
                      min={1}
                    />
                  </div>
                </div>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Supplier Confirmation Dialog */}
      <Dialog open={Boolean(deleteSupplierTarget)} onOpenChange={(o) => !o && setDeleteSupplierTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="text-red-600 flex items-center gap-2">
              <Trash2 className="h-5 w-5" /> Delete Supplier from Directory
            </DialogTitle>
            <DialogDescription>
              Are you sure you want to remove &ldquo;{deleteSupplierTarget?.name}&rdquo; from the verified suppliers list?
              Visitors will no longer see this partner link on the store page.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleConfirmDeleteSupplier} className="space-y-4">
            <DialogFooter className="gap-2 sm:gap-0">
              <Button
                type="button"
                variant="outline"
                onClick={() => setDeleteSupplierTarget(null)}
                disabled={deletingSupplier}
              >
                Cancel
              </Button>
              <Button type="submit" variant="destructive" disabled={deletingSupplier}>
                {deletingSupplier ? 'Removing...' : 'Delete Supplier'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Unified Tool Add/Edit Modal with Dual Media Upload */}
      {toolModal && (
        <ToolAdminModal
          tool={toolModal}
          isNew={Boolean(toolModal?.isNew)}
          open={Boolean(toolModal)}
          onOpenChange={(o) => !o && setToolModal(null)}
          onSaved={() => void loadAllAdminData(false)}
          defaultOrder={toolsList.length + 1}
        />
      )}

      {/* Delete Tool Confirmation Dialog */}
      <Dialog open={Boolean(deleteToolTarget)} onOpenChange={(o) => !o && setDeleteToolTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="text-red-600 flex items-center gap-2">
              <Trash2 className="h-5 w-5" /> Delete Engineering Tool
            </DialogTitle>
            <DialogDescription>
              Are you sure you want to delete &ldquo;{deleteToolTarget?.name}&rdquo; from the tools suite?
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleConfirmDeleteTool} className="space-y-4">
            <DialogFooter className="gap-2 sm:gap-0">
              <Button type="button" variant="outline" onClick={() => setDeleteToolTarget(null)} disabled={deletingTool}>
                Cancel
              </Button>
              <Button type="submit" variant="destructive" disabled={deletingTool}>
                {deletingTool ? 'Deleting...' : 'Delete Tool'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Unified Library Add/Edit Modal with Separate Cover, Icon & PDF Upload */}
      {libraryModal && (
        <LibraryAdminModal
          item={libraryModal}
          isNew={Boolean(libraryModal?.isNew)}
          open={Boolean(libraryModal)}
          onOpenChange={(o) => !o && setLibraryModal(null)}
          onSaved={() => void loadAllAdminData(false)}
          defaultOrder={libraryList.length + 1}
        />
      )}

      {/* Datasheet Add/Edit Modal */}
      {datasheetModal && (
        <DatasheetAdminModal
          item={datasheetModal}
          isNew={Boolean(datasheetModal?.isNew)}
          open={Boolean(datasheetModal)}
          onOpenChange={(o) => !o && setDatasheetModal(null)}
          onSaved={() => void loadAllAdminData(false)}
        />
      )}

      {/* Delete Library Confirmation Dialog */}
      <Dialog open={Boolean(deleteLibraryTarget)} onOpenChange={(o) => !o && setDeleteLibraryTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="text-red-600 flex items-center gap-2">
              <Trash2 className="h-5 w-5" /> Delete Library Resource
            </DialogTitle>
            <DialogDescription>
              Are you sure you want to remove &ldquo;{deleteLibraryTarget?.title}&rdquo; from the engineering library?
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleConfirmDeleteLibrary} className="space-y-4">
            <DialogFooter className="gap-2 sm:gap-0">
              <Button type="button" variant="outline" onClick={() => setDeleteLibraryTarget(null)} disabled={deletingLibrary}>
                Cancel
              </Button>
              <Button type="submit" variant="destructive" disabled={deletingLibrary}>
                {deletingLibrary ? 'Deleting...' : 'Delete Resource'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Ctrl+K Quick-Jump Command Palette */}
      <Dialog open={commandPaletteOpen} onOpenChange={setCommandPaletteOpen}>
        <DialogContent className="max-w-lg p-0 gap-0 overflow-hidden rounded-2xl border border-slate-200 shadow-2xl">
          <DialogHeader className="sr-only">
            <DialogTitle>Admin Quick Jump Command Palette</DialogTitle>
            <DialogDescription>
              Search and jump instantly to any admin section or action.
            </DialogDescription>
          </DialogHeader>
          <div className="flex items-center gap-2.5 px-4 py-3 border-b border-slate-100 bg-white">
            <Search className="h-4 w-4 text-slate-400 shrink-0" />
            <input
              autoFocus
              type="text"
              value={commandQuery}
              onChange={(e) => {
                setCommandQuery(e.target.value);
                setCommandSelectedIdx(0);
              }}
              onKeyDown={(e) => {
                if (e.key === 'ArrowDown') {
                  e.preventDefault();
                  setCommandSelectedIdx((prev) =>
                    commandActions.length > 0 ? (prev + 1) % commandActions.length : 0
                  );
                } else if (e.key === 'ArrowUp') {
                  e.preventDefault();
                  setCommandSelectedIdx((prev) =>
                    commandActions.length > 0
                      ? (prev - 1 + commandActions.length) % commandActions.length
                      : 0
                  );
                } else if (e.key === 'Enter') {
                  e.preventDefault();
                  const selected = commandActions[commandSelectedIdx];
                  if (selected) {
                    setCommandPaletteOpen(false);
                    selected.run();
                  }
                }
              }}
              placeholder="Jump to tab, Mail Suite, Credentials, or Write Article…"
              className="flex-1 text-sm text-slate-900 placeholder-slate-400 outline-none bg-transparent"
            />
            <kbd className="px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200 font-mono text-[10px] text-slate-500">
              ESC
            </kbd>
          </div>
          <div className="max-h-80 overflow-y-auto p-2 space-y-1 bg-slate-50/50">
            {commandActions.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-500">
                No matching admin commands or tabs.
              </p>
            ) : (
              commandActions.map((item, idx) => {
                const Icon = item.icon;
                const active = idx === commandSelectedIdx;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onMouseEnter={() => setCommandSelectedIdx(idx)}
                    onClick={() => {
                      setCommandPaletteOpen(false);
                      item.run();
                    }}
                    className={`w-full flex items-center justify-between gap-3 px-3 py-2 rounded-lg text-left transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#0B1528] text-white'
                        : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-blue-400' : 'text-slate-400'}`} />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold truncate">{item.label}</p>
                        <p className={`text-[10px] truncate ${active ? 'text-slate-300' : 'text-slate-400'}`}>
                          {item.group}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className={`font-mono text-[10px] ${active ? 'text-slate-300' : 'text-slate-400'}`}>
                        {item.hint}
                      </span>
                      {active && <CornerDownLeft className="h-3.5 w-3.5 text-blue-300" />}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
