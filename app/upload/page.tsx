// app/upload/page.tsx
"use client";
import { useState } from "react";
import { useSession } from "@/lib/auth";

export default function UploadPage() {
  const { session, loading } = useSession();
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [msg, setMsg] = useState("");

  const doUpload = async () => {
    if (!file || !title) return setMsg("Pick a file & title");
    setMsg("Uploading...");

    // 1) Upload file to /api/upload
    const res1 = await fetch("/api/upload", {
      method: "POST",
      headers: {
        "x-filename": file.name,
        "content-type": file.type || "application/octet-stream",
      },
      body: file,
    });
    const up = await res1.json();
    if (up.error) return setMsg(up.error);

    // 2) Save metadata
    const ext = file.name.split(".").pop()?.toLowerCase();
    const res2 = await fetch("/api/models", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        title,
        description: "",
        price_cents: 0,
        storage_path: up.storagePath,
        preview_url: null,
        file_ext: ext,
      }),
    });
    const meta = await res2.json();
    if (meta.error) return setMsg(meta.error);

    setMsg("Done! ✅");
    setFile(null);
    setTitle("");
  };

  if (loading) return <div className="max-w-md mx-auto p-6">Loading...</div>;
  if (!session) return <div className="max-w-md mx-auto p-6"><h1 className="text-2xl font-bold">Please sign in to upload</h1></div>;

  return (
    <div className="max-w-md mx-auto p-6 space-y-3">
      <h1 className="text-2xl font-bold">Upload 3D Model (MVP)</h1>
      <input
        className="border p-2 w-full rounded"
        placeholder="Model title"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
      />
      <input
        type="file"
        accept=".glb,.gltf,.fbx,.obj,.zip"
        onChange={(e) => setFile(e.target.files?.[0] || null)}
      />
      <button
        onClick={doUpload}
        className="px-4 py-2 bg-blue-600 text-white rounded disabled:opacity-60"
        disabled={!file || !title}
      >
        Upload
      </button>
      {msg && <p className="text-sm">{msg}</p>}
    </div>
  );
}
