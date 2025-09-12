"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabaseClient } from "@/lib/supabaseClient";

function getHashParams() {
  if (typeof window === "undefined") return {};
  const p = new URLSearchParams(window.location.hash.slice(1));
  return {
    access_token: p.get("access_token"),
    refresh_token: p.get("refresh_token"),
  };
}

export default function AuthCallback() {
  const router = useRouter();
  const [msg, setMsg] = useState("Finishing sign-in…");

  useEffect(() => {
    const { access_token, refresh_token } = getHashParams();

    // If tokens are present in the hash, persist them.
    if (access_token && refresh_token) {
      supabaseClient.auth
        .setSession({ access_token, refresh_token })
        .then(({ error }) => {
          if (error) setMsg(error.message);
          else router.replace("/"); // go wherever you like
        });
    } else {
      // Fallback: let supabase parse URL & then continue
      supabaseClient.auth.getSession().then(() => router.replace("/"));
    }
  }, [router]);

  return <div className="p-6"> {msg} </div>;
}
