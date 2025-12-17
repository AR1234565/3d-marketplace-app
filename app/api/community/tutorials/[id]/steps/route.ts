import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { getUserFromRequest } from '@/lib/authServer';
import { isAdmin } from '@/lib/permissions';
import { z } from 'zod';

// Validation schemas
const CreateStepSchema = z.object({
  step_number: z.number().int().min(1),
  title: z.string().min(1).max(200),
  content: z.string().max(10000).optional(),
  video_url: z.string().url().optional().or(z.literal('')),
  video_duration: z.number().int().min(0).optional(),
  step_type: z.enum(['text', 'video', 'quiz', 'assignment']),
  transcript: z.string().max(5000).optional(),
});

const UpdateStepSchema = CreateStepSchema.partial().extend({
  step_number: z.number().int().min(1).optional(),
});

/**
 * GET /api/community/tutorials/[id]/steps
 * Get all steps for a tutorial
 */
export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id: tutorialId } = params;

    // Verify tutorial exists
    const user = await getUserFromRequest(req);
    const { data: tutorial, error: tutorialError } = await supabaseAdmin
      .from('tutorials')
      .select('id, author_id, moderation_status')
      .eq('id', tutorialId)
      .single();

    if (tutorialError || !tutorial) {
      return NextResponse.json({ error: 'Tutorial not found' }, { status: 404 });
    }

    // Check if tutorial is rejected (hide from public)
    const isAuthor = user && tutorial.author_id === user.id;
    if (tutorial.moderation_status === 'rejected' && !isAuthor) {
      return NextResponse.json({ error: 'Tutorial not found' }, { status: 404 });
    }

    // Get steps ordered by step_number
    const { data: steps, error: stepsError } = await supabaseAdmin
      .from('tutorial_steps')
      .select('*')
      .eq('tutorial_id', tutorialId)
      .order('step_number', { ascending: true });

    if (stepsError) {
      console.error('Steps fetch error:', stepsError);
      return NextResponse.json({ error: 'Failed to fetch steps' }, { status: 500 });
    }

    return NextResponse.json({
      steps: steps || [],
    });
  } catch (error: any) {
    console.error('GET /api/community/tutorials/[id]/steps exception:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * POST /api/community/tutorials/[id]/steps
 * Add a step to a tutorial (author or MODERATOR+ only)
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

    const { id: tutorialId } = params;

    // Get tutorial to check ownership
    const { data: tutorial, error: tutorialError } = await supabaseAdmin
      .from('tutorials')
      .select('id, author_id')
      .eq('id', tutorialId)
      .single();

    if (tutorialError || !tutorial) {
      return NextResponse.json({ error: 'Tutorial not found' }, { status: 404 });
    }

    // Check permissions: author or MODERATOR+ can add steps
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

    const validation = CreateStepSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { error: 'Invalid request data', details: validation.error.issues },
        { status: 400 }
      );
    }

    const { step_number, title, content, video_url, video_duration, step_type, transcript } = validation.data;

    // Check if step_number already exists for this tutorial
    const { data: existingStep } = await supabaseAdmin
      .from('tutorial_steps')
      .select('id')
      .eq('tutorial_id', tutorialId)
      .eq('step_number', step_number)
      .single();

    if (existingStep) {
      return NextResponse.json(
        { error: `Step number ${step_number} already exists for this tutorial` },
        { status: 400 }
      );
    }

    // Check step count (max 50 steps per tutorial)
    const { count: stepCount } = await supabaseAdmin
      .from('tutorial_steps')
      .select('*', { count: 'exact', head: true })
      .eq('tutorial_id', tutorialId);

    if (stepCount && stepCount >= 50) {
      return NextResponse.json(
        { error: 'Maximum 50 steps allowed per tutorial' },
        { status: 400 }
      );
    }

    // Create step
    const { data: newStep, error: insertError } = await supabaseAdmin
      .from('tutorial_steps')
      .insert({
        tutorial_id: tutorialId,
        step_number,
        title: title.trim(),
        content: content?.trim() || null,
        video_url: video_url && video_url.trim() ? video_url.trim() : null,
        video_duration: video_duration || null,
        step_type,
        transcript: transcript?.trim() || null,
      })
      .select('*')
      .single();

    if (insertError) {
      console.error('Step creation error:', insertError);
      return NextResponse.json({ error: 'Failed to create step' }, { status: 500 });
    }

    return NextResponse.json({
      step: newStep,
      message: 'Step created successfully',
    }, { status: 201 });
  } catch (error: any) {
    console.error('POST /api/community/tutorials/[id]/steps exception:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * PATCH /api/community/tutorials/[id]/steps
 * Update a step (author or MODERATOR+ only)
 * Requires step_id in query params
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

    const { id: tutorialId } = params;
    const { searchParams } = new URL(req.url);
    const stepId = searchParams.get('step_id');

    if (!stepId) {
      return NextResponse.json({ error: 'step_id parameter required' }, { status: 400 });
    }

    // Get tutorial to check ownership
    const { data: tutorial, error: tutorialError } = await supabaseAdmin
      .from('tutorials')
      .select('id, author_id')
      .eq('id', tutorialId)
      .single();

    if (tutorialError || !tutorial) {
      return NextResponse.json({ error: 'Tutorial not found' }, { status: 404 });
    }

    // Check permissions: author or MODERATOR+ can update steps
    const isAuthor = tutorial.author_id === user.id;
    const userIsAdmin = await isAdmin(user.id);

    if (!isAuthor && !userIsAdmin) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Verify step exists and belongs to this tutorial
    const { data: step, error: stepError } = await supabaseAdmin
      .from('tutorial_steps')
      .select('id, step_number')
      .eq('id', stepId)
      .eq('tutorial_id', tutorialId)
      .single();

    if (stepError || !step) {
      return NextResponse.json({ error: 'Step not found' }, { status: 404 });
    }

    // Parse and validate request body
    let body;
    try {
      body = await req.json();
    } catch (parseError) {
      return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
    }

    const validation = UpdateStepSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { error: 'Invalid request data', details: validation.error.issues },
        { status: 400 }
      );
    }

    const updateData: any = {};

    if (validation.data.step_number !== undefined && validation.data.step_number !== step.step_number) {
      // Check if new step_number already exists
      const { data: existingStep } = await supabaseAdmin
        .from('tutorial_steps')
        .select('id')
        .eq('tutorial_id', tutorialId)
        .eq('step_number', validation.data.step_number)
        .single();

      if (existingStep) {
        return NextResponse.json(
          { error: `Step number ${validation.data.step_number} already exists` },
          { status: 400 }
        );
      }
      updateData.step_number = validation.data.step_number;
    }
    if (validation.data.title !== undefined) {
      updateData.title = validation.data.title.trim();
    }
    if (validation.data.content !== undefined) {
      updateData.content = validation.data.content?.trim() || null;
    }
    if (validation.data.video_url !== undefined) {
      updateData.video_url = validation.data.video_url && validation.data.video_url.trim()
        ? validation.data.video_url.trim()
        : null;
    }
    if (validation.data.video_duration !== undefined) {
      updateData.video_duration = validation.data.video_duration || null;
    }
    if (validation.data.step_type !== undefined) {
      updateData.step_type = validation.data.step_type;
    }
    if (validation.data.transcript !== undefined) {
      updateData.transcript = validation.data.transcript?.trim() || null;
    }

    // Update step
    const { data: updatedStep, error: updateError } = await supabaseAdmin
      .from('tutorial_steps')
      .update(updateData)
      .eq('id', stepId)
      .select('*')
      .single();

    if (updateError) {
      console.error('Step update error:', updateError);
      return NextResponse.json({ error: 'Failed to update step' }, { status: 500 });
    }

    return NextResponse.json({
      step: updatedStep,
      message: 'Step updated successfully',
    });
  } catch (error: any) {
    console.error('PATCH /api/community/tutorials/[id]/steps exception:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * DELETE /api/community/tutorials/[id]/steps
 * Delete a step (author or MODERATOR+ only)
 * Requires step_id in query params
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

    const { id: tutorialId } = params;
    const { searchParams } = new URL(req.url);
    const stepId = searchParams.get('step_id');

    if (!stepId) {
      return NextResponse.json({ error: 'step_id parameter required' }, { status: 400 });
    }

    // Get tutorial to check ownership
    const { data: tutorial, error: tutorialError } = await supabaseAdmin
      .from('tutorials')
      .select('id, author_id')
      .eq('id', tutorialId)
      .single();

    if (tutorialError || !tutorial) {
      return NextResponse.json({ error: 'Tutorial not found' }, { status: 404 });
    }

    // Check permissions: author or MODERATOR+ can delete steps
    const isAuthor = tutorial.author_id === user.id;
    const userIsAdmin = await isAdmin(user.id);

    if (!isAuthor && !userIsAdmin) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Verify step exists and belongs to this tutorial
    const { data: step, error: stepError } = await supabaseAdmin
      .from('tutorial_steps')
      .select('id')
      .eq('id', stepId)
      .eq('tutorial_id', tutorialId)
      .single();

    if (stepError || !step) {
      return NextResponse.json({ error: 'Step not found' }, { status: 404 });
    }

    // Delete step
    const { error: deleteError } = await supabaseAdmin
      .from('tutorial_steps')
      .delete()
      .eq('id', stepId);

    if (deleteError) {
      console.error('Step deletion error:', deleteError);
      return NextResponse.json({ error: 'Failed to delete step' }, { status: 500 });
    }

    return NextResponse.json({ message: 'Step deleted successfully' });
  } catch (error: any) {
    console.error('DELETE /api/community/tutorials/[id]/steps exception:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export function OPTIONS() {
  return new Response(null, { status: 204 });
}

