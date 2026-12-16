import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getUserFromRequest } from '@/lib/authServer';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { createLogger } from "@/lib/logger";

const log = createLogger("api.contacts");

const AddContactSchema = z.object({
  contactId: z.string().uuid(),
  isFavorite: z.boolean().optional().default(false),
  notes: z.string().max(1000).optional().nullable(),
});

// GET /api/contacts - Get user's contacts
export async function GET(req: NextRequest) {
  try {
    const user = await getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const url = new URL(req.url);
    const favoritesOnly = url.searchParams.get('favorites') === 'true';

    let query = supabaseAdmin
      .from('user_contacts')
      .select(`
        id,
        contact_id,
        is_favorite,
        notes,
        created_at,
        contact:contact_id (
          id,
          display_name,
          avatar_url,
          role
        )
      `)
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    if (favoritesOnly) {
      query = query.eq('is_favorite', true);
    }

    const { data: contacts, error } = await query;

    if (error) {
      log.error('Error fetching contacts:', { detail: error });
      return NextResponse.json({ error: 'Failed to fetch contacts' }, { status: 500 });
    }

    return NextResponse.json({ contacts: contacts || [] });
  } catch (error) {
    log.error('Contacts GET error:', { detail: error });
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// POST /api/contacts - Add contact
export async function POST(req: NextRequest) {
  try {
    const user = await getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const parsed = AddContactSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid contact ID' }, { status: 400 });
    }
    const { contactId, isFavorite, notes } = parsed.data;

    if (contactId === user.id) {
      return NextResponse.json({ error: 'Invalid contact ID' }, { status: 400 });
    }

    // Check if user exists
    const { data: contactUser } = await supabaseAdmin
      .from('profiles')
      .select('id, display_name')
      .eq('id', contactId)
      .single();

    if (!contactUser) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    // Add contact
    const { error: insertError } = await supabaseAdmin
      .from('user_contacts')
      .insert({
        user_id: user.id,
        contact_id: contactId,
        is_favorite: isFavorite,
        notes: notes || null,
      });

    if (insertError) {
      log.error('Error adding contact:', { detail: insertError });
      return NextResponse.json({ error: 'Failed to add contact' }, { status: 500 });
    }

    return NextResponse.json({ success: true, message: 'Contact added' });
  } catch (error) {
    log.error('Contacts POST error:', { detail: error });
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

