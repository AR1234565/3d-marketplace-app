// Server-side only function - do not import in client components
import { supabaseAdmin } from "@/lib/supabaseAdmin";

export async function getUserRole(userId: string) {
  // This function should only be used in API routes or server components
  if (typeof window !== 'undefined') {
    throw new Error('getUserRole should only be called on the server side');
  }
  
  const { data, error } = await supabaseAdmin
    .from("profiles")
    .select("role")
    .eq("id", userId)
    .single();
  if (error) return "BUYER";
  return (data?.role as "BUYER" | "CREATOR" | "SUPER" | "MODERATOR" | "ADMIN" | "SUPER_ADMIN" | "FOUNDER") || "BUYER";
}
