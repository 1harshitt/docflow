"use client";

import { useState } from "react";

interface Share {
  userId: string;
  role: "EDITOR" | "VIEWER";
  user: { name: string; email: string };
}

interface ShareModalProps {
  documentId: string;
  initialShares: Share[];
  onClose: () => void;
}

export default function ShareModal({ documentId, initialShares, onClose }: ShareModalProps) {
  const [shares, setShares] = useState<Share[]>(initialShares);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"VIEWER" | "EDITOR">("VIEWER");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function addShare(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const res = await fetch(`/api/documents/${documentId}/share`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), role }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Could not share");
      setShares((prev) => {
        const without = prev.filter((s) => s.userId !== data.user.id);
        return [...without, { userId: data.user.id, role: data.role, user: data.user }];
      });
      setEmail("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not share");
    } finally {
      setBusy(false);
    }
  }

  async function removeShare(userId: string) {
    const prev = shares;
    setShares((s) => s.filter((x) => x.userId !== userId)); // optimistic
    const res = await fetch(`/api/documents/${documentId}/share?userId=${userId}`, {
      method: "DELETE",
    });
    if (!res.ok) setShares(prev); // roll back on failure
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-xl bg-surface p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Share document</h2>
          <button onClick={onClose} className="text-muted hover:text-foreground" aria-label="Close">
            ✕
          </button>
        </div>

        <form onSubmit={addShare} className="mt-4 space-y-3">
          <input
            type="email"
            required
            placeholder="Email of an existing user"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-primary"
          />
          <div className="flex gap-2">
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as "VIEWER" | "EDITOR")}
              className="rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-primary"
            >
              <option value="VIEWER">Can view</option>
              <option value="EDITOR">Can edit</option>
            </select>
            <button
              type="submit"
              disabled={busy}
              className="flex-1 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white transition hover:bg-[var(--primary-hover)] disabled:opacity-60"
            >
              {busy ? "Sharing…" : "Share"}
            </button>
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
        </form>

        <div className="mt-5">
          <p className="text-xs font-medium uppercase tracking-wide text-muted">People with access</p>
          <ul className="mt-2 space-y-2">
            {shares.length === 0 && (
              <li className="text-sm text-muted">Not shared with anyone yet.</li>
            )}
            {shares.map((s) => (
              <li
                key={s.userId}
                className="flex items-center justify-between rounded-lg border border-border px-3 py-2 text-sm"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium">{s.user.name}</p>
                  <p className="truncate text-xs text-muted">{s.user.email}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-background px-2 py-0.5 text-xs text-muted">
                    {s.role === "EDITOR" ? "Can edit" : "View only"}
                  </span>
                  <button
                    onClick={() => removeShare(s.userId)}
                    className="text-xs text-red-600 hover:underline"
                  >
                    Remove
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <p className="mt-4 text-xs text-muted">
          You can only share with users that already have a DocFlow account.
        </p>
      </div>
    </div>
  );
}
