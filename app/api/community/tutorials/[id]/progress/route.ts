import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { getUserFromRequest } from '@/lib/authServer';
import { z } from 'zod';

// Validation schema
const MarkStepCompleteSchema = z.object({
  step_id: z.string().uuid(),
  video_watched_seconds: z.number().int().min(0).optional(),
});

/**
 * GET /api/community/tutorials/[id]/progress
 * Get user's progress for a tutorial
 */
export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id: tutorialId } = params;

    // Verify tutorial exists
    const { data: tutorial, error: tutorialError } = await supabaseAdmin
      .from('tutorials')
      .select('id')
      .eq('id', tutorialId)
      .single();

    if (tutorialError || !tutorial) {
      return NextResponse.json({ error: 'Tutorial not found' }, { status: 404 });
    }

    // Get all steps for the tutorial
    const { data: steps, error: stepsError } = await supabaseAdmin
      .from('tutorial_steps')
      .select('id, step_number')
      .eq('tutorial_id', tutorialId)
      .order('step_number', { ascending: true });

    if (stepsError) {
      console.error('Steps fetch error:', stepsError);
      return NextResponse.json({ error: 'Failed to fetch steps' }, { status: 500 });
    }

    const stepIds = steps?.map(s => s.id) || [];

    // Get user's completions
    const { data: completions, error: completionsError } = await supabaseAdmin
      .from('tutorial_completions')
      .select('step_id, is_complete, video_watched_seconds, completed_at')
      .eq('tutorial_id', tutorialId)
      .eq('user_id', user.id)
      .in('step_id', stepIds.length > 0 ? stepIds : ['00000000-0000-0000-0000-000000000000']); // Empty array workaround

    if (completionsError) {
      console.error('Completions fetch error:', completionsError);
      return NextResponse.json({ error: 'Failed to fetch progress' }, { status: 500 });
    }

    // Create a map of step completions
    const completionMap = new Map(
      (completions || []).map(c => [c.step_id, c])
    );

    // Calculate progress
    const totalSteps = steps?.length || 0;
    const completedSteps = (completions || []).filter(c => c.is_complete).length;
    const progressPercentage = totalSteps > 0 ? Math.round((completedSteps / totalSteps) * 100) : 0;

    // Format response with step details
    const stepProgress = (steps || []).map(step => {
      const completion = completionMap.get(step.id);
      return {
        step_id: step.id,
        step_number: step.step_number,
        is_complete: completion?.is_complete || false,
        video_watched_seconds: completion?.video_watched_seconds || 0,
        completed_at: completion?.completed_at || null,
      };
    });

    return NextResponse.json({
      tutorial_id: tutorialId,
      total_steps: totalSteps,
      completed_steps: completedSteps,
      progress_percentage: progressPercentage,
      steps: stepProgress,
    });
  } catch (error: any) {
    console.error('GET /api/community/tutorials/[id]/progress exception:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * POST /api/community/tutorials/[id]/progress
 * Mark a step as complete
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

    // Verify tutorial exists
    const { data: tutorial, error: tutorialError } = await supabaseAdmin
      .from('tutorials')
      .select('id')
      .eq('id', tutorialId)
      .single();

    if (tutorialError || !tutorial) {
      return NextResponse.json({ error: 'Tutorial not found' }, { status: 404 });
    }

    // Parse and validate request body
    let body;
    try {
      body = await req.json();
    } catch (parseError) {
      return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
    }

    const validation = MarkStepCompleteSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { error: 'Invalid request data', details: validation.error.issues },
        { status: 400 }
      );
    }

    const { step_id, video_watched_seconds } = validation.data;

    // Verify step exists and belongs to this tutorial
    const { data: step, error: stepError } = await supabaseAdmin
      .from('tutorial_steps')
      .select('id, video_duration')
      .eq('id', step_id)
      .eq('tutorial_id', tutorialId)
      .single();

    if (stepError || !step) {
      return NextResponse.json({ error: 'Step not found' }, { status: 404 });
    }

    // Check if completion already exists
    const { data: existingCompletion } = await supabaseAdmin
      .from('tutorial_completions')
      .select('id, is_complete')
      .eq('tutorial_id', tutorialId)
      .eq('step_id', step_id)
      .eq('user_id', user.id)
      .single();

    const isComplete = true;
    const watchedSeconds = video_watched_seconds || 0;

    if (existingCompletion) {
      // Update existing completion
      const { error: updateError } = await supabaseAdmin
        .from('tutorial_completions')
        .update({
          is_complete: isComplete,
          video_watched_seconds: watchedSeconds,
          completed_at: new Date().toISOString(),
        })
        .eq('id', existingCompletion.id);

      if (updateError) {
        console.error('Completion update error:', updateError);
        return NextResponse.json({ error: 'Failed to update progress' }, { status: 500 });
      }
    } else {
      // Create new completion
      const { error: insertError } = await supabaseAdmin
        .from('tutorial_completions')
        .insert({
          tutorial_id: tutorialId,
          step_id,
          user_id: user.id,
          is_complete: isComplete,
          video_watched_seconds: watchedSeconds,
          completed_at: new Date().toISOString(),
        });

      if (insertError) {
        console.error('Completion creation error:', insertError);
        return NextResponse.json({ error: 'Failed to save progress' }, { status: 500 });
      }
    }

    // Update tutorial completion count (trigger should handle this, but we'll verify)
    // The trigger should increment completion_count when all steps are complete

    return NextResponse.json({
      message: 'Step marked as complete',
      step_id,
      is_complete: true,
    });
  } catch (error: any) {
    console.error('POST /api/community/tutorials/[id]/progress exception:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export function OPTIONS() {
  return new Response(null, { status: 204 });
}

