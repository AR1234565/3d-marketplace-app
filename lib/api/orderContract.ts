import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { signPath } from '@/lib/signedUrl';

/** Canonical order payload shared by list + detail APIs */
export type OrderItemContract = {
  id: string;
  order_id: string;
  model_id: string;
  model_title: string;
  quantity: number;
  price_cents: number;
  subtotal_cents: number;
  /** Unit price in major currency units (e.g. USD dollars) */
  unit_price: number;
  /** Line total in major currency units */
  line_total: number;
  /** Present when detail endpoint signed a download URL */
  download_url?: string | null;
  model: {
    id: string;
    title: string;
    description?: string | null;
    thumbnail_url?: string | null;
    owner: { id: string; display_name: string };
  } | null;
};

export type OrderContract = {
  id: string;
  user_id: string;
  status: string;
  currency: string;
  total_amount_cents: number;
  /** Total in major currency units (e.g. USD dollars) */
  total_amount: number;
  created_at: string;
  updated_at: string;
  order_items: OrderItemContract[];
};

function centsToAmount(cents: number | null | undefined): number {
  return Number(cents ?? 0) / 100;
}

function displayNameFromProfile(p: {
  display_name?: string | null;
  first_name?: string | null;
  last_name?: string | null;
}): string {
  const dn = p.display_name?.trim();
  if (dn) return dn;
  const parts = [p.first_name, p.last_name].filter(Boolean).join(' ').trim();
  return parts || 'Creator';
}

/** PostgREST may type `models` on a FK as object | object[] */
function oneModel(
  m: { id: string; title?: string; description?: string | null; owner_id?: string; model_files?: unknown; profiles?: unknown } | null | undefined
): (typeof m & { profiles?: unknown }) | null {
  if (m == null) return null;
  if (Array.isArray(m)) return (m[0] as typeof m) ?? null;
  return m;
}

function oneProfile(
  p: { id?: string; display_name?: string | null; first_name?: string | null; last_name?: string | null } | unknown[] | null | undefined
): { id: string; display_name?: string | null; first_name?: string | null; last_name?: string | null } | null {
  if (p == null) return null;
  if (Array.isArray(p)) return (p[0] as { id: string }) ?? null;
  return p as { id: string; display_name?: string | null; first_name?: string | null; last_name?: string | null };
}

async function thumbnailUrlForModel(model: {
  model_files?: { storage_path?: string; file_type?: string }[] | null;
}): Promise<string | null> {
  const files = Array.isArray(model.model_files) ? model.model_files : [];
  const thumb = files.find((f) => f?.file_type === 'thumbnail');
  const path = thumb?.storage_path;
  if (!path) return null;
  return signPath(path, 600);
}

export type RawOrderItemRow = {
  id: string;
  order_id: string;
  model_id: string;
  model_title: string;
  quantity: number;
  price_cents: number;
  subtotal_cents: number;
  models?: unknown;
  download_url?: string | null;
};

/**
 * Map joined `order_items` rows to the canonical contract (signed thumbnails when possible).
 */
export async function toOrderItemContracts(rows: RawOrderItemRow[]): Promise<OrderItemContract[]> {
  return Promise.all(
    rows.map(async (row) => {
      const model = oneModel(row.models as Parameters<typeof oneModel>[0]);
      const profile = model ? oneProfile((model as { profiles?: unknown }).profiles as Parameters<typeof oneProfile>[0]) : null;

      let thumbnail_url: string | null = null;
      let ownerBlock: { id: string; display_name: string } | null = null;

      if (model?.id) {
        thumbnail_url = await thumbnailUrlForModel({
          model_files: model.model_files as { storage_path?: string; file_type?: string }[] | null | undefined,
        });
        if (profile?.id) {
          ownerBlock = {
            id: profile.id,
            display_name: displayNameFromProfile(profile),
          };
        } else if (model.owner_id) {
          ownerBlock = { id: model.owner_id, display_name: 'Creator' };
        }
      }

      const unit_price = centsToAmount(row.price_cents);
      const line_total = centsToAmount(row.subtotal_cents);

      const baseModel =
        model?.id && ownerBlock
          ? {
              id: model.id,
              title: model.title ?? row.model_title,
              description: model.description ?? null,
              thumbnail_url,
              owner: ownerBlock,
            }
          : model?.id
            ? {
                id: model.id,
                title: model.title ?? row.model_title,
                description: model.description ?? null,
                thumbnail_url,
                owner: { id: model.owner_id ?? '', display_name: 'Creator' },
              }
            : null;

      return {
        id: row.id,
        order_id: row.order_id,
        model_id: row.model_id,
        model_title: row.model_title,
        quantity: row.quantity,
        price_cents: Number(row.price_cents ?? 0),
        subtotal_cents: Number(row.subtotal_cents ?? 0),
        unit_price,
        line_total,
        download_url: row.download_url ?? undefined,
        model:
          baseModel ??
          (row.model_id
            ? {
                id: row.model_id,
                title: row.model_title,
                description: null,
                thumbnail_url: null,
                owner: { id: '', display_name: 'Unknown' },
              }
            : null),
      };
    })
  );
}

export function toOrderContract(
  order: {
    id: string;
    user_id: string;
    status: string;
    currency?: string | null;
    total_amount_cents: number;
    created_at: string;
    updated_at: string;
  },
  order_items: OrderItemContract[]
): OrderContract {
  const currency = order.currency || 'USD';
  const total_amount_cents = Number(order.total_amount_cents ?? 0);
  return {
    id: order.id,
    user_id: order.user_id,
    status: order.status,
    currency,
    total_amount_cents,
    total_amount: centsToAmount(total_amount_cents),
    created_at: order.created_at,
    updated_at: order.updated_at,
    order_items,
  };
}

/** Detail endpoint: attach signed download URL per item (storage) */
export async function attachDownloadUrls(items: RawOrderItemRow[]): Promise<RawOrderItemRow[]> {
  return Promise.all(
    items.map(async (item) => {
      const model = oneModel(item.models as Parameters<typeof oneModel>[0]);
      const files = Array.isArray(model?.model_files) ? model!.model_files! : [];
      const downloadFile = files.find((f: { file_type?: string }) => f?.file_type === 'original');
      let downloadUrl: string | null = null;
      if (downloadFile?.storage_path) {
        const { data } = await supabaseAdmin.storage.from('models').createSignedUrl(downloadFile.storage_path, 3600);
        downloadUrl = data?.signedUrl ?? null;
      }
      return { ...item, download_url: downloadUrl };
    })
  );
}
