import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { getUserFromRequest } from "@/lib/authServer";
import { guardAdminMaintenanceOrNull } from "@/lib/routeGuards";

export const runtime = "nodejs";

/**
 * POST: if there is no SUPER user yet, promote the caller to SUPER.
 * After one SUPER exists, further calls return 403.
 */
export async function POST(req: NextRequest) {
  const maintenanceBlock = guardAdminMaintenanceOrNull();
  if (maintenanceBlock) return maintenanceBlock;

  // Fail closed: this endpoint can mint the first SUPER account, so it must not
  // be reachable by "any signed-in user" just because ALLOW_ADMIN_MAINTENANCE is on.
  // Requires a secret only the operator knows, set out-of-band on the server.
  const expectedToken = process.env.BOOTSTRAP_SUPER_TOKEN;
  const providedToken = req.headers.get("x-bootstrap-token");
  if (!expectedToken || providedToken !== expectedToken) {
    return NextResponse.json(
      { error: "Missing or invalid bootstrap token", code: "BOOTSTRAP_TOKEN_REQUIRED" },
      { status: 403 }
    );
  }

  const user = await getUserFromRequest(req);
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });

  const { data: supers, error } = await supabaseAdmin
    .from("profiles")
    .select("id")
    .eq("role", "SUPER")
    .limit(1);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  if (supers && supers.length > 0) {
    return NextResponse.json({ ok: false, message: "SUPER already exists" }, { status: 403 });
  }

  const { error: upErr } = await supabaseAdmin
    .from("profiles")
    .update({ role: "SUPER" })
    .eq("id", user.id);
  if (upErr) return NextResponse.json({ error: upErr.message }, { status: 400 });

  return NextResponse.json({ ok: true, promoted: user.email });
}
