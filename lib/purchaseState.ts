import type { OrderContract } from '@/lib/api/orderContract';

/** Must match `orders.status` set when checkout completes (see webhooks/stripe). */
export const ORDER_STATUS_COMPLETED = 'completed' as const;

/**
 * Normalize UUIDs from API/URL for stable comparison.
 */
export function normalizeId(id: string): string {
  return id.trim().toLowerCase();
}

/**
 * Returns true if the given orders list (typically current user's orders from GET /api/orders)
 * contains a completed line item for `modelId`.
 *
 * - Uses only `OrderContract`: `status` and `order_items[].model_id`.
 * - Compares model ids with `normalizeId` to avoid whitespace/casing drift.
 */
export function userHasPurchasedModelInOrders(orders: OrderContract[], modelId: string): boolean {
  const target = normalizeId(modelId);
  if (!target) return false;

  for (const order of orders) {
    if (order.status !== ORDER_STATUS_COMPLETED) continue;
    const items = order.order_items;
    if (!Array.isArray(items) || items.length === 0) continue;

    for (const item of items) {
      if (typeof item.model_id !== 'string') continue;
      if (normalizeId(item.model_id) === target) {
        return true;
      }
    }
  }

  return false;
}

/**
 * For product-page UI: "purchased as a buyer" means the user has a qualifying order
 * and is **not** the listing owner. Owners use creator affordances, not buyer purchase state.
 */
export function isBuyerPurchasedState(args: {
  userId: string | undefined;
  modelOwnerId: string | null | undefined;
  orders: OrderContract[];
  modelId: string;
}): boolean {
  const { userId, modelOwnerId, orders, modelId } = args;
  if (!userId || !modelId) return false;

  if (modelOwnerId && normalizeId(userId) === normalizeId(modelOwnerId)) {
    return false;
  }

  return userHasPurchasedModelInOrders(orders, modelId);
}

/**
 * Narrow `GET /api/orders` JSON to orders array; returns null if shape is invalid.
 */
export function parseOrdersListBody(body: unknown): OrderContract[] | null {
  if (!body || typeof body !== 'object') return null;
  const orders = (body as { orders?: unknown }).orders;
  if (!Array.isArray(orders)) return null;
  return orders as OrderContract[];
}
