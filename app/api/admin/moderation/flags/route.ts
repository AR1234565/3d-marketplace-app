import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { getUserFromRequest } from "@/lib/authServer";

export const runtime = "nodejs";

/**
 * POST: Create a content flag
 */
export async function POST(req: NextRequest) {
  try {
    console.log("🔍 [DEBUG] Starting content flag creation request");
    
    const user = await getUserFromRequest(req);
    if (!user) {
      console.log("❌ [DEBUG] No user found");
      return NextResponse.json({ error: "Not signed in" }, { status: 401 });
    }

    console.log("✅ [DEBUG] User found:", user.id);

    const body = await req.json();
    const { contentType, contentId, flagType, severity, description } = body;

    if (!contentType || !contentId || !flagType) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    if (!['model', 'comment', 'profile', 'tag'].includes(contentType)) {
      return NextResponse.json({ error: "Invalid content type" }, { status: 400 });
    }

    if (!['low', 'medium', 'high'].includes(severity || 'medium')) {
      return NextResponse.json({ error: "Invalid severity level" }, { status: 400 });
    }

    // Validate content exists based on type
    let contentExists = false;
    let contentTitle = '';
    let contentOwnerId: string | null = null;

    if (contentType === 'model') {
      const { data: model, error: modelError } = await supabaseAdmin
        .from("models")
        .select("id, title, owner_id")
        .eq("id", contentId)
        .single();
      
      if (!modelError && model) {
        contentExists = true;
        contentTitle = model.title;
        contentOwnerId = model.owner_id;
      }
    } else if (contentType === 'comment') {
      const { data: comment, error: commentError } = await supabaseAdmin
        .from("model_comments")
        .select("id, content")
        .eq("id", contentId)
        .single();
      
      if (!commentError && comment) {
        contentExists = true;
        contentTitle = `Comment: ${comment.content.substring(0, 50)}...`;
      }
    } else if (contentType === 'profile') {
      const { data: profile, error: profileError } = await supabaseAdmin
        .from("profiles")
        .select("id, display_name")
        .eq("id", contentId)
        .single();
      
      if (!profileError && profile) {
        contentExists = true;
        contentTitle = `Profile: ${profile.display_name || 'Unknown'}`;
      }
    }

    if (!contentExists) {
      console.log("❌ [DEBUG] Content not found:", contentType, contentId);
      return NextResponse.json({ error: "Content not found" }, { status: 404 });
    }

    console.log("✅ [DEBUG] Content found:", contentTitle);

    // Create content flag
    const { data: flagData, error: flagError } = await supabaseAdmin
      .from("content_flags")
      .insert({
        content_id: contentId,
        content_type: contentType,
        flag_type: flagType,
        severity: severity || 'medium',
        description: description || null,
        flagged_by: user.id,
        status: 'open'
      })
      .select("id")
      .single();

    if (flagError) {
      console.log("❌ [DEBUG] Flag creation error:", flagError.message);
      return NextResponse.json({ error: flagError.message }, { status: 500 });
    }

    console.log("✅ [DEBUG] Content flag created:", flagData.id);

    const flagTypeLabels = {
      'inappropriate_content': 'Inappropriate Content',
      'copyright_violation': 'Copyright Violation',
      'spam': 'Spam',
      'misleading_description': 'Misleading Description',
      'low_quality': 'Low Quality',
      'harassment': 'Harassment',
      'inappropriate_language': 'Inappropriate Language',
      'fake_review': 'Fake Review',
      'other': 'Other'
    };

    // Send notification to the person who flagged (confirmation)
    try {
      await supabaseAdmin.from("notifications").insert({
        user_id: user.id,
        type: 'flag_confirmation',
        title: `✅ Flag submitted successfully`,
        message: `Your flag for "${contentTitle}" (${flagTypeLabels[flagType as keyof typeof flagTypeLabels] || flagType}) has been received. Our moderation team will review it shortly.`,
        link_url: contentType === 'model' ? `/marketplace/product/${contentId}` : undefined,
        metadata: {
          flagId: flagData.id,
          contentType: contentType,
          contentId: contentId,
          contentTitle: contentTitle
        }
      });
      console.log("✅ [DEBUG] Confirmation notification sent to flagger");
    } catch (confirmationError) {
      console.error("⚠️ [DEBUG] Failed to send confirmation notification:", confirmationError);
    }

    // Send notification to content owner if it's a model and not self-flagged
    if (contentType === 'model' && contentOwnerId && contentOwnerId !== user.id) {
      try {
        await supabaseAdmin.from("notifications").insert({
          user_id: contentOwnerId,
          type: 'content_flagged',
          title: `⚠️ Your model "${contentTitle}" has been flagged`,
          message: `Reason: ${flagTypeLabels[flagType as keyof typeof flagTypeLabels] || flagType}${description ? `\n\n${description}` : ''}`,
          link_url: `/marketplace/product/${contentId}`,
          metadata: {
            flagId: flagData.id,
            flagType: flagType,
            severity: severity || 'medium',
            contentId: contentId,
            contentTitle: contentTitle
          }
        });

        console.log("✅ [DEBUG] Notification sent to model owner:", contentOwnerId);
      } catch (notificationError) {
        console.error("⚠️ [DEBUG] Failed to send notification:", notificationError);
        // Don't fail the flag creation if notification fails
      }
    }

    return NextResponse.json({
      success: true,
      flagId: flagData.id,
      contentType: contentType,
      contentId: contentId,
      flagType: flagType,
      severity: severity || 'medium'
    });
  } catch (e: any) {
    console.error("❌ [DEBUG] Unexpected error:", e);
    return NextResponse.json({ error: e.message || "Failed to create content flag" }, { status: 500 });
  }
}

/**
 * GET: Get content flags (for moderators)
 */
export async function GET(req: NextRequest) {
  try {
    console.log("🔍 [DEBUG] Starting content flags request");
    
    const user = await getUserFromRequest(req);
    if (!user) {
      console.log("❌ [DEBUG] No user found");
      return NextResponse.json({ error: "Not signed in" }, { status: 401 });
    }

    console.log("✅ [DEBUG] User found:", user.id);

    // Check if caller has permission to view content flags
    const { data: profile, error: profileError } = await supabaseAdmin
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    if (profileError) {
      console.log("❌ [DEBUG] Profile error:", profileError.message);
      return NextResponse.json({ error: "Failed to get user role" }, { status: 500 });
    }

    console.log("✅ [DEBUG] User role:", profile.role);

    const callerRole = profile.role;
    const canViewFlags = ['FOUNDER', 'SUPER_ADMIN', 'ADMIN', 'MODERATOR'].includes(callerRole);
    
    if (!canViewFlags) {
      console.log("❌ [DEBUG] Insufficient permissions for role:", callerRole);
      return NextResponse.json({ error: "Insufficient permissions" }, { status: 403 });
    }

    console.log("✅ [DEBUG] User has permission to view content flags");

    const { searchParams } = new URL(req.url);
    const status = searchParams.get('status') || 'open';
    const limit = parseInt(searchParams.get('limit') || '50');
    const offset = parseInt(searchParams.get('offset') || '0');
    const severity = searchParams.get('severity');
    const contentId = searchParams.get('contentId');
    const contentType = searchParams.get('contentType');
    const userId = searchParams.get('userId');

    console.log("🔍 [DEBUG] Query params:", { status, limit, offset, severity, contentId, contentType, userId });

    // Special case: Check if user has already flagged specific content
    if (contentId && contentType && userId && !contentId.includes('&')) {
      console.log("🔍 [DEBUG] Checking for existing flag by user");
      const { data: existingFlags } = await supabaseAdmin
        .from("content_flags")
        .select("id, content_id, content_type, flagged_by, created_at")
        .eq("content_id", contentId)
        .eq("content_type", contentType)
        .eq("flagged_by", userId)
        .limit(1);

      console.log("✅ [DEBUG] Found existing flags:", existingFlags?.length || 0);
      
      return NextResponse.json({
        success: true,
        flags: existingFlags || [],
        duplicateCheck: true
      });
    }

    // Enterprise-grade approach: Simple queries + application composition
    console.log("🔍 [DEBUG] Using enterprise-grade query approach");

    // Step 1: Get flags with basic data (fast, indexed query)
    let flagsQuery = supabaseAdmin
      .from("content_flags")
      .select(`
        id,
        content_id,
        content_type,
        flag_type,
        severity,
        description,
        flagged_by,
        created_at,
        resolved_at,
        resolved_by,
        resolution_notes,
        status
      `)
      .eq("status", status)
      .order("created_at", { ascending: false })
      .range(offset, offset + limit - 1);

    // Apply filters
    if (severity) {
      flagsQuery = flagsQuery.eq("severity", severity);
    }
    if (contentId && contentType && !userId) {
      flagsQuery = flagsQuery.eq("content_id", contentId).eq("content_type", contentType);
    }
    if (userId && !contentId) {
      flagsQuery = flagsQuery.eq("flagged_by", userId);
    }

    const { data: flags, error: flagsError } = await flagsQuery;

    if (flagsError) {
      console.log("❌ [DEBUG] Flags query error:", flagsError.message);
      return NextResponse.json({ error: flagsError.message }, { status: 500 });
    }

    console.log("✅ [DEBUG] Found flags:", flags?.length || 0);

    // Step 2: Get related data separately (enterprise pattern)
    const flaggedByIds = [...new Set(flags?.map(f => f.flagged_by) || [])];
    const resolvedByIds = [...new Set(flags?.map(f => f.resolved_by).filter(Boolean) || [])];
    const modelIds = flags?.filter(f => f.content_type === 'model').map(f => f.content_id) || [];

    console.log("🔍 [DEBUG] Fetching related data:", { 
      flaggedByIds: flaggedByIds.length, 
      resolvedByIds: resolvedByIds.length, 
      modelIds: modelIds.length 
    });

    // Step 3: Parallel data fetching (enterprise pattern)
    const [profilesData, resolvedProfilesData, modelsData] = await Promise.all([
      // Get flagged by profiles
      flaggedByIds.length > 0 ? supabaseAdmin
        .from("profiles")
        .select("id, display_name, email")
        .in("id", flaggedByIds) : Promise.resolve({ data: [] }),
      
      // Get resolved by profiles
      resolvedByIds.length > 0 ? supabaseAdmin
        .from("profiles")
        .select("id, display_name, email")
        .in("id", resolvedByIds) : Promise.resolve({ data: [] }),
      
      // Get models data
      modelIds.length > 0 ? supabaseAdmin
        .from("models")
        .select(`
          id,
          title,
          description,
          status,
          owner_id,
          profiles:owner_id (
            id,
            display_name,
            email
          )
        `)
        .in("id", modelIds) : Promise.resolve({ data: [] })
    ]);

    console.log("✅ [DEBUG] Related data fetched:", {
      profiles: profilesData.data?.length || 0,
      resolvedProfiles: resolvedProfilesData.data?.length || 0,
      models: modelsData.data?.length || 0
    });

    // Step 4: Compose response (application layer)
    const profilesMap = new Map(profilesData.data?.map(p => [p.id, p]) || []);
    const resolvedProfilesMap = new Map(resolvedProfilesData.data?.map(p => [p.id, p]) || []);
    const modelsMap = new Map(modelsData.data?.map(m => [m.id, m]) || []);

    const formattedFlags = flags?.map(flag => {
      const model = modelsMap.get(flag.content_id);
      const flaggedByProfile = profilesMap.get(flag.flagged_by);
      const resolvedByProfile = resolvedProfilesMap.get(flag.resolved_by);

      return {
        id: flag.id,
        modelId: flag.content_id,
        flagType: flag.flag_type,
        severity: flag.severity,
        description: flag.description,
        status: flag.status,
        createdAt: flag.created_at,
        resolvedAt: flag.resolved_at,
        resolutionNotes: flag.resolution_notes,
        flaggedBy: flaggedByProfile ? {
          id: flaggedByProfile.id,
          name: flaggedByProfile.display_name,
          email: flaggedByProfile.email
        } : null,
        resolvedBy: resolvedByProfile ? {
          id: resolvedByProfile.id,
          name: resolvedByProfile.display_name,
          email: resolvedByProfile.email
        } : null,
        model: model ? {
          id: model.id,
          title: model.title,
          description: model.description,
          status: model.status,
          owner: model.profiles && Array.isArray(model.profiles) && model.profiles.length > 0 ? {
            id: model.profiles[0].id,
            name: model.profiles[0].display_name,
            email: model.profiles[0].email
          } : null
        } : null
      };
    }) || [];

    // Get total count (simple query)
    let countQuery = supabaseAdmin
      .from("content_flags")
      .select("*", { count: 'exact', head: true })
      .eq("status", status);

    if (severity) {
      countQuery = countQuery.eq("severity", severity);
    }
    if (contentId && contentType) {
      countQuery = countQuery.eq("content_id", contentId).eq("content_type", contentType);
    }
    if (userId) {
      countQuery = countQuery.eq("flagged_by", userId);
    }

    const { count, error: countError } = await countQuery;

    if (countError) {
      console.log("❌ [DEBUG] Count query error:", countError.message);
      return NextResponse.json({ error: countError.message }, { status: 500 });
    }

    console.log("✅ [DEBUG] Total count:", count);

    const response = {
      success: true,
      flags: formattedFlags,
      total: count || 0,
      limit,
      offset
    };

    console.log("✅ [DEBUG] Returning response with", formattedFlags.length, "flags");
    return NextResponse.json(response);
  } catch (e: any) {
    console.error("❌ [DEBUG] Unexpected error:", e);
    return NextResponse.json({ error: e.message || "Failed to fetch content flags" }, { status: 500 });
  }
}
