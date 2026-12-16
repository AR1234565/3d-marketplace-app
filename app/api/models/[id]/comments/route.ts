import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { getUserFromRequest } from "@/lib/authServer";
import { signAvatarPaths } from "@/lib/avatarSignedUrl";
import { createLogger } from "@/lib/logger";

const log = createLogger("api.models.comments");

const CreateCommentSchema = z.object({
  content: z.string().trim().min(1).max(2000),
  parent_comment_id: z.string().uuid().optional().nullable(),
});

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const { searchParams } = new URL(req.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');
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

    const { data: comments, error } = await supabaseAdmin
      .from('model_comments')
      .select(`
        id,
        content,
        is_pinned,
        likes_count,
        created_at,
        updated_at,
        parent_comment_id,
        user_id,
        profiles:user_id (
          id,
          display_name,
          avatar_url
        )
      `)
      .eq('model_id', params.id)
      .is('parent_comment_id', null) // Only top-level comments
      .neq('content', 'FAVORITE_PLACEHOLDER') // Exclude dummy comments
      .order('is_pinned', { ascending: false })
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (error) {
      log.error('Comments fetch error:', { detail: error });
      return NextResponse.json({ error: "Failed to fetch comments" }, { status: 500 });
    }

    // Get replies for each comment
    if (comments && comments.length > 0) {
      const commentIds = comments.map(c => c.id);
      
      // Only fetch replies if we have comment IDs
      if (commentIds.length > 0) {
        const { data: replies, error: repliesError } = await supabaseAdmin
          .from('model_comments')
          .select(`
            id,
            content,
            likes_count,
            created_at,
            updated_at,
            parent_comment_id,
            user_id,
            profiles:user_id (
              id,
              display_name,
              avatar_url
            )
          `)
          .in('parent_comment_id', commentIds)
          .neq('content', 'FAVORITE_PLACEHOLDER') // Exclude dummy comments
          .order('created_at', { ascending: true });

        if (repliesError) {
          log.error('Replies fetch error:', { detail: repliesError });
          // Continue without replies rather than failing completely
        } else {
          // Group replies by parent comment
          const repliesMap = new Map();
          replies?.forEach(reply => {
            if (!repliesMap.has(reply.parent_comment_id)) {
              repliesMap.set(reply.parent_comment_id, []);
            }
            repliesMap.get(reply.parent_comment_id).push(reply);
          });

          // Add replies to comments
          comments.forEach((comment: any) => {
            comment.replies = repliesMap.get(comment.id) || [];
          });
        }
      }
    }

    // Get total count
    const { count } = await supabaseAdmin
      .from('model_comments')
      .select('*', { count: 'exact', head: true })
      .eq('model_id', params.id)
      .is('parent_comment_id', null)
      .neq('content', 'FAVORITE_PLACEHOLDER'); // Exclude dummy comments from count

    // Generate signed avatar URLs for all comments and replies
    const allComments = comments || [];
    const allAvatarPaths: (string | null)[] = [];
    
    // Collect all avatar paths
    allComments.forEach((comment: any) => {
      if (comment.profiles?.avatar_url) {
        allAvatarPaths.push(comment.profiles.avatar_url);
      }
      // Add reply avatar paths
      if (comment.replies) {
        comment.replies.forEach((reply: any) => {
          if (reply.profiles?.avatar_url) {
            allAvatarPaths.push(reply.profiles.avatar_url);
          }
        });
      }
    });
    
    // Generate signed URLs for all avatars
    const signedAvatarUrls = await signAvatarPaths(allAvatarPaths);
    let avatarIndex = 0;
    
    // Apply signed URLs to comments and replies
    allComments.forEach((comment: any) => {
      if (comment.profiles?.avatar_url) {
        comment.profiles.avatar_signed_url = signedAvatarUrls[avatarIndex];
        avatarIndex++;
      }
      // Apply to replies
      if (comment.replies) {
        comment.replies.forEach((reply: any) => {
          if (reply.profiles?.avatar_url) {
            reply.profiles.avatar_signed_url = signedAvatarUrls[avatarIndex];
            avatarIndex++;
          }
        });
      }
    });

    return NextResponse.json({
      comments: allComments,
      pagination: {
        page,
        limit,
        total: count || 0,
        totalPages: Math.ceil((count || 0) / limit)
      }
    });

  } catch (error) {
    log.error('Get comments error:', { detail: error });
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const user = await getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const parsed = CreateCommentSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Comment content is required" }, { status: 400 });
    }
    const { content, parent_comment_id } = parsed.data;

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
      return NextResponse.json({ error: "Cannot comment on unpublished models" }, { status: 400 });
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

    // Create the comment
    const { data: comment, error: commentError } = await supabaseAdmin
      .from('model_comments')
      .insert({
        model_id: params.id,
        user_id: user.id,
        content: content.trim(),
        parent_comment_id: parent_comment_id || null
      })
      .select(`
        id,
        content,
        is_pinned,
        likes_count,
        created_at,
        updated_at,
        parent_comment_id,
        user_id
      `)
      .single();

    if (commentError) {
      log.error('Comment creation error:', { detail: commentError });
      return NextResponse.json({ error: "Failed to create comment" }, { status: 500 });
    }

    return NextResponse.json({ 
      success: true, 
      comment 
    });

  } catch (error) {
    log.error('Create comment error:', { detail: error });
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
