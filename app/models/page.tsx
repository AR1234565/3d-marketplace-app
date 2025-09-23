// app/models/page.tsx
"use client";
import { useEffect, useState } from "react";
import { authedFetch } from "@/lib/authedFetch";

type Model = {
  id: string;
  title: string;
  description?: string;
  price_cents?: number;
  status?: string;
  owner_id?: string;
  created_at: string;
  thumbnail_signed_url?: string | null;
};

export default function ModelsPage() {
  const [models, setModels] = useState<Model[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const res = await authedFetch("/api/models", { cache: "no-store" });
      const j = await res.json();
      setModels(j.data || []);
      setLoading(false);
    })();
  }, []);

  if (loading) return <div className="p-6">Loading…</div>;

  return (
    <div className="max-w-5xl mx-auto p-6 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
      {models.map((m) => (
        <div key={m.id} className="border rounded p-3 space-y-2">
          <div className="text-sm text-gray-500">{new Date(m.created_at).toLocaleString()}</div>
          <div className="text-base font-semibold">{m.title}</div>
          {m.description && (
            <div className="text-sm text-gray-600">{m.description}</div>
          )}
          {m.price_cents && (
            <div className="text-lg font-bold text-green-600">${(m.price_cents / 100).toFixed(2)}</div>
          )}
          {m.status && (
            <div className="text-xs text-blue-600">Status: {m.status}</div>
          )}
          {m.thumbnail_signed_url ? (
            <img src={m.thumbnail_signed_url} alt={m.title} className="w-full h-32 object-cover rounded" />
          ) : (
            <div className="text-xs text-gray-500">No preview</div>
          )}
        </div>
      ))}
    </div>
  );
}
