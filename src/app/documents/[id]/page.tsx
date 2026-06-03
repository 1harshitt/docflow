import { notFound } from "next/navigation";

import { requireUser } from "@/lib/session";
import { loadDocumentForUser } from "@/lib/documents";
import { canEdit, canManage } from "@/lib/authz";
import Editor from "@/app/_components/Editor";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

export default async function DocumentPage({ params }: Params) {
  const user = await requireUser();
  const { id } = await params;

  const doc = await loadDocumentForUser(id, user.id);
  if (!doc) notFound(); // missing OR no access — don't leak existence

  const isOwner = canManage(doc.role);

  return (
    <Editor
      doc={{ id: doc.id, title: doc.title, content: doc.content, role: doc.role }}
      canEdit={canEdit(doc.role)}
      isOwner={isOwner}
      ownerName={doc.owner.name}
      shares={isOwner ? doc.shares : []}
    />
  );
}
