import { prisma } from "@/lib/prisma";
import { canEdit, canManage } from "@/lib/authz";
import { badRequest, forbidden, getApiUser, json, notFound } from "@/lib/api";
import { loadDocumentForUser } from "@/lib/documents";
import { updateDocumentSchema } from "@/lib/validation";

type Params = { params: Promise<{ id: string }> };

// GET /api/documents/:id — read a single document (owner or shared).
export async function GET(_req: Request, { params }: Params) {
  const gate = await getApiUser();
  if ("response" in gate) return gate.response;
  const { id } = await params;

  const doc = await loadDocumentForUser(id, gate.user.id);
  if (!doc) return notFound("Document");

  return json({
    id: doc.id,
    title: doc.title,
    content: doc.content,
    role: doc.role,
    updatedAt: doc.updatedAt,
  });
}

// PATCH /api/documents/:id — rename and/or save content. Requires edit rights.
export async function PATCH(req: Request, { params }: Params) {
  const gate = await getApiUser();
  if ("response" in gate) return gate.response;
  const { id } = await params;

  const body = await req.json().catch(() => ({}));
  const parsed = updateDocumentSchema.safeParse(body);
  if (!parsed.success) return badRequest("Invalid input", parsed.error.flatten());

  const doc = await loadDocumentForUser(id, gate.user.id);
  if (!doc) return notFound("Document");
  if (!canEdit(doc.role)) return forbidden();

  const updated = await prisma.document.update({
    where: { id },
    data: {
      ...(parsed.data.title !== undefined ? { title: parsed.data.title } : {}),
      ...(parsed.data.content !== undefined ? { content: parsed.data.content } : {}),
    },
    select: { id: true, title: true, updatedAt: true },
  });

  return json(updated);
}

// DELETE /api/documents/:id — owner only.
export async function DELETE(_req: Request, { params }: Params) {
  const gate = await getApiUser();
  if ("response" in gate) return gate.response;
  const { id } = await params;

  const doc = await loadDocumentForUser(id, gate.user.id);
  if (!doc) return notFound("Document");
  if (!canManage(doc.role)) return forbidden();

  await prisma.document.delete({ where: { id } });
  return json({ ok: true });
}
