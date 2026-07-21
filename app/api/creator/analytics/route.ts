import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { getUserFromRequest } from "@/lib/authServer";
import { createRequestLogger } from "@/lib/logger";
import { ORDER_STATUS_COMPLETED } from "@/lib/purchaseState";

export const dynamic = "force-dynamic";

const DAYS = 7;

function dayKey(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function lastNDayKeys(n: number): string[] {
  const keys: string[] = [];
  const now = new Date();
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(now);
    d.setUTCDate(d.getUTCDate() - i);
    keys.push(dayKey(d));
  }
  return keys;
}

/**
 * GET /api/creator/analytics - Aggregate analytics across all of the caller's models.
 * Summary counts reuse the denormalized counters already maintained on `models`
 * (view_count, downloads, favorite_count, total_comments) instead of re-deriving
 * them from raw event tables. The 7-day time series and revenue still need the
 * underlying tables since daily breakdowns and money aren't pre-aggregated.
 */
export async function GET(req: NextRequest) {
  const log = createRequestLogger(req, "api.creator.analytics");
  try {
    const user = await getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: "Not signed in" }, { status: 401 });
    }

    const { data: models, error: modelsError } = await supabaseAdmin
      .from("models")
      .select("id, view_count, downloads, favorite_count, total_comments")
      .eq("owner_id", user.id);

    if (modelsError) {
      log.error("models_fetch_failed", { err: modelsError.message });
      return NextResponse.json({ error: "Failed to fetch models" }, { status: 500 });
    }

    const modelIds = (models || []).map((m) => m.id);

    const summary = (models || []).reduce(
      (acc, m) => {
        acc.totalViews += m.view_count || 0;
        acc.totalDownloads += m.downloads || 0;
        acc.totalFavorites += m.favorite_count || 0;
        acc.totalComments += m.total_comments || 0;
        return acc;
      },
      { totalViews: 0, totalDownloads: 0, totalFavorites: 0, totalComments: 0 }
    );

    const days = lastNDayKeys(DAYS);
    const dailyViewsMap = new Map(days.map((d) => [d, 0]));
    const dailyDownloadsMap = new Map(days.map((d) => [d, 0]));
    let totalRevenueCents = 0;

    if (modelIds.length > 0) {
      const since = new Date();
      since.setUTCDate(since.getUTCDate() - (DAYS - 1));
      since.setUTCHours(0, 0, 0, 0);

      const [viewsResult, downloadsResult, revenueResult] = await Promise.all([
        supabaseAdmin
          .from("model_views")
          .select("viewed_at")
          .in("model_id", modelIds)
          .gte("viewed_at", since.toISOString()),
        supabaseAdmin
          .from("model_downloads")
          .select("downloaded_at")
          .in("model_id", modelIds)
          .gte("downloaded_at", since.toISOString()),
        supabaseAdmin
          .from("order_items")
          .select("subtotal_cents, orders!inner(status)")
          .in("model_id", modelIds)
          .eq("orders.status", ORDER_STATUS_COMPLETED),
      ]);

      for (const row of viewsResult.data || []) {
        const key = dayKey(new Date(row.viewed_at));
        if (dailyViewsMap.has(key)) dailyViewsMap.set(key, (dailyViewsMap.get(key) || 0) + 1);
      }
      for (const row of downloadsResult.data || []) {
        const key = dayKey(new Date(row.downloaded_at));
        if (dailyDownloadsMap.has(key)) dailyDownloadsMap.set(key, (dailyDownloadsMap.get(key) || 0) + 1);
      }
      totalRevenueCents = (revenueResult.data || []).reduce(
        (sum: number, row: any) => sum + (row.subtotal_cents || 0),
        0
      );
    }

    return NextResponse.json({
      success: true,
      summary: {
        ...summary,
        totalRevenueCents,
        modelCount: modelIds.length,
      },
      dailyViews: days.map((date) => ({ date, views: dailyViewsMap.get(date) || 0 })),
      dailyDownloads: days.map((date) => ({ date, downloads: dailyDownloadsMap.get(date) || 0 })),
    });
  } catch (e: any) {
    log.error("creator_analytics_failed", { err: e?.message });
    return NextResponse.json({ error: e.message || "Failed to fetch analytics" }, { status: 500 });
  }
}
