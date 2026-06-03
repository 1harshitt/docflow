import { prisma } from "@/lib/prisma";
import { badRequest, getApiUser, json } from "@/lib/api";
import {
  MAX_UPLOAD_BYTES,
  SUPPORTED_EXTENSIONS,
  UnsupportedFileError,
  extensionOf,
  fileToDocument,
} from "@/lib/convert";

// POST /api/upload — turn an uploaded .txt/.md/.docx file into a new editable
// document owned by the caller. Validates type and size before parsing.
export async function POST(req: Request) {
  const gate = await getApiUser();
  if ("response" in gate) return gate.response;

  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return badRequest("No file provided");

  const ext = extensionOf(file.name);
  if (!SUPPORTED_EXTENSIONS.includes(ext as (typeof SUPPORTED_EXTENSIONS)[number])) {
    return badRequest(
      `Unsupported file type "${ext || "unknown"}". Allowed: ${SUPPORTED_EXTENSIONS.join(", ")}`,
    );
  }
  if (file.size === 0) return badRequest("File is empty");
  if (file.size > MAX_UPLOAD_BYTES) {
    return badRequest(`File exceeds the ${MAX_UPLOAD_BYTES / 1024 / 1024} MB limit`);
  }

  try {
    const buffer = Buffer.from(await file.arrayBuffer());
    const { title, html } = await fileToDocument(file.name, buffer);

    const doc = await prisma.document.create({
      data: { title, content: html, ownerId: gate.user.id },
      select: { id: true, title: true },
    });

    return json(doc, { status: 201 });
  } catch (err) {
    if (err instanceof UnsupportedFileError) return badRequest(err.message);
    console.error("upload failed", err);
    return badRequest("Could not read that file. Please check it isn't corrupted.");
  }
}
