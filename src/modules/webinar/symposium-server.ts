import { collection, getDocs } from 'firebase/firestore';
import { db } from '@/config/firebase';
import { getAdminDb } from '@/config/firebase-admin';
import {
  DEFAULT_SYMPOSIUM_EVENTS,
  WEBINARS_COLLECTION,
  normalizeWebinarEvent,
  sanitizeEventUrl,
} from '@/modules/webinar/symposium-catalog';
import { getPublicWebinarConfig } from '@/modules/webinar/webinar-server';
import type { WebinarEvent } from '@/types';

/**
 * Loads all engineering symposium events from Firestore (`webinars`),
 * merging seamlessly with the curated fallback catalog and preserving
 * any active legacy `settings/webinar` Google Form registration link.
 */
export async function getPublicSymposiumEvents(): Promise<{
  events: WebinarEvent[];
  flagship: WebinarEvent;
}> {
  const mergedMap = new Map<string, WebinarEvent>(
    DEFAULT_SYMPOSIUM_EVENTS.map((ev) => [ev.id, { ...ev }])
  );

  try {
    const adminDb = getAdminDb();
    if (adminDb) {
      const snap = await adminDb.collection(WEBINARS_COLLECTION).limit(50).get();
      for (const docSnap of snap.docs) {
        const normalized = normalizeWebinarEvent(docSnap.data(), docSnap.id);
        mergedMap.set(normalized.id, normalized);
      }
    } else {
      const snap = await getDocs(collection(db, WEBINARS_COLLECTION)).catch(() => null);
      if (snap) {
        for (const docSnap of snap.docs) {
          const normalized = normalizeWebinarEvent(docSnap.data(), docSnap.id);
          mergedMap.set(normalized.id, normalized);
        }
      }
    }
  } catch (err) {
    console.warn('[SYMPOSIUM_SERVER] Fallback to curated symposium catalog:', err);
  }

  // Merge legacy `settings/webinar` active external registration link onto the flagship session if present
  const legacyConfig = await getPublicWebinarConfig().catch(() => null);
  const legacyUrl = legacyConfig?.isActive ? sanitizeEventUrl(legacyConfig.formUrl) : '';

  const allEvents = Array.from(mergedMap.values()).sort((a, b) => {
    if (a.featured !== b.featured) return a.featured ? -1 : 1;
    return Date.parse(a.startDateISO) - Date.parse(b.startDateISO);
  });

  const flagship = allEvents.find((e) => e.featured) || allEvents[0];
  if (legacyUrl && flagship && !flagship.externalRegistrationUrl) {
    flagship.externalRegistrationUrl = legacyUrl;
  }

  return {
    events: allEvents,
    flagship,
  };
}
