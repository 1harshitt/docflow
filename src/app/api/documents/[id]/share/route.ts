import { prisma } from "@/lib/prisma";
import { canManage } from "@/lib/authz";
import { badRequest, forbidden, getApiUser, json, notFound } from "@/lib/api";
import { loadDocumentForUser } from "@/lib/documents";
import { shareSchema } from "@/lib/validation";

type Params = { params: Promise<{ id: string }> };

// POST /api/documents/:id/share — grant another user access by email.
// Owner only. Idempotent: re-sharing updates the role.
export async function POST(req: Request, { params }: Params) {
  const gate = await getApiUser();
  if ("response" in gate) return gate.response;
  const { id } = await params;

  const body = await req.json().catch(() => ({}));
  const parsed = shareSchema.safeParse(body);
  if (!parsed.success) return badRequest("Invalid input", parsed.error.flatten());

  const doc = await loadDocumentForUser(id, gate.user.id);
  if (!doc) return notFound("Document");
  if (!canManage(doc.role)) return forbidden();

  const target = await prisma.user.findUnique({
    where: { email: parsed.data.email },
    select: { id: true, name: true, email: true },
  });
  if (!target) return notFound("User with that email");
  if (target.id === gate.user.id)
    return badRequest("You already own this document");

  const share = await prisma.documentShare.upsert({
    where: { documentId_userId: { documentId: id, userId: target.id } },
    create: { documentId: id, userId: target.id, role: parsed.data.role },
    update: { role: parsed.data.role },
    select: { role: true },
  });

  return json({ user: target, role: share.role }, { status: 201 });
}

// DELETE /api/documents/:id/share?userId=... — revoke a user's access.
export async function DELETE(req: Request, { params }: Params) {
  const gate = await getApiUser();
  if ("response" in gate) return gate.response;
  const { id } = await params;

  const userId = new URL(req.url).searchParams.get("userId");
  if (!userId) return badRequest("userId is required");

  const doc = await loadDocumentForUser(id, gate.user.id);
  if (!doc) return notFound("Document");
  if (!canManage(doc.role)) return forbidden();

  await prisma.documentShare
    .delete({ where: { documentId_userId: { documentId: id, userId } } })
    .catch(() => null); // already gone is fine

  return json({ ok: true });
}
