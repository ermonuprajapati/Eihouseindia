import {
  collection,
  doc,
  getDocs,
  query,
  orderBy,
  serverTimestamp,
  writeBatch,
  type Timestamp,
} from 'firebase/firestore';
import { db } from '@/config/firebase';
import { handleFirestoreError, OperationType } from '@/lib/firestore-errors';
import { getAuthenticatedJsonHeaders } from '@/lib/client-auth';
import { normalizeImageUrl } from '@/lib/image-utils';
import { DEFAULT_HARDWARE_PRODUCTS } from '@/modules/products/default-products';
import type { Product, UserProfile, UserRole } from '@/types';

export { DEFAULT_HARDWARE_PRODUCTS };

export interface SupplierPreset {
  name: string;
  logoUrl: string;
  defaultBadge?: string;
}

export const POPULAR_SUPPLIER_PRESETS: SupplierPreset[] = [
  {
    name: 'Robu.in',
    logoUrl: 'https://images.seeklogo.com/logo-png/43/1/robu-in-logo-png_seeklogo-434057.png',
    defaultBadge: 'Fast Shipping in India',
  },
  {
    name: 'Amazon India',
    logoUrl: 'https://upload.wikimedia.org/wikipedia/commons/4/4a/Amazon_icon.svg',
    defaultBadge: 'Prime Delivery',
  },
  {
    name: 'Quartz Components',
    logoUrl: 'https://quartzcomponents.com/cdn/shop/files/Quartz_Logo_New-01_180x.png',
    defaultBadge: 'Verified Sensors',
  },
  {
    name: 'Robocraze',
    logoUrl: 'https://robocraze.com/cdn/shop/files/robocraze_logo_new_small.png?v=1614338944',
    defaultBadge: 'Official Raspberry Pi Reseller',
  },
  {
    name: 'Probots',
    logoUrl: '',
    defaultBadge: 'Microcontrollers & Sensors',
  },
  {
    name: 'Thingbits',
    logoUrl: '',
    defaultBadge: 'Maker Electronics & 3D Printing',
  },
  {
    name: 'Robodium',
    logoUrl: '',
    defaultBadge: 'Robotics Parts & Prototyping',
  },
  {
    name: 'element14 India',
    logoUrl: '',
    defaultBadge: 'Authorized Global Distributor',
  },
  {
    name: 'Mouser Electronics',
    logoUrl: 'https://upload.wikimedia.org/wikipedia/commons/4/48/Mouser_Electronics_logo.svg',
    defaultBadge: 'Global Stock',
  },
  {
    name: 'DigiKey',
    logoUrl: 'https://upload.wikimedia.org/wikipedia/commons/2/2f/Digi-Key_logo.svg',
    defaultBadge: 'Authorized Distributor',
  },
  {
    name: 'ElectronicsComp',
    logoUrl: 'https://www.electronicscomp.com/image/catalog/logo.png',
    defaultBadge: 'Budget Friendly',
  },
  {
    name: 'Bambu Lab',
    logoUrl: '',
    defaultBadge: 'High-Speed 3D Printers',
  },
  {
    name: 'Creality',
    logoUrl: '',
    defaultBadge: '3D Printing Solutions',
  },
  {
    name: 'JLCPCB',
    logoUrl: 'https://jlcpcb.com/favicon.ico',
    defaultBadge: 'PCB & Stencil',
  },
];

function serializeTimestamp(ts: unknown): string {
  if (!ts) return new Date().toISOString();
  if (typeof ts === 'object' && 'toDate' in ts && typeof (ts as Timestamp).toDate === 'function') {
    return (ts as Timestamp).toDate().toISOString();
  }
  return String(ts);
}

/**
 * Fetch all products from Firestore, falling back to curated defaults if collection is empty
 */
export async function fetchProducts(): Promise<Product[]> {
  try {
    const q = query(collection(db, 'products'), orderBy('createdAt', 'desc'));
    const snap = await getDocs(q);

    if (snap.empty) {
      return DEFAULT_HARDWARE_PRODUCTS;
    }

    return snap.docs.map((docSnap) => {
      const data = docSnap.data();
      const rawImagesList = Array.isArray(data.images) && data.images.length > 0
        ? data.images.map(String).filter((img: string) => img.trim().length > 0)
        : (data.imageUrl ? [String(data.imageUrl)] : []);

      const imagesList = rawImagesList
        .map((url) => normalizeImageUrl(url))
        .filter((url) => url.length > 0);

      const primaryImg = imagesList[0] || (data.imageUrl ? normalizeImageUrl(String(data.imageUrl)) : undefined);

      return {
        id: docSnap.id,
        name: String(data.name || ''),
        slug: String(data.slug || docSnap.id),
        category: String(data.category || 'General Hardware'),
        badge: data.badge ? String(data.badge) : undefined,
        price: String(data.price || '₹0'),
        mrp: data.mrp ? String(data.mrp) : undefined,
        imageUrl: primaryImg || undefined,
        images: imagesList,
        inStock: data.inStock !== false,
        features: Array.isArray(data.features) ? data.features.map(String) : [],
        description: data.description ? String(data.description) : undefined,
        suppliers: Array.isArray(data.suppliers)
          ? data.suppliers.map((s: Record<string, unknown>) => ({
              id: String(s.id || Math.random().toString(36).slice(2, 8)),
              name: String(s.name || ''),
              logoUrl: s.logoUrl ? String(s.logoUrl) : undefined,
              url: String(s.url || '#'),
              price: s.price ? String(s.price) : undefined,
              badge: s.badge ? String(s.badge) : undefined,
            }))
          : [],
        featured: Boolean(data.featured),
        relatedBlogSlug: data.relatedBlogSlug ? String(data.relatedBlogSlug) : undefined,
        relatedBlogTitle: data.relatedBlogTitle ? String(data.relatedBlogTitle) : undefined,
        createdAt: serializeTimestamp(data.createdAt),
        updatedAt: serializeTimestamp(data.updatedAt),
      };
    });
  } catch (error) {
    console.warn('Failed to fetch products from Firestore, using default catalog:', error);
    return DEFAULT_HARDWARE_PRODUCTS;
  }
}

/**
 * Save or update a product from the Admin Console
 */
export async function saveProductAdmin(
  productData: Omit<Product, 'createdAt' | 'updatedAt' | 'id'> & { id?: string },
  actor: UserProfile,
  actorRole: UserRole
): Promise<Product> {
  if (actorRole !== 'ADMIN' && actorRole !== 'EDITOR') {
    throw new Error('Unauthorized: Admin or Editor role required.');
  }

  const productId =
    productData.id && productData.id.trim().length > 0
      ? productData.id
      : `prod_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

  const batch = writeBatch(db);
  const prodRef = doc(db, 'products', productId);
  const logId = `log_${Date.now()}_prod`;

  const rawImages = Array.isArray(productData.images) && productData.images.length > 0
    ? productData.images.map((img) => normalizeImageUrl(img)).filter((img) => img.length > 0)
    : (productData.imageUrl && productData.imageUrl.trim().length > 0 ? [normalizeImageUrl(productData.imageUrl)] : []);

  const primaryImage = rawImages[0] || (productData.imageUrl ? normalizeImageUrl(productData.imageUrl) : null);

  const payload = {
    id: productId,
    name: productData.name.trim(),
    slug: productData.slug.trim(),
    category: productData.category.trim(),
    badge: productData.badge?.trim() || null,
    price: productData.price.trim(),
    mrp: productData.mrp?.trim() || null,
    imageUrl: primaryImage,
    images: rawImages,
    inStock: Boolean(productData.inStock),
    features: productData.features.filter((f) => f.trim().length > 0),
    description: productData.description?.trim() || null,
    relatedBlogSlug: productData.relatedBlogSlug?.trim() || null,
    relatedBlogTitle: productData.relatedBlogTitle?.trim() || null,
    suppliers: productData.suppliers.map((s) => ({
      id: s.id || `sup_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: s.name.trim(),
      logoUrl: s.logoUrl?.trim() || null,
      url: s.url.trim(),
      price: s.price?.trim() || null,
      badge: s.badge?.trim() || null,
    })),
    updatedAt: serverTimestamp(),
  };

  batch.set(
    prodRef,
    {
      ...payload,
      createdAt: serverTimestamp(),
    },
    { merge: true }
  );

  batch.set(doc(db, 'moderationLogs', logId), {
    id: logId,
    actorId: actor.uid,
    actorEmail: actor.email,
    actorRole,
    action: 'MANAGE_PRODUCT',
    targetType: 'PRODUCT',
    targetId: productId,
    reason: `Saved product "${productData.name}"`,
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();

    // Trigger on-demand cache revalidation
    const authHeaders = await getAuthenticatedJsonHeaders();
    fetch('/api/revalidate', {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ path: '/products' }),
    }).catch(() => undefined);

    return {
      ...payload,
      badge: payload.badge || undefined,
      mrp: payload.mrp || undefined,
      imageUrl: payload.imageUrl || undefined,
      images: payload.images,
      description: payload.description || undefined,
      relatedBlogSlug: payload.relatedBlogSlug || undefined,
      relatedBlogTitle: payload.relatedBlogTitle || undefined,
      suppliers: payload.suppliers.map((s) => ({
        ...s,
        logoUrl: s.logoUrl || undefined,
        price: s.price || undefined,
        badge: s.badge || undefined,
      })),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `products/${productId}`);
    throw error;
  }
}

/**
 * Toggle In-Stock / Out-of-Stock directly from Admin Table
 */
export async function toggleProductStockAdmin(
  productId: string,
  inStock: boolean,
  actor: UserProfile,
  actorRole: UserRole
): Promise<void> {
  if (actorRole !== 'ADMIN' && actorRole !== 'EDITOR') {
    throw new Error('Unauthorized: Admin or Editor role required.');
  }

  const batch = writeBatch(db);
  const prodRef = doc(db, 'products', productId);
  const logId = `log_${Date.now()}_stock`;

  batch.update(prodRef, {
    inStock,
    updatedAt: serverTimestamp(),
  });

  batch.set(doc(db, 'moderationLogs', logId), {
    id: logId,
    actorId: actor.uid,
    actorEmail: actor.email,
    actorRole,
    action: 'MANAGE_PRODUCT',
    targetType: 'PRODUCT',
    targetId: productId,
    reason: inStock ? 'Marked product In Stock' : 'Marked product Out of Stock',
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `products/${productId}`);
  }
}

/**
 * Delete a product permanently from Admin Console
 */
export async function deleteProductAdmin(
  productId: string,
  productName: string,
  actor: UserProfile,
  actorRole: UserRole
): Promise<void> {
  if (actorRole !== 'ADMIN' && actorRole !== 'EDITOR') {
    throw new Error('Unauthorized: Admin or Editor role required.');
  }

  const batch = writeBatch(db);
  const prodRef = doc(db, 'products', productId);
  const logId = `log_${Date.now()}_delprod`;

  batch.delete(prodRef);

  batch.set(doc(db, 'moderationLogs', logId), {
    id: logId,
    actorId: actor.uid,
    actorEmail: actor.email,
    actorRole,
    action: 'MANAGE_PRODUCT',
    targetType: 'PRODUCT',
    targetId: productId,
    reason: `Deleted product "${productName}"`,
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();

    // Trigger on-demand cache revalidation
    const authHeaders = await getAuthenticatedJsonHeaders();
    fetch('/api/revalidate', {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ path: '/products' }),
    }).catch(() => undefined);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `products/${productId}`);
  }
}
