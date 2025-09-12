"use client";
import Link from "next/link";
import { useAuth } from "@/components/auth-provider";

export default function UserMenu() {
  const { user, logout, isLoading } = useAuth();
  if (isLoading) return null;
  if (!user) return <Link className="text-sm underline" href="/auth">Sign in</Link>;
  return (
    <div className="flex items-center gap-2 text-sm">
      <span>{user.email}</span>
      <Link className="underline" href="/my-models">My Models</Link>
      <button onClick={logout} className="underline">Sign out</button>
    </div>
  );
}
