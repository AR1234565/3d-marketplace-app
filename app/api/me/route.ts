import { NextResponse } from "next/server";
import { getUserFromRequest } from "@/lib/authServer";
import { getUserRole } from "@/lib/profiles";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { signAvatarPath } from "@/lib/avatarSignedUrl";

export const runtime = "nodejs";

export async function GET(req: Request) {
  const user = await getUserFromRequest(req);
  if (!user) return NextResponse.json({ user: null, role: "ANON" });
  
  const role = await getUserRole(user.id);
  
  // Get user profile with avatar
  const { data: profile } = await supabaseAdmin
    .from('profiles')
    .select('id, email, avatar_url, display_name')
    .eq('id', user.id)
    .single();
  
  // Generate signed avatar URL if avatar exists
  const avatar_signed_url = await signAvatarPath(profile?.avatar_url);
  
  return NextResponse.json({ 
    user: { 
      id: user.id, 
      email: user.email,
      first_name: profile?.display_name?.split(' ')[0] || '',
      last_name: profile?.display_name?.split(' ').slice(1).join(' ') || '',
      display_name: profile?.display_name,
      avatar: avatar_signed_url
    }, 
    role 
  });
}
