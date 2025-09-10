import { supabaseAdmin } from "@/lib/supabaseAdmin";
export async function getUserRole(userId: string) {
  const { data, error } = await supabaseAdmin
    .from("profiles")
    .select("role")
    .eq("id", userId)
    .single();
  if (error) return "BUYER";
  return (data?.role as "BUYER" | "CREATOR" | "SUPER") || "BUYER";
}
