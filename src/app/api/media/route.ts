import { NextResponse } from 'next/server';
import { z } from 'zod';
import { FieldValue } from '@/config/firestore-field-value';
import { getAdminDb } from '@/config/firebase-admin';
import { cloudinary, isCloudinaryConfigured } from '@/config/cloudinary';
import { requireAuth } from '@/lib/access-control';
import { checkDistributedRateLimit } from '@/lib/rate-limit';
import type { MediaItem } from '@/types';

const uploadSchema = z.object({
  mediaId: z.string().min(1).max(128).regex(/^[a-zA-Z0-9_-]+$/),
  uploaderId: z.string().min(1).max(128).optional(),
  fileName: z.string().min(1).max(200),
  mimeType: z.enum([
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/avif',
    'application/pdf',
  ]),
  sizeBytes: z.number().positive().max(10 * 1024 * 1024), // Max 10 MB raw
  base64: z.string().min(10).max(14_000_000),
});

const MAX_RAW_UPLOAD_BYTES = 10 * 1024 * 1024;
const MAX_FIRESTORE_FALLBACK_BYTES = 700 * 1024;

function matchesMagicBytes(buf: Buffer, mimeType: string): boolean {
  if (buf.length < 4) return false;
  switch (mimeType) {
    case 'image/jpeg':
      return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
    case 'image/png':
      return (
        buf.length >= 8 &&
        buf[0] === 0x89 &&
        buf[1] === 0x50 &&
        buf[2] === 0x4e &&
        buf[3] === 0x47 &&
        buf[4] === 0x0d &&
        buf[5] === 0x0a &&
        buf[6] === 0x1a &&
        buf[7] === 0x0a
      );
    case 'image/webp':
      return (
        buf.length >= 12 &&
        buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
        buf.subarray(8, 12).toString('ascii') === 'WEBP'
      );
    case 'image/avif':
      return (
        buf.length >= 12 &&
        buf.subarray(4, 8).toString('ascii') === 'ftyp' &&
        (buf.subarray(8, 12).toString('ascii') === 'avif' ||
          buf.subarray(8, 12).toString('ascii') === 'avis')
      );
    case 'application/pdf':
      return buf.length >= 5 && buf.subarray(0, 5).toString('ascii') === '%PDF-';
    default:
      return false;
  }
}

export async function POST(request: Request) {
  const authResult = await requireAuth(request);
  if (!authResult.success) {
    return authResult.response;
  }

  const { actor } = authResult;
  const rate = await checkDistributedRateLimit(`media-upload:${actor.uid}`, 30, 10 * 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: 'Upload rate limit exceeded. Please wait before uploading more files.' },
      { status: 429, headers: { 'Retry-After': String(rate.retryAfterSec) } }
    );
  }

  try {
    const body = await request.json().catch(() => null);
    const parsed = uploadSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid upload payload' },
        { status: 400 }
      );
    }

    const { mediaId, fileName, mimeType, base64 } = parsed.data;
    const uploaderId = actor.uid;
    const isStaff = actor.role === 'ADMIN' || actor.role === 'EDITOR' || actor.isBootstrapAdmin;

    const cleanBase64 = base64.replace(/^data:[^;]+;base64,/, '').trim();
    const decodedBuffer = Buffer.from(cleanBase64, 'base64');
    const actualSizeBytes = decodedBuffer.byteLength;

    if (actualSizeBytes <= 0 || actualSizeBytes > MAX_RAW_UPLOAD_BYTES) {
      return NextResponse.json(
        { error: 'Decoded upload payload exceeds maximum allowed size (10 MB).' },
        { status: 413 }
      );
    }

    if (!matchesMagicBytes(decodedBuffer, mimeType)) {
      return NextResponse.json(
        { error: 'File contents do not match the declared MIME type.' },
        { status: 400 }
      );
    }

    const db = getAdminDb();
    if (db) {
      const [existingMeta, existingFile] = await Promise.all([
        db.collection('media').doc(mediaId).get().catch(() => null),
        db.collection('mediaFiles').doc(mediaId).get().catch(() => null),
      ]);
      const existingOwner =
        (existingMeta?.exists ? (existingMeta.data()?.uploaderId as string | undefined) : undefined) ||
        (existingFile?.exists ? (existingFile.data()?.uploaderId as string | undefined) : undefined);

      if ((existingMeta?.exists || existingFile?.exists) && !isStaff && existingOwner !== uploaderId) {
        return NextResponse.json(
          { error: 'Forbidden: Media ID is already owned by another account.' },
          { status: 403 }
        );
      }
    }

    if (!isCloudinaryConfigured() && actualSizeBytes > MAX_FIRESTORE_FALLBACK_BYTES) {
      return NextResponse.json(
        { error: 'Fallback storage upload exceeds 700 KB limit.' },
        { status: 413 }
      );
    }

    let url = `/api/media/${mediaId}`;
    let storagePath = `firestore://${mediaId}`;
    let uploadedSizeBytes = actualSizeBytes;

    // 1. Primary: Upload to Cloudinary if configured
    if (isCloudinaryConfigured()) {
      const uploadResult = await cloudinary.uploader.upload(
        `data:${mimeType};base64,${cleanBase64}`,
        {
          folder: 'eihouseindia',
          public_id: mediaId,
          resource_type: mimeType === 'application/pdf' ? 'raw' : 'image',
          overwrite: true,
        }
      );

      url = uploadResult.secure_url;
      storagePath = `cloudinary://${uploadResult.public_id}`;
      uploadedSizeBytes = uploadResult.bytes || actualSizeBytes;
    }

    // 2. Persist metadata in Firestore database
    if (db) {
      // If Cloudinary is NOT configured, store raw base64 payload as fallback in Firestore
      if (!isCloudinaryConfigured()) {
        await db.collection('mediaFiles').doc(mediaId).set({
          id: mediaId,
          uploaderId,
          data: cleanBase64,
          mimeType,
          sizeBytes: actualSizeBytes,
          createdAt: FieldValue.serverTimestamp(),
        });
      }

      await db.collection('media').doc(mediaId).set({
        id: mediaId,
        uploaderId,
        url,
        storagePath,
        fileName,
        mimeType,
        sizeBytes: uploadedSizeBytes,
        createdAt: FieldValue.serverTimestamp(),
      });
    }

    const mediaItem: MediaItem = {
      id: mediaId,
      uploaderId,
      url,
      storagePath,
      fileName,
      mimeType,
      sizeBytes: uploadedSizeBytes,
      createdAt: new Date().toISOString(),
    };

    return NextResponse.json({ media: mediaItem }, { status: 201 });
  } catch (error) {
    console.error('Failed to save media:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Media upload failed' },
      { status: 500 }
    );
  }
}
