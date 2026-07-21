import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { ORDER_STATUS_COMPLETED } from "@/lib/purchaseState";

/**
 * Server-side check: does this user have a completed order containing this model?
 * Mirrors the client-side logic in lib/purchaseState.ts, but queries the DB directly
 * since API routes don't have the user's full order list already loaded.
 */
export async function hasCompletedPurchase(
  userId: string,
  modelId: string
): Promise<boolean> {
  const { data, error } = await supabaseAdmin
    .from("order_items")
    .select("id, orders!inner(status, user_id)")
    .eq("model_id", modelId)
    .eq("orders.user_id", userId)
    .eq("orders.status", ORDER_STATUS_COMPLETED)
    .limit(1);

  if (error) {
    return false;
  }
  return Boolean(data && data.length > 0);
}
