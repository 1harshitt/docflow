import { prisma } from "@/lib/prisma";
import { getRole, type Role } from "@/lib/authz";

export interface LoadedDocument {
  id: string;
  title: string;
  content: string;
  ownerId: string;
  updatedAt: Date;
  owner: { name: string; email: string };
  shares: { userId: string; role: "EDITOR" | "VIEWER"; user: { name: string; email: string } }[];
  role: Role; // caller's effective role (already verified non-null)
}

/**
 * Load a document together with the caller's effective role. Returns null when
 * the document does not exist OR the caller has no access — callers treat both
 * as 404 so existence isn't leaked. This is the single read path shared by the
 * API and the editor page.
 */
export async function loadDocumentForUser(
  documentId: string,
  userId: string,
): Promise<LoadedDocument | null> {
  const doc = await prisma.document.findUnique({
    where: { id: documentId },
    include: {
      owner: { select: { name: true, email: true } },
      shares: {
        include: { user: { select: { name: true, email: true } } },
        orderBy: { createdAt: "asc" },
      },
    },
  });
  if (!doc) return null;

  const role = getRole(doc, doc.shares, userId);
  if (!role) return null;

  return {
    id: doc.id,
    title: doc.title,
    content: doc.content,
    ownerId: doc.ownerId,
    updatedAt: doc.updatedAt,
    owner: doc.owner,
    shares: doc.shares.map((s) => ({ userId: s.userId, role: s.role, user: s.user })),
    role,
  };
}
