import { NextRequest, NextResponse } from 'next/server';
import { getUserFromRequest } from '@/lib/authServer';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { apiJsonError } from '@/lib/api/response';
import {
  toOrderContract,
  toOrderItemContracts,
  type RawOrderItemRow,
} from '@/lib/api/orderContract';
import { createLogger } from "@/lib/logger";

const log = createLogger("api.orders");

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

// GET /api/orders - List user's orders
export async function GET(req: NextRequest) {
  try {
    const user = await getUserFromRequest(req);
    if (!user) {
      return apiJsonError('Unauthorized', 401, 'UNAUTHORIZED');
    }

    const url = new URL(req.url);
    const page = parseInt(url.searchParams.get('page') || '1', 10);
    const limit = parseInt(url.searchParams.get('limit') || '20', 10);
    const status = url.searchParams.get('status');
    const offset = (page - 1) * limit;

    let query = supabaseAdmin
      .from('orders')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (status) {
      query = query.eq('status', status);
    }

    const { data: orders, error: ordersError } = await query;

    if (ordersError) {
      log.error('Error fetching orders:', { detail: ordersError });
      return apiJsonError('Failed to fetch orders', 500, 'ORDER_LIST_FAILED');
    }

    const orderList = orders || [];
    const orderIds = orderList.map((o) => o.id);

    let itemsByOrder = new Map<string, RawOrderItemRow[]>();
    if (orderIds.length > 0) {
      const { data: allItems, error: itemsError } = await supabaseAdmin
        .from('order_items')
        .select(ORDER_ITEM_SELECT)
        .in('order_id', orderIds);

      if (itemsError) {
        log.error('Error fetching order items:', { detail: itemsError });
        return apiJsonError('Failed to fetch order items', 500, 'ORDER_ITEMS_FAILED');
      }

      for (const row of allItems || []) {
        const r = row as RawOrderItemRow;
        const list = itemsByOrder.get(r.order_id) || [];
        list.push(r);
        itemsByOrder.set(r.order_id, list);
      }
    }

    const ordersOut = await Promise.all(
      orderList.map(async (order) => {
        const rawItems = itemsByOrder.get(order.id) || [];
        const order_items = await toOrderItemContracts(rawItems);
        return toOrderContract(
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
      })
    );

    return NextResponse.json({
      orders: ordersOut,
      pagination: {
        page,
        limit,
        hasMore: orderList.length === limit,
      },
    });
  } catch (error) {
    log.error('Orders GET error:', { detail: error });
    return apiJsonError('Internal server error', 500, 'INTERNAL');
  }
}
