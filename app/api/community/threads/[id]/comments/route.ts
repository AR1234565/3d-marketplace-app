import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { getUserFromRequest } from '@/lib/authServer';
import { signAvatarPaths } from '@/lib/avatarSignedUrl';
import { z } from 'zod';
import { notifyThreadReply, notifyCommentReply } from '@/lib/notificationHelpers';

// Validation schema
const CreateCommentSchema = z.object({
  content: z.string().min(1).max(5000),
  parent_comment_id: z.string().uuid().optional().nullable(),
});

// Rate limiting helper
const commentRateLimitMap = new Map<string, { count: number; resetAt: number }>();
const RATE_LIMIT_WINDOW = 60 * 60 * 1000; // 1 hour
const MAX_COMMENTS_PER_HOUR = 20;

function checkCommentRateLimit(userId: string): { allowed: boolean; remaining: number } {
  const now = Date.now();
  const userLimit = commentRateLimitMap.get(userId);

  if (!userLimit || now > userLimit.resetAt) {
    commentRateLimitMap.set(userId, { count: 1, resetAt: now + RATE_LIMIT_WINDOW });
    return { allowed: true, remaining: MAX_COMMENTS_PER_HOUR - 1 };
  }

  if (userLimit.count >= MAX_COMMENTS_PER_HOUR) {
    return { allowed: false, remaining: 0 };
  }

  userLimit.count++;
  return { allowed: true, remaining: MAX_COMMENTS_PER_HOUR - userLimit.count };
}

/**
 * GET /api/community/threads/[id]/comments
 * List comments for a thread with nested replies
 */
export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id: threadId } = params;
    const { searchParams } = new URL(req.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = Math.min(parseInt(searchParams.get('limit') || '20'), 50);
    const offset = (page - 1) * limit;

    // Verify thread exists and is accessible
    const { data: thread, error: threadError } = await supabaseAdmin
      .from('community_threads')
      .select('id, is_locked, status')
      .eq('id', threadId)
      .single();

    if (threadError || !thread) {
      return NextResponse.json({ error: 'Thread not found' }, { status: 404 });
    }

    // Get top-level comments (no parent)
    const { data: comments, error: commentsError } = await supabaseAdmin
      .from('thread_comments')
      .select(`
        id,
        content,
        is_pinned,
        is_answer,
        is_hidden,
        moderation_status,
        like_count,
        helpful_count,
        is_deleted,
        created_at,
        updated_at,
        parent_comment_id,
        author_id,
        profiles:author_id (
          id,
          display_name,
          avatar_url
        )
      `)
      .eq('thread_id', threadId)
      .is('parent_comment_id', null)
      .eq('is_deleted', false)
      .order('is_pinned', { ascending: false })
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (commentsError) {
      console.error('Comments fetch error:', commentsError);
      return NextResponse.json({ error: 'Failed to fetch comments' }, { status: 500 });
    }

    // Get total count
    const { count } = await supabaseAdmin
      .from('thread_comments')
      .select('*', { count: 'exact', head: true })
      .eq('thread_id', threadId)
      .is('parent_comment_id', null)
      .eq('is_deleted', false);

    // Get replies for each comment (max 5 levels deep)
    if (comments && comments.length > 0) {
      const commentIds = comments.map(c => c.id);

      if (commentIds.length > 0) {
        const { data: replies } = await supabaseAdmin
          .from('thread_comments')
          .select(`
            id,
            content,
            is_answer,
            is_hidden,
            moderation_status,
            is_pinned,
            like_count,
            helpful_count,
            is_deleted,
            created_at,
            updated_at,
            parent_comment_id,
            author_id,
            profiles:author_id (
              id,
              display_name,
              avatar_url
            )
          `)
          .in('parent_comment_id', commentIds)
          .eq('is_deleted', false)
          .order('created_at', { ascending: true });

        // Group replies by parent comment
        const repliesMap = new Map<string, any[]>();
        replies?.forEach(reply => {
          if (!repliesMap.has(reply.parent_comment_id)) {
            repliesMap.set(reply.parent_comment_id, []);
          }
          repliesMap.get(reply.parent_comment_id)!.push(reply);
        });

        // Add replies to comments
        comments.forEach((comment: any) => {
          comment.replies = repliesMap.get(comment.id) || [];
        });
      }
    }

    // Get current user's like status for comments and replies
    const user = await getUserFromRequest(req);
    let userLikes = new Set<string>();
    if (user && comments) {
      const allCommentIds = [
        ...comments.map((c: any) => c.id),
        ...(comments.flatMap((c: any) => c.replies?.map((r: any) => r.id) || [])),
      ];

      if (allCommentIds.length > 0) {
        const { data: likes } = await supabaseAdmin
          .from('comment_likes')
          .select('thread_comment_id')
          .eq('user_id', user.id)
          .eq('reaction_type', 'like')
          .in('thread_comment_id', allCommentIds);

        userLikes = new Set(likes?.map(l => l.thread_comment_id) || []);
      }
    }

    // Collect all avatar paths
    const allComments = comments || [];
    const allAvatarPaths: (string | null)[] = [];

    allComments.forEach((comment: any) => {
      if (comment.profiles?.avatar_url) {
        allAvatarPaths.push(comment.profiles.avatar_url);
      }
      if (comment.replies) {
        comment.replies.forEach((reply: any) => {
          if (reply.profiles?.avatar_url) {
            allAvatarPaths.push(reply.profiles.avatar_url);
          }
        });
      }
    });

    // Generate signed avatar URLs
    const signedAvatarUrls = await signAvatarPaths(allAvatarPaths);
    let avatarIndex = 0;

    // Apply signed URLs and user context
    const commentsWithData = allComments.map((comment: any) => {
      const commentAvatar = comment.profiles?.avatar_url
        ? signedAvatarUrls[avatarIndex++]
        : null;

      const commentData = {
        id: comment.id,
        content: comment.content,
        is_pinned: comment.is_pinned,
        is_hidden: comment.is_hidden || false,
        moderation_status: comment.moderation_status || 'approved',
        is_answer: comment.is_answer,
        like_count: comment.like_count,
        helpful_count: comment.helpful_count,
        created_at: comment.created_at,
        updated_at: comment.updated_at,
        author: {
          id: comment.profiles?.id || comment.author_id,
          display_name: comment.profiles?.display_name || 'Unknown',
          avatar_url: commentAvatar,
        },
        user_liked: userLikes.has(comment.id),
        is_author: user ? user.id === comment.author_id : false,
        replies: (comment.replies || []).map((reply: any) => {
          const replyAvatar = reply.profiles?.avatar_url
            ? signedAvatarUrls[avatarIndex++]
            : null;

          return {
            id: reply.id,
            content: reply.content,
            is_answer: reply.is_answer,
            is_hidden: reply.is_hidden || false,
            moderation_status: reply.moderation_status || 'approved',
            is_pinned: reply.is_pinned || false,
            like_count: reply.like_count,
            helpful_count: reply.helpful_count,
            created_at: reply.created_at,
            updated_at: reply.updated_at,
            parent_comment_id: reply.parent_comment_id,
            author: {
              id: reply.profiles?.id || reply.author_id,
              display_name: reply.profiles?.display_name || 'Unknown',
              avatar_url: replyAvatar,
            },
            user_liked: userLikes.has(reply.id),
            is_author: user ? user.id === reply.author_id : false,
          };
        }),
      };

      return commentData;
    });

    return NextResponse.json({
      comments: commentsWithData,
      pagination: {
        page,
        limit,
        total: count || 0,
        totalPages: Math.ceil((count || 0) / limit),
      },
    });
  } catch (error: any) {
    console.error('GET /api/community/threads/[id]/comments exception:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * POST /api/community/threads/[id]/comments
 * Create a new comment or reply
 */
export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id: threadId } = params;

    // Rate limiting
    const rateLimit = checkCommentRateLimit(user.id);
    if (!rateLimit.allowed) {
      return NextResponse.json(
        { error: 'Rate limit exceeded. Please try again later.' },
        { status: 429 }
      );
    }

    // Parse and validate request body
    let body;
    try {
      body = await req.json();
    } catch (parseError) {
      return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
    }

    const validation = CreateCommentSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { error: 'Invalid request data', details: validation.error.issues },
        { status: 400 }
      );
    }

    const { content, parent_comment_id } = validation.data;

    // Verify thread exists and is not locked
    const { data: thread, error: threadError } = await supabaseAdmin
      .from('community_threads')
      .select('id, title, author_id, is_locked, status')
      .eq('id', threadId)
      .single();

    if (threadError || !thread) {
      return NextResponse.json({ error: 'Thread not found' }, { status: 404 });
    }

    if (thread.is_locked) {
      return NextResponse.json({ error: 'Thread is locked' }, { status: 403 });
    }

    // If replying to a comment, verify parent exists and check nesting depth
    let parentComment: any = null;
    if (parent_comment_id) {
      const { data: pc, error: parentError } = await supabaseAdmin
        .from('thread_comments')
        .select('id, thread_id, parent_comment_id, author_id')
        .eq('id', parent_comment_id)
        .eq('thread_id', threadId)
        .single();
      
      parentComment = pc;

      if (parentError || !parentComment) {
        return NextResponse.json({ error: 'Parent comment not found' }, { status: 404 });
      }

      // Check nesting depth (max 5 levels)
      if (parentComment?.parent_comment_id) {
        // Get depth of parent
        let depth = 1;
        let currentParentId = parentComment.parent_comment_id;
        
        while (currentParentId && depth < 5) {
          const { data: ancestor } = await supabaseAdmin
            .from('thread_comments')
            .select('parent_comment_id')
            .eq('id', currentParentId)
            .single();
          
          if (!ancestor || !ancestor.parent_comment_id) break;
          currentParentId = ancestor.parent_comment_id;
          depth++;
        }

        if (depth >= 5) {
          return NextResponse.json(
            { error: 'Maximum nesting depth reached' },
            { status: 400 }
          );
        }
      }
    }

    // Sanitize content
    const sanitizedContent = content.trim().replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '');

    // Create comment
    const { data: comment, error: commentError } = await supabaseAdmin
      .from('thread_comments')
      .insert({
        thread_id: threadId,
        author_id: user.id,
        content: sanitizedContent,
        parent_comment_id: parent_comment_id || null,
      })
      .select(`
        id,
        content,
        is_pinned,
        is_answer,
        like_count,
        helpful_count,
        created_at,
        updated_at,
        parent_comment_id,
        author_id
      `)
      .single();

    if (commentError) {
      console.error('Comment creation error:', commentError);
      return NextResponse.json({ error: 'Failed to create comment' }, { status: 500 });
    }

    // Send notifications
    try {
      // Get current user's display name
      const { data: userProfile } = await supabaseAdmin
        .from('profiles')
        .select('display_name')
        .eq('id', user.id)
        .single();

      const replierName = userProfile?.display_name || 'Someone';

      if (parent_comment_id && parentComment) {
        // Reply to comment - notify comment author
        await notifyCommentReply(
          parentComment.author_id,
          user.id,
          threadId,
          parent_comment_id,
          replierName,
          sanitizedContent.substring(0, 200)
        );
      } else {
        // Reply to thread - notify thread author
        await notifyThreadReply(
          thread.author_id,
          user.id,
          threadId,
          thread.title,
          replierName,
          sanitizedContent.substring(0, 200)
        );
      }
    } catch (notifError) {
      console.error('Error sending notification:', notifError);
      // Don't fail the request if notification fails
    }

    return NextResponse.json({
      success: true,
      comment,
    }, { status: 201 });
  } catch (error: any) {
    console.error('POST /api/community/threads/[id]/comments exception:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export function OPTIONS() {
  return new Response(null, { status: 204 });
}

