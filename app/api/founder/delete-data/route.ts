import { NextResponse } from "next/server";
import { z } from "zod";
import { getUserFromRequest } from "@/lib/authServer";
import { getUserRole } from "@/lib/profiles";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { createLogger } from "@/lib/logger";

const log = createLogger("api.founder.delete-data");

const DataTypeEnum = z.enum(['users', 'models', 'orders', 'messages', 'reviews', 'favorites', 'all']);

const DeleteDataSchema = z.object({
  dataType: DataTypeEnum,
  specificId: z.string().uuid().optional().nullable(),
  // The UI's confirmation dialog already requires typing this exact phrase — but that
  // was previously only checked client-side. A direct API call bypassed it entirely.
  // Enforcing it here closes that hole: this endpoint can wipe the whole database.
  confirmText: z.string(),
});

export async function POST(req: Request) {
  try {
    const user = await getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const role = await getUserRole(user.id);
    if (role !== "FOUNDER") {
      return NextResponse.json({ error: "Forbidden - Founder access required" }, { status: 403 });
    }

    const parsed = DeleteDataSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Data type and confirmation are required" }, { status: 400 });
    }
    const { dataType, specificId, confirmText } = parsed.data;

    const requiredConfirmation = specificId ? "DELETE ONE" : "DELETE ALL";
    if (confirmText !== requiredConfirmation) {
      return NextResponse.json(
        { error: `Confirmation text must be exactly "${requiredConfirmation}"` },
        { status: 400 }
      );
    }

    // Audit log written before the destructive operation runs, so there's a record
    // even if the process crashes mid-deletion or the DB rows are gone afterward.
    await supabaseAdmin.from("admin_logs").insert({
      action: "founder_delete_data",
      performed_by: user.id,
      target_type: dataType,
      target_id: specificId || null,
      details: { dataType, specificId: specificId || null },
    });

    let result;
    let message = "";

    // Handle specific ID deletion
    if (specificId) {
      switch (dataType) {
        case 'users':
          // Delete user and all related data through cascade
          result = await supabaseAdmin
            .from('profiles')
            .delete()
            .eq('id', specificId);
          message = `User ${specificId} deleted successfully`;
          break;

        case 'models':
          result = await supabaseAdmin
            .from('models')
            .delete()
            .eq('id', specificId);
          message = `Model ${specificId} deleted successfully`;
          break;

        case 'orders':
          result = await supabaseAdmin
            .from('orders')
            .delete()
            .eq('id', specificId);
          message = `Order ${specificId} deleted successfully`;
          break;

        case 'messages':
          result = await supabaseAdmin
            .from('messages')
            .delete()
            .eq('id', specificId);
          message = `Message ${specificId} deleted successfully`;
          break;

        case 'reviews':
          result = await supabaseAdmin
            .from('model_comments')
            .delete()
            .eq('id', specificId);
          message = `Review ${specificId} deleted successfully`;
          break;

        case 'favorites':
          result = await supabaseAdmin
            .from('comment_likes')
            .delete()
            .eq('id', specificId)
            .eq('reaction_type', 'favorite');
          message = `Favorite ${specificId} deleted successfully`;
          break;

        default:
          return NextResponse.json({ error: "Invalid data type" }, { status: 400 });
      }

      if (result.error) {
        throw result.error;
      }

      return NextResponse.json({ message, deletedCount: result.count || 1 });
    }

    // Handle bulk deletion
    switch (dataType) {
      case 'users':
        // Get all user IDs except the current founder
        const { data: users } = await supabaseAdmin
          .from('profiles')
          .select('id')
          .neq('id', user.id);
        
        if (users && users.length > 0) {
          const userIds = users.map(u => u.id);
          result = await supabaseAdmin
            .from('profiles')
            .delete()
            .in('id', userIds);
          message = `Deleted ${users.length} users`;
        } else {
          message = "No users to delete";
        }
        break;

      case 'models':
        result = await supabaseAdmin
          .from('models')
          .delete()
          .neq('id', '00000000-0000-0000-0000-000000000000'); // Delete all
        message = `All models deleted successfully`;
        break;

      case 'orders':
        result = await supabaseAdmin
          .from('orders')
          .delete()
          .neq('id', '00000000-0000-0000-0000-000000000000'); // Delete all
        message = `All orders deleted successfully`;
        break;

      case 'messages':
        result = await supabaseAdmin
          .from('messages')
          .delete()
          .neq('id', '00000000-0000-0000-0000-000000000000'); // Delete all
        message = `All messages deleted successfully`;
        break;

      case 'reviews':
        result = await supabaseAdmin
          .from('model_comments')
          .delete()
          .neq('id', '00000000-0000-0000-0000-000000000000'); // Delete all
        message = `All reviews deleted successfully`;
        break;

      case 'favorites':
        result = await supabaseAdmin
          .from('comment_likes')
          .delete()
          .eq('reaction_type', 'favorite')
          .neq('user_id', '00000000-0000-0000-0000-000000000000'); // Delete all
        message = `All favorites deleted successfully`;
        break;

      case 'all':
        // Nuclear option - delete everything (except current founder)
        // Favorites live in comment_likes (reaction_type='favorite'), so the
        // whole-table wipe covers them here.
        const tables = [
          'comment_likes',
          'model_comments',
          'messages',
          'conversations',
          'orders',
          'models',
          'notifications',
        ];

        for (const table of tables) {
          await supabaseAdmin
            .from(table)
            .delete()
            .neq('id', '00000000-0000-0000-0000-000000000000');
        }

        // Delete all users except current founder
        const { data: allUsers } = await supabaseAdmin
          .from('profiles')
          .select('id')
          .neq('id', user.id);
        
        if (allUsers && allUsers.length > 0) {
          const allUserIds = allUsers.map(u => u.id);
          await supabaseAdmin
            .from('profiles')
            .delete()
            .in('id', allUserIds);
        }

        message = `All data deleted successfully (except your founder account)`;
        break;

      default:
        return NextResponse.json({ error: "Invalid data type" }, { status: 400 });
    }

    if (result && result.error) {
      throw result.error;
    }

    return NextResponse.json({ message, success: true });

  } catch (error: any) {
    log.error('delete_data_failed', { err: error?.message });
    return NextResponse.json(
      { error: error.message || "Failed to delete data" },
      { status: 500 }
    );
  }
}
