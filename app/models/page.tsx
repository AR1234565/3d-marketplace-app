// app/models/page.tsx
"use client";
import { useEffect, useState } from "react";

type Model = {
  id: string;
  title: string;
  storage_path: string;
  preview_url: string | null;
  file_ext: string | null;
  created_at: string;
};

export default function ModelsPage() {
  const [models, setModels] = useState<Model[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const res = await fetch("/api/models", { cache: "no-store" });
      const j = await res.json();
      setModels(j.models || []);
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
          <div className="text-xs break-all">{m.storage_path}</div>
          {m.preview_url ? (
            <img src={m.preview_url} alt={m.title} className="w-full h-32 object-cover rounded" />
          ) : (
            <div className="text-xs text-gray-500">No preview</div>
          )}
        </div>
      ))}
    </div>
  );
}
