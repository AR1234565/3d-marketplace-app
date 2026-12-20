import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { createSupabaseServerClient } from '@/lib/supabaseServer';
import { getUserFromRequest } from '@/lib/authServer';
import { z } from 'zod';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { signPath } from '@/lib/signedUrl';
import { toStoragePathFromRow } from '@/lib/path';
import { createLogger } from "@/lib/logger";
import {
  applyModelFilters,
  applyModelSort,
  buildModelSelect,
  hasModelCategoryColumn,
  parseModelListFilters,
  resolveModelIdFilter,
} from "@/lib/modelFilters";

const log = createLogger("api.models");

const CreateModelSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().max(10000).optional().default(''),
  price_cents: z.number().int().min(0).default(0),
});

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const scope = url.searchParams.get('scope') ?? 'live';
    const page = Math.max(1, parseInt(url.searchParams.get('page') || '1', 10) || 1);
    const limitRaw = parseInt(url.searchParams.get('limit') || '12', 10) || 12;
    const limit = Math.min(Math.max(limitRaw, 1), 60);
    const offset = (page - 1) * limit;

    const filters = parseModelListFilters(url);
    const hasCategory = await hasModelCategoryColumn();
    const select = buildModelSelect(hasCategory);

    // Tag/format filters resolve to an id set first: filtering through the
    // embedded model_files join would leave only the matching files attached,
    // which blanks out every card's thumbnail. See lib/modelFilters.ts.
    const allowedIds = await resolveModelIdFilter(filters);
    if (allowedIds && allowedIds.length === 0) {
      return NextResponse.json(
        { data: [], total: 0, page, limit, totalPages: 0 },
        { status: 200 }
      );
    }

    let userId: string | undefined;
    if (scope === 'mine') {
      const user = await getUserFromRequest(req);
      if (!user) {
        return NextResponse.json(
          { data: [], total: 0, page: 1, limit, totalPages: 0 },
          { status: 200 }
        );
      }
      userId = user.id;
    }

    const filterOpts = { filters, scope, userId, allowedIds, hasCategory };

    // Count and data must share identical filters, otherwise `total` and
    // `totalPages` describe a different result set than the rendered page.
    const { count, error: countError } = await applyModelFilters(
      supabaseAdmin.from('models').select('*', { count: 'exact', head: true }),
      filterOpts
    );
    if (countError) {
      log.error('GET /api/models count error:', { detail: countError });
    }

    let q = applyModelFilters(supabaseAdmin.from('models').select(select), filterOpts);
    q = applyModelSort(q, filters.sort).range(offset, offset + limit - 1);

    const { data, error } = await q;
    if (error) {
      log.error('GET /api/models query error:', { detail: error });
      // Fail loudly on purpose. This route used to return 200 + an empty list
      // for *any* database error, which made an unreachable or deleted database
      // render as "no models published yet" — indistinguishable in the UI from
      // a genuinely empty catalogue. See docs/INCIDENTS.md.
      return NextResponse.json({
        error: 'Could not load models: the database is unreachable.',
        code: error.code || 'DB_ERROR',
        data: [],
        total: 0,
        page,
        limit,
        totalPages: 0,
      }, { status: 503 });
    }

    const items = Array.isArray(data) ? data : [];
    const result = await Promise.all(items.map(async (m: any) => {
      const files = Array.isArray(m.model_files) ? m.model_files : [];
      const pick = (t: string) => files.find((f: any) => f?.file_type === t)?.storage_path || null;

      const thumb = pick('thumbnail') ?? pick('optimized') ?? pick('original');
      let thumbnail_signed_url: string | null = null;
      if (thumb) {
        try {
          thumbnail_signed_url = await signPath(thumb, 600);
        } catch (signError: any) {
          // A missing storage object must not take down the whole listing.
          log.warn('thumbnail signing failed', { detail: signError?.message || signError });
        }
      }

      return {
        id: m.id,
        title: m.title,
        description: m.description,
        price_cents: m.price_cents,
        status: m.status,
        owner_id: m.owner_id,
        created_at: m.created_at,
        polygon_count: m.polygon_count ?? null,
        view_count: m.view_count ?? 0,
        average_rating: m.average_rating ?? null,
        category: hasCategory ? m.category ?? null : null,
        thumbnail_signed_url, // may be null; UI must fallback
      };
    }));

    const total = count || 0;
    const totalPages = Math.ceil(total / limit);

    return NextResponse.json({ 
      data: result, 
      total, 
      page, 
      limit, 
      totalPages 
    }, { status: 200 });
  } catch (e: any) {
    log.error('GET /api/models exception:', { detail: e?.message || e });
    return NextResponse.json({ 
      error: 'Could not load models: unexpected server error.',
      code: 'INTERNAL',
      data: [], 
      total: 0, 
      page: 1, 
      limit: 12, 
      totalPages: 0 
    }, { status: 500 });
  }
}

/**
 * Creates a new model for the authenticated user with DRAFT status
 */
export async function POST(req: Request) {
  try {
    // Use the working authentication method
    const user = await getUserFromRequest(req);
    
    log.debug('POST /api/models - Auth check:', { 
      hasUser: !!user,
      userId: user?.id
    });
    
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    // Parse and validate request body
    let body;
    try {
      body = await req.json();
      log.debug('POST /api/models - Request body:', { detail: body });
      log.debug('POST /api/models - Body type:', { details: [typeof body, 'Keys:', Object.keys(body)] });
    } catch (parseError) {
      log.debug('POST /api/models - JSON parse error:', { detail: parseError });
      return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
    }
    
    const validation = CreateModelSchema.safeParse(body);
    if (!validation.success) {
      log.debug('POST /api/models - Validation error:', { detail: validation.error.issues });
      return NextResponse.json({ 
        error: 'Invalid request data', 
        details: validation.error.issues,
        received: body 
      }, { status: 400 });
    }

    const { title, description, price_cents } = validation.data;

    // Insert new model using admin client (bypasses RLS)
    log.debug('POST /api/models - Inserting model:', { title, description, price_cents, owner_id: user.id });
    
    const { data, error } = await supabaseAdmin
      .from('models')
      .insert({
        title,
        description,
        price_cents,
        status: 'DRAFT',
        owner_id: user.id,
      })
      .select('id')
      .single();

    if (error) {
      log.debug('POST /api/models - Database error:', { detail: error });
      return NextResponse.json({ error: 'Failed to create model', details: error.message }, { status: 400 });
    }

    return NextResponse.json({ id: data.id }, { status: 201 });
  } catch (e: any) {
    log.error('POST /api/models exception:', { detail: e?.message || e });
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export function OPTIONS() {
  return new Response(null, { status: 204 });
}