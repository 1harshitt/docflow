import { prisma } from "@/lib/prisma";
import { badRequest, getApiUser, json } from "@/lib/api";
import { createDocumentSchema } from "@/lib/validation";

const EMPTY_DOC = "<p></p>";

// GET /api/documents — the dashboard's data source. Returns owned and
// shared-with-me documents as two clearly separated lists.
export async function GET() {
  const gate = await getApiUser();
  if ("response" in gate) return gate.response;
  const { user } = gate;

  const [owned, sharedRows] = await Promise.all([
    prisma.document.findMany({
      where: { ownerId: user.id },
      orderBy: { updatedAt: "desc" },
      select: { id: true, title: true, updatedAt: true },
    }),
    prisma.documentShare.findMany({
      where: { userId: user.id },
      orderBy: { document: { updatedAt: "desc" } },
      select: {
        role: true,
        document: {
          select: {
            id: true,
            title: true,
            updatedAt: true,
            owner: { select: { name: true, email: true } },
          },
        },
      },
    }),
  ]);

  return json({
    owned,
    shared: sharedRows.map((s) => ({
      id: s.document.id,
      title: s.document.title,
      updatedAt: s.document.updatedAt,
      role: s.role,
      owner: s.document.owner,
    })),
  });
}

// POST /api/documents — create a blank document owned by the caller.
export async function POST(req: Request) {
  const gate = await getApiUser();
  if ("response" in gate) return gate.response;
  const { user } = gate;

  const body = await req.json().catch(() => ({}));
  const parsed = createDocumentSchema.safeParse(body);
  if (!parsed.success) return badRequest("Invalid input", parsed.error.flatten());

  const doc = await prisma.document.create({
    data: {
      title: parsed.data.title ?? "Untitled document",
      content: EMPTY_DOC,
      ownerId: user.id,
    },
    select: { id: true, title: true },
  });

  return json(doc, { status: 201 });
}
