import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getUserFromRequest } from '@/lib/authServer';
import { supabaseAdmin } from '@/lib/supabaseAdmin';

interface RouteParams {
  params: {
    contactId: string;
  };
}

const UpdateContactSchema = z.object({
  isFavorite: z.boolean().optional(),
  notes: z.string().max(1000).optional().nullable(),
});

// DELETE /api/contacts/[contactId] - Remove contact
export async function DELETE(req: NextRequest, { params }: RouteParams) {
  try {
    const user = await getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { error: deleteError } = await supabaseAdmin
      .from('user_contacts')
      .delete()
      .eq('user_id', user.id)
      .eq('contact_id', params.contactId);

    if (deleteError) {
      console.error('Error removing contact:', deleteError);
      return NextResponse.json({ error: 'Failed to remove contact' }, { status: 500 });
    }

    return NextResponse.json({ success: true, message: 'Contact removed' });
  } catch (error) {
    console.error('Contact DELETE error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// PUT /api/contacts/[contactId] - Update contact (favorite status, notes)
export async function PUT(req: NextRequest, { params }: RouteParams) {
  try {
    const user = await getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const parsed = UpdateContactSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
    }
    const { isFavorite, notes } = parsed.data;

    const updateData: any = {};
    if (isFavorite !== undefined) updateData.is_favorite = isFavorite;
    if (notes !== undefined) updateData.notes = notes;

    if (Object.keys(updateData).length === 0) {
      return NextResponse.json({ error: 'No data to update' }, { status: 400 });
    }

    const { error: updateError } = await supabaseAdmin
      .from('user_contacts')
      .update(updateData)
      .eq('user_id', user.id)
      .eq('contact_id', params.contactId);

    if (updateError) {
      console.error('Error updating contact:', updateError);
      return NextResponse.json({ error: 'Failed to update contact' }, { status: 500 });
    }

    return NextResponse.json({ success: true, message: 'Contact updated' });
  } catch (error) {
    console.error('Contact PUT error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

