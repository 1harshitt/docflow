"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";

import { SUPPORTED_EXTENSIONS } from "@/lib/convert";

export default function DocumentActions() {
  const router = useRouter();
  const fileInput = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<null | "new" | "upload">(null);
  const [error, setError] = useState<string | null>(null);

  async function createBlank() {
    setError(null);
    setBusy("new");
    try {
      const res = await fetch("/api/documents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      if (!res.ok) throw new Error("Could not create document");
      const doc = await res.json();
      router.push(`/documents/${doc.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
      setBusy(null);
    }
  }

  async function upload(file: File) {
    setError(null);
    setBusy("upload");
    try {
      const body = new FormData();
      body.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Upload failed");
      router.push(`/documents/${data.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed");
      setBusy(null);
    }
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex gap-2">
        <button
          onClick={createBlank}
          disabled={busy !== null}
          className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white transition hover:bg-[var(--primary-hover)] disabled:opacity-60"
        >
          {busy === "new" ? "Creating…" : "New document"}
        </button>
        <button
          onClick={() => fileInput.current?.click()}
          disabled={busy !== null}
          className="rounded-lg border border-border bg-surface px-4 py-2 text-sm font-medium transition hover:border-primary disabled:opacity-60"
        >
          {busy === "upload" ? "Uploading…" : "Upload file"}
        </button>
        <input
          ref={fileInput}
          type="file"
          accept={SUPPORTED_EXTENSIONS.join(",")}
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = ""; // allow re-selecting the same file
            if (file) upload(file);
          }}
        />
      </div>
      <p className="text-xs text-muted">
        Upload {SUPPORTED_EXTENSIONS.join(", ")} (max 5 MB) → becomes an editable doc
      </p>
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}
