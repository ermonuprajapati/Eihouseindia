import 'server-only';
import { getAdminDb } from '@/config/firebase-admin';
import {
  DEFAULT_ENGINEERING_TOOLS,
  mapToolDoc,
  mergeToolsWithDefaults,
} from '@/modules/tools/tool-service';
import type { EngineeringTool } from '@/types';

/**
 * Server-only tools loader backed by the stateless Firestore REST Admin client
 * so SSR on Cloudflare Workers never opens cross-request client SDK streams.
 */
export async function fetchToolsServer(): Promise<EngineeringTool[]> {
  try {
    const adminDb = getAdminDb();
    if (!adminDb) {
      return DEFAULT_ENGINEERING_TOOLS;
    }
    const snapshot = await adminDb.collection('tools').orderBy('order', 'asc').get();
    if (snapshot.empty) {
      return DEFAULT_ENGINEERING_TOOLS;
    }
    const list = snapshot.docs.map((docSnap) =>
      mapToolDoc(docSnap.id, docSnap.data() as Record<string, unknown>)
    );
    return mergeToolsWithDefaults(list);
  } catch {
    return DEFAULT_ENGINEERING_TOOLS;
  }
}
