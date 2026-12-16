import { NextRequest, NextResponse } from 'next/server';
import { getUserFromRequest } from '@/lib/authServer';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { apiJsonError } from '@/lib/api/response';
import {
  attachDownloadUrls,
  toOrderContract,
  toOrderItemContracts,
  type RawOrderItemRow,
} from '@/lib/api/orderContract';
import { createLogger } from "@/lib/logger";

const log = createLogger("api.orders");

interface RouteParams {
  params: {
    id: string;
  };
}

const ORDER_ITEM_SELECT = `
  id,
  order_id,
  model_id,
  model_title,
  quantity,
  price_cents,
  subtotal_cents,
  models:model_id (
    id,
    title,
    description,
    owner_id,
    model_files!left ( storage_path, file_type ),
    profiles:owner_id ( id, display_name, first_name, last_name )
  )
`;

// GET /api/orders/[id] - Get order details
export async function GET(req: NextRequest, { params }: RouteParams) {
  try {
    const user = await getUserFromRequest(req);
    if (!user) {
      return apiJsonError('Unauthorized', 401, 'UNAUTHORIZED');
    }

    const { data: order, error: orderError } = await supabaseAdmin
      .from('orders')
      .select('*')
      .eq('id', params.id)
      .eq('user_id', user.id)
      .single();

    if (orderError || !order) {
      return apiJsonError('Order not found', 404, 'ORDER_NOT_FOUND');
    }

    const { data: orderItems, error: itemsError } = await supabaseAdmin
      .from('order_items')
      .select(ORDER_ITEM_SELECT)
      .eq('order_id', params.id);

    if (itemsError) {
      log.error('Error fetching order items:', { detail: itemsError });
      return apiJsonError('Failed to fetch order items', 500, 'ORDER_ITEMS_FAILED');
    }

    const withDownloads = await attachDownloadUrls((orderItems || []) as RawOrderItemRow[]);
    const order_items = await toOrderItemContracts(withDownloads);

    const payload = toOrderContract(
      {
        id: order.id,
        user_id: order.user_id,
        status: order.status,
        currency: order.currency,
        total_amount_cents: order.total_amount_cents,
        created_at: order.created_at,
        updated_at: order.updated_at,
      },
      order_items
    );

    return NextResponse.json({ order: payload });
  } catch (error) {
    log.error('Order GET error:', { detail: error });
    return apiJsonError('Internal server error', 500, 'INTERNAL');
  }
}
