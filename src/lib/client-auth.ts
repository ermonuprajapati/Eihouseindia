import { auth } from '@/config/firebase';

/**
 * Builds JSON request headers including the current Firebase user's ID token when signed in.
 */
export async function getAuthenticatedJsonHeaders(): Promise<Record<string, string>> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  try {
    const currentUser = auth?.currentUser;
    if (currentUser) {
      const idToken = await currentUser.getIdToken();
      if (idToken) {
        headers.Authorization = `Bearer ${idToken}`;
      }
    }
  } catch {
    // Allow callers to handle server 401 cleanly if token retrieval fails
  }

  return headers;
}
