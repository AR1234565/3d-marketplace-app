import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { getUserFromRequest } from "@/lib/authServer";
import { getUserRole } from "@/lib/profiles";
import { createLogger } from "@/lib/logger";

const log = createLogger("api.models.analytics");

export const dynamic = "force-dynamic";

// Enterprise analytics endpoint for model download data
export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await getUserFromRequest(req);
    const url = new URL(req.url);
    const timeframe = url.searchParams.get("timeframe") || "30d"; // 7d, 30d, 90d, 1y, all
    const granularity = url.searchParams.get("granularity") || "day"; // hour, day, week, month
    const includeDetails = url.searchParams.get("details") === "true";

    if (!user) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }

    // Get model and verify ownership or super user access
    const { data: modelData, error: modelError } = await supabaseAdmin
      .from("models")
      .select("id, title, owner_id, status")
      .eq("id", params.id)
      .single();

    if (modelError || !modelData) {
      return NextResponse.json({ error: "Model not found" }, { status: 404 });
    }

    const userRole = await getUserRole(user.id);
    const isOwner = user.id === modelData.owner_id;
    const isSuperUser = userRole === "SUPER";

    if (!isOwner && !isSuperUser) {
      return NextResponse.json({ 
        error: "Access denied. Only model owners and super users can view analytics." 
      }, { status: 403 });
    }

    // Calculate date range based on timeframe
    const now = new Date();
    let startDate: Date;
    
    switch (timeframe) {
      case "7d":
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case "30d":
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        break;
      case "90d":
        startDate = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
        break;
      case "1y":
        startDate = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);
        break;
      case "all":
        startDate = new Date("2020-01-01"); // Far back date
        break;
      default:
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    }

    // Build granularity for time series
    let dateTrunc: string;
    switch (granularity) {
      case "hour":
        dateTrunc = "hour";
        break;
      case "day":
        dateTrunc = "day";
        break;
      case "week":
        dateTrunc = "week";
        break;
      case "month":
        dateTrunc = "month";
        break;
      default:
        dateTrunc = "day";
    }

    // Get download statistics
    const { data: downloadStats, error: statsError } = await supabaseAdmin
      .from("model_downloads")
      .select(`
        download_type,
        file_type,
        access_reason,
        downloaded_at,
        user_id,
        ip_address,
        user_agent,
        referrer
      `)
      .eq("model_id", params.id)
      .gte("downloaded_at", startDate.toISOString())
      .order("downloaded_at", { ascending: false });

    if (statsError) {
      log.error("Analytics query error:", { detail: statsError });
      return NextResponse.json({ error: "Failed to fetch analytics data" }, { status: 500 });
    }

    // Process analytics data
    const analytics = {
      model_info: {
        id: modelData.id,
        title: modelData.title,
        status: modelData.status
      },
      timeframe: {
        period: timeframe,
        start_date: startDate.toISOString(),
        end_date: now.toISOString(),
        granularity: granularity
      },
      summary: {
        total_downloads: downloadStats.length,
        full_downloads: downloadStats.filter(d => d.download_type === "full").length,
        preview_downloads: downloadStats.filter(d => d.download_type === "preview").length,
        thumbnail_downloads: downloadStats.filter(d => d.download_type === "thumbnail").length,
        authenticated_downloads: downloadStats.filter(d => d.user_id !== null).length,
        anonymous_downloads: downloadStats.filter(d => d.user_id === null).length,
        unique_downloaders: new Set(downloadStats.filter(d => d.user_id !== null).map(d => d.user_id)).size
      },
      breakdown: {
        by_type: {
          original: downloadStats.filter(d => d.file_type === "original").length,
          optimized: downloadStats.filter(d => d.file_type === "optimized").length,
          thumbnail: downloadStats.filter(d => d.file_type === "thumbnail").length
        },
        by_access_reason: {
          public_model: downloadStats.filter(d => d.access_reason === "public_model").length,
          owner: downloadStats.filter(d => d.access_reason === "owner").length,
          super_user: downloadStats.filter(d => d.access_reason === "super_user").length,
          preview_access: downloadStats.filter(d => d.access_reason === "preview_access").length
        }
      },
      time_series: generateTimeSeries(downloadStats, startDate, now, dateTrunc),
      recent_activity: downloadStats.slice(0, 10).map(d => ({
        downloaded_at: d.downloaded_at,
        download_type: d.download_type,
        file_type: d.file_type,
        access_reason: d.access_reason,
        is_authenticated: d.user_id !== null,
        ip_address: includeDetails ? d.ip_address : null,
        user_agent: includeDetails ? d.user_agent : null,
        referrer: includeDetails ? d.referrer : null
      }))
    };

    return NextResponse.json({
      success: true,
      analytics
    });

  } catch (error: any) {
    log.error("Analytics error:", { detail: error });
    return NextResponse.json({ 
      error: error.message || "Failed to fetch analytics" 
    }, { status: 500 });
  }
}

// Helper function to generate time series data
function generateTimeSeries(downloads: any[], startDate: Date, endDate: Date, granularity: string) {
  const timeSeries: { [key: string]: number } = {};
  const current = new Date(startDate);
  
  // Initialize all time periods with 0
  while (current <= endDate) {
    let key: string;
    switch (granularity) {
      case "hour":
        key = current.toISOString().slice(0, 13) + ":00:00Z";
        current.setHours(current.getHours() + 1);
        break;
      case "day":
        key = current.toISOString().slice(0, 10);
        current.setDate(current.getDate() + 1);
        break;
      case "week":
        const weekStart = new Date(current);
        weekStart.setDate(current.getDate() - current.getDay());
        key = weekStart.toISOString().slice(0, 10);
        current.setDate(current.getDate() + 7);
        break;
      case "month":
        key = current.toISOString().slice(0, 7);
        current.setMonth(current.getMonth() + 1);
        break;
      default:
        key = current.toISOString().slice(0, 10);
        current.setDate(current.getDate() + 1);
    }
    timeSeries[key] = 0;
  }

  // Count downloads for each time period
  downloads.forEach(download => {
    const downloadDate = new Date(download.downloaded_at);
    let key: string;
    
    switch (granularity) {
      case "hour":
        key = downloadDate.toISOString().slice(0, 13) + ":00:00Z";
        break;
      case "day":
        key = downloadDate.toISOString().slice(0, 10);
        break;
      case "week":
        const weekStart = new Date(downloadDate);
        weekStart.setDate(downloadDate.getDate() - downloadDate.getDay());
        key = weekStart.toISOString().slice(0, 10);
        break;
      case "month":
        key = downloadDate.toISOString().slice(0, 7);
        break;
      default:
        key = downloadDate.toISOString().slice(0, 10);
    }
    
    if (timeSeries.hasOwnProperty(key)) {
      timeSeries[key]++;
    }
  });

  return Object.entries(timeSeries).map(([date, count]) => ({
    date,
    downloads: count
  }));
}
