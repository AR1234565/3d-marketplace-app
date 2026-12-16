import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { getUserFromRequest } from "@/lib/authServer";
import { hasCompletedPurchase } from "@/lib/orderEntitlement";
import { createLogger } from "@/lib/logger";

const log = createLogger("api.models.interactions");

const CreateInteractionSchema = z.object({
  content: z.string().trim().min(1).max(2000),
  parent_comment_id: z.string().uuid().optional().nullable(),
  rating: z.number().int().min(1).max(5).optional().nullable(),
  title: z.string().trim().max(200).optional().nullable(),
  is_verified_purchase: z.boolean().optional().default(false),
});

// Unified endpoint for both reviews and comments
export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const { searchParams } = new URL(req.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');
    const type = searchParams.get('type') || 'all'; // 'reviews', 'comments', or 'all'
    const offset = (page - 1) * limit;

    // First check if model exists
    const { data: modelExists } = await supabaseAdmin
      .from('models')
      .select('id')
      .eq('id', params.id)
      .single();

    if (!modelExists) {
      return NextResponse.json({ error: "Model not found" }, { status: 404 });
    }

    // Build query based on type
    let query = supabaseAdmin
      .from('model_comments')
      .select(`
        id,
        rating,
        title,
        content,
        is_verified_purchase,
        helpful_votes,
        is_pinned,
        likes_count,
        created_at,
        updated_at,
        parent_comment_id,
        profiles:user_id (
          id,
          display_name,
          avatar_url
        )
      `)
      .eq('model_id', params.id);

    // Filter based on type
    if (type === 'reviews') {
      query = query.not('rating', 'is', null); // Only reviews
    } else if (type === 'comments') {
      query = query.is('rating', null); // Only comments
    }
    // If type === 'all', no additional filter

    const { data: interactions, error } = await query
      .order('is_pinned', { ascending: false })
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (error) {
      log.error('Interactions fetch error:', { detail: error });
      return NextResponse.json({ error: "Failed to fetch interactions" }, { status: 500 });
    }

    // Get replies for each interaction (if it's a comment)
    if (interactions && interactions.length > 0) {
      const commentIds = interactions
        .filter(interaction => !interaction.parent_comment_id) // Only top-level
        .map(c => c.id);
      
      if (commentIds.length > 0) {
        const { data: replies, error: repliesError } = await supabaseAdmin
          .from('model_comments')
          .select(`
            id,
            rating,
            title,
            content,
            is_verified_purchase,
            helpful_votes,
            likes_count,
            created_at,
            updated_at,
            parent_comment_id,
            profiles:user_id (
              id,
              first_name,
              last_name,
              display_name,
              avatar_url
            )
          `)
          .in('parent_comment_id', commentIds)
          .order('created_at', { ascending: true });

        if (!repliesError && replies) {
          // Group replies by parent comment
          const repliesMap = new Map();
          replies.forEach(reply => {
            if (!repliesMap.has(reply.parent_comment_id)) {
              repliesMap.set(reply.parent_comment_id, []);
            }
            repliesMap.get(reply.parent_comment_id).push(reply);
          });

          // Add replies to interactions
          interactions.forEach((interaction: any) => {
            interaction.replies = repliesMap.get(interaction.id) || [];
          });
        }
      }
    }

    // Get total count
    let countQuery = supabaseAdmin
      .from('model_comments')
      .select('*', { count: 'exact', head: true })
      .eq('model_id', params.id);

    if (type === 'reviews') {
      countQuery = countQuery.not('rating', 'is', null);
    } else if (type === 'comments') {
      countQuery = countQuery.is('rating', null);
    }

    const { count } = await countQuery;

    return NextResponse.json({
      interactions: interactions || [],
      pagination: {
        page,
        limit,
        total: count || 0,
        totalPages: Math.ceil((count || 0) / limit)
      }
    });

  } catch (error) {
    log.error('Get interactions error:', { detail: error });
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const user = await getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const parsed = CreateInteractionSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid request" }, { status: 400 });
    }
    const { content, parent_comment_id, rating, title } = parsed.data;

    // Check if model exists
    const { data: model, error: modelError } = await supabaseAdmin
      .from('models')
      .select('id, status')
      .eq('id', params.id)
      .single();

    if (modelError || !model) {
      return NextResponse.json({ error: "Model not found" }, { status: 404 });
    }

    if (model.status !== 'LIVE') {
      return NextResponse.json({ error: "Cannot interact with unpublished models" }, { status: 400 });
    }

    // If it's a review, check if user already reviewed this model
    if (rating !== undefined && rating !== null) {
      const { data: existingReview } = await supabaseAdmin
        .from('model_comments')
        .select('id')
        .eq('model_id', params.id)
        .eq('user_id', user.id)
        .not('rating', 'is', null)
        .single();

      if (existingReview) {
        return NextResponse.json({ error: "You have already reviewed this model" }, { status: 400 });
      }
    }

    // If replying to a comment, verify parent exists
    if (parent_comment_id) {
      const { data: parentComment } = await supabaseAdmin
        .from('model_comments')
        .select('id, model_id')
        .eq('id', parent_comment_id)
        .eq('model_id', params.id)
        .single();

      if (!parentComment) {
        return NextResponse.json({ error: "Parent comment not found" }, { status: 400 });
      }
    }

    // Verified-purchase is derived server-side from real orders, never trusted from the client.
    const isVerifiedPurchase = rating ? await hasCompletedPurchase(user.id, params.id) : false;

    // Create the interaction (review or comment)
    const { data: interaction, error: interactionError } = await supabaseAdmin
      .from('model_comments')
      .insert({
        model_id: params.id,
        user_id: user.id,
        content: content.trim(),
        parent_comment_id: parent_comment_id || null,
        rating: rating || null,
        title: title?.trim() || null,
        is_verified_purchase: isVerifiedPurchase
      })
      .select(`
        id,
        rating,
        title,
        content,
        is_verified_purchase,
        helpful_votes,
        is_pinned,
        likes_count,
        created_at,
        updated_at,
        parent_comment_id,
        profiles:user_id (
          id,
          display_name,
          avatar_url
        )
      `)
      .single();

    if (interactionError) {
      log.error('Interaction creation error:', { detail: interactionError });
      return NextResponse.json({ error: "Failed to create interaction" }, { status: 500 });
    }

    // Update model aggregate fields if it's a review
    if (rating !== undefined && rating !== null) {
      try {
        const { data: reviewStats } = await supabaseAdmin
          .from('model_comments')
          .select('rating')
          .eq('model_id', params.id)
          .not('rating', 'is', null);

        if (reviewStats && reviewStats.length > 0) {
          const totalRating = reviewStats.reduce((sum, r) => sum + r.rating, 0);
          const averageRating = Math.round((totalRating / reviewStats.length) * 10) / 10;
          const reviewCount = reviewStats.length;

          await supabaseAdmin
            .from('models')
            .update({
              average_rating: averageRating,
              total_ratings: reviewCount
            })
            .eq('id', params.id);
        }
      } catch (aggregateError) {
        log.error('Failed to update model aggregates:', { detail: aggregateError });
        // Don't fail the interaction creation if aggregate update fails
      }
    }

    return NextResponse.json({ 
      success: true, 
      interaction 
    });

  } catch (error) {
    log.error('Create interaction error:', { detail: error });
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
