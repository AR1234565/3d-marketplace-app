import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { getUserFromRequest } from "@/lib/authServer";
import { signAvatarPaths } from "@/lib/avatarSignedUrl";
import { hasCompletedPurchase } from "@/lib/orderEntitlement";
import { createLogger } from "@/lib/logger";

const log = createLogger("api.models.reviews");

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const { searchParams } = new URL(req.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '10');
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

    const { data: reviews, error } = await supabaseAdmin
      .from('model_comments')
      .select(`
        id,
        rating,
        title,
        content,
        is_verified_purchase,
        helpful_votes,
        created_at,
        updated_at,
        user_id,
        profiles:user_id (
          id,
          display_name,
          avatar_url
        )
      `)
      .eq('model_id', params.id)
      .not('rating', 'is', null) // Only get reviews (comments with ratings)
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (error) {
      log.error('Reviews fetch error:', { detail: error });
      return NextResponse.json({ error: "Failed to fetch reviews" }, { status: 500 });
    }

    // Get total count
    const { count } = await supabaseAdmin
      .from('model_comments')
      .select('*', { count: 'exact', head: true })
      .eq('model_id', params.id)
      .not('rating', 'is', null); // Only count reviews

    // Generate signed avatar URLs for all reviews
    const allReviews = reviews || [];
    const avatarPaths = allReviews.map((review: any) => review.profiles?.avatar_url || null);
    const signedAvatarUrls = await signAvatarPaths(avatarPaths);
    
    // Apply signed URLs to reviews
    allReviews.forEach((review: any, index: number) => {
      if (review.profiles) {
        review.profiles.avatar_signed_url = signedAvatarUrls[index];
      }
    });

    return NextResponse.json({
      reviews: allReviews,
      pagination: {
        page,
        limit,
        total: count || 0,
        totalPages: Math.ceil((count || 0) / limit)
      }
    });

  } catch (error) {
    log.error('Get reviews error:', { detail: error });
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
    const { rating, title, comment } = body;

    // Validate input
    if (!rating || rating < 1 || rating > 5) {
      return NextResponse.json({ error: "Rating must be between 1 and 5" }, { status: 400 });
    }

    if (title && title.trim().length > 200) {
      return NextResponse.json({ error: "Title too long" }, { status: 400 });
    }

    if (comment && comment.trim().length > 1000) {
      return NextResponse.json({ error: "Comment too long" }, { status: 400 });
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
      return NextResponse.json({ error: "Cannot review unpublished models" }, { status: 400 });
    }

    // Check if user already reviewed this model
    const { data: existingReview } = await supabaseAdmin
      .from('model_comments')
      .select('id')
      .eq('model_id', params.id)
      .eq('user_id', user.id)
      .not('rating', 'is', null) // Only check for reviews
      .single();

    if (existingReview) {
      return NextResponse.json({ error: "You have already reviewed this model" }, { status: 400 });
    }

    // Create the review
    const isVerifiedPurchase = await hasCompletedPurchase(user.id, params.id);

    const { data: review, error: reviewError } = await supabaseAdmin
      .from('model_comments')
      .insert({
        model_id: params.id,
        user_id: user.id,
        rating,
        title: title?.trim() || null,
        content: comment?.trim() || null,
        is_verified_purchase: isVerifiedPurchase
      })
      .select(`
        id,
        rating,
        title,
        content,
        is_verified_purchase,
        created_at,
        user_id
      `)
      .single();

    if (reviewError) {
      log.error('Review creation error:', { detail: reviewError });
      return NextResponse.json({ error: "Failed to create review" }, { status: 500 });
    }

    // Update model aggregate fields
    try {
      // Calculate new average rating and review count
      const { data: reviewStats } = await supabaseAdmin
        .from('model_comments')
        .select('rating')
        .eq('model_id', params.id)
        .not('rating', 'is', null); // Only count reviews

      if (reviewStats && reviewStats.length > 0) {
        const totalRating = reviewStats.reduce((sum, r) => sum + r.rating, 0);
        const averageRating = Math.round((totalRating / reviewStats.length) * 10) / 10; // Round to 1 decimal
        const reviewCount = reviewStats.length;

        // Update model with new aggregate data
        await supabaseAdmin
          .from('models')
          .update({
            average_rating: averageRating,
            review_count: reviewCount
          })
          .eq('id', params.id);
      }
    } catch (aggregateError) {
      log.error('Failed to update model aggregates:', { detail: aggregateError });
      // Don't fail the review creation if aggregate update fails
    }

    return NextResponse.json({ 
      success: true, 
      review 
    });

  } catch (error) {
    log.error('Create review error:', { detail: error });
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
