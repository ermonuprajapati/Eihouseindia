import { NextResponse } from 'next/server';
import { z } from 'zod';
import { FieldValue } from 'firebase-admin/firestore';
import { getAdminDb } from '@/config/firebase-admin';
import { cloudinary, isCloudinaryConfigured } from '@/config/cloudinary';
import { requireAuth } from '@/lib/access-control';
import { checkRateLimit } from '@/lib/rate-limit';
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

export async function POST(request: Request) {
  const authResult = await requireAuth(request);
  if (!authResult.success) {
    return authResult.response;
  }

  const { actor } = authResult;
  const rate = checkRateLimit(`media-upload:${actor.uid}`, 30, 10 * 60 * 1000);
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

    const { mediaId, fileName, mimeType, sizeBytes, base64 } = parsed.data;
    const uploaderId = actor.uid;

    let url = `/api/media/${mediaId}`;
    let storagePath = `firestore://${mediaId}`;
    let uploadedSizeBytes = sizeBytes;

    // 1. Primary: Upload to Cloudinary if configured
    if (isCloudinaryConfigured()) {
      const uploadResult = await cloudinary.uploader.upload(
        `data:${mimeType};base64,${base64}`,
        {
          folder: 'eihouseindia',
          public_id: mediaId,
          resource_type: mimeType === 'application/pdf' ? 'raw' : 'image',
          overwrite: true,
        }
      );

      url = uploadResult.secure_url;
      storagePath = `cloudinary://${uploadResult.public_id}`;
      uploadedSizeBytes = uploadResult.bytes || sizeBytes;
    }

    // 2. Persist metadata in Firestore database
    const db = getAdminDb();
    if (db) {
      // If Cloudinary is NOT configured, store raw base64 payload as fallback in Firestore
      if (!isCloudinaryConfigured()) {
        await db.collection('mediaFiles').doc(mediaId).set({
          id: mediaId,
          uploaderId,
          data: base64,
          mimeType,
          sizeBytes,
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
