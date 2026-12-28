import crypto from 'crypto';
import type { Firestore } from '@/config/firebase-admin';
import { isPhoneIdentifier, normalizePhoneNumber } from '@/lib/phone';

function getConfiguredFirebasePrivateKey(): string {
  const direct = (process.env.FIREBASE_PRIVATE_KEY || '').replace(/\\n/g, '\n').trim();
  if (direct && !direct.includes('YOUR_PRIVATE_KEY_HERE')) {
    return direct;
  }
  const saRaw = (process.env.FIREBASE_SERVICE_ACCOUNT_KEY || '').trim();
  if (saRaw && !saRaw.includes('"...')) {
    try {
      const parsed = JSON.parse(saRaw) as { private_key?: unknown };
      const saKey =
        typeof parsed?.private_key === 'string'
          ? parsed.private_key.replace(/\\n/g, '\n').trim()
          : '';
      if (saKey && !saKey.includes('YOUR_PRIVATE_KEY_HERE')) {
        return saKey;
      }
    } catch {
      return '';
    }
  }
  return '';
}

export function hashOtp(otp: string, email: string): string {
  const configuredSecret =
    process.env.OTP_HMAC_SECRET ||
    getConfiguredFirebasePrivateKey() ||
    process.env.INTERNAL_TEST_SECRET ||
    '';

  if (!configuredSecret && process.env.NODE_ENV === 'production') {
    throw new Error('OTP HMAC server secret is not configured in production.');
  }

  const hmacKey = configuredSecret || 'eihouse-local-otp-dev-salt';
  return crypto
    .createHmac('sha256', hmacKey)
    .update(`${otp.trim()}:${email.trim().toLowerCase()}`)
    .digest('hex');
}

function getCanonicalIndexSecret(): string {
  const configuredSecret =
    process.env.AUTH_INDEX_HMAC_SECRET ||
    process.env.OTP_HMAC_SECRET ||
    getConfiguredFirebasePrivateKey() ||
    process.env.INTERNAL_TEST_SECRET ||
    '';

  if (!configuredSecret && process.env.NODE_ENV === 'production') {
    throw new Error('Canonical identity index HMAC secret is not configured in production.');
  }

  return (configuredSecret || 'eihouseindia-canonical-identity-index-v1').trim();
}

export function hashEmailKey(email: string): string {
  return crypto
    .createHmac('sha256', getCanonicalIndexSecret())
    .update(`email:${email.trim().toLowerCase()}`)
    .digest('hex');
}

export function hashPhoneKey(normalizedPhone: string): string {
  return crypto
    .createHmac('sha256', getCanonicalIndexSecret())
    .update(`phone:${normalizedPhone.trim()}`)
    .digest('hex');
}

export function deriveSafeUsernameServer(raw: string, uid: string): string {
  const cleaned = raw
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '');
  if (cleaned.length >= 3) {
    return cleaned.slice(0, 24);
  }
  const cleanUid = uid.toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 8) || 'user';
  return `eng_${cleanUid}`.slice(0, 24);
}

export function getIdentityToolkitApiKey(): string {
  const configuredKey = (
    process.env.FIREBASE_WEB_API_KEY ||
    process.env.FIREBASE_API_KEY ||
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY ||
    ''
  ).trim();

  if (
    !configuredKey ||
    /^(?:your[_-]|placeholder|replace[_-]|dummy|example|changeme|<your)/i.test(configuredKey) ||
    /your_.*key|placeholder|changeme/i.test(configuredKey)
  ) {
    throw new Error('Firebase Web API key is not configured on the server.');
  }

  return configuredKey;
}

export function maskEmail(email: string): string {
  const [local, domain] = email.split('@');
  if (!local || !domain) return email;
  if (local.length <= 2) return `${local[0] || '*'}***@${domain}`;
  return `${local.slice(0, 2)}${'*'.repeat(Math.min(5, Math.max(2, local.length - 2)))}@${domain}`;
}

/**
 * Resolves either an email address or a mobile number to a user's registered email & displayName.
 */
export async function resolveEmailFromIdentifier(
  adminDb: Firestore,
  rawIdentifier: string
): Promise<{ email: string; displayName: string } | { error: string; status: number }> {
  const identifier = rawIdentifier.trim();
  if (!identifier) {
    return { error: 'Please enter your mobile number or email address.', status: 400 };
  }

  if (!isPhoneIdentifier(identifier)) {
    if (!identifier.includes('@')) {
      return { error: 'Please enter a valid email address or 10-digit mobile number.', status: 400 };
    }
    const cleanEmail = identifier.toLowerCase();
    const snap = await adminDb
      .collection('users')
      .where('email', '==', cleanEmail)
      .limit(1)
      .get();
    const displayName = !snap.empty
      ? String(snap.docs[0].data()?.displayName || cleanEmail.split('@')[0])
      : cleanEmail.split('@')[0];
    return { email: cleanEmail, displayName };
  }

  const phone = normalizePhoneNumber(identifier);
  if (!phone.valid) {
    return { error: phone.error || 'Please enter a valid mobile number.', status: 400 };
  }

  const phoneKey = hashPhoneKey(phone.normalized);
  const phoneIndexSnap = await adminDb.collection('phoneIndex').doc(phoneKey).get();
  if (phoneIndexSnap.exists) {
    const indexData = phoneIndexSnap.data();
    const indexedEmail = typeof indexData?.email === 'string' ? indexData.email.trim().toLowerCase() : '';
    const indexedUid = typeof indexData?.uid === 'string' ? indexData.uid : '';
    if (indexedEmail && indexedUid) {
      const userSnap = await adminDb.collection('users').doc(indexedUid).get();
      const userDisplayName = userSnap.exists
        ? String(userSnap.data()?.displayName || indexedEmail.split('@')[0])
        : indexedEmail.split('@')[0];
      return { email: indexedEmail, displayName: userDisplayName };
    }
  }

  let snap = await adminDb
    .collection('users')
    .where('phoneNormalized', '==', phone.normalized)
    .limit(1)
    .get();

  if (snap.empty) {
    snap = await adminDb
      .collection('users')
      .where('phone', '==', phone.e164)
      .limit(1)
      .get();
  }

  if (snap.empty) {
    return {
      error: 'No account found with this mobile number. Please check or create a new account.',
      status: 404,
    };
  }

  const data = snap.docs[0].data();
  const email = typeof data?.email === 'string' ? data.email.trim().toLowerCase() : '';
  if (!email) {
    return { error: 'No email linked to this mobile number.', status: 404 };
  }

  return {
    email,
    displayName: String(data?.displayName || email.split('@')[0]),
  };
}
