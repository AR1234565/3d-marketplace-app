// app/api/permissions/promotable-roles/route.ts
import { NextRequest, NextResponse } from "next/server";
import { getPromotableRoles } from "@/lib/permissions";
import { getUserFromRequest } from "@/lib/authServer";
import { createLogger } from "@/lib/logger";

const log = createLogger("api.permissions.promotable-roles");

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const user = await getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const url = new URL(req.url);
    const userId = url.searchParams.get("userId");
    
    if (!userId) {
      return NextResponse.json({ error: "userId is required" }, { status: 400 });
    }

    const roles = await getPromotableRoles(userId);
    
    return NextResponse.json({ roles });
  } catch (error: any) {
    log.error("Get promotable roles error:", { detail: error });
    return NextResponse.json(
      { error: error.message || "Failed to get promotable roles" },
      { status: 500 }
    );
  }
}
