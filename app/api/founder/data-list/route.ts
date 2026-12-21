import { NextResponse } from "next/server";
import { getUserFromRequest } from "@/lib/authServer";
import { getUserRole } from "@/lib/profiles";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { createLogger } from "@/lib/logger";

const log = createLogger("api.founder.data-list");

export async function GET(req: Request) {
  try {
    const user = await getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const role = await getUserRole(user.id);
    if (role !== "FOUNDER") {
      return NextResponse.json({ error: "Forbidden - Founder access required" }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const type = searchParams.get('type');

    if (!type) {
      return NextResponse.json({ error: "Type parameter is required" }, { status: 400 });
    }

    let items: any[] = [];

    switch (type) {
      case 'users':
        const { data: users, error: usersError } = await supabaseAdmin
          .from('profiles')
          .select('id, display_name, first_name, last_name, email, created_at')
          .order('created_at', { ascending: false })
          .limit(100);

        if (usersError) {
          return NextResponse.json(
            { error: `Failed to fetch users: ${usersError.message}` },
            { status: 500 }
          );
        }
        
        items = (users || []).map(u => {
          const name =
            u.display_name?.trim() ||
            [u.first_name, u.last_name].filter(Boolean).join(' ').trim() ||
            u.email ||
            'Unnamed user';
          return {
            id: u.id,
            label: `${name} - ${u.id.slice(0, 8)}...`,
          };
        });
        break;

      case 'models':
        const { data: models, error: modelsError } = await supabaseAdmin
          .from('models')
          .select('id, title, owner_id, created_at')
          .order('created_at', { ascending: false })
          .limit(100);

        if (modelsError) {
          return NextResponse.json(
            { error: `Failed to fetch models: ${modelsError.message}` },
            { status: 500 }
          );
        }
        
        items = (models || []).map(m => ({
          id: m.id,
          label: `${m.title || 'Untitled'} - ${m.id.slice(0, 8)}...`
        }));
        break;

      case 'orders':
        const { data: orders, error: ordersError } = await supabaseAdmin
          .from('orders')
          .select('id, user_id, total_amount_cents, created_at')
          .order('created_at', { ascending: false })
          .limit(100);

        if (ordersError) {
          return NextResponse.json(
            { error: `Failed to fetch orders: ${ordersError.message}` },
            { status: 500 }
          );
        }
        
        items = (orders || []).map(o => ({
          id: o.id,
          label: `Order $${Number(o.total_amount_cents ?? 0) / 100} - ${new Date(o.created_at).toLocaleDateString()} - ${o.id.slice(0, 8)}...`
        }));
        break;

      case 'messages':
        const { data: messages, error: messagesError } = await supabaseAdmin
          .from('messages')
          .select('id, sender_id, content, created_at')
          .order('created_at', { ascending: false })
          .limit(100);

        if (messagesError) {
          return NextResponse.json(
            { error: `Failed to fetch messages: ${messagesError.message}` },
            { status: 500 }
          );
        }
        
        items = (messages || []).map(m => ({
          id: m.id,
          label: `${(m.content || '').substring(0, 30)}... - ${new Date(m.created_at).toLocaleDateString()} - ${m.id.slice(0, 8)}...`
        }));
        break;

      case 'reviews':
        const { data: reviews, error: reviewsError } = await supabaseAdmin
          .from('model_comments')
          .select('id, user_id, content, created_at')
          .order('created_at', { ascending: false })
          .limit(100);

        if (reviewsError) {
          return NextResponse.json(
            { error: `Failed to fetch comments/reviews: ${reviewsError.message}` },
            { status: 500 }
          );
        }
        
        items = (reviews || []).map(r => ({
          id: r.id,
          label: `${(r.content || '').substring(0, 30)}... - ${new Date(r.created_at).toLocaleDateString()} - ${r.id.slice(0, 8)}...`
        }));
        break;

      case 'favorites':
        // Favorites live in comment_likes with reaction_type='favorite'.
        const { data: favorites, error: favoritesError } = await supabaseAdmin
          .from('comment_likes')
          .select('id, user_id, model_id, created_at')
          .eq('reaction_type', 'favorite')
          .not('model_id', 'is', null)
          .order('created_at', { ascending: false })
          .limit(100);

        if (favoritesError) {
          return NextResponse.json(
            { error: `Failed to fetch favorites: ${favoritesError.message}` },
            { status: 500 }
          );
        }
        
        items = (favorites || []).map(f => ({
          id: f.id,
          label: `User: ${f.user_id.slice(0, 8)}... Model: ${f.model_id.slice(0, 8)}... - ${f.id.slice(0, 8)}...`
        }));
        break;

      default:
        return NextResponse.json({ error: "Invalid type" }, { status: 400 });
    }

    return NextResponse.json(items);

  } catch (error: any) {
    log.error('Error fetching data list:', { detail: error });
    return NextResponse.json(
      { error: error.message || "Failed to fetch data list" },
      { status: 500 }
    );
  }
}
