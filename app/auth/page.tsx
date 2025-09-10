"use client";
import { useState } from "react";
import { supabaseClient } from "@/lib/supabaseClient";
import { useSession } from "@/lib/auth";
import { useRouter } from "next/navigation";

export default function AuthPage() {
  const [email, setEmail] = useState("");
  const [msg, setMsg] = useState("");
  const { session } = useSession();
  const router = useRouter();

  if (session) {
    return (
      <div className="max-w-md mx-auto p-6 space-y-3">
        <h1 className="text-2xl font-bold">You're signed in</h1>
        <button className="px-3 py-2 rounded bg-gray-200" onClick={()=>router.push("/")}>Go Home</button>
      </div>
    );
  }

  const sendLink = async () => {
    setMsg("Sending link…");
    const { error } = await supabaseClient.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: typeof window !== "undefined" ? window.location.origin : undefined }
    });
    setMsg(error ? error.message : "Check your email for the magic link.");
  };

  return (
    <div className="max-w-md mx-auto p-6 space-y-3">
      <h1 className="text-2xl font-bold">Sign in / Sign up</h1>
      <input className="border p-2 w-full rounded" type="email" placeholder="you@example.com" value={email} onChange={e=>setEmail(e.target.value)} />
      <button className="px-4 py-2 bg-blue-600 text-white rounded" onClick={sendLink}>Send magic link</button>
      {msg && <p className="text-sm">{msg}</p>}
    </div>
  );
}
