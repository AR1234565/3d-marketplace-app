import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { getUserFromRequest } from '@/lib/authServer';

/**
 * POST /api/users/[userId]/follow
 * Follow a user
 */
export async function POST(
  req: NextRequest,
  { params }: { params: { userId: string } }
) {
  try {
    const user = await getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { userId } = params;

    if (!userId || userId === user.id) {
      return NextResponse.json({ error: 'Invalid user ID' }, { status: 400 });
    }

    // Verify user exists
    const { data: targetUser } = await supabaseAdmin
      .from('profiles')
      .select('id')
      .eq('id', userId)
      .single();

    if (!targetUser) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    // Check if already following
    const { data: existing } = await supabaseAdmin
      .from('user_contacts')
      .select('id')
      .eq('user_id', user.id)
      .eq('contact_id', userId)
      .single();

    if (existing) {
      return NextResponse.json({ error: 'Already following this user' }, { status: 400 });
    }

    // Add to contacts (following)
    const { error: insertError } = await supabaseAdmin
      .from('user_contacts')
      .insert({
        user_id: user.id,
        contact_id: userId,
        is_favorite: false,
      });

    if (insertError) {
      console.error('Error following user:', insertError);
      return NextResponse.json({ error: 'Failed to follow user' }, { status: 500 });
    }

    return NextResponse.json({ success: true, message: 'User followed successfully' });
  } catch (error) {
    console.error('Follow user error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * DELETE /api/users/[userId]/follow
 * Unfollow a user
 */
export async function DELETE(
  req: NextRequest,
  { params }: { params: { userId: string } }
) {
  try {
    const user = await getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { userId } = params;

    if (!userId) {
      return NextResponse.json({ error: 'User ID required' }, { status: 400 });
    }

    // Remove from contacts
    const { error: deleteError } = await supabaseAdmin
      .from('user_contacts')
      .delete()
      .eq('user_id', user.id)
      .eq('contact_id', userId);

    if (deleteError) {
      console.error('Error unfollowing user:', deleteError);
      return NextResponse.json({ error: 'Failed to unfollow user' }, { status: 500 });
    }

    return NextResponse.json({ success: true, message: 'User unfollowed successfully' });
  } catch (error) {
    console.error('Unfollow user error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

