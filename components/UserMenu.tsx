"use client";
import Link from "next/link";
import { useSession } from "@/lib/auth";
import { supabaseClient } from "@/lib/supabaseClient";

export default function UserMenu() {
  const { session, loading } = useSession();
  if (loading) return null;
  if (!session) return <Link className="text-sm underline" href="/auth">Sign in</Link>;
  return (
    <div className="flex items-center gap-2 text-sm">
      <span>{session.user.email}</span>
      <Link className="underline" href="/upload">Upload</Link>
      <button onClick={()=>supabaseClient.auth.signOut()} className="underline">Sign out</button>
    </div>
  );
}
