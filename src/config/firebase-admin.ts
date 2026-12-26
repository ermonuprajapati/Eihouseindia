/**
 * Lightweight Cloudflare-Workers & Node.js compatible Firebase Admin REST client.
 * Replaces the heavy `firebase-admin` / `@google-cloud/firestore` / `@grpc/grpc-js` stack
 * with native Web Crypto (`crypto.subtle`) + `fetch()` against Firebase Auth & Firestore REST APIs.
 */

import {
  FieldValue,
  isDeleteField,
  isServerTimestamp,
  type FieldValueSentinel,
} from './firestore-field-value';

export { FieldValue, type FieldValueSentinel };

export interface ServiceAccountCredentials {
  projectId: string;
  clientEmail: string;
  privateKey: string;
  databaseId: string;
}

export interface DecodedIdToken {
  uid: string;
  sub: string;
  email?: string;
  email_verified?: boolean;
  phone_number?: string;
  name?: string;
  picture?: string;
  auth_time?: number;
  iat?: number;
  exp?: number;
  aud?: string;
  iss?: string;
  firebase?: Record<string, unknown>;
  [key: string]: unknown;
}

export interface AdminUserRecord {
  uid: string;
  email?: string;
  emailVerified: boolean;
  displayName?: string;
  phoneNumber?: string;
  photoURL?: string;
  disabled: boolean;
  customClaims?: Record<string, unknown>;
  tokensValidAfterTime?: string;
  metadata: {
    creationTime?: string;
    lastSignInTime?: string;
  };
  providerData: Array<{
    uid: string;
    displayName?: string;
    email?: string;
    phoneNumber?: string;
    photoURL?: string;
    providerId: string;
  }>;
}

function resolveCredentials(): ServiceAccountCredentials | null {
  const databaseId = (process.env.NEXT_PUBLIC_FIREBASE_DATABASE_ID || '(default)').trim() || '(default)';
  const serviceAccount = process.env.FIREBASE_SERVICE_ACCOUNT_KEY?.trim() || '';
  if (serviceAccount && !serviceAccount.includes('"...')) {
    try {
      const parsed = JSON.parse(serviceAccount) as Record<string, unknown>;
      const projectId = String(parsed.project_id || process.env.FIREBASE_PROJECT_ID || '').trim();
      const clientEmail = String(parsed.client_email || '').trim();
      const privateKey = String(parsed.private_key || '').replace(/\\n/g, '\n').trim();
      if (projectId && clientEmail && privateKey && !privateKey.includes('YOUR_PRIVATE_KEY_HERE')) {
        return { projectId, clientEmail, privateKey, databaseId };
      }
    } catch {
      return null;
    }
  }

  const projectId = process.env.FIREBASE_PROJECT_ID?.trim() || '';
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL?.trim() || '';
  const privateKey = (process.env.FIREBASE_PRIVATE_KEY || '').replace(/\\n/g, '\n').trim();
  if (!projectId || !clientEmail || !privateKey || privateKey.includes('YOUR_PRIVATE_KEY_HERE')) {
    return null;
  }

  return { projectId, clientEmail, privateKey, databaseId };
}

export function isFirebaseAdminConfigured(): boolean {
  return resolveCredentials() !== null;
}

// ---------------------------------------------------------------------------
// Base64URL & Web Crypto Helpers (Zero Node-specific dependencies)
// ---------------------------------------------------------------------------
const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToBytes(str: string): Uint8Array {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function pemToArrayBuffer(pem: string): ArrayBuffer {
  const cleaned = pem
    .replace(/-----BEGIN [^-]+-----/g, '')
    .replace(/-----END [^-]+-----/g, '')
    .replace(/\s+/g, '');
  const bytes = base64ToBytes(cleaned);
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
}

const privateKeyCache = new Map<string, CryptoKey>();

async function getSigningKey(pem: string): Promise<CryptoKey> {
  const cached = privateKeyCache.get(pem);
  if (cached) {
    return cached;
  }
  const key = await crypto.subtle.importKey(
    'pkcs8',
    pemToArrayBuffer(pem),
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['sign']
  );
  privateKeyCache.set(pem, key);
  return key;
}

async function signRs256Jwt(
  payload: Record<string, unknown>,
  privateKeyPem: string,
  headerExtra?: Record<string, unknown>
): Promise<string> {
  const header = { alg: 'RS256', typ: 'JWT', ...(headerExtra || {}) };
  const encodedHeader = bytesToBase64Url(textEncoder.encode(JSON.stringify(header)));
  const encodedPayload = bytesToBase64Url(textEncoder.encode(JSON.stringify(payload)));
  const signingInput = `${encodedHeader}.${encodedPayload}`;

  const key = await getSigningKey(privateKeyPem);
  const sigBuf = await crypto.subtle.sign(
    'RSASSA-PKCS1-v1_5',
    key,
    textEncoder.encode(signingInput)
  );
  return `${signingInput}.${bytesToBase64Url(new Uint8Array(sigBuf))}`;
}

// ---------------------------------------------------------------------------
// OAuth2 Service Account Access Token Cache
// ---------------------------------------------------------------------------
interface CachedToken {
  accessToken: string;
  expiresAtMs: number;
}
const accessTokenCache = new Map<string, CachedToken>();

async function getAccessToken(creds: ServiceAccountCredentials): Promise<string> {
  const cacheKey = `${creds.projectId}:${creds.clientEmail}`;
  const now = Date.now();
  const cached = accessTokenCache.get(cacheKey);
  if (cached && cached.expiresAtMs - 60_000 > now) {
    return cached.accessToken;
  }

  const iat = Math.floor(Date.now() / 1000);
  const assertion = await signRs256Jwt(
    {
      iss: creds.clientEmail,
      sub: creds.clientEmail,
      scope: [
        'https://www.googleapis.com/auth/datastore',
        'https://www.googleapis.com/auth/identitytoolkit',
        'https://www.googleapis.com/auth/firebase',
      ].join(' '),
      aud: 'https://oauth2.googleapis.com/token',
      iat,
      exp: iat + 3600,
    },
    creds.privateKey
  );

  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    }).toString(),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Failed to fetch Google OAuth2 token (${res.status}): ${errText}`);
  }

  const json = (await res.json()) as { access_token?: string; expires_in?: number };
  if (!json.access_token) {
    throw new Error('Google OAuth2 response missing access_token.');
  }
  const expiresInMs = Math.max(300, Number(json.expires_in || 3600)) * 1000;
  accessTokenCache.set(cacheKey, {
    accessToken: json.access_token,
    expiresAtMs: Date.now() + expiresInMs,
  });
  return json.access_token;
}

// ---------------------------------------------------------------------------
// Firebase Auth REST + JWK Verification Client
// ---------------------------------------------------------------------------
const FIREBASE_JWK_URL =
  'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';

interface CachedJwks {
  keys: Map<string, CryptoKey>;
  expiresAtMs: number;
}
let cachedJwks: CachedJwks | null = null;
let jwksInflight: Promise<Map<string, CryptoKey>> | null = null;

async function fetchFirebaseJwks(forceRefresh = false): Promise<Map<string, CryptoKey>> {
  const now = Date.now();
  if (!forceRefresh && cachedJwks && cachedJwks.expiresAtMs > now) {
    return cachedJwks.keys;
  }
  if (!forceRefresh && jwksInflight) {
    return jwksInflight;
  }

  jwksInflight = (async () => {
    const res = await fetch(FIREBASE_JWK_URL);
    if (!res.ok) {
      throw new Error(`Failed to fetch Firebase public JWKs (${res.status})`);
    }
    const cacheControl = res.headers.get('cache-control') || '';
    const maxAgeMatch = cacheControl.match(/max-age=(\d+)/i);
    const maxAgeSec = maxAgeMatch ? Math.max(60, Number(maxAgeMatch[1])) : 3600;

    const data = (await res.json()) as { keys?: Array<JsonWebKey & { kid?: string }> };
    const map = new Map<string, CryptoKey>();
    for (const jwk of data.keys || []) {
      if (!jwk.kid) continue;
      const cryptoKey = await crypto.subtle.importKey(
        'jwk',
        jwk,
        { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
        false,
        ['verify']
      );
      map.set(jwk.kid, cryptoKey);
    }
    cachedJwks = { keys: map, expiresAtMs: Date.now() + maxAgeSec * 1000 };
    return map;
  })();

  try {
    return await jwksInflight;
  } finally {
    jwksInflight = null;
  }
}

function mapIdentityToolkitUser(raw: Record<string, unknown>): AdminUserRecord {
  let customClaims: Record<string, unknown> | undefined;
  if (typeof raw.customAttributes === 'string' && raw.customAttributes.trim()) {
    try {
      customClaims = JSON.parse(raw.customAttributes) as Record<string, unknown>;
    } catch {
      customClaims = undefined;
    }
  }
  const providerUserInfo = Array.isArray(raw.providerUserInfo)
    ? (raw.providerUserInfo as Array<Record<string, unknown>>)
    : [];

  return {
    uid: String(raw.localId || ''),
    email: typeof raw.email === 'string' ? raw.email : undefined,
    emailVerified: raw.emailVerified === true,
    displayName: typeof raw.displayName === 'string' ? raw.displayName : undefined,
    phoneNumber: typeof raw.phoneNumber === 'string' ? raw.phoneNumber : undefined,
    photoURL: typeof raw.photoUrl === 'string' ? raw.photoUrl : undefined,
    disabled: raw.disabled === true,
    customClaims,
    tokensValidAfterTime: raw.validSince
      ? new Date(Number(raw.validSince) * 1000).toUTCString()
      : undefined,
    metadata: {
      creationTime: raw.createdAt ? new Date(Number(raw.createdAt)).toUTCString() : undefined,
      lastSignInTime: raw.lastLoginAt
        ? new Date(Number(raw.lastLoginAt)).toUTCString()
        : undefined,
    },
    providerData: providerUserInfo.map((p) => ({
      uid: String(p.rawId || p.federatedId || raw.localId || ''),
      displayName: typeof p.displayName === 'string' ? p.displayName : undefined,
      email: typeof p.email === 'string' ? p.email : undefined,
      phoneNumber: typeof p.phoneNumber === 'string' ? p.phoneNumber : undefined,
      photoURL: typeof p.photoUrl === 'string' ? p.photoUrl : undefined,
      providerId: String(p.providerId || ''),
    })),
  };
}

export class RestAdminAuth {
  constructor(private readonly creds: ServiceAccountCredentials) {}

  private async identityToolkitPost<T = Record<string, unknown>>(
    endpoint: string,
    body: Record<string, unknown>
  ): Promise<T> {
    const token = await getAccessToken(this.creds);
    const url = `https://identitytoolkit.googleapis.com/v1/projects/${encodeURIComponent(
      this.creds.projectId
    )}/${endpoint}`;

    const res = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });

    const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    if (!res.ok) {
      const errObj = json.error as Record<string, unknown> | undefined;
      const msg = String(errObj?.message || res.statusText || 'Identity Toolkit request failed');
      throw new Error(msg);
    }
    return json as T;
  }

  async verifyIdToken(idToken: string, checkRevoked = false): Promise<DecodedIdToken> {
    const parts = idToken.split('.');
    if (parts.length !== 3) {
      throw new Error('Firebase ID token has incorrect number of segments.');
    }

    const header = JSON.parse(textDecoder.decode(base64UrlToBytes(parts[0]))) as {
      alg?: string;
      kid?: string;
    };
    const payload = JSON.parse(
      textDecoder.decode(base64UrlToBytes(parts[1]))
    ) as DecodedIdToken;

    if (header.alg !== 'RS256' || !header.kid) {
      throw new Error('Firebase ID token has invalid algorithm or missing key ID.');
    }

    const nowSec = Math.floor(Date.now() / 1000);
    const expectedIss = `https://securetoken.google.com/${this.creds.projectId}`;
    if (payload.aud !== this.creds.projectId) {
      throw new Error('Firebase ID token has incorrect "aud" claim.');
    }
    if (payload.iss !== expectedIss) {
      throw new Error('Firebase ID token has incorrect "iss" claim.');
    }
    if (typeof payload.sub !== 'string' || !payload.sub || payload.sub.length > 128) {
      throw new Error('Firebase ID token has invalid "sub" claim.');
    }
    if (typeof payload.exp !== 'number' || payload.exp <= nowSec) {
      throw new Error('Firebase ID token has expired.');
    }
    if (typeof payload.iat !== 'number' || payload.iat > nowSec + 300) {
      throw new Error('Firebase ID token issued in the future.');
    }
    if (typeof payload.auth_time === 'number' && payload.auth_time > nowSec + 300) {
      throw new Error('Firebase ID token auth_time in the future.');
    }

    let keys = await fetchFirebaseJwks(false);
    let key = keys.get(header.kid);
    if (!key) {
      keys = await fetchFirebaseJwks(true);
      key = keys.get(header.kid);
    }
    if (!key) {
      throw new Error('Firebase ID token signature key not found.');
    }

    const signedInput = textEncoder.encode(`${parts[0]}.${parts[1]}`);
    const sigBytes = base64UrlToBytes(parts[2]);
    const valid = await crypto.subtle.verify(
      'RSASSA-PKCS1-v1_5',
      key,
      sigBytes.buffer.slice(sigBytes.byteOffset, sigBytes.byteOffset + sigBytes.byteLength) as ArrayBuffer,
      signedInput
    );
    if (!valid) {
      throw new Error('Firebase ID token has invalid signature.');
    }

    if (checkRevoked) {
      const lookup = await this.identityToolkitPost<{ users?: Array<Record<string, unknown>> }>(
        'accounts:lookup',
        { localId: [payload.sub] }
      );
      const user = lookup.users?.[0];
      if (!user) {
        throw new Error('auth/user-not-found');
      }
      if (user.disabled === true) {
        throw new Error('auth/user-disabled');
      }
      if (user.validSince && typeof payload.auth_time === 'number') {
        const validSinceSec = Number(user.validSince);
        if (Number.isFinite(validSinceSec) && payload.auth_time < validSinceSec) {
          throw new Error('auth/id-token-revoked');
        }
      }
    }

    return {
      ...payload,
      uid: payload.sub,
    };
  }

  async getUser(uid: string): Promise<AdminUserRecord> {
    const data = await this.identityToolkitPost<{ users?: Array<Record<string, unknown>> }>(
      'accounts:lookup',
      { localId: [uid] }
    );
    const user = data.users?.[0];
    if (!user) {
      throw new Error('auth/user-not-found');
    }
    return mapIdentityToolkitUser(user);
  }

  async getUserByEmail(email: string): Promise<AdminUserRecord> {
    const data = await this.identityToolkitPost<{ users?: Array<Record<string, unknown>> }>(
      'accounts:lookup',
      { email: [email] }
    );
    const user = data.users?.[0];
    if (!user) {
      throw new Error('auth/user-not-found');
    }
    return mapIdentityToolkitUser(user);
  }

  async deleteUser(uid: string): Promise<void> {
    await this.identityToolkitPost('accounts:delete', { localId: uid });
  }

  async updateUser(
    uid: string,
    properties: {
      password?: string;
      disabled?: boolean;
      displayName?: string;
      email?: string;
      emailVerified?: boolean;
    }
  ): Promise<AdminUserRecord> {
    const payload: Record<string, unknown> = { localId: uid };
    if (properties.password !== undefined) payload.password = properties.password;
    if (properties.disabled !== undefined) payload.disableUser = properties.disabled;
    if (properties.displayName !== undefined) payload.displayName = properties.displayName;
    if (properties.email !== undefined) payload.email = properties.email;
    if (properties.emailVerified !== undefined) payload.emailVerified = properties.emailVerified;

    const updated = await this.identityToolkitPost<Record<string, unknown>>(
      'accounts:update',
      payload
    );
    return mapIdentityToolkitUser(updated);
  }

  async setCustomUserClaims(
    uid: string,
    customUserClaims: Record<string, unknown> | null
  ): Promise<void> {
    await this.identityToolkitPost('accounts:update', {
      localId: uid,
      customAttributes: JSON.stringify(customUserClaims ?? {}),
    });
  }

  async revokeRefreshTokens(uid: string): Promise<void> {
    await this.identityToolkitPost('accounts:update', {
      localId: uid,
      validSince: Math.floor(Date.now() / 1000),
    });
  }

  async createCustomToken(
    uid: string,
    developerClaims?: Record<string, unknown>
  ): Promise<string> {
    const iat = Math.floor(Date.now() / 1000);
    const payload: Record<string, unknown> = {
      iss: this.creds.clientEmail,
      sub: this.creds.clientEmail,
      aud: 'https://identitytoolkit.googleapis.com/google.identity.identitytoolkit.v1.IdentityToolkit',
      iat,
      exp: iat + 3600,
      uid,
    };
    if (developerClaims && Object.keys(developerClaims).length > 0) {
      payload.claims = developerClaims;
    }
    return signRs256Jwt(payload, this.creds.privateKey);
  }

  async generatePasswordResetLink(email: string): Promise<string> {
    const res = await this.identityToolkitPost<{ oobLink?: string }>('accounts:sendOobCode', {
      requestType: 'PASSWORD_RESET',
      email,
      returnOobLink: true,
    });
    if (!res.oobLink) {
      throw new Error('Failed to generate password reset link.');
    }
    return res.oobLink;
  }
}

export type Auth = RestAdminAuth;

// ---------------------------------------------------------------------------
// Firestore REST API Client
// ---------------------------------------------------------------------------
export interface RestTimestamp {
  seconds: number;
  nanoseconds: number;
  toDate: () => Date;
  toMillis: () => number;
  toJSON: () => string;
}

function makeRestTimestamp(iso: string): RestTimestamp {
  const ms = Date.parse(iso);
  const safeMs = Number.isFinite(ms) ? ms : 0;
  const seconds = Math.floor(safeMs / 1000);
  const nanoseconds = (safeMs % 1000) * 1_000_000;
  return {
    seconds,
    nanoseconds,
    toDate: () => new Date(safeMs),
    toMillis: () => safeMs,
    toJSON: () => new Date(safeMs).toISOString(),
  };
}

type FirestoreValue =
  | { nullValue: null }
  | { booleanValue: boolean }
  | { integerValue: string }
  | { doubleValue: number }
  | { timestampValue: string }
  | { stringValue: string }
  | { bytesValue: string }
  | { referenceValue: string }
  | { geoPointValue: { latitude: number; longitude: number } }
  | { arrayValue: { values?: FirestoreValue[] } }
  | { mapValue: { fields?: Record<string, FirestoreValue> } };

function encodeFirestoreValue(val: unknown): FirestoreValue | undefined {
  if (val === undefined) return undefined;
  if (val === null) return { nullValue: null };
  if (typeof val === 'boolean') return { booleanValue: val };
  if (typeof val === 'number') {
    if (!Number.isFinite(val)) return { nullValue: null };
    if (Number.isInteger(val) && Math.abs(val) <= Number.MAX_SAFE_INTEGER) {
      return { integerValue: String(val) };
    }
    return { doubleValue: val };
  }
  if (typeof val === 'string') return { stringValue: val };
  if (val instanceof Date) return { timestampValue: val.toISOString() };
  if (val instanceof Uint8Array) return { bytesValue: bytesToBase64(val) };
  if (typeof val === 'object' && 'toDate' in val && typeof (val as { toDate: () => Date }).toDate === 'function') {
    return { timestampValue: (val as { toDate: () => Date }).toDate().toISOString() };
  }
  if (Array.isArray(val)) {
    const values: FirestoreValue[] = [];
    for (const item of val) {
      const encoded = encodeFirestoreValue(item);
      if (encoded !== undefined) values.push(encoded);
    }
    return { arrayValue: { values } };
  }
  if (typeof val === 'object') {
    const fields: Record<string, FirestoreValue> = {};
    for (const [k, v] of Object.entries(val)) {
      if (v === undefined || isServerTimestamp(v) || isDeleteField(v)) continue;
      const encoded = encodeFirestoreValue(v);
      if (encoded !== undefined) fields[k] = encoded;
    }
    return { mapValue: { fields } };
  }
  return undefined;
}

function decodeFirestoreValue(fv: FirestoreValue | undefined): unknown {
  if (!fv || typeof fv !== 'object') return undefined;
  if ('nullValue' in fv) return null;
  if ('booleanValue' in fv) return fv.booleanValue;
  if ('integerValue' in fv) return Number(fv.integerValue);
  if ('doubleValue' in fv) return Number(fv.doubleValue);
  if ('stringValue' in fv) return fv.stringValue;
  if ('timestampValue' in fv) return makeRestTimestamp(fv.timestampValue);
  if ('bytesValue' in fv) return base64ToBytes(fv.bytesValue);
  if ('referenceValue' in fv) return fv.referenceValue;
  if ('geoPointValue' in fv) return fv.geoPointValue;
  if ('arrayValue' in fv) {
    return (fv.arrayValue.values || []).map((item) => decodeFirestoreValue(item));
  }
  if ('mapValue' in fv) {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(fv.mapValue.fields || {})) {
      out[k] = decodeFirestoreValue(v);
    }
    return out;
  }
  return undefined;
}

function decodeDocumentFields(
  fields?: Record<string, FirestoreValue>
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  if (!fields) return out;
  for (const [k, v] of Object.entries(fields)) {
    out[k] = decodeFirestoreValue(v);
  }
  return out;
}

interface FieldTransform {
  fieldPath: string;
  setToServerValue: 'REQUEST_TIME';
}

function extractFieldsAndTransforms(
  data: Record<string, unknown>,
  prefix = ''
): {
  fields: Record<string, FirestoreValue>;
  transforms: FieldTransform[];
  deletePaths: string[];
} {
  const fields: Record<string, FirestoreValue> = {};
  const transforms: FieldTransform[] = [];
  const deletePaths: string[] = [];

  for (const [k, v] of Object.entries(data)) {
    if (v === undefined) continue;
    const fieldPath = prefix ? `${prefix}.${k}` : k;
    if (isServerTimestamp(v)) {
      transforms.push({ fieldPath, setToServerValue: 'REQUEST_TIME' });
      continue;
    }
    if (isDeleteField(v)) {
      deletePaths.push(fieldPath);
      continue;
    }
    if (
      v !== null &&
      typeof v === 'object' &&
      !Array.isArray(v) &&
      !(v instanceof Date) &&
      !(v instanceof Uint8Array) &&
      !('toDate' in v)
    ) {
      const nested = extractFieldsAndTransforms(v as Record<string, unknown>, fieldPath);
      transforms.push(...nested.transforms);
      deletePaths.push(...nested.deletePaths);
      fields[k] = { mapValue: { fields: nested.fields } };
      continue;
    }
    const encoded = encodeFirestoreValue(v);
    if (encoded !== undefined) {
      fields[k] = encoded;
    }
  }

  return { fields, transforms, deletePaths };
}

function buildWriteOperation(
  fullDocName: string,
  data: Record<string, unknown>,
  mode: 'set_overwrite' | 'set_merge' | 'update'
): Record<string, unknown> {
  const { fields, transforms, deletePaths } = extractFieldsAndTransforms(data);

  if (mode === 'set_overwrite') {
    const write: Record<string, unknown> = {
      update: { name: fullDocName, fields },
    };
    if (transforms.length > 0) {
      write.updateTransforms = transforms;
    }
    return write;
  }

  // Merge or update: compute explicit updateMask from top-level keys (excluding serverTimestamp-only top-level keys) + deletePaths
  const maskPaths = new Set<string>();
  for (const [k, v] of Object.entries(data)) {
    if (v === undefined || isServerTimestamp(v) || isDeleteField(v)) continue;
    maskPaths.add(k);
  }
  for (const dp of deletePaths) {
    maskPaths.add(dp);
  }

  const currentDocument = mode === 'update' ? { exists: true } : undefined;

  if (maskPaths.size === 0 && transforms.length > 0) {
    const write: Record<string, unknown> = {
      transform: {
        document: fullDocName,
        fieldTransforms: transforms,
      },
    };
    if (currentDocument) write.currentDocument = currentDocument;
    return write;
  }

  const write: Record<string, unknown> = {
    update: { name: fullDocName, fields },
    updateMask: { fieldPaths: Array.from(maskPaths) },
  };
  if (transforms.length > 0) {
    write.updateTransforms = transforms;
  }
  if (currentDocument) {
    write.currentDocument = currentDocument;
  }
  return write;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type DocumentData = Record<string, any>;

export interface RestDocumentSnapshot {
  id: string;
  exists: boolean;
  ref: RestDocumentReference;
  data: () => DocumentData | undefined;
}

export interface RestQueryDocumentSnapshot {
  id: string;
  exists: true;
  ref: RestDocumentReference;
  data: () => DocumentData;
}

export type QueryDocumentSnapshot = RestQueryDocumentSnapshot;

export interface RestQuerySnapshot {
  docs: RestQueryDocumentSnapshot[];
  empty: boolean;
  size: number;
  forEach: (cb: (doc: RestQueryDocumentSnapshot) => void) => void;
}

type WhereOp =
  | '=='
  | '!='
  | '<'
  | '<='
  | '>'
  | '>='
  | 'in'
  | 'not-in'
  | 'array-contains'
  | 'array-contains-any';

const FIRESTORE_OP_MAP: Record<WhereOp, string> = {
  '==': 'EQUAL',
  '!=': 'NOT_EQUAL',
  '<': 'LESS_THAN',
  '<=': 'LESS_THAN_OR_EQUAL',
  '>': 'GREATER_THAN',
  '>=': 'GREATER_THAN_OR_EQUAL',
  in: 'IN',
  'not-in': 'NOT_IN',
  'array-contains': 'ARRAY_CONTAINS',
  'array-contains-any': 'ARRAY_CONTAINS_ANY',
};

interface WhereFilterSpec {
  field: string;
  op: WhereOp;
  value: unknown;
}

interface OrderBySpec {
  field: string;
  direction: 'ASCENDING' | 'DESCENDING';
}

function generateAutoId(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  const bytes = crypto.getRandomValues(new Uint8Array(20));
  let out = '';
  for (let i = 0; i < 20; i++) {
    out += chars[bytes[i] % chars.length];
  }
  return out;
}

export class RestDocumentReference {
  constructor(
    private readonly db: RestFirestore,
    public readonly path: string
  ) {}

  get id(): string {
    const parts = this.path.split('/');
    return parts[parts.length - 1] || '';
  }

  get fullName(): string {
    return `${this.db.documentsBasePath}/${this.path}`;
  }

  collection(subCollection: string): RestCollectionReference {
    return new RestCollectionReference(this.db, `${this.path}/${subCollection}`);
  }

  async get(): Promise<RestDocumentSnapshot> {
    return this.db._getDocument(this);
  }

  async set(data: DocumentData, options?: { merge?: boolean }): Promise<void> {
    const write = buildWriteOperation(
      this.fullName,
      data as Record<string, unknown>,
      options?.merge ? 'set_merge' : 'set_overwrite'
    );
    await this.db._commitWrites([write]);
  }

  async update(data: DocumentData): Promise<void> {
    const write = buildWriteOperation(this.fullName, data as Record<string, unknown>, 'update');
    await this.db._commitWrites([write]);
  }

  async delete(): Promise<void> {
    await this.db._commitWrites([{ delete: this.fullName }]);
  }
}

export class RestQuery {
  constructor(
    protected readonly db: RestFirestore,
    protected readonly collectionPath: string,
    protected readonly filters: WhereFilterSpec[] = [],
    protected readonly orders: OrderBySpec[] = [],
    protected readonly limitCount?: number,
    protected readonly selectFields?: string[]
  ) {}

  where(field: string, op: WhereOp, value: unknown): RestQuery {
    return new RestQuery(
      this.db,
      this.collectionPath,
      [...this.filters, { field, op, value }],
      this.orders,
      this.limitCount,
      this.selectFields
    );
  }

  orderBy(field: string, direction: 'asc' | 'desc' = 'asc'): RestQuery {
    return new RestQuery(
      this.db,
      this.collectionPath,
      this.filters,
      [
        ...this.orders,
        { field, direction: direction === 'desc' ? 'DESCENDING' : 'ASCENDING' },
      ],
      this.limitCount,
      this.selectFields
    );
  }

  limit(n: number): RestQuery {
    return new RestQuery(
      this.db,
      this.collectionPath,
      this.filters,
      this.orders,
      n,
      this.selectFields
    );
  }

  select(...fields: string[]): RestQuery {
    return new RestQuery(
      this.db,
      this.collectionPath,
      this.filters,
      this.orders,
      this.limitCount,
      fields
    );
  }

  async get(): Promise<RestQuerySnapshot> {
    return this.db._runQuery(
      this.collectionPath,
      this.filters,
      this.orders,
      this.limitCount,
      this.selectFields
    );
  }

  async _getWithTransaction(transactionId: string): Promise<RestQuerySnapshot> {
    return this.db._runQuery(
      this.collectionPath,
      this.filters,
      this.orders,
      this.limitCount,
      this.selectFields,
      transactionId
    );
  }
}

export type AdminQuery = RestQuery;

export class RestCollectionReference extends RestQuery {
  constructor(db: RestFirestore, collectionPath: string) {
    super(db, collectionPath);
  }

  doc(id?: string): RestDocumentReference {
    const docId = id || generateAutoId();
    return new RestDocumentReference(this.db, `${this.collectionPath}/${docId}`);
  }

  async add(data: DocumentData): Promise<RestDocumentReference> {
    const ref = this.doc();
    await ref.set(data);
    return ref;
  }
}

export class RestWriteBatch {
  private writes: Array<Record<string, unknown>> = [];

  constructor(private readonly db: RestFirestore) {}

  set(
    ref: RestDocumentReference,
    data: DocumentData,
    options?: { merge?: boolean }
  ): RestWriteBatch {
    this.writes.push(
      buildWriteOperation(
        ref.fullName,
        data as Record<string, unknown>,
        options?.merge ? 'set_merge' : 'set_overwrite'
      )
    );
    return this;
  }

  update(ref: RestDocumentReference, data: DocumentData): RestWriteBatch {
    this.writes.push(
      buildWriteOperation(ref.fullName, data as Record<string, unknown>, 'update')
    );
    return this;
  }

  delete(ref: RestDocumentReference): RestWriteBatch {
    this.writes.push({ delete: ref.fullName });
    return this;
  }

  async commit(): Promise<void> {
    if (this.writes.length === 0) return;
    await this.db._commitWrites(this.writes);
  }
}

export class RestTransaction {
  private writes: Array<Record<string, unknown>> = [];

  constructor(
    private readonly db: RestFirestore,
    private readonly transactionId: string
  ) {}

  get(ref: RestDocumentReference): Promise<RestDocumentSnapshot>;
  get(query: RestQuery): Promise<RestQuerySnapshot>;
  async get(
    refOrQuery: RestDocumentReference | RestQuery
  ): Promise<RestDocumentSnapshot | RestQuerySnapshot> {
    if (refOrQuery instanceof RestDocumentReference) {
      return this.db._getDocument(refOrQuery, this.transactionId);
    }
    return refOrQuery._getWithTransaction(this.transactionId);
  }

  set(
    ref: RestDocumentReference,
    data: DocumentData,
    options?: { merge?: boolean }
  ): RestTransaction {
    this.writes.push(
      buildWriteOperation(
        ref.fullName,
        data as Record<string, unknown>,
        options?.merge ? 'set_merge' : 'set_overwrite'
      )
    );
    return this;
  }

  update(ref: RestDocumentReference, data: DocumentData): RestTransaction {
    this.writes.push(
      buildWriteOperation(ref.fullName, data as Record<string, unknown>, 'update')
    );
    return this;
  }

  delete(ref: RestDocumentReference): RestTransaction {
    this.writes.push({ delete: ref.fullName });
    return this;
  }

  getBufferedWrites(): Array<Record<string, unknown>> {
    return this.writes;
  }
}

export class RestFirestore {
  public readonly documentsBasePath: string;
  private readonly apiBaseUrl: string;

  constructor(private readonly creds: ServiceAccountCredentials) {
    this.documentsBasePath = `projects/${creds.projectId}/databases/${creds.databaseId}/documents`;
    this.apiBaseUrl = `https://firestore.googleapis.com/v1/${this.documentsBasePath}`;
  }

  settings(_opts: Record<string, unknown>): void {
    // Compatibility no-op (REST encoder already ignores undefined properties)
  }

  collection(collectionPath: string): RestCollectionReference {
    return new RestCollectionReference(this, collectionPath.replace(/^\/+|\/+$/g, ''));
  }

  batch(): RestWriteBatch {
    return new RestWriteBatch(this);
  }

  async runTransaction<T>(fn: (tx: RestTransaction) => Promise<T>): Promise<T> {
    const maxAttempts = 3;
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      const beginRes = await this._request<{ transaction?: string }>(':beginTransaction', {
        options: { readWrite: {} },
      });
      const txId = beginRes.transaction;
      if (!txId) {
        throw new Error('Firestore beginTransaction returned no transaction ID.');
      }

      const tx = new RestTransaction(this, txId);
      let result: T;
      try {
        result = await fn(tx);
      } catch (err) {
        await this._request(':rollback', { transaction: txId }).catch(() => undefined);
        throw err;
      }

      try {
        await this._commitWrites(tx.getBufferedWrites(), txId);
        return result;
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        if (attempt < maxAttempts - 1 && (msg.includes('ABORTED') || msg.includes('409'))) {
          continue;
        }
        throw err;
      }
    }
    throw new Error('Firestore transaction failed after retries.');
  }

  async _request<T = Record<string, unknown>>(
    pathSuffix: string,
    body?: Record<string, unknown>,
    method: 'GET' | 'POST' = 'POST'
  ): Promise<T> {
    const token = await getAccessToken(this.creds);
    const url = pathSuffix.startsWith(':')
      ? `${this.apiBaseUrl}${pathSuffix}`
      : `${this.apiBaseUrl}/${pathSuffix}`;

    const res = await fetch(url, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(body ? { 'Content-Type': 'application/json' } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });

    const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    if (!res.ok) {
      const errObj = json.error as Record<string, unknown> | undefined;
      const status = String(errObj?.status || res.status);
      const message = String(errObj?.message || res.statusText || 'Firestore REST error');
      throw new Error(`Firestore ${status}: ${message}`);
    }
    return json as T;
  }

  async _getDocument(
    ref: RestDocumentReference,
    transactionId?: string
  ): Promise<RestDocumentSnapshot> {
    if (transactionId) {
      const res = await this._request<
        Array<{ found?: { name: string; fields?: Record<string, FirestoreValue> }; missing?: string }>
      >(':batchGet', {
        documents: [ref.fullName],
        transaction: transactionId,
      });
      const entry = Array.isArray(res) ? res[0] : undefined;
      if (!entry?.found) {
        return {
          id: ref.id,
          exists: false,
          ref,
          data: () => undefined,
        };
      }
      const decoded = decodeDocumentFields(entry.found.fields);
      return {
        id: ref.id,
        exists: true,
        ref,
        data: () => decoded,
      };
    }

    const token = await getAccessToken(this.creds);
    const res = await fetch(`${this.apiBaseUrl}/${ref.path}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
    });

    if (res.status === 404) {
      return {
        id: ref.id,
        exists: false,
        ref,
        data: () => undefined,
      };
    }

    const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    if (!res.ok) {
      const errObj = json.error as Record<string, unknown> | undefined;
      throw new Error(
        `Firestore ${String(errObj?.status || res.status)}: ${String(errObj?.message || res.statusText)}`
      );
    }

    const decoded = decodeDocumentFields(json.fields as Record<string, FirestoreValue> | undefined);
    return {
      id: ref.id,
      exists: true,
      ref,
      data: () => decoded,
    };
  }

  async _commitWrites(
    writes: Array<Record<string, unknown>>,
    transactionId?: string
  ): Promise<void> {
    const body: Record<string, unknown> = { writes };
    if (transactionId) body.transaction = transactionId;
    await this._request(':commit', body);
  }

  async _runQuery(
    collectionPath: string,
    filters: WhereFilterSpec[],
    orders: OrderBySpec[],
    limitCount?: number,
    selectFields?: string[],
    transactionId?: string
  ): Promise<RestQuerySnapshot> {
    const segments = collectionPath.split('/').filter(Boolean);
    const collectionId = segments[segments.length - 1];
    const parentPrefix =
      segments.length > 1 ? `/${segments.slice(0, -1).join('/')}` : '';

    const structuredQuery: Record<string, unknown> = {
      from: [{ collectionId }],
    };

    if (selectFields && selectFields.length > 0) {
      structuredQuery.select = {
        fields: selectFields.map((fieldPath) => ({ fieldPath })),
      };
    }

    if (filters.length === 1) {
      const f = filters[0];
      structuredQuery.where = {
        fieldFilter: {
          field: { fieldPath: f.field },
          op: FIRESTORE_OP_MAP[f.op],
          value: encodeFirestoreValue(f.value) || { nullValue: null },
        },
      };
    } else if (filters.length > 1) {
      structuredQuery.where = {
        compositeFilter: {
          op: 'AND',
          filters: filters.map((f) => ({
            fieldFilter: {
              field: { fieldPath: f.field },
              op: FIRESTORE_OP_MAP[f.op],
              value: encodeFirestoreValue(f.value) || { nullValue: null },
            },
          })),
        },
      };
    }

    if (orders.length > 0) {
      structuredQuery.orderBy = orders.map((o) => ({
        field: { fieldPath: o.field },
        direction: o.direction,
      }));
    }

    if (typeof limitCount === 'number' && limitCount > 0) {
      structuredQuery.limit = limitCount;
    }

    const endpoint = parentPrefix ? `${parentPrefix}:runQuery` : ':runQuery';
    const queryPayload: Record<string, unknown> = { structuredQuery };
    if (transactionId) queryPayload.transaction = transactionId;
    const rows = await this._request<
      Array<{ document?: { name: string; fields?: Record<string, FirestoreValue> } }>
    >(endpoint, queryPayload);

    const docs: RestQueryDocumentSnapshot[] = [];
    for (const row of Array.isArray(rows) ? rows : []) {
      if (!row.document?.name) continue;
      const docPath = row.document.name.startsWith(`${this.documentsBasePath}/`)
        ? row.document.name.slice(this.documentsBasePath.length + 1)
        : row.document.name;
      const ref = new RestDocumentReference(this, docPath);
      const decoded = decodeDocumentFields(row.document.fields);
      docs.push({
        id: ref.id,
        exists: true,
        ref,
        data: () => decoded,
      });
    }

    return {
      docs,
      empty: docs.length === 0,
      size: docs.length,
      forEach: (cb) => docs.forEach(cb),
    };
  }
}

export type Firestore = RestFirestore;

let cachedAuthInstance: { key: string; auth: RestAdminAuth } | null = null;
let cachedDbInstance: { key: string; db: RestFirestore } | null = null;

function ensureServerOnly() {
  if (typeof window !== 'undefined') {
    throw new Error('Firebase Admin SDK must only be used on the server.');
  }
}

export function getAdminAuth(): RestAdminAuth | null {
  ensureServerOnly();
  const creds = resolveCredentials();
  if (!creds) return null;
  const key = `${creds.projectId}:${creds.clientEmail}`;
  if (!cachedAuthInstance || cachedAuthInstance.key !== key) {
    cachedAuthInstance = { key, auth: new RestAdminAuth(creds) };
  }
  return cachedAuthInstance.auth;
}

export function getAdminDb(): RestFirestore | null {
  ensureServerOnly();
  const creds = resolveCredentials();
  if (!creds) return null;
  const key = `${creds.projectId}:${creds.clientEmail}:${creds.databaseId}`;
  if (!cachedDbInstance || cachedDbInstance.key !== key) {
    cachedDbInstance = { key, db: new RestFirestore(creds) };
  }
  return cachedDbInstance.db;
}
