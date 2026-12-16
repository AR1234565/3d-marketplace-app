import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { getUserFromRequest } from '@/lib/authServer';
import { checkAccess } from '@/lib/permissions';
import { createLogger } from "@/lib/logger";

const log = createLogger("api.admin.community-analytics");

/**
 * GET /api/admin/community-analytics
 * Get community analytics data (ADMIN+ only)
 */
export async function GET(req: NextRequest) {
  try {
    const user = await getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Check ADMIN+ permissions
    const accessCheck = await checkAccess(user.id, { requiredPermissions: ['moderateContent'] });
    if (!accessCheck.hasAccess) {
      // Additional check: must be ADMIN or higher (not just MODERATOR)
      const isAdmin = ['FOUNDER', 'SUPER_ADMIN', 'ADMIN'].includes(user.role ?? '');
      if (!isAdmin) {
        return NextResponse.json({ error: 'Insufficient permissions. ADMIN+ required.' }, { status: 403 });
      }
    }

    const { searchParams } = new URL(req.url);
    const period = searchParams.get('period') || '30d'; // 7d, 30d, 90d, all-time
    const startDate = getStartDate(period);

    // Get date range
    const endDate = new Date().toISOString();

    // Total counts
    const { count: totalThreads } = await supabaseAdmin
      .from('community_threads')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'open')
      .neq('moderation_status', 'rejected');

    const { count: totalBlogs } = await supabaseAdmin
      .from('community_blogs')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'published')
      .neq('moderation_status', 'rejected');

    const { count: totalTutorials } = await supabaseAdmin
      .from('tutorials')
      .select('*', { count: 'exact', head: true })
      .neq('moderation_status', 'rejected');

    // Growth metrics (within period)
    const { count: newThreads } = await supabaseAdmin
      .from('community_threads')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'open')
      .neq('moderation_status', 'rejected')
      .gte('created_at', startDate);

    const { count: newBlogs } = await supabaseAdmin
      .from('community_blogs')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'published')
      .neq('moderation_status', 'rejected')
      .gte('created_at', startDate);

    const { count: newTutorials } = await supabaseAdmin
      .from('tutorials')
      .select('*', { count: 'exact', head: true })
      .neq('moderation_status', 'rejected')
      .gte('created_at', startDate);

    // Popular content
    const { data: popularThreads } = await supabaseAdmin
      .from('community_threads')
      .select('id, title, view_count, like_count, reply_count, created_at')
      .eq('status', 'open')
      .neq('moderation_status', 'rejected')
      .order('view_count', { ascending: false })
      .limit(10);

    const { data: popularBlogs } = await supabaseAdmin
      .from('community_blogs')
      .select('id, title, view_count, like_count, created_at')
      .eq('status', 'published')
      .neq('moderation_status', 'rejected')
      .order('view_count', { ascending: false })
      .limit(10);

    // Category distribution
    const { data: categoryData } = await supabaseAdmin
      .from('community_threads')
      .select('category')
      .eq('status', 'open')
      .neq('moderation_status', 'rejected');

    const categoryDistribution = (categoryData || []).reduce((acc: Record<string, number>, item: any) => {
      acc[item.category] = (acc[item.category] || 0) + 1;
      return acc;
    }, {});

    // Top contributors
    const { data: topContributors } = await supabaseAdmin
      .from('community_threads')
      .select('author_id, profiles:author_id (id, display_name, avatar_url)')
      .eq('status', 'open')
      .neq('moderation_status', 'rejected')
      .gte('created_at', startDate);

    const contributorCounts = (topContributors || []).reduce((acc: Record<string, { count: number; user: any }>, item: any) => {
      const authorId = item.author_id;
      if (!acc[authorId]) {
        acc[authorId] = { count: 0, user: item.profiles };
      }
      acc[authorId].count++;
      return acc;
    }, {});

    const topContributorsList = Object.entries(contributorCounts)
      .map(([id, data]: [string, any]) => ({
        user: data.user,
        threadCount: data.count,
      }))
      .sort((a, b) => b.threadCount - a.threadCount)
      .slice(0, 10);

    // Engagement metrics
    const { data: allThreads } = await supabaseAdmin
      .from('community_threads')
      .select('view_count, like_count, reply_count')
      .eq('status', 'open')
      .neq('moderation_status', 'rejected')
      .gte('created_at', startDate);

    const totalViews = (allThreads || []).reduce((sum, t) => sum + (t.view_count || 0), 0);
    const totalLikes = (allThreads || []).reduce((sum, t) => sum + (t.like_count || 0), 0);
    const totalReplies = (allThreads || []).reduce((sum, t) => sum + (t.reply_count || 0), 0);
    const avgEngagement = allThreads && allThreads.length > 0
      ? (totalLikes + totalReplies) / allThreads.length
      : 0;

    // Moderation statistics
    const { count: pendingReports } = await supabaseAdmin
      .from('user_reports')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'pending');

    const { count: resolvedReports } = await supabaseAdmin
      .from('user_reports')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'resolved')
      .gte('resolved_at', startDate);

    return NextResponse.json({
      success: true,
      period,
      totals: {
        threads: totalThreads || 0,
        blogs: totalBlogs || 0,
        tutorials: totalTutorials || 0,
      },
      growth: {
        threads: newThreads || 0,
        blogs: newBlogs || 0,
        tutorials: newTutorials || 0,
      },
      popular: {
        threads: popularThreads || [],
        blogs: popularBlogs || [],
      },
      categoryDistribution,
      topContributors: topContributorsList,
      engagement: {
        totalViews,
        totalLikes,
        totalReplies,
        averageEngagement: Math.round(avgEngagement * 100) / 100,
      },
      moderation: {
        pendingReports: pendingReports || 0,
        resolvedReports: resolvedReports || 0,
      },
    });
  } catch (error) {
    log.error('Analytics API error:', { detail: error });
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

function getStartDate(period: string): string {
  const now = new Date();
  let startDate = new Date();

  switch (period) {
    case '7d':
      startDate.setDate(now.getDate() - 7);
      break;
    case '30d':
      startDate.setDate(now.getDate() - 30);
      break;
    case '90d':
      startDate.setDate(now.getDate() - 90);
      break;
    case 'all-time':
      startDate = new Date(0); // Beginning of time
      break;
    default:
      startDate.setDate(now.getDate() - 30);
  }

  return startDate.toISOString();
}

