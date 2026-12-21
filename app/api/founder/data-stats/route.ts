import { NextResponse } from "next/server";
import { getUserFromRequest } from "@/lib/authServer";
import { getUserRole } from "@/lib/profiles";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { createLogger } from "@/lib/logger";

const log = createLogger("api.founder.data-stats");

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

    // Get counts for each data type
    const [
      usersCount,
      modelsCount,
      ordersCount,
      messagesCount,
      reviewsCount,
      favoritesCount,
    ] = await Promise.all([
      supabaseAdmin.from('profiles').select('id', { count: 'exact', head: true }),
      supabaseAdmin.from('models').select('id', { count: 'exact', head: true }),
      supabaseAdmin.from('orders').select('id', { count: 'exact', head: true }),
      supabaseAdmin.from('messages').select('id', { count: 'exact', head: true }),
      supabaseAdmin.from('model_comments').select('id', { count: 'exact', head: true }),
      // Favorites are rows in comment_likes with reaction_type='favorite'
      // (see app/api/models/[id]/favorite/route.ts). There is no
      // model_favorites table, so this previously always counted 0.
      supabaseAdmin
        .from('comment_likes')
        .select('id', { count: 'exact', head: true })
        .eq('reaction_type', 'favorite'),
    ]);

    return NextResponse.json({
      users: usersCount.count || 0,
      models: modelsCount.count || 0,
      orders: ordersCount.count || 0,
      messages: messagesCount.count || 0,
      reviews: reviewsCount.count || 0,
      favorites: favoritesCount.count || 0,
    });

  } catch (error) {
    log.error('Error fetching data stats:', { detail: error });
    return NextResponse.json(
      { error: "Failed to fetch data statistics" },
      { status: 500 }
    );
  }
}
