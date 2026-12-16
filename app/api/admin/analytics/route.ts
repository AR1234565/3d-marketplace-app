import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { getUserFromRequest } from "@/lib/authServer";
import { getUserRole } from "@/lib/profiles";
import { createLogger } from "@/lib/logger";

const log = createLogger("api.admin.analytics");

export const dynamic = "force-dynamic";

// Enterprise admin analytics endpoint for platform-wide insights
export async function GET(req: NextRequest) {
  try {
    const user = await getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }

    const userRole = await getUserRole(user.id);
    if (userRole !== "SUPER") {
      return NextResponse.json({ 
        error: "Insufficient permissions. SUPER role required." 
      }, { status: 403 });
    }

    const url = new URL(req.url);
    const timeframe = url.searchParams.get("timeframe") || "30d";
    const granularity = url.searchParams.get("granularity") || "day";

    // Calculate date range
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
      default:
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    }

    // Platform-wide download statistics
    const { data: platformStats, error: platformError } = await supabaseAdmin
      .from("model_downloads")
      .select(`
        model_id,
        download_type,
        file_type,
        user_id,
        downloaded_at,
        access_reason,
        models!inner(
          id,
          title,
          owner_id,
          status,
          profiles!models_owner_id_fkey(
            id,
            display_name,
            role
          )
        )
      `)
      .gte("downloaded_at", startDate.toISOString())
      .order("downloaded_at", { ascending: false });

    if (platformError) {
      log.error("Platform analytics error:", { detail: platformError });
      return NextResponse.json({ error: "Failed to fetch platform analytics" }, { status: 500 });
    }

    // User statistics
    const { data: userStats, error: userError } = await supabaseAdmin
      .from("profiles")
      .select(`
        id,
        display_name,
        role,
        total_models,
        total_sales,
        total_earnings,
        created_at
      `)
      .gte("created_at", startDate.toISOString());

    if (userError) {
      log.error("User stats error:", { detail: userError });
    }

    // Model statistics
    const { data: modelStats, error: modelError } = await supabaseAdmin
      .from("models")
      .select(`
        id,
        title,
        status,
        downloads,
        view_count,
        average_rating,
        total_ratings,
        owner_id,
        created_at,
        profiles!models_owner_id_fkey(
          id,
          display_name
        )
      `)
      .gte("created_at", startDate.toISOString());

    if (modelError) {
      log.error("Model stats error:", { detail: modelError });
    }

    // Process analytics data
    const analytics = {
      platform_info: {
        timeframe: {
          period: timeframe,
          start_date: startDate.toISOString(),
          end_date: now.toISOString(),
          granularity: granularity
        }
      },
      summary: {
        total_downloads: platformStats.length,
        total_users: userStats?.length || 0,
        total_models: modelStats?.length || 0,
        total_creators: userStats?.filter(u => u.role === "CREATOR").length || 0,
        total_super_users: userStats?.filter(u => u.role === "SUPER").length || 0,
        full_downloads: platformStats.filter(d => d.download_type === "full").length,
        preview_downloads: platformStats.filter(d => d.download_type === "preview").length,
        thumbnail_downloads: platformStats.filter(d => d.download_type === "thumbnail").length,
        authenticated_downloads: platformStats.filter(d => d.user_id !== null).length,
        anonymous_downloads: platformStats.filter(d => d.user_id === null).length,
        unique_downloaders: new Set(platformStats.filter(d => d.user_id !== null).map(d => d.user_id)).size
      },
      top_performers: {
        most_downloaded_models: getTopModels(platformStats, "downloads"),
        most_active_creators: getTopCreators(platformStats),
        highest_rated_models: getTopModels(modelStats || [], "rating")
      },
      breakdown: {
        by_download_type: {
          full: platformStats.filter(d => d.download_type === "full").length,
          preview: platformStats.filter(d => d.download_type === "preview").length,
          thumbnail: platformStats.filter(d => d.download_type === "thumbnail").length
        },
        by_file_type: {
          original: platformStats.filter(d => d.file_type === "original").length,
          optimized: platformStats.filter(d => d.file_type === "optimized").length,
          thumbnail: platformStats.filter(d => d.file_type === "thumbnail").length
        },
        by_access_reason: {
          public_model: platformStats.filter(d => d.access_reason === "public_model").length,
          owner: platformStats.filter(d => d.access_reason === "owner").length,
          super_user: platformStats.filter(d => d.access_reason === "super_user").length,
          preview_access: platformStats.filter(d => d.access_reason === "preview_access").length
        }
      },
      user_analytics: {
        new_users: userStats?.length || 0,
        new_creators: userStats?.filter(u => u.role === "CREATOR").length || 0,
        total_earnings: userStats?.reduce((sum, u) => sum + (u.total_earnings || 0), 0) || 0,
        total_sales: userStats?.reduce((sum, u) => sum + (u.total_sales || 0), 0) || 0
      },
      model_analytics: {
        new_models: modelStats?.length || 0,
        live_models: modelStats?.filter(m => m.status === "LIVE").length || 0,
        draft_models: modelStats?.filter(m => m.status === "DRAFT").length || 0,
        average_rating: modelStats && modelStats.length > 0 
          ? modelStats.reduce((sum, m) => sum + (m.average_rating || 0), 0) / modelStats.length 
          : 0,
        total_views: modelStats?.reduce((sum, m) => sum + (m.view_count || 0), 0) || 0
      }
    };

    return NextResponse.json({
      success: true,
      analytics
    });

  } catch (error: any) {
    log.error("Admin analytics error:", { detail: error });
    return NextResponse.json({ 
      error: error.message || "Failed to fetch admin analytics" 
    }, { status: 500 });
  }
}

// Helper functions
function getTopModels(data: any[], metric: string, limit: number = 10) {
  return data
    .sort((a, b) => (b[metric] || 0) - (a[metric] || 0))
    .slice(0, limit)
    .map(item => ({
      id: item.id,
      title: item.title,
      [metric]: item[metric] || 0,
      owner: item.profiles?.display_name || "Unknown"
    }));
}

function getTopCreators(downloads: any[], limit: number = 10) {
  const creatorStats = new Map();
  
  downloads.forEach(download => {
    const creatorId = download.models?.owner_id;
    const creatorName = download.models?.profiles?.display_name || "Unknown";
    
    if (creatorId) {
      if (!creatorStats.has(creatorId)) {
        creatorStats.set(creatorId, {
          id: creatorId,
          name: creatorName,
          downloads: 0,
          models: new Set()
        });
      }
      
      const stats = creatorStats.get(creatorId);
      stats.downloads++;
      stats.models.add(download.model_id);
    }
  });

  return Array.from(creatorStats.values())
    .map(stats => ({
      ...stats,
      unique_models: stats.models.size,
      models: undefined // Remove Set from response
    }))
    .sort((a, b) => b.downloads - a.downloads)
    .slice(0, limit);
}
