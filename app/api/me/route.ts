import { NextResponse } from "next/server";
import { getUserFromRequest } from "@/lib/authServer";
import { getUserRole } from "@/lib/profiles";
export const runtime = "nodejs";
export async function GET(req: Request) {
  const user = await getUserFromRequest(req);
  if (!user) return NextResponse.json({ user: null, role: "ANON" });
  const role = await getUserRole(user.id);
  return NextResponse.json({ user: { id: user.id, email: user.email }, role });
}
