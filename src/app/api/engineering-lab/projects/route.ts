import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import {
  CURATED_COMMUNITY_PROJECTS,
  CommunityProject,
} from '@/modules/engineering-lab/community/community-projects';
import { getAdminDb } from '@/config/firebase-admin';
import { requireAuth } from '@/lib/access-control';
import { safeApiError } from '@/lib/api-error';
import { checkDistributedRateLimit } from '@/lib/rate-limit';

const MAX_CACHED_PROJECTS = 200;

const publishProjectSchema = z.object({
  title: z.string().trim().min(2).max(100),
  description: z.string().trim().max(500).optional(),
  author: z.string().trim().max(60).optional(),
  category: z.enum(['mcu', 'analog', 'sensors', 'power', 'audio', 'community']).optional(),
  tags: z.array(z.string().trim().max(40)).max(6).optional(),
  projectData: z
    .object({
      components: z.array(z.unknown()).max(500),
      wires: z.array(z.unknown()).max(2000),
    })
    .passthrough(),
});

// In-memory fallback cache for instant reliability
const inMemoryCommunityProjects = new Map<string, CommunityProject>(
  CURATED_COMMUNITY_PROJECTS.map((p) => [p.id, p])
);

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const projectId = searchParams.get('id');
    const category = searchParams.get('category');
    const search = searchParams.get('search')?.toLowerCase().trim();

    // 1. Single Project Lookup
    if (projectId) {
      // Check in-memory / curated cache first
      if (inMemoryCommunityProjects.has(projectId)) {
        return NextResponse.json(
          {
            success: true,
            project: inMemoryCommunityProjects.get(projectId),
          },
          {
            headers: {
              'Cache-Control': 'public, s-maxage=120, stale-while-revalidate=600',
            },
          }
        );
      }

      // Check Firestore if configured
      const firestore = getAdminDb();
      if (firestore) {
        try {
          const docRef = firestore.collection('lab_community_projects').doc(projectId);
          const snap = await docRef.get();
          if (snap.exists) {
            const { authorUid: _hiddenAuthorUid, ...publicData } = snap.data() as Record<string, unknown>;
            const data = publicData as unknown as CommunityProject;
            return NextResponse.json(
              { success: true, project: data },
              {
                headers: {
                  'Cache-Control': 'public, s-maxage=120, stale-while-revalidate=600',
                },
              }
            );
          }
        } catch (dbErr) {
          console.warn('[API] Firestore project read fallback:', dbErr);
        }
      }

      return NextResponse.json(
        { success: false, error: 'Project not found' },
        { status: 404 }
      );
    }

    // 2. Project List Query
    let allProjects: CommunityProject[] = Array.from(inMemoryCommunityProjects.values());

    const firestore = getAdminDb();
    if (firestore) {
      try {
        const snap = await firestore
          .collection('lab_community_projects')
          .orderBy('createdAt', 'desc')
          .limit(50)
          .get();

        const dbProjects: CommunityProject[] = [];
        snap.forEach((doc) => {
          const { authorUid: _hiddenAuthorUid, ...publicData } = doc.data() as Record<string, unknown>;
          dbProjects.push({ id: doc.id, ...(publicData as Omit<CommunityProject, 'id'>) });
        });

        // Combine DB projects and curated templates, deduplicating by ID
        const existingIds = new Set(dbProjects.map((p) => p.id));
        allProjects = [
          ...dbProjects,
          ...Array.from(inMemoryCommunityProjects.values()).filter((p) => !existingIds.has(p.id)),
        ];
      } catch (dbErr) {
        console.warn('[API] Firestore projects list query fallback:', dbErr);
      }
    }

    // Filter by Category
    if (category && category !== 'all') {
      allProjects = allProjects.filter((p) => p.category === category);
    }

    // Filter by Search Term
    if (search) {
      allProjects = allProjects.filter(
        (p) =>
          p.title.toLowerCase().includes(search) ||
          p.description.toLowerCase().includes(search) ||
          p.author.toLowerCase().includes(search) ||
          p.tags.some((t) => t.toLowerCase().includes(search))
      );
    }

    return NextResponse.json(
      {
        success: true,
        count: allProjects.length,
        projects: allProjects,
      },
      {
        headers: {
          'Cache-Control': 'public, s-maxage=120, stale-while-revalidate=600',
        },
      }
    );
  } catch (err: unknown) {
    return safeApiError(err, 'Failed to retrieve community projects.', 'engineering-lab/projects/get', 500, {
      extra: { success: false },
    });
  }
}

export async function POST(request: NextRequest) {
  const authResult = await requireAuth(request);
  if (!authResult.success) {
    return authResult.response;
  }

  const rate = await checkDistributedRateLimit(
    `lab-projects:${authResult.actor.uid}`,
    10,
    10 * 60 * 1000
  );
  if (!rate.allowed) {
    return NextResponse.json(
      { success: false, error: 'Too many project publish attempts. Please wait a few minutes.' },
      { status: 429, headers: { 'Retry-After': String(rate.retryAfterSec) } }
    );
  }

  const origin = request.headers.get('origin') || '';
  const host = request.headers.get('host') || '';
  if (origin && host) {
    try {
      if (new URL(origin).host !== host) {
        return NextResponse.json({ success: false, error: 'Forbidden cross-origin publish.' }, { status: 403 });
      }
    } catch {
      return NextResponse.json({ success: false, error: 'Invalid Origin header.' }, { status: 403 });
    }
  }

  try {
    const rawText = await request.text();
    if (rawText.length > 512 * 1024) {
      return NextResponse.json(
        { success: false, error: 'Project payload exceeds 512 KB limit.' },
        { status: 413 }
      );
    }

    let rawBody: unknown;
    try {
      rawBody = JSON.parse(rawText);
    } catch {
      return NextResponse.json({ success: false, error: 'Invalid JSON payload.' }, { status: 400 });
    }

    const parsed = publishProjectSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: parsed.error.issues[0]?.message || 'Missing or invalid project data (title, components, wires)',
        },
        { status: 400 }
      );
    }

    const { title, description, author, category, tags, projectData } = parsed.data;

    const uniqueId = `proj_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const nowIso = new Date().toISOString();

    const newProject: CommunityProject = {
      id: uniqueId,
      title,
      description: description || 'Community electronics lab project created on EI House Lab.',
      author: author || 'Community Engineer',
      category: category || 'community',
      tags: tags && tags.length > 0 ? tags : ['Community', 'VirtualLab'],
      likes: 1,
      views: 1,
      featured: false,
      createdAt: nowIso,
      updatedAt: nowIso,
      projectData: {
        ...(projectData as unknown as CommunityProject['projectData']),
        id: uniqueId,
        title,
      },
    };

    // Store in bounded in-memory cache
    if (inMemoryCommunityProjects.size >= MAX_CACHED_PROJECTS) {
      const oldestKey = inMemoryCommunityProjects.keys().next().value;
      if (oldestKey) inMemoryCommunityProjects.delete(oldestKey);
    }
    inMemoryCommunityProjects.set(uniqueId, newProject);

    // Save to Firestore if configured
    const firestore = getAdminDb();
    if (firestore) {
      try {
        await firestore.collection('lab_community_projects').doc(uniqueId).set({
          ...newProject,
          authorUid: authResult.actor.uid,
        });
      } catch (dbErr) {
        console.warn('[API] Firestore project write fallback:', dbErr);
      }
    }

    return NextResponse.json({
      success: true,
      projectId: uniqueId,
      project: newProject,
      shareUrl: `/engineering-lab?project=${uniqueId}`,
      message: 'Project published successfully to EI House Community Hub!',
    });
  } catch (err: unknown) {
    return safeApiError(err, 'Failed to publish project.', 'engineering-lab/projects/post', 500, {
      extra: { success: false },
    });
  }
}
