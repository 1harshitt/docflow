// Authorization — a single source of truth for "what can this user do with this
// document". Kept as pure functions over plain data (no DB, no request context)
// so every call site shares identical logic and the rules are unit-testable.

export type Role = "OWNER" | "EDITOR" | "VIEWER";

export interface DocLike {
  ownerId: string;
}

export interface ShareLike {
  userId: string;
  role: "EDITOR" | "VIEWER";
}

/** Resolve a user's effective role for a document, or null if no access. */
export function getRole(
  doc: DocLike,
  shares: ShareLike[],
  userId: string | undefined | null,
): Role | null {
  if (!userId) return null;
  if (doc.ownerId === userId) return "OWNER";
  const share = shares.find((s) => s.userId === userId);
  return share ? share.role : null;
}

export const canView = (role: Role | null): boolean => role !== null;

export const canEdit = (role: Role | null): boolean =>
  role === "OWNER" || role === "EDITOR";

/** Only the owner can change sharing or delete the document. */
export const canManage = (role: Role | null): boolean => role === "OWNER";
