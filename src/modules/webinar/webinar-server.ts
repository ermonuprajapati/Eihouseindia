import { getAdminDb } from '@/config/firebase-admin';
import {
  DEFAULT_WEBINAR_CONFIG,
  type WebinarConfig,
} from '@/modules/webinar/webinar-config';
import {
  WEBINAR_COLLECTION,
  WEBINAR_DOC_ID,
  getWebinarConfigClient,
  mapWebinarSnapshot,
} from '@/modules/webinar/webinar-service';

/**
 * Server-only public read loader for the active webinar configuration.
 * Uses Firebase Admin SDK when configured, falling back to public Firestore client read.
 */
export async function getPublicWebinarConfig(): Promise<WebinarConfig> {
  try {
    const adminDb = getAdminDb();
    if (adminDb) {
      const snap = await adminDb.collection(WEBINAR_COLLECTION).doc(WEBINAR_DOC_ID).get();
      if (!snap.exists) {
        return { ...DEFAULT_WEBINAR_CONFIG };
      }
      return mapWebinarSnapshot(snap.data() as Record<string, unknown>);
    }

    return await getWebinarConfigClient();
  } catch {
    return { ...DEFAULT_WEBINAR_CONFIG };
  }
}
