import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { getUserFromRequest } from '@/lib/authServer';
import { isAdmin } from '@/lib/permissions';
import { z } from 'zod';
import { signAvatarPath } from '@/lib/avatarSignedUrl';
import { normalizeEmbeddedProfile } from '@/lib/embeddedProfile';

// Validation schemas
const UpdateTutorialSchema = z.object({
  title: z.string().min(3).max(200).optional(),
  description: z.string().min(10).max(5000).optional(),
  tutorial_type: z.enum(['text', 'video', 'hybrid']).optional(),
  difficulty: z.enum(['beginner', 'intermediate', 'advanced']).optional(),
  thumbnail_url: z.string().url().optional().or(z.literal('')),
  estimated_duration_minutes: z.number().int().min(1).optional(),
  status: z.enum(['draft', 'published', 'archived']).optional(),
});

/**
 * GET /api/community/tutorials/[id]
 * Get a single tutorial with full details
 */
export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;

    // Get tutorial with author info
    const { data: tutorial, error: tutorialError } = await supabaseAdmin
      .from('tutorials')
      .select(`
        id,
        title,
        description,
        tutorial_type,
        difficulty,
        thumbnail_url,
        estimated_duration_minutes,
        view_count,
        completion_count,
        like_count,
        status,
        created_at,
        updated_at,
        author_id,
        moderation_status,
        profiles:author_id (
          id,
          display_name,
          avatar_url
        )
      `)
      .eq('id', id)
      .single();

    if (tutorialError || !tutorial) {
      return NextResponse.json({ error: 'Tutorial not found' }, { status: 404 });
    }

    // Check if tutorial is rejected (hide from public)
    const user = await getUserFromRequest(req);
    const isAuthor = user && tutorial.author_id === user.id;
    if (tutorial.moderation_status === 'rejected' && !isAuthor) {
      return NextResponse.json({ error: 'Tutorial not found' }, { status: 404 });
    }

    // Get tags
    const { data: tags } = await supabaseAdmin
      .from('tutorial_tags')
      .select('tag')
      .eq('tutorial_id', id);

    const authorProfile = normalizeEmbeddedProfile(tutorial.profiles);
    // Get author avatar
    const avatarUrl = authorProfile?.avatar_url
      ? await signAvatarPath(authorProfile.avatar_url)
      : null;

    // Check if current user has liked this tutorial
    let userLiked = false;
    if (user) {
      const { data: like } = await supabaseAdmin
        .from('comment_likes')
        .select('id')
        .eq('tutorial_id', id)
        .eq('user_id', user.id)
        .eq('reaction_type', 'like')
        .single();
      userLiked = !!like;
    }

    return NextResponse.json({
      id: tutorial.id,
      title: tutorial.title,
      description: tutorial.description,
      tutorial_type: tutorial.tutorial_type,
      difficulty: tutorial.difficulty,
      thumbnail_url: tutorial.thumbnail_url,
      estimated_duration_minutes: tutorial.estimated_duration_minutes,
      view_count: tutorial.view_count,
      completion_count: tutorial.completion_count,
      like_count: tutorial.like_count,
      status: tutorial.status,
      created_at: tutorial.created_at,
      updated_at: tutorial.updated_at,
      author: {
        id: authorProfile?.id || tutorial.author_id,
        display_name: authorProfile?.display_name || 'Unknown',
        avatar_url: avatarUrl,
      },
      tags: tags?.map(t => t.tag) || [],
      user_liked: userLiked,
      is_author: isAuthor || false,
    });
  } catch (error: any) {
    console.error('GET /api/community/tutorials/[id] exception:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * PATCH /api/community/tutorials/[id]
 * Update a tutorial (author or MODERATOR+ only)
 */
export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = params;

    // Get tutorial to check ownership
    const { data: tutorial, error: tutorialError } = await supabaseAdmin
      .from('tutorials')
      .select('id, author_id, status')
      .eq('id', id)
      .single();

    if (tutorialError || !tutorial) {
      return NextResponse.json({ error: 'Tutorial not found' }, { status: 404 });
    }

    // Check permissions: author can update, MODERATOR+ can update any
    const isAuthor = tutorial.author_id === user.id;
    const userIsAdmin = await isAdmin(user.id);

    if (!isAuthor && !userIsAdmin) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Parse and validate request body
    let body;
    try {
      body = await req.json();
    } catch (parseError) {
      return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
    }

    const validation = UpdateTutorialSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { error: 'Invalid request data', details: validation.error.issues },
        { status: 400 }
      );
    }

    const updateData: any = {};

    if (validation.data.title !== undefined) {
      updateData.title = validation.data.title.trim();
    }
    if (validation.data.description !== undefined) {
      updateData.description = validation.data.description?.trim() || null;
    }
    if (validation.data.tutorial_type !== undefined) {
      updateData.tutorial_type = validation.data.tutorial_type;
    }
    if (validation.data.difficulty !== undefined) {
      updateData.difficulty = validation.data.difficulty;
    }
    if (validation.data.thumbnail_url !== undefined) {
      updateData.thumbnail_url = validation.data.thumbnail_url && validation.data.thumbnail_url.trim()
        ? validation.data.thumbnail_url.trim()
        : null;
    }
    if (validation.data.estimated_duration_minutes !== undefined) {
      updateData.estimated_duration_minutes = validation.data.estimated_duration_minutes || null;
    }
    if (validation.data.status !== undefined) {
      updateData.status = validation.data.status;
    }

    // Update tutorial
    const { data: updatedTutorial, error: updateError } = await supabaseAdmin
      .from('tutorials')
      .update(updateData)
      .eq('id', id)
      .select('id, title, updated_at')
      .single();

    if (updateError) {
      console.error('Tutorial update error:', updateError);
      return NextResponse.json({ error: 'Failed to update tutorial' }, { status: 500 });
    }

    // Log moderation action if done by admin
    if (userIsAdmin && !isAuthor) {
      await supabaseAdmin.from('admin_logs').insert({
        action: 'tutorial_updated',
        performed_by: user.id,
        target_type: 'tutorial',
        target_id: id,
        details: { updates: updateData },
      });
    }

    return NextResponse.json({
      id: updatedTutorial.id,
      title: updatedTutorial.title,
      updated_at: updatedTutorial.updated_at,
      message: 'Tutorial updated successfully',
    });
  } catch (error: any) {
    console.error('PATCH /api/community/tutorials/[id] exception:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * DELETE /api/community/tutorials/[id]
 * Delete a tutorial (author or MODERATOR+ only)
 */
export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = params;

    // Get tutorial to check ownership
    const { data: tutorial, error: tutorialError } = await supabaseAdmin
      .from('tutorials')
      .select('id, author_id, title')
      .eq('id', id)
      .single();

    if (tutorialError || !tutorial) {
      return NextResponse.json({ error: 'Tutorial not found' }, { status: 404 });
    }

    // Check permissions: author can delete, MODERATOR+ can delete any
    const isAuthor = tutorial.author_id === user.id;
    const userIsAdmin = await isAdmin(user.id);

    if (!isAuthor && !userIsAdmin) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Delete tutorial (CASCADE will handle related records)
    const { error: deleteError } = await supabaseAdmin
      .from('tutorials')
      .delete()
      .eq('id', id);

    if (deleteError) {
      console.error('Tutorial delete error:', deleteError);
      return NextResponse.json({ error: 'Failed to delete tutorial' }, { status: 500 });
    }

    // Log moderation action if done by admin
    if (userIsAdmin && !isAuthor) {
      await supabaseAdmin.from('admin_logs').insert({
        action: 'tutorial_deleted',
        performed_by: user.id,
        target_type: 'tutorial',
        target_id: id,
        details: { tutorial_title: tutorial.title },
      });
    }

    return NextResponse.json({ message: 'Tutorial deleted successfully' });
  } catch (error: any) {
    console.error('DELETE /api/community/tutorials/[id] exception:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export function OPTIONS() {
  return new Response(null, { status: 204 });
}

