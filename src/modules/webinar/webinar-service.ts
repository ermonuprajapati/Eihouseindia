import { doc, getDoc, serverTimestamp, setDoc, type Timestamp } from 'firebase/firestore';
import { db } from '@/config/firebase';
import {
  DEFAULT_WEBINAR_CONFIG,
  normalizeWebinarConfig,
  type WebinarConfig,
} from '@/modules/webinar/webinar-config';

export const WEBINAR_COLLECTION = 'settings';
export const WEBINAR_DOC_ID = 'webinar';

function toIsoOptional(value: unknown): string | undefined {
  if (!value) return undefined;
  if (typeof value === 'string') return value;
  if (typeof (value as { toDate?: () => Date }).toDate === 'function') {
    return (value as Timestamp).toDate().toISOString();
  }
  return undefined;
}

export function mapWebinarSnapshot(data: Record<string, unknown> | undefined): WebinarConfig {
  if (!data) {
    return { ...DEFAULT_WEBINAR_CONFIG };
  }
  return normalizeWebinarConfig({
    isActive: data.isActive,
    formUrl: data.formUrl,
    title: data.title,
    dateBadge: data.dateBadge,
    description: data.description,
    updatedAt: toIsoOptional(data.updatedAt),
  });
}

/**
 * Client-side Firestore read for admin console hydration & fallback.
 */
export async function getWebinarConfigClient(): Promise<WebinarConfig> {
  try {
    const snap = await getDoc(doc(db, WEBINAR_COLLECTION, WEBINAR_DOC_ID));
    if (!snap.exists()) {
      return { ...DEFAULT_WEBINAR_CONFIG };
    }
    return mapWebinarSnapshot(snap.data() as Record<string, unknown>);
  } catch {
    return { ...DEFAULT_WEBINAR_CONFIG };
  }
}

/**
 * Client-side Firestore fallback write (strictly protected by firestore.rules `allow write: if isAdmin()`).
 */
export async function saveWebinarConfigClient(config: WebinarConfig): Promise<WebinarConfig> {
  const normalized = normalizeWebinarConfig(config);
  await setDoc(doc(db, WEBINAR_COLLECTION, WEBINAR_DOC_ID), {
    isActive: normalized.isActive,
    formUrl: normalized.formUrl,
    title: normalized.title,
    dateBadge: normalized.dateBadge,
    description: normalized.description,
    updatedAt: serverTimestamp(),
  });
  return {
    ...normalized,
    updatedAt: new Date().toISOString(),
  };
}
