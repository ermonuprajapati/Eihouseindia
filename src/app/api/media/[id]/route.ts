import { NextResponse } from 'next/server';
import { getAdminDb } from '@/config/firebase-admin';
import { cloudinary, isCloudinaryConfigured } from '@/config/cloudinary';
import { requireAuth } from '@/lib/access-control';
import { checkDistributedRateLimit, getClientIp } from '@/lib/rate-limit';

const SAFE_RASTER_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/avif',
  'image/gif',
]);

const ALLOWED_REDIRECT_HOSTS = new Set([
  'res.cloudinary.com',
  'firebasestorage.googleapis.com',
  'eihouseindia.firebasestorage.app',
  'lh3.googleusercontent.com',
]);

function isAllowedMediaRedirectUrl(rawUrl: unknown): rawUrl is string {
  if (typeof rawUrl !== 'string') return false;
  try {
    const parsed = new URL(rawUrl);
    return (
      parsed.protocol === 'https:' &&
      ALLOWED_REDIRECT_HOSTS.has(parsed.hostname.toLowerCase())
    );
  } catch {
    return false;
  }
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const rate = await checkDistributedRateLimit(`media-get:${getClientIp(request)}`, 180, 5 * 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: 'Too many media requests. Please wait shortly.' },
      { status: 429, headers: { 'Retry-After': String(rate.retryAfterSec) } }
    );
  }
  try {
    const { id } = await params;
    if (!id || !/^[a-zA-Z0-9_-]+$/.test(id)) {
      return NextResponse.json({ error: 'Invalid media ID' }, { status: 400 });
    }

    const db = getAdminDb();
    if (!db) {
      return NextResponse.json({ error: 'Database service unavailable' }, { status: 503 });
    }

    // 1. Check legacy mediaFiles collection first
    const docSnap = await db.collection('mediaFiles').doc(id).get();
    if (docSnap.exists) {
      const data = docSnap.data();
      if (data?.data) {
        const mimeType = (data.mimeType as string) || 'image/jpeg';
        const buffer = Buffer.from(data.data as string, 'base64');
        const headers: Record<string, string> = {
          'Content-Type': mimeType,
          'Content-Length': buffer.length.toString(),
          'Cache-Control': 'public, max-age=31536000, immutable',
          'X-Content-Type-Options': 'nosniff',
        };
        if (!SAFE_RASTER_TYPES.has(mimeType)) {
          headers['Content-Security-Policy'] = "sandbox; default-src 'none'";
          headers['Content-Disposition'] =
            mimeType === 'image/svg+xml'
              ? `attachment; filename="${id}.svg"`
              : `attachment; filename="${id}"`;
        }

        return new Response(buffer, {
          status: 200,
          headers,
        });
      }
    }

    // 2. Check media metadata collection to redirect to trusted CDN if available
    const metaSnap = await db.collection('media').doc(id).get();
    if (metaSnap.exists) {
      const metaData = metaSnap.data();
      if (isAllowedMediaRedirectUrl(metaData?.url)) {
        return NextResponse.redirect(metaData.url, { status: 307 });
      }
    }

    return NextResponse.json({ error: 'Media not found' }, { status: 404 });
  } catch (error) {
    console.error('Failed to serve media:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Error retrieving media' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const authResult = await requireAuth(request);
  if (!authResult.success) {
    return authResult.response;
  }

  const { actor } = authResult;
  const rate = await checkDistributedRateLimit(`media-delete:${actor.uid}`, 40, 10 * 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: 'Too many delete requests. Please wait shortly.' },
      { status: 429, headers: { 'Retry-After': String(rate.retryAfterSec) } }
    );
  }
  const isStaff = actor.role === 'ADMIN' || actor.role === 'EDITOR' || actor.isBootstrapAdmin;

  try {
    const { id } = await params;
    if (!id || !/^[a-zA-Z0-9_-]+$/.test(id)) {
      return NextResponse.json({ error: 'Invalid media ID' }, { status: 400 });
    }

    const db = getAdminDb();
    let cloudinaryPublicId = `eihouseindia/${id}`;

    if (db) {
      const [metaDoc, fileDoc] = await Promise.all([
        db.collection('media').doc(id).get().catch(() => null),
        db.collection('mediaFiles').doc(id).get().catch(() => null),
      ]);

      const ownerId =
        (metaDoc?.exists ? (metaDoc.data()?.uploaderId as string | undefined) : undefined) ||
        (fileDoc?.exists ? (fileDoc.data()?.uploaderId as string | undefined) : undefined);

      if (!isStaff && (!ownerId || ownerId !== actor.uid)) {
        return NextResponse.json(
          { error: 'Forbidden: Only the media owner or editorial staff can delete this asset.' },
          { status: 403 }
        );
      }

      if (metaDoc?.exists) {
        const storagePath = metaDoc.data()?.storagePath;
        if (typeof storagePath === 'string' && storagePath.startsWith('cloudinary://')) {
          cloudinaryPublicId = storagePath.replace('cloudinary://', '');
        }
      }
    } else if (!isStaff) {
      return NextResponse.json(
        { error: 'Service Unavailable: Cannot verify asset ownership.' },
        { status: 503 }
      );
    }

    if (isCloudinaryConfigured()) {
      await cloudinary.uploader.destroy(cloudinaryPublicId).catch(() => undefined);
    }

    if (db) {
      await Promise.all([
        db.collection('mediaFiles').doc(id).delete().catch(() => undefined),
        db.collection('media').doc(id).delete().catch(() => undefined),
      ]);
    }

    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    console.error('Failed to delete media:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Error deleting media' },
      { status: 500 }
    );
  }
}
