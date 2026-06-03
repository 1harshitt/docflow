import Link from "next/link";

import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import SignOutButton from "@/app/_components/SignOutButton";
import DocumentActions from "./DocumentActions";

export const dynamic = "force-dynamic";

function formatDate(d: Date): string {
  return new Date(d).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export default async function DashboardPage() {
  const user = await requireUser();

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
            owner: { select: { name: true } },
          },
        },
      },
    }),
  ]);

  return (
    <div className="flex flex-1 flex-col">
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          <div>
            <span className="text-lg font-semibold">DocFlow</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-sm text-muted">{user.name}</span>
            <SignOutButton />
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-8">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold">Your documents</h1>
            <p className="mt-1 text-sm text-muted">
              Documents you own and documents shared with you.
            </p>
          </div>
          <DocumentActions />
        </div>

        <Section title="Owned by you" empty="No documents yet. Create one or upload a file.">
          {owned.map((doc) => (
            <DocCard
              key={doc.id}
              href={`/documents/${doc.id}`}
              title={doc.title}
              meta={`Edited ${formatDate(doc.updatedAt)}`}
              badge="Owner"
            />
          ))}
        </Section>

        <Section title="Shared with you" empty="Nothing shared with you yet.">
          {sharedRows.map((row) => (
            <DocCard
              key={row.document.id}
              href={`/documents/${row.document.id}`}
              title={row.document.title}
              meta={`${row.document.owner.name} · ${formatDate(row.document.updatedAt)}`}
              badge={row.role === "EDITOR" ? "Can edit" : "View only"}
            />
          ))}
        </Section>
      </main>
    </div>
  );
}

function Section({
  title,
  empty,
  children,
}: {
  title: string;
  empty: string;
  children: React.ReactNode[];
}) {
  const hasItems = Array.isArray(children) && children.length > 0;
  return (
    <section className="mt-10">
      <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">{title}</h2>
      {hasItems ? (
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{children}</div>
      ) : (
        <p className="mt-3 rounded-lg border border-dashed border-border bg-surface px-4 py-6 text-sm text-muted">
          {empty}
        </p>
      )}
    </section>
  );
}

function DocCard({
  href,
  title,
  meta,
  badge,
}: {
  href: string;
  title: string;
  meta: string;
  badge: string;
}) {
  return (
    <Link
      href={href}
      className="group flex flex-col rounded-lg border border-border bg-surface p-4 transition hover:border-primary hover:shadow-sm"
    >
      <div className="flex items-start justify-between gap-2">
        <span className="line-clamp-2 font-medium group-hover:text-primary">{title}</span>
        <span className="shrink-0 rounded-full bg-background px-2 py-0.5 text-[11px] text-muted">
          {badge}
        </span>
      </div>
      <span className="mt-3 text-xs text-muted">{meta}</span>
    </Link>
  );
}
