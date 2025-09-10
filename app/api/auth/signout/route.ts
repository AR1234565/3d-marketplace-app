// app/api/auth/signout/route.ts
import { NextRequest, NextResponse } from "next/server";
import { supabaseClient } from "@/lib/supabaseClient";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const { error } = await supabaseClient.auth.signOut();

    if (error) {
      return NextResponse.json(
        { error: error.message },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Signed out successfully",
    });
  } catch (e: any) {
    return NextResponse.json(
      { error: e.message || "Signout failed" },
      { status: 500 }
    );
  }
}
