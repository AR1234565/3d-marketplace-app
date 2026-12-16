import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { createSupabaseServerClient } from '@/lib/supabaseServer';
import { getUserFromRequest } from '@/lib/authServer';
import { z } from 'zod';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { signPath } from '@/lib/signedUrl';
import { toStoragePathFromRow } from '@/lib/path';
import { createLogger } from "@/lib/logger";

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
    const page = parseInt(url.searchParams.get('page') || '1');
    const limit = parseInt(url.searchParams.get('limit') || '12');
    const offset = (page - 1) * limit;

    const select = `
      id, title, description, price_cents, status, owner_id, created_at,
      model_files:model_files!left(storage_path, file_type)
    `;

    // Build base query for counting
    let countQuery = supabaseAdmin.from('models').select('*', { count: 'exact', head: true });
    if (scope === 'live') countQuery = countQuery.eq('status', 'LIVE');
    else if (scope === 'mine') {
      const user = await getUserFromRequest(req);
      if (!user) {
        return NextResponse.json({ data: [], total: 0, page: 1, limit, totalPages: 0 }, { status: 200 });
      }
      countQuery = countQuery.eq('owner_id', user.id);
    }

    // Get total count
    const { count, error: countError } = await countQuery;
    if (countError) {
      log.error('GET /api/models count error:', { detail: countError });
    }

    // Build query for data - IMPORTANT: Filter BEFORE applying range/pagination
    let q = supabaseAdmin.from('models').select(select);

    if (scope === 'live') {
      q = q.eq('status', 'LIVE');
    } else if (scope === 'mine') {
      // Get the authenticated user and filter by their models
      const user = await getUserFromRequest(req);
      if (!user) {
        return NextResponse.json({ data: [], total: 0, page: 1, limit, totalPages: 0 }, { status: 200 });
      }
      q = q.eq('owner_id', user.id);
    }

    // Apply ordering and pagination AFTER filtering
    q = q.order('created_at', { ascending: false }).range(offset, offset + limit - 1);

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
      const thumbnail_signed_url = thumb ? await signPath(thumb, 600) : null;

      return {
        id: m.id,
        title: m.title,
        description: m.description,
        price_cents: m.price_cents,
        status: m.status,
        owner_id: m.owner_id,
        created_at: m.created_at,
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