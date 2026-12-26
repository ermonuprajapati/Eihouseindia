import 'server-only';
import { getAdminDb } from '@/config/firebase-admin';
import {
  DEFAULT_LIBRARY_ITEMS,
  mapLibraryDoc,
  mergeLibraryWithDefaults,
} from '@/modules/library/library-service';
import type { LibraryItem } from '@/types';

/**
 * Server-only library loader backed by the stateless Firestore REST Admin client
 * so SSR on Cloudflare Workers never opens cross-request client SDK streams.
 */
export async function fetchLibraryItemsServer(): Promise<LibraryItem[]> {
  try {
    const adminDb = getAdminDb();
    if (!adminDb) {
      return DEFAULT_LIBRARY_ITEMS;
    }
    const snapshot = await adminDb.collection('library').orderBy('order', 'asc').get();
    if (snapshot.empty) {
      return DEFAULT_LIBRARY_ITEMS;
    }
    const list = snapshot.docs.map((docSnap) =>
      mapLibraryDoc(docSnap.id, docSnap.data() as Record<string, unknown>)
    );
    return mergeLibraryWithDefaults(list);
  } catch {
    return DEFAULT_LIBRARY_ITEMS;
  }
}
