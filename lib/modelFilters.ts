/**
 * Shared parsing/filtering for the model listing endpoint (GET /api/models).
 *
 * Extracted from the route so the marketplace sidebar has exactly one source of
 * truth for which query params exist, and so other listings can reuse it.
 *
 * Tag and format filtering are resolved to a set of model ids first, then
 * applied as `id in (...)`. That is deliberate: filtering through the embedded
 * `model_files` join with `!inner` would restrict the embedded rows to the
 * matching files only, leaving `pick('thumbnail')` with nothing to find and
 * blanking every card's image.
 */
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { createLogger } from '@/lib/logger';

const log = createLogger('lib.modelFilters');

export const MODEL_LIST_SORTS = [
  'popular',
  'newest',
  'oldest',
  'price_asc',
  'price_desc',
  'rating',
] as const;

export type ModelListSort = (typeof MODEL_LIST_SORTS)[number];

export interface ModelListFilters {
  q: string;
  categories: string[];
  formats: string[];
  tags: string[];
  minPrice: number | null;
  maxPrice: number | null;
  minPoly: number | null;
  maxPoly: number | null;
  sort: ModelListSort;
}

/** Upper bound on the id set we will put in a single `in (...)` clause. */
const MAX_ID_FILTER = 500;

function parseList(url: URL, name: string): string[] {
  const out = new Set<string>();
  for (const raw of url.searchParams.getAll(name)) {
    for (const part of raw.split(',')) {
      const value = part.trim();
      if (value) out.add(value);
    }
  }
  return [...out];
}

function numberOrNull(value: string | null): number | null {
  if (value === null || value.trim() === '') return null;
  const n = Number(value);
  return Number.isFinite(n) ? Math.trunc(n) : null;
}

/**
 * PostgREST's `or()` treats commas and parentheses as delimiters, so a search
 * term containing them would break the filter. Strip those and cap the length.
 */
function safeTerm(value: string | null): string {
  if (!value) return '';
  return value.replace(/[,()*"\\]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 100);
}

export function parseModelListFilters(url: URL): ModelListFilters {
  const sortParam = url.searchParams.get('sort') ?? 'popular';
  const sort = (MODEL_LIST_SORTS as readonly string[]).includes(sortParam)
    ? (sortParam as ModelListSort)
    : 'popular';

  return {
    q: safeTerm(url.searchParams.get('q')),
    // `category` is singular per-checkbox; `categories` also accepted for callers.
    categories: [...parseList(url, 'category'), ...parseList(url, 'categories')],
    formats: parseList(url, 'format').map((f) => f.replace(/^\./, '').toLowerCase()),
    tags: parseList(url, 'tag').map((t) => t.toLowerCase()),
    minPrice: numberOrNull(url.searchParams.get('minPrice')),
    maxPrice: numberOrNull(url.searchParams.get('maxPrice')),
    minPoly: numberOrNull(url.searchParams.get('minPoly')),
    maxPoly: numberOrNull(url.searchParams.get('maxPoly')),
    sort,
  };
}

/**
 * Resolve tag/format filters to a list of model ids.
 * Returns null when neither filter is active (meaning: no id restriction).
 */
export async function resolveModelIdFilter(
  filters: ModelListFilters
): Promise<string[] | null> {
  const sets: string[][] = [];

  if (filters.tags.length) {
    const { data, error } = await supabaseAdmin
      .from('model_tags')
      .select('model_id')
      .in('tag', filters.tags)
      .limit(MAX_ID_FILTER);
    if (error) {
      log.warn('tag filter failed', { detail: error.message });
    } else {
      sets.push([...new Set((data || []).map((r: any) => r.model_id).filter(Boolean))]);
    }
  }

  if (filters.formats.length) {
    // ilike so 'FBX' from the UI matches 'fbx' in storage.
    const orClause = filters.formats
      .map((f) => `format.ilike.${f.replace(/[,()]/g, '')}`)
      .join(',');
    const { data, error } = await supabaseAdmin
      .from('model_files')
      .select('model_id')
      .or(orClause)
      .limit(MAX_ID_FILTER);
    if (error) {
      log.warn('format filter failed', { detail: error.message });
    } else {
      sets.push([...new Set((data || []).map((r: any) => r.model_id).filter(Boolean))]);
    }
  }

  if (!sets.length) return null;

  // AND semantics across filter types: a model must satisfy every active filter.
  let acc = new Set(sets[0]);
  for (const next of sets.slice(1)) {
    const n = new Set(next);
    acc = new Set([...acc].filter((id) => n.has(id)));
  }
  return [...acc];
}

let categoryColumn: boolean | null = null;

/**
 * `models.category` was added in db/sql/phase5_add_model_category.sql. Probing
 * once per process keeps the endpoint working against a database that has not
 * had that migration applied, instead of failing the whole listing.
 */
export async function hasModelCategoryColumn(): Promise<boolean> {
  if (categoryColumn !== null) return categoryColumn;
  const { error } = await supabaseAdmin.from('models').select('category').limit(1);
  categoryColumn = !error;
  if (error) {
    log.warn(
      'models.category is unavailable; run db/sql/phase5_add_model_category.sql',
      { detail: error.message }
    );
  }
  return categoryColumn;
}

export function buildModelSelect(hasCategory: boolean): string {
  return `
      id, title, description, price_cents, status, owner_id, created_at,
      polygon_count, view_count, average_rating${hasCategory ? ', category' : ''},
      model_files:model_files!left(storage_path, file_type, format)
    `;
}

export function applyModelFilters(
  query: any,
  opts: {
    filters: ModelListFilters;
    scope: string;
    userId?: string;
    allowedIds: string[] | null;
    hasCategory: boolean;
  }
): any {
  const { filters, scope, userId, allowedIds, hasCategory } = opts;
  let q = query;

  if (scope === 'live') q = q.eq('status', 'LIVE');
  else if (scope === 'mine' && userId) q = q.eq('owner_id', userId);

  if (filters.q) {
    q = q.or(`title.ilike.%${filters.q}%,description.ilike.%${filters.q}%`);
  }
  if (hasCategory && filters.categories.length) {
    q = q.in('category', filters.categories);
  }
  if (filters.minPrice !== null) q = q.gte('price_cents', filters.minPrice);
  if (filters.maxPrice !== null) q = q.lte('price_cents', filters.maxPrice);
  if (filters.minPoly !== null) q = q.gte('polygon_count', filters.minPoly);
  if (filters.maxPoly !== null) q = q.lte('polygon_count', filters.maxPoly);
  if (allowedIds) q = q.in('id', allowedIds);

  return q;
}

export function applyModelSort(query: any, sort: ModelListSort): any {
  switch (sort) {
    case 'newest':
      return query.order('created_at', { ascending: false });
    case 'oldest':
      return query.order('created_at', { ascending: true });
    case 'price_asc':
      return query.order('price_cents', { ascending: true });
    case 'price_desc':
      return query.order('price_cents', { ascending: false });
    case 'rating':
      return query
        .order('average_rating', { ascending: false })
        .order('created_at', { ascending: false });
    case 'popular':
    default:
      return query
        .order('view_count', { ascending: false })
        .order('created_at', { ascending: false });
  }
}
