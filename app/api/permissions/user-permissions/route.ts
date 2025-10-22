// app/api/permissions/user-permissions/route.ts
import { NextRequest, NextResponse } from "next/server";
import { getUserPermissions } from "@/lib/permissions";
import { getUserFromRequest } from "@/lib/authServer";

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

    const permissions = await getUserPermissions(userId);
    
    if (!permissions) {
      return NextResponse.json({ error: "Failed to get permissions" }, { status: 500 });
    }

    return NextResponse.json({ permissions });
  } catch (error: any) {
    console.error("Get user permissions error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to get permissions" },
      { status: 500 }
    );
  }
}
