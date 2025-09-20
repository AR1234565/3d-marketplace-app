import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { getUserFromRequest } from "@/lib/authServer";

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
          first_name,
          last_name,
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
      console.error('Interactions fetch error:', error);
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
    console.error('Get interactions error:', error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const user = await getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { 
      content, 
      parent_comment_id, 
      rating, 
      title, 
      is_verified_purchase = false 
    } = body;

    // Validate input
    if (!content || content.trim().length === 0) {
      return NextResponse.json({ error: "Content is required" }, { status: 400 });
    }

    if (content.trim().length > 2000) {
      return NextResponse.json({ error: "Content too long" }, { status: 400 });
    }

    // If it's a review (has rating), validate rating
    if (rating !== undefined && rating !== null) {
      if (rating < 1 || rating > 5) {
        return NextResponse.json({ error: "Rating must be between 1 and 5" }, { status: 400 });
      }
    }

    if (title && title.trim().length > 200) {
      return NextResponse.json({ error: "Title too long" }, { status: 400 });
    }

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
        is_verified_purchase: is_verified_purchase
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
          first_name,
          last_name,
          display_name,
          avatar_url
        )
      `)
      .single();

    if (interactionError) {
      console.error('Interaction creation error:', interactionError);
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
        console.error('Failed to update model aggregates:', aggregateError);
        // Don't fail the interaction creation if aggregate update fails
      }
    }

    return NextResponse.json({ 
      success: true, 
      interaction 
    });

  } catch (error) {
    console.error('Create interaction error:', error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
